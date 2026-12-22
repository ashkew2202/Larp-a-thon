import test from 'node:test';
import assert from 'node:assert/strict';
import { afterEnd, afterTitle } from '../src/logic/flow.js';

test('surviving the week rolls the credits', () => {
  assert.equal(afterEnd({ over: 'week' }), 'Credits');
});
test('a burnout skips the credits and goes straight to another try', () => {
  assert.equal(afterEnd({ over: 'burnout' }), 'Campus');
});
test('the title leads to the how-to-play screen first', () => {
  assert.equal(afterTitle(), 'HowTo');
});
