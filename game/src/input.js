// Mouse and keyboard wiring: maps screen pixels to the 1280x720 game space and forwards to game.js.
import { clickAt, moveMouse, pressKey } from './game.js';

export function bindInput(canvas, game, audio) {
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 1280, ((e.clientY - r.top) / r.height) * 720];
  };
  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = toGame(e);
    moveMouse(game, x, y, true);
  });
  canvas.addEventListener('pointerleave', () => moveMouse(game, -1, -1, false));
  canvas.addEventListener('pointerdown', (e) => {
    audio.start();
    const [x, y] = toGame(e);
    moveMouse(game, x, y, true);
    clickAt(game, x, y, e.button === 2 ? 2 : 0);
    e.preventDefault();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    audio.start();
    if (e.key === 'm' || e.key === 'M') {
      audio.toggleMute();
      return;
    }
    if (pressKey(game, e.key, e.shiftKey)) e.preventDefault();
  });
}
