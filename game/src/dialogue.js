// The dialogue line at the bottom: typewriter reveal, a speaker tag, and queued follow-up lines (the cat's remarks).
import { INK, inkShape, rectPts } from './ink.js';
import { makeRng } from './prng.js';

const CPS = 75; // characters revealed per second

export function createDialogue(speaker, text) {
  return { speaker, text, shown: 0, queue: [] };
}

export function say(d, speaker, text) {
  d.speaker = speaker;
  d.text = text;
  d.shown = 0;
  d.queue = [];
}

/** Show a line now, then another one `delay` seconds after the first has finished typing. */
export function sayThen(d, first, second, delay = 1.6) {
  say(d, first.speaker, first.text);
  if (second) d.queue.push({ ...second, wait: delay });
}

export function updateDialogue(d, dt) {
  if (d.shown < d.text.length) {
    d.shown = Math.min(d.text.length, d.shown + CPS * dt);
    return;
  }
  const next = d.queue[0];
  if (!next) return;
  next.wait -= dt;
  if (next.wait <= 0) {
    d.queue.shift();
    const rest = d.queue;
    say(d, next.speaker, next.text);
    d.queue = rest;
  }
}

export const showAll = (d) => {
  d.shown = d.text.length;
};

function wrap(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** The painted panel behind dialogue and inventory, then the dialogue text itself. */
export function drawPanel(ctx, y0) {
  const rng = makeRng(61);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, y0 - 6, 1280, 10);
  const g = ctx.createLinearGradient(0, y0, 0, 720);
  g.addColorStop(0, '#2c2118');
  g.addColorStop(1, '#1a120d');
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, 1280, 720 - y0);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= 1280; x += 20) ctx.lineTo(x, y0 + (rng() - 0.5) * 3);
  ctx.stroke();
}

export function drawDialogue(ctx, d, box) {
  const { x, y, w, h } = box;
  const wob = makeRng(5 + d.text.length);
  inkShape(ctx, rectPts(x, y, w, h), { rng: wob, fill: '#f0e1b6', stroke: INK, lw: 4, amp: 1.6 });
  const cat = d.speaker === 'Cat';
  inkShape(ctx, rectPts(x + 16, y - 17, cat ? 66 : 96, 30), { rng: wob, fill: cat ? '#a9a6a0' : '#e5b92b', stroke: INK, lw: 3, amp: 1 });
  ctx.fillStyle = INK;
  ctx.font = 'italic 700 19px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(cat ? 'Cat' : 'Keeper', x + 28, y - 1);
  ctx.textBaseline = 'alphabetic';
  ctx.font = `italic ${cat ? 25 : 29}px Georgia, "Palatino Linotype", serif`;
  ctx.fillStyle = cat ? '#4a463f' : '#1d130c';
  const shown = d.text.slice(0, Math.floor(d.shown));
  const lines = wrap(ctx, d.text, w - 56);
  let used = 0;
  lines.forEach((ln, i) => {
    const part = shown.slice(used, used + ln.length + 1).slice(0, ln.length);
    used += ln.length + 1;
    ctx.fillText(part, x + 28, y + 52 + i * 36);
  });
}
