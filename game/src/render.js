// Draws one whole frame: scene (or ending), characters, hotspot highlights, panel, inventory, cursor.
// Takes the time t as an argument so a fixed t gives a fixed picture (used by the screenshot mode).
import { makePaperOverlay } from './ink.js';
import { makeRng } from './prng.js';
import { getBackdrop, drawCandleGlow } from './scene.js';
import { lightning, drawWindowView, drawFlash } from './weather.js';
import { HOTSPOTS, SCENE_H } from './hotspots.js';
import { drawKeeper } from './keeper.js';
import { drawCat } from './cat.js';
import { drawHotspot } from './hotspots.js';
import { drawPanel, drawDialogue } from './dialogue.js';
import { drawInventory, slotAt, PANEL_Y } from './inventory.js';
import { drawCursor } from './cursor.js';
import { drawEnding } from './ending.js';
import { activeHotspot } from './game.js';
import { catMood } from './state.js';

let overlay = null;
const DIALOGUE_BOX = { x: 28, y: 594, w: 866, h: 104 };

export function renderFrame(ctx, g, t, opts = {}) {
  const s = g.state;
  const flash = opts.flash ?? lightning(t);
  ctx.clearRect(0, 0, 1280, 720);
  if (s.phase === 'ending') drawEnding(ctx, t);
  else drawRoom(ctx, g, t, flash);
  overlay = overlay || makePaperOverlay(1280, 720, makeRng(5150));
  ctx.drawImage(overlay, 0, 0);
  drawPanel(ctx, PANEL_Y);
  drawDialogue(ctx, g.dialogue, DIALOGUE_BOX);
  drawInventory(ctx, s, t);
  drawFades(ctx, g);
  drawPointer(ctx, g, t);
}

function drawRoom(ctx, g, t, flash) {
  const s = g.state;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1280, SCENE_H);
  ctx.clip();
  drawWindowView(ctx, t, flash);
  ctx.drawImage(getBackdrop(s.drawerOpen, s.shelfTaken), 0, 0);
  drawCandleGlow(ctx, t);
  const act = activeHotspot(g);
  for (const h of HOTSPOTS) drawHotspot(ctx, h, { active: act === h, t, carrying: !!s.selected });
  // keeper and cat, nearer one drawn last
  const mood = catMood(s);
  const parts = [
    [g.cat.y, () => drawCat(ctx, g.cat, mood, t)],
    [g.keeper.y, () => drawKeeper(ctx, g.keeper, t, null)],
  ].sort((a, b) => a[0] - b[0]);
  parts.forEach((p) => p[1]());
  drawFlash(ctx, flash, SCENE_H);
  ctx.restore();
}

function drawFades(ctx, g) {
  let a = 0;
  if (g.state.phase === 'climbing') a = Math.max(0, Math.min(1, (g.climbT - 0.6) / 1.4));
  else if (g.state.phase === 'ending') a = Math.max(0, 1 - g.endT / 1.4);
  if (a <= 0) return;
  ctx.fillStyle = `rgba(6,5,10,${a})`;
  ctx.fillRect(0, 0, 1280, SCENE_H);
}

function drawPointer(ctx, g, t) {
  const m = g.mouse;
  if (!m.inside) return;
  const s = g.state;
  const h = activeHotspot(g);
  const overSlot = m.y >= SCENE_H && slotAt(m.x, m.y) >= 0;
  const kind = s.phase !== 'play' ? 'walk' : h || overSlot ? 'hotspot' : 'walk';
  drawCursor(ctx, m.x, m.y, kind, overSlot ? 'Hold / put away' : '', s.selected, t);
}
