// Tiny headless-Chrome driver over the DevTools protocol (Node standard library only), shared by the tools.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

export async function launch(webPort = 8137, debugPort = 9337) {
  const server = spawn('node', [join(root, 'serve.ts'), '--port', String(webPort)], { stdio: 'ignore' });
  const profile = mkdtempSync(join(tmpdir(), 'chrome-'));
  const chrome = spawn('/usr/bin/google-chrome', [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${profile}`, '--window-size=1280,720', 'about:blank',
  ], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 60; i++) {
    try { list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json(); if (list.some((t) => t.type === 'page')) break; } catch {}
    await sleep(250);
  }
  const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const waiting = new Map();
  const problems = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') problems.push(d.params.exceptionDetails.exception?.description ?? 'exception');
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') problems.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
  });
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; waiting.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value;
  return {
    send, evaluate, problems, base: `http://127.0.0.1:${webPort}/`,
    async goto(path, readyExpr) {
      await send('Page.navigate', { url: this.base + path });
      for (let i = 0; i < 80; i++) { await sleep(150); if (await evaluate(readyExpr)) return; }
      throw new Error(`never ready: ${path}`);
    },
    async close() { ws.close(); chrome.kill(); server.kill(); await sleep(600); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} },
  };
}
