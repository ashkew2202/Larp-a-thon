import { WARN } from '../config.js';
import { gameMinutesPerRealSecond, isWeekOver } from './clock.js';
import { createPlates, decayPlates, applyCrashes, redCount } from './plates.js';
import { createJuice, fillJuice, tickJuice, timeScale } from './juice.js';
import { checkDeadlines } from './deadlines.js';

export function createGame() {
  return {
    time: 0, plates: createPlates(), stress: 0, juice: createJuice(),
    deadlines: {}, over: null, events: [],
  };
}

export function tick(game, realDt) {
  if (game.over) return;
  const gameMin = realDt * gameMinutesPerRealSecond() * timeScale(game.juice);
  game.time += gameMin;

  const crashed = decayPlates(game.plates, gameMin, { funLow: game.plates.fun < WARN });
  applyCrashes(game, crashed);
  for (const plate of crashed) game.events.push({ type: 'crash', plate });

  fillJuice(game.juice, gameMin, redCount(game.plates));
  if (tickJuice(game.juice, realDt, game.plates).ended) game.events.push({ type: 'juiceEnd' });

  for (const r of checkDeadlines(game)) game.events.push({ type: 'deadline', ...r });

  if (game.stress >= 100) game.over = 'burnout';
  else if (isWeekOver(game.time)) game.over = 'week';
}
