import { WARN, MUSIC_RELIEF_PER_GAME_HOUR, MUSIC_RELIEF_CAP_PER_DAY, DAY_GAME_MINUTES } from '../config.js';
import { gameMinutesPerRealSecond, isWeekOver } from './clock.js';
import { createPlates, decayPlates, applyCrashes, redCount } from './plates.js';
import { createJuice, fillJuice, tickJuice, timeScale } from './juice.js';
import { checkDeadlines } from './deadlines.js';

export function createGame() {
  return {
    time: 0, plates: createPlates(), stress: 0, juice: createJuice(),
    deadlines: {}, over: null, events: [],
    music: { on: false, day: 0, relief: 0 },
  };
}

export function tick(game, realDt) {
  if (game.over) return;
  const gameMin = realDt * gameMinutesPerRealSecond() * timeScale(game.juice);
  game.time += gameMin;

  const crashed = decayPlates(game.plates, gameMin, { funLow: game.plates.fun < WARN });
  applyCrashes(game, crashed);
  for (const plate of crashed) game.events.push({ type: 'crash', plate });

  applyMusic(game, gameMin);

  fillJuice(game.juice, gameMin, redCount(game.plates));
  if (tickJuice(game.juice, realDt, game.plates).ended) game.events.push({ type: 'juiceEnd' });

  for (const r of checkDeadlines(game)) game.events.push({ type: 'deadline', ...r });

  if (game.stress >= 100) game.over = 'burnout';
  else if (isWeekOver(game.time)) game.over = 'week';
}

export function setMusic(game, on) {
  game.music.on = on;
}

function applyMusic(game, gameMin) {
  const m = game.music;
  const day = Math.floor(game.time / DAY_GAME_MINUTES);
  if (day !== m.day) { m.day = day; m.relief = 0; }
  if (!m.on) return;
  const want = (MUSIC_RELIEF_PER_GAME_HOUR * gameMin) / 60;
  const give = Math.min(want, MUSIC_RELIEF_CAP_PER_DAY - m.relief, game.stress);
  if (give <= 0) return;
  m.relief += give;
  game.stress -= give;
}
