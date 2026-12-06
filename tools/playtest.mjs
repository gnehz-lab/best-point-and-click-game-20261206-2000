// Plays the real game in headless Chrome with real mouse and keyboard events and checks the story works.
// Usage: node tools/playtest.mjs [shotDir]  (saves a few frames there for a look)
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, sleep } from './chrome.mjs';

const dir = resolve(process.argv[2] ?? '/tmp/playtest');
mkdirSync(dir, { recursive: true });
const b = await launch();
let failures = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!ok) failures++; };
const st = () => b.evaluate('JSON.stringify({p:__game.state.phase,i:__game.state.items,sel:__game.state.selected,kx:Math.round(__game.keeper.x),w:__game.keeper.walking,line:__game.dialogue.text,foc:__game.focus,cat:__game.cat.x|0})').then(JSON.parse);
const mouse = (type, x, y, button = 'left') => b.send('Input.dispatchMouseEvent', { type, x, y, button, buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
const click = async (x, y) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
const key = async (k, code = k) => { const o = { key: k, code, windowsVirtualKeyCode: k.length === 1 ? k.toUpperCase().charCodeAt(0) : { Tab: 9, Enter: 13, Escape: 27 }[k] }; await b.send('Input.dispatchKeyEvent', { type: 'keyDown', ...o }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', ...o }); };
const shot = async (name) => writeFileSync(`${dir}/${name}.jpg`, Buffer.from((await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).result.data, 'base64'));
try {
  await b.goto('', 'typeof window.__game === "object"');
  await sleep(300);
  let s = await st();
  check('starts in play with empty pockets', s.p === 'play' && !s.i.matches && !s.i.oil);
  await click(700, 520); await sleep(300);
  s = await st();
  check('clicking the floor starts walking at once', s.w === true || s.kx > 440, JSON.stringify({ kx: s.kx }));
  await sleep(1200);
  await click(1100, 300); // door with nothing: keeper walks there and complains
  await sleep(2500);
  s = await st();
  check('door without items is blocked with a line', s.p === 'play' && /spark|oil|lamp/i.test(s.line), s.line);
  await shot('1-blocked');
  await click(220, 360); // drawer by mouse
  await sleep(2500);
  s = await st();
  check('mouse: drawer gives matches', s.i.matches === true, s.line);
  await key('Tab'); await key('Tab'); // focus: drawer -> shelf
  s = await st();
  check('Tab cycles hotspots (focus=1 shelf)', s.foc === 1);
  await key('Enter'); await sleep(2800);
  s = await st();
  check('keyboard: Enter takes lamp oil from shelf', s.i.oil === true, s.line);
  await key('1'); s = await st();
  check('key 1 selects matches', s.sel === 'matches');
  await key('Escape'); s = await st();
  check('Esc cancels selection', s.sel === null);
  await key('2'); await click(220, 360); await sleep(2200); s = await st();
  check('oil used on drawer answers from the story', /spark/i.test(s.line) && s.sel === null, s.line);
  await key('Tab'); await key('Tab'); await key('Tab'); // focus door
  s = await st();
  check('Tab reaches door (focus=2)', s.foc === 2);
  await shot('2-ready');
  await key('Enter');
  for (let i = 0; i < 40 && (await st()).p === 'play'; i++) await sleep(150);
  s = await st();
  check('door with both items starts the climb', s.p === 'climbing', s.p);
  await sleep(3600);
  s = await st();
  check('ending reached', s.p === 'ending', s.line);
  await shot('3-ending');
  await sleep(1700); await key('Enter'); await sleep(300);
  s = await st();
  check('Enter restarts the game', s.p === 'play' && !s.i.matches);
  check('no page errors', b.problems.length === 0, b.problems.join(' | '));
} finally {
  await b.close();
}
console.log(failures ? `${failures} FAILED` : 'ALL PASSED');
process.exit(failures ? 1 : 0);
