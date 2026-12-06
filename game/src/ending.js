// The ending screen: the tower seen from the sea, the lamp lit, its beam sweeping across the dark water.
import { INK, inkShape, inkLine, inkEllipse, rectPts, ellipsePts, vGrad, radial } from './ink.js';
import { makeRng } from './prng.js';

const LAMP = { x: 430, y: 178 };
const HORIZON = 372;

let still = null; // sky, rock and tower painted once

function paintStill() {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 560;
  const g = c.getContext('2d');
  const rng = makeRng(777);
  g.fillStyle = vGrad(g, 0, HORIZON, [[0, '#0b1522'], [0.55, '#233b52'], [0.85, '#6b6d78'], [1, '#e9a36b']]);
  g.fillRect(0, 0, 1280, HORIZON);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(255,250,225,${0.2 + rng() * 0.6})`;
    g.fillRect(rng() * 1280, rng() * 190, 1 + rng() * 2, 1 + rng() * 2);
  }
  // torn clouds
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(${20 + rng() * 20},${30 + rng() * 20},${48 + rng() * 20},0.75)`;
    g.beginPath();
    g.ellipse(rng() * 1280, 40 + rng() * 240, 90 + rng() * 120, 14 + rng() * 22, 0, 0, 7);
    g.fill();
  }
  // far sea
  g.fillStyle = vGrad(g, HORIZON, 560, [[0, '#2b4a5c'], [1, '#0a1824']]);
  g.fillRect(0, HORIZON, 1280, 560 - HORIZON);
  // rock
  inkShape(g, [[190, 560], [250, 470], [330, 440], [520, 442], [620, 480], [690, 560]], { rng, fill: vGrad(g, 440, 560, [[0, '#4a4743'], [1, '#26231f']]), lw: 4, amp: 3, step: 30 });
  // tower: tapered, red and white bands
  const top = 214;
  const bottom = 450;
  const half = (y) => 36 + ((y - top) / (bottom - top)) * 30;
  const bands = 6;
  for (let i = 0; i < bands; i++) {
    const y0 = top + ((bottom - top) / bands) * i;
    const y1 = top + ((bottom - top) / bands) * (i + 1);
    inkShape(g, [[LAMP.x - half(y0), y0], [LAMP.x + half(y0), y0], [LAMP.x + half(y1), y1], [LAMP.x - half(y1), y1]], { rng, fill: i % 2 ? '#e8e0cf' : '#b8392f', lw: 3.2, amp: 1.2 });
  }
  inkShape(g, rectPts(LAMP.x - 8, 330, 16, 26), { rng, fill: '#15202c', lw: 2.5, amp: 0.8 });
  // gallery and lantern room
  inkShape(g, rectPts(LAMP.x - 56, 206, 112, 10), { rng, fill: '#2d2a28', lw: 3.2, amp: 1 });
  for (let i = -4; i <= 4; i++) inkLine(g, [LAMP.x + i * 13, 206], [LAMP.x + i * 13, 190], { rng, lw: 2, passes: 1 });
  inkShape(g, rectPts(LAMP.x - 34, 142, 68, 64), { rng, fill: '#3d3a33', lw: 3.5, amp: 1.2 });
  inkShape(g, [[LAMP.x - 42, 144], [LAMP.x, 108], [LAMP.x + 42, 144]], { rng, fill: '#b8392f', lw: 3.5, amp: 1 });
  inkEllipse(g, LAMP.x, 102, 5, 5, { rng, fill: '#2d2a28', lw: 2, n: 8 });
  return c;
}

export function drawEnding(ctx, t, keeperHere = true) {
  still = still || paintStill();
  ctx.drawImage(still, 0, 0);
  // the lit lens, warm and flaring
  ctx.save();
  ctx.fillStyle = '#ffe9a0';
  ctx.fillRect(LAMP.x - 28, 150, 56, 50);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(LAMP.x - 28, 150, 56, 50);
  ctx.beginPath();
  ctx.moveTo(LAMP.x, 150);
  ctx.lineTo(LAMP.x, 200);
  ctx.stroke();
  // beams: two opposite wedges rotating slowly (seen edge-on, they sweep left and right across the sea)
  const sweep = Math.sin(t * 0.7);
  ctx.globalCompositeOperation = 'lighter';
  for (const dir of [1, -1]) {
    const reach = 920;
    const ang = dir > 0 ? 0.1 + sweep * 0.18 : Math.PI - 0.1 - sweep * 0.18;
    const sp = 0.055 + Math.abs(sweep) * 0.02;
    const grad = ctx.createLinearGradient(LAMP.x, LAMP.y, LAMP.x + Math.cos(ang) * reach, LAMP.y + Math.sin(ang) * reach);
    grad.addColorStop(0, 'rgba(255,240,170,0.85)');
    grad.addColorStop(0.5, 'rgba(255,230,150,0.28)');
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(LAMP.x, LAMP.y);
    ctx.lineTo(LAMP.x + Math.cos(ang - sp) * reach, LAMP.y + Math.sin(ang - sp) * reach);
    ctx.lineTo(LAMP.x + Math.cos(ang + sp) * reach, LAMP.y + Math.sin(ang + sp) * reach);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = radial(ctx, LAMP.x, LAMP.y, 6, 130, [[0, 'rgba(255,240,170,0.9)'], [1, 'rgba(255,200,90,0)']]);
  ctx.fillRect(LAMP.x - 140, LAMP.y - 140, 280, 280);
  // glints where the beam touches the waves
  const rng = makeRng(31);
  const hitX = LAMP.x + 330 + sweep * 190;
  for (let i = 0; i < 40; i++) {
    const gx = hitX + (rng() - 0.5) * 260;
    const gy = HORIZON + 12 + rng() * 150;
    const near = 1 - Math.min(1, Math.abs(gx - hitX) / 130);
    ctx.fillStyle = `rgba(255,240,180,${near * (0.3 + 0.3 * Math.sin(t * 6 + i))})`;
    ctx.fillRect(gx, gy, 8 + rng() * 22, 2);
  }
  ctx.restore();
  // waves in front
  ctx.strokeStyle = 'rgba(210,230,240,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 8; row++) {
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 14) {
      const y = HORIZON + 16 + row * 22 + Math.sin(x * 0.02 + t * (0.8 + row * 0.15) + row) * (3 + row);
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  // the keeper and the cat on the gallery, tiny silhouettes
  if (keeperHere) {
    ctx.fillStyle = '#1a1410';
    ctx.beginPath();
    ctx.ellipse(LAMP.x + 46, 196, 6, 10, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#e5b92b';
    ctx.fillRect(LAMP.x + 41, 200, 10, 6);
    ctx.fillStyle = '#1a1410';
    ctx.beginPath();
    ctx.ellipse(LAMP.x - 46, 200, 8, 5, 0, 0, 7);
    ctx.fill();
  }
  // title in chalky hand-lettering
  ctx.save();
  ctx.font = 'italic 700 64px Georgia, "Palatino Linotype", serif';
  ctx.textAlign = 'right';
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#ffe9a0';
  ctx.strokeText('The light burns again', 1240, 96);
  ctx.fillText('The light burns again', 1240, 96);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillStyle = '#e9d9ad';
  ctx.strokeText('Dawn is coming over the water.', 1240, 140);
  ctx.fillText('Dawn is coming over the water.', 1240, 140);
  ctx.restore();
}
