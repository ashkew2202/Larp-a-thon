import test from 'node:test';
import assert from 'node:assert/strict';
import { pickThought, thoughtInterval, THOUGHTS } from '../src/logic/thoughts.js';

const full = { academics: 80, dev: 80, club: 80, family: 80, fun: 80, sleep: 80 };

test('no thought while every plate is at 50 or above', () => {
  assert.equal(pickThought({ ...full, dev: 50 }, 0), null);
});
test('thinks about the lowest plate first', () => {
  const t = pickThought({ ...full, family: 30, club: 40 }, 0);
  assert.equal(t.plate, 'family');
  assert.ok(THOUGHTS.family.calm.includes(t.text) || THOUGHTS.family.urgent.includes(t.text));
});
test('25 or below is urgent and uses the urgent lines', () => {
  const t = pickThought({ ...full, sleep: 20 }, 0);
  assert.equal(t.urgent, true);
  assert.ok(THOUGHTS.sleep.urgent.includes(t.text));
});
test('lines rotate with the counter', () => {
  const a = pickThought({ ...full, dev: 40 }, 0).text;
  const b = pickThought({ ...full, dev: 40 }, 1).text;
  assert.notEqual(a, b);
});
test('thoughts come faster as the plate gets closer to empty', () => {
  assert.ok(thoughtInterval(45) > thoughtInterval(20));
  assert.ok(thoughtInterval(20) > thoughtInterval(5));
  assert.ok(thoughtInterval(0) >= 2);
});
