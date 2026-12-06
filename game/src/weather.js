// Storm outside: the sea and sky seen through the window, rain, and a deterministic lightning schedule.
import { INK, archPts, vGrad } from './ink.js';
import { makeRng } from './prng.js';
import { WINDOW } from './scene.js';

/** Flash strength 0..1 at time t (seconds). Strikes come every ~9 s with a quick double flicker. */
export function lightning(t) {
  let f = 0;
  for (let k = Math.floor(t / 9.3) - 1; k <= Math.floor(t / 9.3) + 1; k++) {
    const dt = t - (4.2 + k * 9.3 + 1.7 * Math.sin(k * 12.9));
    if (dt < 0 || dt > 1.4) continue;
    f = Math.max(f, Math.exp(-dt * 9), dt > 0.2 ? 0.65 * Math.exp(-(dt - 0.2) * 8) : 0);
  }
  return f;
}

/** Seconds of the next strike after t, for the thunder sound. */
export function nextStrike(t) {
  for (let k = Math.max(0, Math.floor(t / 9.3) - 1); ; k++) {
    const at = 4.2 + k * 9.3 + 1.7 * Math.sin(k * 12.9);
    if (at > t) return at;
  }
}

export function drawWindowView(ctx, t, flash) {
  const { x, y, w, h } = WINDOW;
  ctx.save();
  ctx.beginPath();
  archPts(x, y, w, h).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.clip();
  const k = flash;
  const mix = (a, b) => Math.round(a + (b - a) * k);
  ctx.fillStyle = vGrad(ctx, y, y + h, [[0, `rgb(${mix(18, 190)},${mix(26, 205)},${mix(40, 225)})`], [0.6, `rgb(${mix(40, 170)},${mix(58, 190)},${mix(72, 205)})`], [1, `rgb(${mix(22, 120)},${mix(46, 150)},${mix(58, 170)})`]]);
  ctx.fillRect(x, y, w, h);
  // clouds
  const rng = makeRng(31);
  for (let i = 0; i < 9; i++) {
    const cx = x + ((rng() * w * 1.6 + t * (6 + i * 1.5)) % (w * 1.6)) - w * 0.3;
    ctx.fillStyle = `rgba(${14 + k * 120},${22 + k * 120},${34 + k * 120},0.8)`;
    ctx.beginPath();
    ctx.ellipse(cx, y + 20 + rng() * 80, 60 + rng() * 40, 18 + rng() * 14, 0, 0, 7);
    ctx.fill();
  }
  // far horizon line and swells
  const hy = y + 128;
  ctx.fillStyle = vGrad(ctx, hy, y + h, [[0, `rgb(${mix(18, 110)},${mix(44, 150)},${mix(58, 165)})`], [1, `rgb(${mix(8, 60)},${mix(24, 90)},${mix(36, 110)})`]]);
  ctx.fillRect(x, hy, w, h - 128);
  ctx.strokeStyle = 'rgba(235,245,250,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let row = 0; row < 7; row++) {
    const yy = hy + 10 + row * 15 + row * row * 0.6;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 10) {
      const wy = yy + Math.sin(px * 0.09 + t * (1.4 + row * 0.2) + row * 2) * (2 + row * 0.7);
      px ? ctx.lineTo(x + px, wy) : ctx.moveTo(x, wy);
    }
    ctx.globalAlpha = 0.22 + row * 0.07;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // rain streaks across the glass
  ctx.strokeStyle = 'rgba(200,225,240,0.45)';
  ctx.lineWidth = 1.4;
  const rr = makeRng(77);
  for (let i = 0; i < 46; i++) {
    const px = x + rr() * w;
    const py = y + ((rr() * h + t * (280 + rr() * 140)) % h);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 5, py + 15);
    ctx.stroke();
  }
  ctx.restore();
  // inked glass edge
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.restore();
}

/** Full-room cold flash when lightning strikes. */
export function drawFlash(ctx, flash, h) {
  if (flash < 0.02) return;
  ctx.save();
  ctx.fillStyle = `rgba(190,215,255,${flash * 0.2})`;
  ctx.fillRect(0, 0, 1280, h);
  ctx.restore();
}
