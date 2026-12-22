import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CANDIES, candyJuice } from '../src/content/candy.js';
import { bonusJuice } from '../src/logic/juice.js';

test('a candy boosts Larp Juice by its sugar in grams', () => {
  for (const c of CANDIES) assert.equal(candyJuice(c), c.sugar);
});
test('sweeter candy gives more juice', () => {
  const s = CANDIES.map(candyJuice);
  assert.ok(Math.max(...s) > Math.min(...s));
});
test('candy cannot overfill the can', () => {
  const j = { meter: 90 }; bonusJuice(j, candyJuice({ sugar: 35 }));
  assert.equal(j.meter, 100);
});
