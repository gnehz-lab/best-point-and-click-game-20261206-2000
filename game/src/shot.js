// Screenshot mode (?shot=cover|opening|hover|ending): puts the game in a fixed, reproducible moment.
// tools/shoot.mjs loads these URLs in headless Chrome and saves the canvas as-is: nothing is edited.
import { interact, catMood, finishClimb, endingLine, OPENING } from './state.js';
import { HOTSPOTS } from './hotspots.js';
import { updateCat } from './cat.js';
import { say, sayThen, showAll } from './dialogue.js';
import { walkTo } from './keeper.js';

/** Configure game `g` for the named shot and return { t, flash } for renderFrame. */
export function applyShot(g, name) {
  const s = g.state;
  const spot = (id) => HOTSPOTS.find((h) => h.id === id);
  const settleCat = () => {
    for (let i = 0; i < 400; i++) updateCat(g.cat, catMood(s), g.keeper, 0.02);
  };
  if (name === 'cover') {
    interact(s, 'drawer');
    interact(s, 'shelf');
    Object.assign(g.keeper, { x: 930, y: 500, face: 1 });
    settleCat();
    say(g.dialogue, 'Keeper', 'Matches and lamp oil, both safe in my pockets. Now up the stair door to the lamp.');
    g.mouse = { x: 1096, y: 270, inside: true };
    showAll(g.dialogue);
    return { t: 2.6, flash: 0 };
  }
  if (name === 'hover') {
    const r = interact(s, 'drawer');
    sayThen(g.dialogue, r, r.after);
    g.dialogue.shown = 999;
    Object.assign(g.keeper, { x: 560, y: 506, face: 1 });
    walkTo(g.keeper, spot('shelf').stand[0], spot('shelf').stand[1]);
    g.keeper.phase = 1.2;
    settleCat();
    g.mouse = { x: 850, y: 250, inside: true };
    return { t: 4.24, flash: undefined };
  }
  if (name === 'ending') {
    interact(s, 'drawer');
    interact(s, 'door');
    interact(s, 'shelf');
    interact(s, 'door');
    interact(s, 'door');
    finishClimb(s);
    say(g.dialogue, 'Keeper', endingLine(s));
    g.dialogue.shown = 999;
    g.endT = 5;
    g.mouse = { x: 640, y: 450, inside: false };
    return { t: 3.4, flash: 0 };
  }
  // opening: the first thing a player sees
  say(g.dialogue, 'Keeper', OPENING);
  g.dialogue.shown = 999;
  g.mouse = { x: 640, y: 505, inside: true };
  return { t: 1.2, flash: 0 };
}
