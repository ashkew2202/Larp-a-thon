import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJuice, fillJuice, bonusJuice, drink, link, tickJuice, speedMult, gainMult, timeScale } from '../src/logic/juice.js';
import { createPlates } from '../src/logic/plates.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('meter fills one charge per game day when calm', () => {
  const j = createJuice();
  fillJuice(j, 1080, 0);
  near(j.meter, 100);
});
test('meter fills 3x faster when 3+ plates are red', () => {
  const j = createJuice();
  fillJuice(j, 360, 3);
  near(j.meter, 100);
});
test('meter never exceeds 100', () => {
  const j = createJuice();
  fillJuice(j, 5000, 0);
  bonusJuice(j, 50);
  assert.equal(j.meter, 100);
});
test('cannot drink below a full can', () => {
  const j = createJuice();
  j.meter = 99;
  assert.equal(drink(j), false);
  j.meter = 100;
  assert.equal(drink(j), true);
  assert.equal(j.active, true);
  assert.equal(j.meter, 0);
  assert.equal(drink(j), false);
});
test('link limits: inactive, duplicate, max 3', () => {
  const j = createJuice();
  assert.equal(link(j, 'dev'), 'inactive');
  j.meter = 100; drink(j);
  assert.equal(link(j, 'dev'), 'ok');
  assert.equal(link(j, 'dev'), 'dup');
  assert.equal(link(j, 'club'), 'ok');
  assert.equal(link(j, 'family'), 'ok');
  assert.equal(link(j, 'fun'), 'max');
  assert.deepEqual(j.links, ['dev', 'club', 'family']);
});
test('linked plates fill 8 per second on their own', () => {
  const j = createJuice(); const p = createPlates();
  j.meter = 100; drink(j); link(j, 'dev'); link(j, 'club');
  tickJuice(j, 1, p);
  assert.equal(p.dev, 78);
  assert.equal(p.club, 78);
  assert.equal(p.fun, 70);
});
test('linked fill clamps at 100', () => {
  const j = createJuice(); const p = createPlates();
  p.dev = 99; j.meter = 100; drink(j); link(j, 'dev');
  tickJuice(j, 1, p);
  assert.equal(p.dev, 100);
});
test('juice ends after 10s with a crash', () => {
  const j = createJuice(); const p = createPlates();
  j.meter = 100; drink(j); link(j, 'dev');
  assert.equal(speedMult(j, false), 2);
  assert.equal(gainMult(j), 2);
  assert.equal(timeScale(j), 0.5);
  assert.equal(tickJuice(j, 5, p).ended, false);
  const r = tickJuice(j, 5, p);
  assert.equal(r.ended, true);
  assert.equal(j.active, false);
  assert.deepEqual(j.links, []);
  assert.equal(p.sleep, 50);
  assert.equal(speedMult(j, false), 0.5);
  tickJuice(j, 4, p);
  assert.equal(speedMult(j, false), 1);
  assert.equal(gainMult(j), 1);
  assert.equal(timeScale(j), 1);
});
test('low sleep slows walking when not on juice', () => {
  const j = createJuice();
  near(speedMult(j, true), 0.7);
});
