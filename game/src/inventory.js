// The two-slot inventory strip at the bottom right: little painted icons for the matches and the lamp oil.
import { INK, inkShape, inkLine, inkEllipse, rectPts, ellipsePts, vGrad } from './ink.js';
import { makeRng } from './prng.js';
import { ITEMS, ITEM_NAMES } from './state.js';

export const PANEL_Y = 560;
export const SLOTS = [
  { x: 930, y: 588, w: 150, h: 112 },
  { x: 1096, y: 588, w: 150, h: 112 },
];

export function slotAt(x, y) {
  return SLOTS.findIndex((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
}

export function drawInventory(ctx, state, t) {
  const rng = makeRng(88);
  ctx.save();
  ctx.fillStyle = '#e9d9ad';
  ctx.font = 'italic 700 17px Georgia, "Palatino Linotype", serif';
  ctx.fillText('POCKETS  —  keys 1 / 2', 932, 578);
  SLOTS.forEach((s, i) => {
    const id = ITEMS[i];
    const have = state.items[id];
    const sel = state.selected === id;
    const wob = makeRng(100 + i + Math.floor(t * 5));
    inkShape(ctx, rectPts(s.x, s.y, s.w, s.h), {
      rng: wob,
      fill: have ? vGrad(ctx, s.y, s.y + s.h, [[0, '#efe0b4'], [1, '#d6c28b']]) : 'rgba(30,24,20,0.55)',
      stroke: sel ? '#ffd66b' : have ? INK : 'rgba(233,217,173,0.45)',
      lw: sel ? 5 : 3,
      amp: 1.4,
    });
    ctx.fillStyle = have ? INK : 'rgba(233,217,173,0.5)';
    ctx.font = 'italic 700 16px Georgia, serif';
    ctx.fillText(String(i + 1), s.x + 8, s.y + 20);
    if (have) {
      const bob = sel ? Math.sin(t * 5) * 2 : 0;
      drawItemIcon(ctx, id, s.x + s.w / 2, s.y + s.h / 2 - 8 + bob, 1, rng);
      ctx.fillStyle = INK;
      ctx.font = 'italic 700 18px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEM_NAMES[id], s.x + s.w / 2, s.y + s.h - 9);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = 'rgba(233,217,173,0.45)';
      ctx.font = 'italic 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('empty', s.x + s.w / 2, s.y + s.h / 2 + 6);
      ctx.textAlign = 'left';
    }
  });
  ctx.restore();
}

/** A small painted icon centred on (cx, cy); scale 1 is about 70 px tall. */
export function drawItemIcon(ctx, id, cx, cy, scale, rng) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (id === 'matches') {
    // two loose matches and a matchbox
    inkLine(ctx, [-30, -26], [8, 14], { rng, lw: 6, stroke: '#c79a55', amp: 0.8 });
    inkEllipse(ctx, -32, -29, 6, 6, { rng, fill: '#d6392b', lw: 2.5, n: 8 });
    inkLine(ctx, [-12, -30], [20, 6], { rng, lw: 6, stroke: '#c79a55', amp: 0.8 });
    inkEllipse(ctx, -14, -33, 6, 6, { rng, fill: '#d6392b', lw: 2.5, n: 8 });
    inkShape(ctx, rectPts(-26, 2, 56, 34), { rng, fill: '#b53a2e', lw: 3.2, amp: 1 });
    inkShape(ctx, rectPts(-20, 8, 44, 22), { rng, fill: '#ecd9a1', lw: 2, amp: 0.8 });
    inkEllipse(ctx, 2, 19, 6, 6, { rng, fill: '#e08b2e', lw: 2, n: 8 });
    inkLine(ctx, [-26, 36], [30, 36], { rng, lw: 2, passes: 1 });
  } else {
    // squat brass oil can with spout, handle and a drop
    inkShape(ctx, rectPts(-26, -10, 46, 46), { rng, fill: vGrad(ctx, -10, 36, [[0, '#e8b94a'], [1, '#b8832a']]), lw: 3.4, amp: 1 });
    inkShape(ctx, [[12, -10], [38, -34], [43, -29], [22, -4]], { rng, fill: '#caa03d', lw: 3, amp: 0.8 });
    inkShape(ctx, ellipsePts(-3, -14, 10, 6, 10), { rng, fill: '#7a5a1c', lw: 2.6 });
    inkShape(ctx, [[-22, -10], [-34, -26], [-8, -30], [-4, -12]], { rng, fill: null, lw: 3.4, close: false, amp: 0.8 });
    ctx.fillStyle = 'rgba(255,250,210,0.8)';
    ctx.fillRect(-20, -2, 5, 28);
    inkLine(ctx, [-24, 14], [18, 14], { rng, lw: 1.6, passes: 1 });
    inkShape(ctx, [[43, -22], [47, -12], [43, -8], [39, -12]], { rng, fill: '#3b7ccc', lw: 2, amp: 0.5 });
  }
  ctx.restore();
}
