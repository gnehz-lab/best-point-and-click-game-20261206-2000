// Pure game rules: no drawing, no DOM, no timers. Tests run this file directly under node:test.
// Phases: 'play' -> (door with both items) 'climbing' -> 'ending'.
export const OPENING = 'The wind is too strong... the light must burn again before dawn.';
export const ITEMS = ['matches', 'oil'];
export const ITEM_NAMES = { matches: 'Matches', oil: 'Lamp oil' };

export function createState() {
  return {
    phase: 'play',
    items: { matches: false, oil: false },
    selected: null,
    drawerOpen: false,
    shelfTaken: false,
    doorTries: 0,
    wrongUses: 0,
  };
}

export const itemCount = (s) => (s.items.matches ? 1 : 0) + (s.items.oil ? 1 : 0);

/** The cat remembers what you have done: its mood follows your progress. */
export function catMood(s) {
  if (s.phase === 'ending') return 'lamp';
  const n = itemCount(s);
  return n === 2 ? 'follow' : n === 1 ? 'alert' : 'asleep';
}

/** Select (or deselect) the item in slot 0 or 1; only items you carry can be selected. */
export function selectItem(s, slot) {
  const id = ITEMS[slot];
  if (s.phase !== 'play' || !id || !s.items[id]) return { ok: false, selected: s.selected };
  s.selected = s.selected === id ? null : id;
  return { ok: true, selected: s.selected };
}

export function cancel(s) {
  const had = s.selected !== null;
  s.selected = null;
  return had;
}

const say = (text, extra = {}) => ({ speaker: 'Keeper', text, event: null, after: null, ...extra });
const cat = (text) => ({ speaker: 'Cat', text });

/** Use a hotspot ('drawer' | 'shelf' | 'door'), with the selected item if any. Returns what to say and what happened. */
export function interact(s, id) {
  if (s.phase !== 'play') return say('', { event: 'ignored' });
  const sel = s.selected;
  s.selected = null;
  if (id === 'drawer') return useDrawer(s, sel);
  if (id === 'shelf') return useShelf(s, sel);
  return useDoor(s);
}

function useDrawer(s, sel) {
  if (sel === 'oil') {
    s.wrongUses++;
    return say('Lamp oil in a drawer? What I need in there is a spark.', { event: 'wrong' });
  }
  if (s.items.matches) return say('Only string, a tide table and dust now. I already have the matches.', { event: 'nothing' });
  s.items.matches = true;
  s.drawerOpen = true;
  return say('A box of matches, still dry in their waxed paper. Lucky.', {
    event: 'pickup',
    item: 'matches',
    after: cat(s.items.oil ? '*Both eyes open. The cat stands up and stretches.*' : '*One green eye opens, then slides toward the shelf.*'),
  });
}

function useShelf(s, sel) {
  if (sel === 'matches') {
    s.wrongUses++;
    return say('Matches next to oil cans? I will keep those two apart for now.', { event: 'wrong' });
  }
  if (s.items.oil) return say('Only empty cans left. One full can is all I need.', { event: 'nothing' });
  s.items.oil = true;
  s.shelfTaken = true;
  return say('One can still sloshing full. Lamp oil, heavy and sweet-smelling.', {
    event: 'pickup',
    item: 'oil',
    after: cat(s.items.matches ? '*The cat stands up and pads after you, tail high.*' : '*The cat sniffs the can, then looks at the drawer.*'),
  });
}

function useDoor(s) {
  const { matches, oil } = s.items;
  if (matches && oil) {
    s.phase = 'climbing';
    return say('Matches and oil. Up the stairs, then. The light must not fail.', { event: 'climb' });
  }
  s.doorTries++;
  const missing = !matches && !oil ? 'both' : !matches ? 'matches' : 'oil';
  const text = {
    both: 'The lamp up there is cold and dry. I need a spark and oil before I climb.',
    matches: 'The lamp is full, but nothing to light it. The matches... where did I put them?',
    oil: 'I have a spark, but the lamp has run dry. Oil first.',
  }[missing];
  const hint = s.doorTries >= 2 ? (missing === 'oil' ? 'the shelf' : 'the drawer') : null;
  return say(text, {
    event: 'blocked',
    missing,
    after: hint ? cat(`*The cat has seen you try that door twice. It stares at ${hint}.*`) : null,
  });
}

/** The climb is over: show the ending. */
export function finishClimb(s) {
  if (s.phase === 'climbing') s.phase = 'ending';
  return s.phase;
}

/** The epilogue changes with how you played: the cat remembers. */
export function endingLine(s) {
  if (s.doorTries + s.wrongUses === 0) return 'The lamp catches. Gold sweeps the black water, and the cat purrs: not a step wasted.';
  if (s.doorTries >= 2) return 'The lamp catches. Gold sweeps the black water. The cat, who watched you pace at the door, purrs: told you so.';
  return 'The lamp catches. Gold sweeps the black water, and the cat curls up beside the warm lens.';
}
