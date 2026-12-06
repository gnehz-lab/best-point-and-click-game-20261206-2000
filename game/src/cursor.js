// A hand-drawn cursor that says what answers back: a boot-print arrow on the floor, a pointing hand on
// a hotspot, and the carried item next to it when one is selected. The native cursor is hidden over the canvas.
import { INK, inkShape, rectPts } from './ink.js';
import { makeRng } from './prng.js';
import { drawItemIcon } from './inventory.js';

/** kind: 'walk' | 'hotspot' | 'slot'. `label` is a short verb phrase shown beside hotspot cursors. */
export function drawCursor(ctx, x, y, kind, label, selected, t) {
  const rng = makeRng(7);
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'walk') {
    inkShape(ctx, [[0, 0], [4, 22], [10, 16], [18, 24], [22, 20], [14, 12], [20, 8]], { rng, fill: '#f2e7c4', lw: 2.4, amp: 0.4 });
  } else {
    const wig = Math.sin(t * 8) * 1.5;
    ctx.translate(0, wig);
    inkShape(ctx, [[0, 0], [5, 0], [5, 14], [9, 11], [12, 12], [13, 20], [11, 30], [-5, 30], [-9, 20], [-9, 13], [-5, 10], [-5, 6], [0, 6]], { rng, fill: '#ffe08a', lw: 2.6, amp: 0.4 });
  }
  if (selected) {
    ctx.globalAlpha = 0.95;
    drawItemIcon(ctx, selected, 34, 34, 0.5, rng);
    ctx.globalAlpha = 1;
  }
  if (label && kind === 'hotspot') {
    ctx.font = 'italic 700 20px Georgia, serif';
    const w = ctx.measureText(label).width + 20;
    const lx = x + 120 + w > 1280 ? -w - 20 : 24;
    inkShape(ctx, rectPts(lx, 36, w, 28), { rng, fill: '#fff1c4', lw: 2.2, amp: 0.8 });
    ctx.fillStyle = INK;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + 10, 51);
  }
  ctx.restore();
}
