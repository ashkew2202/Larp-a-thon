import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, tick, setMusic } from '../src/logic/game.js';
import { gameMinutesPerRealSecond } from '../src/logic/clock.js';

const steps = (gameMin) => Math.round(gameMin / gameMinutesPerRealSecond());

const pin = (g) => { for (const k of Object.keys(g.plates)) g.plates[k] = 100; };

test('music off leaves stress alone', () => {
  const g = createGame(); g.stress = 40; pin(g);
  tick(g, 1);
  assert.equal(g.stress, 40);
});
test('music lowers stress 2 per game hour', () => {
  const g = createGame(); g.stress = 40; setMusic(g, true);
  for (let i = 0; i < steps(180); i++) { pin(g); tick(g, 1); } // 180 game min
  assert.ok(Math.abs(g.stress - 34) < 1e-6, String(g.stress));
});
test('music relief caps at 15 per day', () => {
  const g = createGame(); g.stress = 60; setMusic(g, true);
  for (let i = 0; i < steps(1062); i++) { pin(g); tick(g, 1); } // most of Monday
  assert.ok(Math.abs(g.stress - 45) < 1e-6, String(g.stress));
});
test('the music cap resets the next day', () => {
  const g = createGame(); g.stress = 60; setMusic(g, true);
  for (let i = 0; i < steps(1260); i++) { pin(g); tick(g, 1); } // into Tuesday
  assert.ok(g.stress < 45, String(g.stress));
});
test('stress never goes below 0', () => {
  const g = createGame(); g.stress = 1; setMusic(g, true);
  for (let i = 0; i < 5; i++) { pin(g); tick(g, 1); }
  assert.equal(g.stress, 0);
});
