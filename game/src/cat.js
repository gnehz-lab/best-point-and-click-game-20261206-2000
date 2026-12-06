// The lighthouse cat: an NPC whose pose follows what you have done (see catMood in state.js).
import { INK, inkShape, inkLine, inkEllipse } from './ink.js';
import { makeRng } from './prng.js';

export const CAT_HOME = [716, 520];

export function createCat() {
  return { x: CAT_HOME[0], y: CAT_HOME[1], face: -1 };
}

/** Walk the cat toward where it wants to be: home when asleep/alert, beside the keeper when following. */
export function updateCat(cat, mood, keeper, dt) {
  const goal = mood === 'follow' ? [keeper.x - keeper.face * 78, Math.min(548, keeper.y + 14)] : CAT_HOME;
  const dx = goal[0] - cat.x;
  const dy = goal[1] - cat.y;
  const d = Math.hypot(dx, dy);
  if (d > 4) {
    const step = Math.min(d, 230 * dt);
    cat.x += (dx / d) * step;
    cat.y += (dy / d) * step;
    if (Math.abs(dx) > 6) cat.face = dx > 0 ? 1 : -1;
  }
  cat.moving = d > 10;
  if (mood === 'alert' || mood === 'follow') {
    if (!cat.moving) cat.face = keeper.x > cat.x ? 1 : -1;
  }
}

export function drawCat(ctx, cat, mood, t) {
  const rng = makeRng(909 + Math.floor(t * 6));
  const asleep = mood === 'asleep';
  ctx.save();
  ctx.translate(cat.x, cat.y);
  ctx.scale(cat.face, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 38, 9, 0, 0, 7);
  ctx.fill();
  const fur = '#8d8a84';
  const dark = '#4d4a47';
  if (asleep) {
    // curled loaf, tail wrapped round, slow breathing
    const br = Math.sin(t * 1.6) * 1.5;
    inkEllipse(ctx, 0, -18 - br * 0.5, 38, 20 + br, { rng, fill: fur, lw: 3, n: 14 });
    inkEllipse(ctx, 24, -20, 17, 15, { rng, fill: '#9b9892', lw: 3, n: 12 });
    inkShape(ctx, [[14, -32], [18, -48], [26, -33]], { rng, fill: fur, lw: 2.5, amp: 0.6 });
    inkShape(ctx, [[28, -33], [36, -46], [38, -29]], { rng, fill: fur, lw: 2.5, amp: 0.6 });
    inkLine(ctx, [20, -22], [27, -21], { rng, lw: 2, passes: 1 });
    inkLine(ctx, [30, -22], [36, -23], { rng, lw: 2, passes: 1 });
    inkShape(ctx, [[-36, -12], [-14, 0], [20, -4], [30, -10]], { rng, fill: null, stroke: dark, lw: 7, close: false, amp: 1 });
    ctx.fillStyle = dark;
    for (const sx of [-18, -4, 10]) ctx.fillRect(sx, -37, 3, 11);
    ctx.fillStyle = 'rgba(235,235,225,0.85)';
    ctx.font = 'italic 700 20px Georgia, serif';
    ctx.scale(cat.face, 1);
    ctx.fillText('z', 34 * cat.face + (cat.face < 0 ? -10 : 0), -50 - ((t * 10) % 14));
  } else {
    // sitting upright, tail flicking, eyes on the keeper
    const flick = Math.sin(t * (mood === 'follow' ? 6 : 3)) * 12;
    inkShape(ctx, [[-26, -6], [-46, -14 + flick * 0.3], [-52, -34 + flick]], { rng, fill: null, stroke: dark, lw: 8, close: false, amp: 1 });
    inkShape(ctx, [[-24, -4], [-20, -48], [0, -64], [20, -48], [26, -4]], { rng, fill: fur, lw: 3, amp: 1.2 });
    ctx.fillStyle = dark;
    for (const sx of [-12, -2, 8]) ctx.fillRect(sx, -46, 3, 12);
    inkEllipse(ctx, 6, -72, 17, 15, { rng, fill: '#9b9892', lw: 3, n: 12 });
    inkShape(ctx, [[-8, -82], [-6, -100], [4, -86]], { rng, fill: fur, lw: 2.5, amp: 0.6 });
    inkShape(ctx, [[10, -86], [22, -100], [22, -80]], { rng, fill: fur, lw: 2.5, amp: 0.6 });
    ctx.fillStyle = '#d7e56a';
    ctx.beginPath();
    ctx.ellipse(0, -74, 3.4, 4.2, 0, 0, 7);
    ctx.ellipse(13, -74, 3.4, 4.2, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(-0.8, -77, 1.8, 7);
    ctx.fillRect(12.2, -77, 1.8, 7);
    inkLine(ctx, [-6, -66], [-24, -68], { rng, lw: 1.2, passes: 1 });
    inkLine(ctx, [20, -66], [38, -68], { rng, lw: 1.2, passes: 1 });
    inkEllipse(ctx, 14, -4, 12, 6, { rng, fill: fur, lw: 2.6, n: 8 });
  }
  ctx.restore();
}
