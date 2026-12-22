import { gameMinutesPerRealSecond } from '../src/logic/clock.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, tick } from '../src/logic/game.js';
import { DEADLINES } from '../src/logic/deadlines.js';
import { score } from '../src/logic/score.js';
import { toDayTime } from '../src/logic/clock.js';
import { drink } from '../src/logic/juice.js';

function runTo(game, totalMin, keep = {}) {
  // advance in 1-real-second steps, pinning given plates each step
  while (game.time < totalMin && !game.over) {
    for (const [k, v] of Object.entries(keep)) game.plates[k] = v;
    tick(game, Math.min(1, (totalMin - game.time) / gameMinutesPerRealSecond()));
  }
}

test('120 real seconds reaches Tuesday 8:00 AM', () => {
  const g = createGame();
  for (const k of Object.keys(g.plates)) g.plates[k] = 100;
  for (let i = 0; i < 120; i++) { for (const k of Object.keys(g.plates)) g.plates[k] = 100; tick(g, 1); }
  assert.equal(toDayTime(g.time).label, 'Tue 8:00 AM');
});

test('quiz deadline met when academics >= 50', () => {
  const g = createGame();
  const quiz = DEADLINES.find((d) => d.id === 'quiz');
  const all = { academics: 60, dev: 80, club: 80, family: 80, fun: 80, sleep: 80 };
  runTo(g, quiz.day * 1080 + quiz.minute + 1, all);
  assert.equal(g.deadlines.quiz, true);
  assert.ok(g.events.some((e) => e.type === 'deadline' && e.id === 'quiz' && e.met === true));
});

test('quiz deadline missed adds 15 stress', () => {
  const g = createGame();
  const quiz = DEADLINES.find((d) => d.id === 'quiz');
  const all = { academics: 40, dev: 80, club: 80, family: 80, fun: 80, sleep: 80 };
  runTo(g, quiz.day * 1080 + quiz.minute - 5, all);
  const before = g.stress;
  runTo(g, quiz.day * 1080 + quiz.minute + 1, all);
  assert.equal(g.deadlines.quiz, false);
  assert.equal(g.stress, before + 15);
});

test('stress 100 ends the run as burnout', () => {
  const g = createGame();
  g.stress = 99; g.plates.dev = 0.01;
  tick(g, 1);
  assert.equal(g.over, 'burnout');
});

test('surviving five days ends the run as week complete', () => {
  const g = createGame();
  const all = { academics: 100, dev: 100, club: 100, family: 100, fun: 100, sleep: 100 };
  runTo(g, 5400, all);
  assert.equal(g.over, 'week');
});

test('crash pushes a crash event', () => {
  const g = createGame();
  g.plates.club = 0.01;
  tick(g, 1);
  assert.ok(g.events.some((e) => e.type === 'crash' && e.plate === 'club'));
});

test('juice halves how fast time passes', () => {
  const g = createGame();
  g.juice.meter = 100; drink(g.juice);
  tick(g, 1);
  assert.equal(g.time, gameMinutesPerRealSecond() / 2);
});

test('score = met*100 + round(avg plate) - stress', () => {
  const g = createGame();
  g.deadlines = { quiz: true, fest: false, demo: true };
  g.plates = { academics: 50, dev: 50, club: 50, family: 50, fun: 50, sleep: 51 };
  g.stress = 20;
  const s = score(g);
  assert.equal(s.met, 2);
  assert.equal(s.missed, 1);
  assert.equal(s.total, 200 + 50 - 20);
});
