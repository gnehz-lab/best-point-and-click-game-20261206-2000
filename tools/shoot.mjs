// Renders each shot in shots.json with the game's own code in headless Chrome and saves the frame as-is
// (no editing, no compositing). Usage: node tools/shoot.mjs [outDir]   (default: screenshots/)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './chrome.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outDir = resolve(process.argv[2] ?? join(root, 'screenshots'));
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });
const browser = await launch();
try {
  for (const s of shots) {
    await browser.goto(s.query, 'window.__shotReady === true');
    const png = s.name.endsWith('.png');
    const r = await browser.send('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality: 84 });
    const bytes = Buffer.from(r.result.data, 'base64');
    writeFileSync(join(outDir, s.name), bytes);
    console.log(`${s.name}: ${bytes.length} bytes`);
  }
  console.log(browser.problems.length ? `PAGE PROBLEMS:\n${browser.problems.join('\n')}` : 'no page errors');
} finally {
  await browser.close();
}
process.exit(0);
