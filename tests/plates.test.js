import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlates, decayPlates, addGain, applyCrashes, isRed, redCount } from '../src/logic/plates.js';

test('plates start at 70', () => {
  const p = createPlates();
  assert.deepEqual(Object.values(p), [70, 70, 70, 70, 70, 70]);
  assert.deepEqual(Object.keys(p), ['academics', 'dev', 'club', 'family', 'fun', 'sleep']);
});
test('an hour of decay lowers sleep by 3.5', () => {
  const p = createPlates();
  decayPlates(p, 60, { funLow: false });
  assert.equal(p.sleep, 66.5);
});
test('low fun multiplies other decay by 1.5 but not fun itself', () => {
  const p = createPlates();
  decayPlates(p, 60, { funLow: true });
  assert.equal(p.academics, 65.5);
  assert.equal(p.fun, 67.5);
});
test('a plate decayed past 0 is reported as crashed and clamped', () => {
  const p = createPlates();
  p.dev = 1;
  const crashed = decayPlates(p, 60, { funLow: false });
  assert.deepEqual(crashed, ['dev']);
  assert.equal(p.dev, 0);
});
test('gains clamp to 0..100', () => {
  const p = createPlates();
  addGain(p, 'dev', 500);
  assert.equal(p.dev, 100);
  addGain(p, 'dev', -500);
  assert.equal(p.dev, 0);
});
test('crashes add 25 stress each, cap 100, reset plate to 30', () => {
  const state = { plates: createPlates(), stress: 90 };
  applyCrashes(state, ['dev', 'club']);
  assert.equal(state.stress, 100);
  assert.equal(state.plates.dev, 30);
  assert.equal(state.plates.club, 30);
});
test('red means below 25', () => {
  assert.equal(isRed(24.9), true);
  assert.equal(isRed(25), false);
  const p = createPlates(); p.dev = 10; p.fun = 5;
  assert.equal(redCount(p), 2);
});
