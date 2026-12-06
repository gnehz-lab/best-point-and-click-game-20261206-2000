// The cottage room, painted once into an offscreen canvas (cached per drawer/shelf state).
// The window is cut out so weather.js can paint the stormy sea behind it every frame.
import { INK, inkShape, inkLine, inkEllipse, rectPts, archPts, ellipsePts, vGrad, hGrad, radial, hatch } from './ink.js';
import { makeRng } from './prng.js';
import { SCENE_H } from './hotspots.js';

export const WINDOW = { x: 470, y: 70, w: 250, h: 232 };
export const CANDLE = { x: 596, y: 340 };
export const FLOOR_TOP = 432;
const W = 1280;

const cache = new Map();

/** Cached painted backdrop for the given drawer/shelf state. */
export function getBackdrop(drawerOpen, shelfTaken) {
  const key = `${drawerOpen ? 1 : 0}${shelfTaken ? 1 : 0}`;
  if (!cache.has(key)) cache.set(key, paintRoom(drawerOpen, shelfTaken));
  return cache.get(key);
}

function paintRoom(drawerOpen, shelfTaken) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = SCENE_H;
  const g = c.getContext('2d');
  const rng = makeRng(20261207);
  paintWall(g, rng);
  cutWindow(g, rng);
  paintFloor(g, rng);
  paintBeams(g, rng);
  paintChart(g, rng);
  paintClock(g, rng);
  paintDresser(g, rng, drawerOpen);
  paintShelf(g, rng, shelfTaken);
  paintDoor(g, rng);
  paintTable(g, rng);
  paintRug(g, rng);
  return c;
}

function paintWall(g, rng) {
  g.fillStyle = vGrad(g, 0, FLOOR_TOP, [[0, '#17313f'], [0.55, '#25485a'], [1, '#2f5a68']]);
  g.fillRect(0, 0, W, FLOOR_TOP);
  // stone/plaster blotches painted in washes
  for (let i = 0; i < 70; i++) {
    const x = rng() * W;
    const y = rng() * FLOOR_TOP;
    g.fillStyle = rng() < 0.5 ? 'rgba(180,215,220,0.045)' : 'rgba(5,15,25,0.10)';
    g.beginPath();
    g.ellipse(x, y, 30 + rng() * 80, 18 + rng() * 40, rng() * 3, 0, 7);
    g.fill();
  }
  // vertical wainscot boards on the lower wall
  g.fillStyle = vGrad(g, 380, FLOOR_TOP, [[0, '#3b3a35'], [1, '#2c2a28']]);
  g.fillRect(0, 384, W, FLOOR_TOP - 384);
  g.strokeStyle = 'rgba(10,8,6,0.55)';
  g.lineWidth = 2;
  for (let x = 20; x < W; x += 58 + rng() * 6) {
    g.beginPath();
    g.moveTo(x, 384);
    g.lineTo(x + rng() * 2 - 1, FLOOR_TOP);
    g.stroke();
  }
  inkLine(g, [0, 384], [W, 384], { rng, lw: 4, amp: 1.5 });
  hatch(g, 0, 40, 60, 340, rng, 'rgba(5,10,20,0.35)', 8);
  hatch(g, W - 70, 40, 70, 340, rng, 'rgba(5,10,20,0.35)', 8);
}

function cutWindow(g, rng) {
  const { x, y, w, h } = WINDOW;
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  const pts = archPts(x, y, w, h);
  g.moveTo(pts[0][0], pts[0][1]);
  pts.forEach((p) => g.lineTo(p[0], p[1]));
  g.closePath();
  g.fill();
  g.restore();
  // stone frame and cross bars
  inkShape(g, archPts(x - 12, y - 12, w + 24, h + 24), { rng, fill: null, stroke: '#6c6a5f', lw: 14, amp: 2 });
  inkShape(g, archPts(x, y, w, h), { rng, fill: null, lw: 5, amp: 1.6 });
  inkLine(g, [x + w / 2, y], [x + w / 2, y + h], { rng, lw: 7, amp: 1.2 });
  inkLine(g, [x, y + 118], [x + w, y + 118], { rng, lw: 7, amp: 1.2 });
  inkShape(g, rectPts(x - 26, y + h + 10, w + 52, 20), { rng, fill: vGrad(g, y + h, y + h + 30, [[0, '#8a8574'], [1, '#5e5a4e']]), lw: 3.5, amp: 1.5 });
}

function paintFloor(g, rng) {
  g.fillStyle = vGrad(g, FLOOR_TOP, SCENE_H, [[0, '#4a3322'], [1, '#2b1d14']]);
  g.fillRect(0, FLOOR_TOP, W, SCENE_H - FLOOR_TOP);
  const rows = [FLOOR_TOP, 456, 484, 518, SCENE_H];
  for (let r = 0; r < rows.length - 1; r++) {
    const y0 = rows[r];
    const y1 = rows[r + 1];
    let x = -((r * 97) % 140);
    while (x < W) {
      const bw = 140 + rng() * 120;
      g.fillStyle = `rgba(${rng() < 0.5 ? '255,200,140' : '0,0,0'},${0.04 + rng() * 0.06})`;
      g.fillRect(x, y0, bw, y1 - y0);
      g.strokeStyle = 'rgba(10,6,4,0.6)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x + (rng() - 0.5) * 3, y1);
      g.stroke();
      x += bw;
    }
    inkLine(g, [0, y0], [W, y0], { rng, lw: r === 0 ? 4 : 2.4, amp: 1.2, passes: 1 });
  }
  hatch(g, 0, FLOOR_TOP, W, 40, rng, 'rgba(0,0,0,0.25)', 6);
}

function paintBeams(g, rng) {
  g.fillStyle = vGrad(g, 0, 60, [[0, '#120d0a'], [1, '#2a1c13']]);
  g.fillRect(0, 0, W, 54);
  inkLine(g, [0, 54], [W, 54], { rng, lw: 5, amp: 1.6 });
  for (const bx of [250, 700, 1100]) {
    inkShape(g, rectPts(bx, 0, 46, 62), { rng, fill: '#31221a', lw: 3, amp: 1.2 });
  }
}

function paintChart(g, rng) {
  inkShape(g, rectPts(120, 96, 210, 124), { rng, fill: '#c9b787', lw: 4, amp: 1.5 });
  inkShape(g, rectPts(132, 108, 186, 100), { rng, fill: '#dccb9c', lw: 1.5, amp: 1 });
  g.strokeStyle = 'rgba(40,60,70,0.7)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(140, 190);
  g.bezierCurveTo(170, 130, 200, 200, 230, 150);
  g.bezierCurveTo(250, 120, 280, 160, 306, 130);
  g.stroke();
  inkShape(g, ellipsePts(214, 156, 8, 8, 10), { rng, fill: 'rgba(160,40,30,0.55)', lw: 1.6, amp: 1 });
  inkLine(g, [200, 156], [228, 156], { rng, lw: 1.6, passes: 1 });
  inkLine(g, [214, 142], [214, 170], { rng, lw: 1.6, passes: 1 });
  g.fillStyle = 'rgba(40,40,40,0.5)';
  for (let i = 0; i < 6; i++) g.fillRect(140 + i * 28, 196, 18, 2);
}

function paintClock(g, rng) {
  inkShape(g, ellipsePts(408, 150, 34, 34, 16), { rng, fill: '#d8c996', lw: 4, amp: 1.2 });
  inkLine(g, [408, 150], [408, 128], { rng, lw: 3, passes: 1 });
  inkLine(g, [408, 150], [424, 158], { rng, lw: 3, passes: 1 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    inkLine(g, [408 + Math.cos(a) * 26, 150 + Math.sin(a) * 26], [408 + Math.cos(a) * 30, 150 + Math.sin(a) * 30], { rng, lw: 1.8, passes: 1 });
  }
}

function paintDresser(g, rng, open) {
  const x = 70;
  const y = 262;
  const w = 310;
  inkShape(g, rectPts(x, y - 2, w, 24), { rng, fill: hGrad(g, x, x + w, [[0, '#7b5538'], [1, '#5b3d29']]), lw: 4, amp: 1.5 });
  inkShape(g, rectPts(x + 8, y + 20, w - 16, 176), { rng, fill: hGrad(g, x, x + w, [[0, '#6a4630'], [0.5, '#7a5237'], [1, '#573826']]), lw: 4, amp: 1.5 });
  const rows = [[y + 28, 54], [y + 88, 54], [y + 148, 44]];
  rows.forEach(([ry, rh], i) => {
    const dy = i === 0 && open ? 14 : 0;
    if (i === 0 && open) inkShape(g, rectPts(x + 24, ry, w - 48, 18), { rng, fill: '#120c08', lw: 2, amp: 1 });
    inkShape(g, rectPts(x + 24, ry + dy, w - 48, rh - 6), { rng, fill: i === 0 && open ? '#8a6040' : '#8a6444', lw: 3.2, amp: 1.2 });
    inkEllipse(g, x + w / 2, ry + dy + rh / 2 - 3, 7, 7, { rng, fill: '#d9b45a', lw: 2.4, amp: 0.6, n: 10 });
    hatch(g, x + 24, ry + dy, w - 48, rh - 6, rng, 'rgba(30,15,5,0.16)', 9, 1);
  });
  [x + 14, x + w - 24].forEach((fx) => inkShape(g, rectPts(fx, y + 196, 10, 14), { rng, fill: '#3d281b', lw: 2.5, amp: 0.8 }));
  // things on top: a mug, a rolled chart, a ledger
  inkShape(g, rectPts(x + 30, y - 30, 24, 30), { rng, fill: '#c66a3c', lw: 3, amp: 1 });
  inkShape(g, ellipsePts(x + 58, y - 16, 8, 9, 8), { rng, fill: null, lw: 3 });
  inkShape(g, rectPts(x + 200, y - 22, 60, 22), { rng, fill: '#a9423a', lw: 3, amp: 1.2 });
  inkShape(g, rectPts(x + 204, y - 18, 52, 5), { rng, fill: '#e8d9ab', lw: 1.5, amp: 0.8 });
  hatch(g, x + 8, y + 20, 40, 176, rng, 'rgba(0,0,0,0.25)', 6);
}

function paintShelf(g, rng, taken) {
  const x = 770;
  const w = 188;
  // two planks on iron brackets
  for (const sy of [204, 304]) {
    inkShape(g, rectPts(x, sy, w, 14), { rng, fill: hGrad(g, x, x + w, [[0, '#7a5a3c'], [1, '#5a402b']]), lw: 3.5, amp: 1.2 });
    [x + 18, x + w - 30].forEach((bx) => inkShape(g, [[bx, sy + 14], [bx + 12, sy + 14], [bx, sy + 36]], { rng, fill: '#2a2623', lw: 2.5, amp: 0.8 }));
  }
  // jars and rope on the top plank
  inkShape(g, rectPts(x + 14, 164, 30, 40), { rng, fill: 'rgba(180,210,200,0.35)', lw: 3, amp: 1 });
  inkShape(g, rectPts(x + 60, 176, 28, 28), { rng, fill: 'rgba(210,170,90,0.5)', lw: 3, amp: 1 });
  inkEllipse(g, x + 140, 190, 26, 14, { rng, fill: '#b99a63', lw: 3, n: 12 });
  inkEllipse(g, x + 140, 186, 14, 6, { rng, fill: '#4a3b27', lw: 2, n: 10 });
  // oil cans on the lower plank: tall brass can (the full one), two dull empties
  const can = (cx, fill, gleam) => {
    inkShape(g, rectPts(cx, 258, 42, 46), { rng, fill, lw: 3.2, amp: 1.2 });
    inkShape(g, [[cx + 28, 258], [cx + 52, 236], [cx + 56, 240], [cx + 36, 262]], { rng, fill, lw: 2.5, amp: 0.8 });
    inkShape(g, ellipsePts(cx + 14, 250, 10, 7, 10), { rng, fill: null, lw: 2.8 });
    inkLine(g, [cx + 4, 276], [cx + 38, 276], { rng, lw: 1.5, passes: 1 });
    if (gleam) {
      g.fillStyle = 'rgba(255,250,200,0.75)';
      g.fillRect(cx + 6, 262, 5, 30);
    }
  };
  can(x + 12, '#7d8a8a', false);
  can(x + 76, '#7c8089', false);
  if (!taken) {
    can(x + 134, '#d9a63c', true);
  }
}

function paintDoor(g, rng) {
  const x = 1024;
  const y = 136;
  const w = 146;
  const h = 300;
  inkShape(g, archPts(x - 14, y - 14, w + 28, h + 14), { rng, fill: '#58564e', lw: 4, amp: 2 });
  hatch(g, x - 14, y + 40, 14, h - 40, rng, 'rgba(0,0,0,0.25)', 6);
  inkShape(g, archPts(x, y, w, h), { rng, fill: hGrad(g, x, x + w, [[0, '#5d3b28'], [0.5, '#7a5035'], [1, '#4d301f']]), lw: 4.5, amp: 1.6 });
  g.save();
  g.beginPath();
  archPts(x, y, w, h).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  g.clip();
  g.strokeStyle = 'rgba(15,8,4,0.65)';
  g.lineWidth = 2.2;
  for (let px = x + 36; px < x + w; px += 36) {
    g.beginPath();
    g.moveTo(px + rng() * 2, y);
    g.lineTo(px + rng() * 2, y + h);
    g.stroke();
  }
  hatch(g, x, y, w, h, rng, 'rgba(0,0,0,0.12)', 9, 1);
  // iron straps
  for (const sy of [y + 90, y + 200]) inkShape(g, rectPts(x - 4, sy, w + 8, 16), { rng, fill: '#26262a', lw: 2.5, amp: 0.8 });
  g.restore();
  inkEllipse(g, x + w - 26, y + 172, 9, 9, { rng, fill: '#c9a23f', lw: 3, n: 10 });
  inkShape(g, rectPts(x + w - 31, y + 180, 10, 20), { rng, fill: '#c9a23f', lw: 2, amp: 0.6 });
  // painted sign above the door
  inkShape(g, rectPts(x - 8, 88, w + 16, 34), { rng, fill: '#c8b27a', lw: 3.5, amp: 1.4 });
  g.fillStyle = INK;
  g.font = 'italic 700 24px Georgia, "Palatino Linotype", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('LAMP  ↑', x + w / 2, 106);
  g.textAlign = 'left';
  // a stone step and the dark seam of light under the door
  inkShape(g, rectPts(x - 22, h + y - 4, w + 44, 14), { rng, fill: '#716d60', lw: 3, amp: 1.2 });
}

function paintTable(g, rng) {
  const x = 500;
  const y = 364;
  const w = 200;
  [x + 14, x + w - 28].forEach((lx) => inkShape(g, rectPts(lx, y + 14, 14, 68), { rng, fill: '#4a301f', lw: 3, amp: 1 }));
  inkShape(g, rectPts(x, y, w, 18), { rng, fill: hGrad(g, x, x + w, [[0, '#7a5638'], [1, '#5c3f2a']]), lw: 4, amp: 1.4 });
  // candle in a brass dish (the flame is drawn live in weather.js)
  inkShape(g, ellipsePts(CANDLE.x, y + 1, 22, 6, 10), { rng, fill: '#b38a3a', lw: 2.5, amp: 0.8 });
  inkShape(g, rectPts(CANDLE.x - 6, CANDLE.y, 12, 22), { rng, fill: '#eadfb9', lw: 2.5, amp: 0.8 });
  // a teapot
  inkShape(g, ellipsePts(660, y - 14, 20, 16, 12), { rng, fill: '#7d93a0', lw: 3, amp: 1 });
  inkShape(g, [[678, y - 18], [698, y - 30], [700, y - 25], [682, y - 8]], { rng, fill: '#7d93a0', lw: 2.5, amp: 0.8 });
  inkShape(g, rectPts(654, y - 32, 12, 6), { rng, fill: '#5d7480', lw: 2, amp: 0.6 });
}

function paintRug(g, rng) {
  inkShape(g, ellipsePts(660, 506, 140, 34, 22), { rng, fill: '#7a3b36', lw: 3.5, amp: 2, step: 30 });
  inkShape(g, ellipsePts(660, 506, 112, 25, 22), { rng, fill: '#a35a43', lw: 2, amp: 1.4, step: 30 });
  inkShape(g, ellipsePts(660, 506, 70, 14, 18), { rng, fill: '#6d3a3c', lw: 1.8, amp: 1, step: 30 });
}

/** A warm candle/ember glow, added each frame on top of the room (flickers with t). */
export function drawCandleGlow(ctx, t) {
  const f = 0.85 + 0.15 * Math.sin(t * 9.1) * Math.sin(t * 4.3 + 1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = radial(ctx, CANDLE.x, CANDLE.y - 4, 4, 230 * f, [[0, 'rgba(255,170,70,0.40)'], [0.5, 'rgba(255,120,40,0.12)'], [1, 'rgba(255,100,30,0)']]);
  ctx.fillRect(CANDLE.x - 260, CANDLE.y - 260, 520, 520);
  ctx.restore();
  // the flame itself
  ctx.save();
  ctx.fillStyle = '#ffd36a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(CANDLE.x + Math.sin(t * 7) * 1.2, CANDLE.y - 9, 4.5, 9 * f, 0, 0, 7);
  ctx.fill();
  ctx.restore();
}
