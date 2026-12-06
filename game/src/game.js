// Game orchestration: turns clicks and keys into walking and interaction, and advances the world each frame.
// Rules live in state.js; this file wires them to the keeper, the cat, the dialogue and sound events.
import { createState, interact, selectItem, cancel, catMood, finishClimb, endingLine, OPENING, ITEMS, ITEM_NAMES } from './state.js';
import { HOTSPOTS, hotspotAt, hotspotById, SCENE_H } from './hotspots.js';
import { createKeeper, walkTo, stopKeeper, updateKeeper } from './keeper.js';
import { createCat, updateCat } from './cat.js';
import { createDialogue, say, sayThen, updateDialogue, showAll } from './dialogue.js';
import { slotAt } from './inventory.js';
import { nextStrike } from './weather.js';

const CLIMB_SECONDS = 2.8;

export function createGame() {
  return {
    state: createState(),
    keeper: createKeeper(),
    cat: createCat(),
    dialogue: createDialogue('Keeper', OPENING),
    pending: null, // hotspot id the keeper is walking to
    focus: -1, // keyboard-focused hotspot index (Tab)
    mouse: { x: -1, y: -1, inside: false },
    climbT: 0,
    endT: 0,
    clock: 0,
    strikeAt: nextStrike(0),
    thunderIn: -1,
    stepMark: 0,
    onEvent: () => {},
  };
}

export function restart(g) {
  const keep = { onEvent: g.onEvent, mouse: g.mouse };
  Object.assign(g, createGame(), keep);
}

/** The hotspot the player is pointing at (mouse) or has focused (Tab), or null. */
export function activeHotspot(g) {
  if (g.state.phase !== 'play') return null;
  if (g.focus >= 0) return HOTSPOTS[g.focus];
  return g.mouse.inside && g.mouse.y < SCENE_H ? hotspotAt(g.mouse.x, g.mouse.y) : null;
}

export function moveMouse(g, x, y, inside) {
  if (g.mouse.inside && Math.hypot(x - g.mouse.x, y - g.mouse.y) > 4) g.focus = -1; // mouse takes over from Tab
  g.mouse = { x, y, inside };
}

function go(g, id) {
  const h = hotspotById(id);
  g.pending = id;
  g.focus = -1;
  walkTo(g.keeper, h.stand[0], h.stand[1]);
  if (!g.keeper.walking) arrive(g);
}

function arrive(g) {
  const id = g.pending;
  g.pending = null;
  if (!id) return;
  const h = hotspotById(id);
  g.keeper.face = h.rect[0] + h.rect[2] / 2 > g.keeper.x ? 1 : -1;
  const r = interact(g.state, id);
  if (r.event === 'ignored') return;
  sayThen(g.dialogue, r, r.after);
  if (r.event === 'climb') {
    g.climbT = 0;
    g.onEvent('select');
  } else g.onEvent(r.event === 'pickup' ? 'pickup' : 'deny');
}

function chooseSlot(g, slot) {
  const r = selectItem(g.state, slot);
  if (!r.ok) {
    say(g.dialogue, 'Keeper', `I am not carrying ${ITEMS[slot] === 'oil' ? 'any lamp oil' : 'any matches'} yet.`);
    g.onEvent('deny');
    return;
  }
  g.onEvent('select');
  say(g.dialogue, 'Keeper', r.selected ? `${ITEM_NAMES[r.selected]} in hand. Where shall I use them?` : 'Back in my pocket it goes.');
}

export function clickAt(g, x, y, button = 0) {
  const s = g.state;
  if (s.phase === 'ending') return g.endT > 1.5 ? (restart(g), true) : false;
  if (s.phase !== 'play') return false;
  if (button === 2) return escape(g);
  if (y >= SCENE_H) {
    const slot = slotAt(x, y);
    if (slot >= 0) chooseSlot(g, slot);
    return true;
  }
  const h = hotspotAt(x, y);
  if (h) go(g, h.id);
  else {
    g.pending = null;
    g.focus = -1;
    walkTo(g.keeper, x, y);
  }
  return true;
}

function escape(g) {
  if (g.state.selected) {
    cancel(g.state);
    say(g.dialogue, 'Keeper', 'Back in my pocket it goes.');
  } else if (g.pending || g.keeper.walking) {
    stopKeeper(g.keeper);
    g.pending = null;
  } else g.focus = -1;
  return true;
}

/** Keyboard: Tab cycles hotspots, Enter/Space uses one, 1/2 pick an item, Esc cancels, M mutes. Returns true if handled. */
export function pressKey(g, key, shift = false) {
  const s = g.state;
  if (s.phase === 'ending') {
    if ((key === 'Enter' || key === ' ') && g.endT > 1.5) restart(g);
    return key === 'Enter' || key === ' ';
  }
  if (s.phase !== 'play') return false;
  if (key === 'Tab') {
    const n = HOTSPOTS.length;
    g.focus = g.focus < 0 ? (shift ? n - 1 : 0) : (g.focus + (shift ? n - 1 : 1)) % n;
    g.onEvent('select');
    return true;
  }
  if (key === 'Enter' || key === ' ') {
    if (g.focus >= 0) go(g, HOTSPOTS[g.focus].id);
    else showAll(g.dialogue);
    return true;
  }
  if (key === '1' || key === '2') {
    chooseSlot(g, Number(key) - 1);
    return true;
  }
  if (key === 'Escape') return escape(g);
  return false;
}

export function updateGame(g, dt) {
  g.clock += dt;
  const s = g.state;
  updateDialogue(g.dialogue, dt);
  if (g.clock >= g.strikeAt) {
    g.thunderIn = 0.8;
    g.strikeAt = nextStrike(g.clock + 0.5);
  }
  if (g.thunderIn >= 0 && (g.thunderIn -= dt) < 0) g.onEvent('thunder');
  if (s.phase === 'play') {
    const wasWalking = g.keeper.walking;
    const arrived = updateKeeper(g.keeper, dt);
    if (wasWalking && Math.floor(g.keeper.phase / Math.PI) !== g.stepMark) {
      g.stepMark = Math.floor(g.keeper.phase / Math.PI);
      g.onEvent('step');
    }
    if (arrived) arrive(g);
  } else if (s.phase === 'climbing') {
    g.climbT += dt;
    if (g.climbT > CLIMB_SECONDS) {
      finishClimb(s);
      say(g.dialogue, 'Keeper', endingLine(s));
      g.endT = 0;
      g.onEvent('lit');
    }
  } else g.endT += dt;
  updateCat(g.cat, catMood(s), g.keeper, dt);
}
