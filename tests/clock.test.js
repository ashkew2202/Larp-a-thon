import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDayTime, isWeekOver, gameMinutesPerRealSecond } from '../src/logic/clock.js';

test('week starts Monday 8:00 AM', () => {
  assert.equal(toDayTime(0).label, 'Mon 8:00 AM');
});
test('last minute of Monday is still day 0', () => {
  assert.equal(toDayTime(1079).day, 0);
});
test('1080 minutes later is Tuesday 8:00 AM', () => {
  assert.equal(toDayTime(1080).label, 'Tue 8:00 AM');
});
test('16 hours in is midnight', () => {
  assert.equal(toDayTime(16 * 60).label, 'Mon 12:00 AM');
});
test('afternoon formats as PM', () => {
  assert.equal(toDayTime(6 * 60 + 5).label, 'Mon 2:05 PM');
});
test('week is over after five days', () => {
  assert.equal(isWeekOver(5399), false);
  assert.equal(isWeekOver(5400), true);
});
test('one real second is 9 game minutes (a day lasts 2 real minutes)', () => {
  assert.equal(gameMinutesPerRealSecond(), 9);
});
