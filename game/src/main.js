// Entry point: sets up the canvas, the game loop, input and sound. With ?shot=NAME it renders one fixed frame instead.
import { createGame, updateGame } from './game.js';
import { renderFrame } from './render.js';
import { bindInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shot.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;
const game = createGame();
const status = document.getElementById('status');

function fit() {
  const k = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${1280 * k}px`;
  canvas.style.height = `${720 * k}px`;
}
window.addEventListener('resize', fit);
fit();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const { t, flash } = applyShot(game, shot);
  renderFrame(ctx, game, t, { flash });
  window.__shotReady = true;
} else {
  const audio = createAudio();
  game.onEvent = (name) => {
    if (audio[name]) audio[name]();
    if (name === 'lit') audio.lampLit();
  };
  window.__game = game; // handy for play-testing from the console
  bindInput(canvas, game, audio);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateGame(game, dt);
    renderFrame(ctx, game, now / 1000);
    if (status && status.textContent !== game.dialogue.text) status.textContent = game.dialogue.text;
    canvas.style.cursor = game.mouse.inside ? 'none' : 'default';
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
