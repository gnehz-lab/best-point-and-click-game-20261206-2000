// The three clickable things in the cottage: geometry, hit testing, and the hover/focus highlight.
import { INK, inkShape, rectPts, archPts } from './ink.js';
import { makeRng } from './prng.js';

export const SCENE_H = 560; // the painted scene fills y 0..560; the dialogue and inventory panel sits below

export const HOTSPOTS = [
  { id: 'drawer', label: 'Drawer', verb: 'Open', rect: [66, 250, 318, 212], stand: [300, 486], arch: false },
  { id: 'shelf', label: 'Oil shelf', verb: 'Take from', rect: [756, 160, 210, 182], stand: [862, 486], arch: false },
  { id: 'door', label: 'Stair door', verb: 'Climb', rect: [1010, 118, 172, 326], stand: [1090, 486], arch: true, tagDy: -72 },
];

export const hotspotById = (id) => HOTSPOTS.find((h) => h.id === id) ?? null;

export function hotspotAt(x, y) {
  for (const h of HOTSPOTS) {
    const [rx, ry, rw, rh] = h.rect;
    if (x >= rx && x <= rx + rw && y >= ry && y <= ry + rh) return h;
  }
  return null;
}

const outline = (h) => (h.arch ? archPts(h.rect[0], h.rect[1], h.rect[2], h.rect[3]) : rectPts(...h.rect));

/** Draw the always-on hint corners, plus a glowing wobbly outline and name tag when hovered or focused. */
export function drawHotspot(ctx, h, { active, t, carrying }) {
  const [x, y, w, hgt] = h.rect;
  const rng = makeRng(h.id.length * 977 + Math.floor(t * 6));
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
  if (active) {
    ctx.save();
    inkShape(ctx, outline(h), { rng, fill: `rgba(255,214,120,${0.13 + 0.07 * pulse})`, stroke: '#ffd66b', lw: 4, amp: 2.4, passes: 2 });
    ctx.restore();
  } else {
    // idle hint: four small ink brackets that breathe, so a hotspot always reads as usable
    ctx.save();
    ctx.strokeStyle = `rgba(255,226,150,${0.3 + 0.35 * pulse + (carrying ? 0.2 : 0)})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const k = 16;
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + hgt, 1, -1], [x + w, y + hgt, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * k, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * k);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (active) drawTag(ctx, h, `${h.verb} ${h.label.toLowerCase()}`);
}

function drawTag(ctx, h, text) {
  const [x, y, w] = h.rect;
  ctx.save();
  ctx.font = 'italic 700 22px Georgia, "Palatino Linotype", serif';
  const tw = ctx.measureText(text).width + 28;
  const tx = Math.max(8, Math.min(1272 - tw, x + w / 2 - tw / 2));
  const ty = Math.max(8, y + (h.tagDy ?? -40));
  inkShape(ctx, rectPts(tx, ty, tw, 32), { rng: makeRng(5 + text.length), fill: '#f4e3b8', stroke: INK, lw: 2.5, amp: 1.2 });
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, tx + 14, ty + 17);
  ctx.restore();
}
