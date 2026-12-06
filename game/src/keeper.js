// The lighthouse keeper: a yellow-oilskin silhouette who walks to wherever you click on the floor.
import { INK, inkShape, inkLine, inkEllipse, rectPts } from './ink.js';
import { makeRng } from './prng.js';

export const FLOOR = { x0: 70, x1: 1210, y0: 452, y1: 548 };
export const KEEPER_START = [440, 500];
const SPEED = 330;

export function createKeeper() {
  return { x: KEEPER_START[0], y: KEEPER_START[1], tx: KEEPER_START[0], ty: KEEPER_START[1], face: 1, walking: false, phase: 0 };
}

export const clampToFloor = (x, y) => [Math.max(FLOOR.x0, Math.min(FLOOR.x1, x)), Math.max(FLOOR.y0, Math.min(FLOOR.y1, y))];

export function walkTo(k, x, y) {
  const [cx, cy] = clampToFloor(x, y);
  k.tx = cx;
  k.ty = cy;
  k.walking = Math.hypot(cx - k.x, cy - k.y) > 2;
  if (Math.abs(cx - k.x) > 3) k.face = cx > k.x ? 1 : -1;
}

export function stopKeeper(k) {
  k.tx = k.x;
  k.ty = k.y;
  k.walking = false;
}

/** Advance the walk; returns true on the frame the keeper arrives. */
export function updateKeeper(k, dt) {
  if (!k.walking) return false;
  const dx = k.tx - k.x;
  const dy = k.ty - k.y;
  const d = Math.hypot(dx, dy * 2.2); // depth moves feel slower than sideways
  const step = SPEED * dt;
  if (d <= step) {
    k.x = k.tx;
    k.y = k.ty;
    k.walking = false;
    return true;
  }
  k.x += dx * (step / d);
  k.y += dy * (step / d);
  k.phase += dt * 9.5;
  return false;
}

export const keeperScale = (y) => 0.86 + ((y - FLOOR.y0) / (FLOOR.y1 - FLOOR.y0)) * 0.2;

export function drawKeeper(ctx, k, t, carrying) {
  const s = keeperScale(k.y);
  const rng = makeRng(4242 + Math.floor(t * 8)); // lines "boil" gently, eight redraws a second
  const swing = k.walking ? Math.sin(k.phase) : 0;
  const bob = k.walking ? Math.abs(Math.sin(k.phase)) * -5 : Math.sin(t * 2) * 1.2;
  // soft floor shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(k.x, k.y + 2, 54 * s, 12 * s, 0, 0, 7);
  ctx.fill();
  ctx.translate(k.x, k.y);
  ctx.scale(s * k.face, s);
  ctx.translate(0, bob);
  const limb = (x0, y0, x1, y1, wd, col) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = wd + 6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = wd;
    ctx.stroke();
  };
  // far arm (behind), holding the unlit lantern
  const armBack = swing * -18;
  limb(-14, -142, -30 + armBack * 0.4, -96, 15, '#caa21c');
  // legs
  limb(-12, -76, -14 + swing * 24, -8, 17, '#27364a');
  limb(12, -76, 14 - swing * 24, -8, 17, '#27364a');
  inkShape(ctx, [[-30 + swing * 24, -2], [-4 + swing * 24, -2], [-6 + swing * 24, -14], [-26 + swing * 24, -14]], { rng, fill: '#16120f', lw: 2.5, amp: 0.7 });
  inkShape(ctx, [[2 - swing * 24, -2], [30 - swing * 24, -2], [28 - swing * 24, -14], [8 - swing * 24, -14]], { rng, fill: '#16120f', lw: 2.5, amp: 0.7 });
  // coat
  const coat = ctx.createLinearGradient(-44, 0, 44, 0);
  coat.addColorStop(0, '#d9ae22');
  coat.addColorStop(0.6, '#f0c43a');
  coat.addColorStop(1, '#b8901a');
  inkShape(ctx, [[-26, -154], [26, -154], [36, -118], [46, -62], [-46, -62], [-36, -118]], { rng, fill: coat, lw: 4, amp: 1.2 });
  inkLine(ctx, [0, -150], [0, -64], { rng, lw: 2.2, passes: 1 });
  inkLine(ctx, [-42, -88], [42, -88], { rng, lw: 3, passes: 1 });
  for (const by of [-132, -112, -94]) inkEllipse(ctx, 6, by, 3.2, 3.2, { rng, fill: '#4a3a0f', lw: 1.4, n: 7 });
  // near arm swings forward, hand with a little lantern
  const armFront = swing * 18;
  limb(18, -142, 30 + armFront * 0.4, -96, 15, '#e5b92b');
  inkEllipse(ctx, 30 + armFront * 0.4, -90, 8, 8, { rng, fill: '#e6b88e', lw: 2.5, n: 9 });
  if (carrying !== 'lantern') {
    inkShape(ctx, rectPts(24 + armFront * 0.4, -80, 16, 20), { rng, fill: 'rgba(120,130,130,0.55)', lw: 2.4, amp: 0.6 });
    inkLine(ctx, [24 + armFront * 0.4, -80], [40 + armFront * 0.4, -80], { rng, lw: 2, passes: 1 });
  }
  // head: beard, face, sou'wester hat
  inkShape(ctx, [[-18, -172], [18, -172], [20, -150], [0, -134], [-20, -150]], { rng, fill: '#c9cacb', lw: 3, amp: 1 });
  inkEllipse(ctx, 2, -176, 19, 19, { rng, fill: '#e3b48a', lw: 3, n: 12 });
  inkShape(ctx, [[-18, -172], [20, -172], [18, -156], [0, -148], [-17, -158]], { rng, fill: '#d7d8d8', lw: 2, amp: 0.8 });
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(9, -178, 2.4, 0, 7);
  ctx.fill();
  inkShape(ctx, [[18, -176], [25, -172], [19, -169]], { rng, fill: '#d6a07a', lw: 2, amp: 0.4 });
  inkShape(ctx, [[-23, -184], [-14, -204], [12, -206], [24, -186], [34, -182], [28, -176], [-30, -176]], { rng, fill: '#f0c43a', lw: 3.4, amp: 1 });
  inkShape(ctx, [[-28, -179], [-48, -168], [-34, -168]], { rng, fill: '#caa21c', lw: 2.4, amp: 0.6 });
  ctx.restore();
}
