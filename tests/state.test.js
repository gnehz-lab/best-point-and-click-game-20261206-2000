import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, interact, selectItem, cancel, catMood, finishClimb, endingLine, itemCount } from '../game/src/state.js';

test('drawer gives matches once', () => {
  const s = createState();
  const r = interact(s, 'drawer');
  assert.equal(r.event, 'pickup');
  assert.equal(s.items.matches, true);
  assert.equal(s.drawerOpen, true);
  assert.equal(interact(s, 'drawer').event, 'nothing');
  assert.equal(itemCount(s), 1);
});

test('shelf gives lamp oil once', () => {
  const s = createState();
  assert.equal(interact(s, 'shelf').item, 'oil');
  assert.equal(s.items.oil, true);
  assert.equal(s.shelfTaken, true);
  assert.equal(interact(s, 'shelf').event, 'nothing');
});

test('door is gated until both items are carried', () => {
  const s = createState();
  assert.equal(interact(s, 'door').missing, 'both');
  interact(s, 'drawer');
  assert.equal(interact(s, 'door').missing, 'oil');
  assert.equal(s.phase, 'play');
  const t = createState();
  interact(t, 'shelf');
  assert.equal(interact(t, 'door').missing, 'matches');
  assert.equal(t.phase, 'play');
  assert.equal(t.doorTries, 1);
});

test('with both items the door starts the climb, then the ending', () => {
  const s = createState();
  interact(s, 'drawer');
  interact(s, 'shelf');
  assert.equal(catMood(s), 'follow');
  assert.equal(interact(s, 'door').event, 'climb');
  assert.equal(s.phase, 'climbing');
  assert.equal(interact(s, 'drawer').event, 'ignored');
  assert.equal(finishClimb(s), 'ending');
  assert.equal(catMood(s), 'lamp');
});

test('items can be selected only when carried; selecting twice deselects; cancel clears', () => {
  const s = createState();
  assert.equal(selectItem(s, 0).ok, false);
  interact(s, 'drawer');
  assert.equal(selectItem(s, 0).selected, 'matches');
  assert.equal(selectItem(s, 0).selected, null);
  selectItem(s, 0);
  assert.equal(cancel(s), true);
  assert.equal(s.selected, null);
  assert.equal(cancel(s), false);
});

test('wrong item on a hotspot gets a story answer and is remembered', () => {
  const s = createState();
  interact(s, 'drawer');
  interact(s, 'shelf');
  selectItem(s, 0);
  assert.equal(interact(s, 'shelf').event, 'wrong');
  selectItem(s, 1);
  assert.equal(interact(s, 'drawer').event, 'wrong');
  assert.equal(s.wrongUses, 2);
});

test('the cat remembers: mood follows items, hint after two door tries, epilogue differs', () => {
  const s = createState();
  assert.equal(catMood(s), 'asleep');
  interact(s, 'drawer');
  assert.equal(catMood(s), 'alert');
  assert.equal(interact(s, 'door').after, null);
  assert.match(interact(s, 'door').after.text, /shelf/);
  const clean = createState();
  interact(clean, 'drawer'); interact(clean, 'shelf'); interact(clean, 'door'); finishClimb(clean);
  assert.notEqual(endingLine(clean), endingLine(s));
  assert.match(endingLine(clean), /not a step wasted/);
});
