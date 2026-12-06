// Hand-drawn look helpers: wobbly ink outlines, painted fills, pencil hatching, rounded shapes.
// Every function takes a seeded rng so the same seed gives the same drawing.
export const INK = '#1a1410';

/** Subdivide a polyline and nudge each new point sideways so lines look drawn by hand. */
export function wobble(pts, rng, amp = 1.6, step = 22) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const d = Math.hypot(x1 - x0, y1 - y0) || 1;
    const n = Math.max(1, Math.round(d / step));
    const nx = -(y1 - y0) / d;
    const ny = (x1 - x0) / d;
    for (let k = 0; k < n; k++) {
      const u = k / n;
      const o = (rng() - 0.5) * 2 * amp;
      out.push([x0 + (x1 - x0) * u + nx * o, y0 + (y1 - y0) * u + ny * o]);
    }
  }
  const last = pts[pts.length - 1];
  out.push([last[0] + (rng() - 0.5) * amp, last[1] + (rng() - 0.5) * amp]);
  return out;
}

function trace(ctx, p, close) {
  ctx.beginPath();
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) {
    ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  }
  ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
  if (close) ctx.closePath();
}

/** Paint a filled shape with a double, slightly offset ink outline. */
export function inkShape(ctx, pts, o) {
  const { rng, fill = null, stroke = INK, lw = 3, amp = 1.6, close = true, passes = 2, step = 22 } = o;
  const src = close ? [...pts, pts[0]] : pts;
  if (fill) {
    trace(ctx, wobble(src, rng, amp, step), close);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (!stroke || lw <= 0) return;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = stroke;
  for (let p = 0; p < passes; p++) {
    trace(ctx, wobble(src, rng, amp * (p ? 1.5 : 1), step), close);
    ctx.lineWidth = p ? lw * 0.45 : lw;
    ctx.globalAlpha = p ? 0.55 : 1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export function ellipsePts(cx, cy, rx, ry, n = 16, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx * Math.cos(rot) - Math.sin(a) * ry * Math.sin(rot), cy + Math.cos(a) * rx * Math.sin(rot) + Math.sin(a) * ry * Math.cos(rot)]);
  }
  return pts;
}

/** Rectangle with a half-round top (windows, doors). */
export function archPts(x, y, w, h, n = 10) {
  const r = w / 2;
  const pts = [[x, y + h], [x, y + r]];
  for (let i = 1; i < n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    pts.push([x + r + Math.cos(a) * r, y + r + Math.sin(a) * r]);
  }
  pts.push([x + w, y + r], [x + w, y + h]);
  return pts;
}

export function inkLine(ctx, a, b, o) {
  inkShape(ctx, [a, b], { ...o, fill: null, close: false });
}

export function inkEllipse(ctx, cx, cy, rx, ry, o) {
  inkShape(ctx, ellipsePts(cx, cy, rx, ry, o.n ?? 14, o.rot ?? 0), o);
}

export function vGrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

export function hGrad(ctx, x0, x1, stops) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

export function radial(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

/** Diagonal pencil hatching inside a rectangle, for shade. */
export function hatch(ctx, x, y, w, h, rng, color = 'rgba(10,8,6,0.35)', gap = 7, lw = 1.2) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  for (let i = -h; i < w; i += gap) {
    const j = rng() * 2;
    ctx.beginPath();
    ctx.moveTo(x + i + j, y + h);
    ctx.lineTo(x + i + h * 0.7 + j, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Paper grain + fibres + vignette overlay, built once at the given size. */
export function makePaperOverlay(w, h, rng) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rng() < 0.5 ? 'rgba(255,240,210,0.07)' : 'rgba(0,0,0,0.09)';
    g.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
  }
  g.lineWidth = 0.7;
  for (let i = 0; i < 260; i++) {
    const x = rng() * w;
    const y = rng() * h;
    g.strokeStyle = rng() < 0.5 ? 'rgba(255,235,200,0.08)' : 'rgba(0,0,0,0.08)';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + rng() * 14 - 7, y + rng() * 14 - 7, x + rng() * 24 - 12, y + rng() * 24 - 12);
    g.stroke();
  }
  g.fillStyle = radial(g, w / 2, h / 2, h * 0.35, h * 1.0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(8,6,10,0.5)']]);
  g.fillRect(0, 0, w, h);
  return c;
}
