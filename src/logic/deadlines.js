import { DAY_GAME_MINUTES, DEADLINE_MET_LEVEL, DEADLINE_MISS_STRESS } from '../config.js';

// minute = minutes after 8:00 AM on that day (day 0 = Monday)
export const DEADLINES = [
  { id: 'quiz', plate: 'academics', day: 2, minute: 600, label: 'Thermo quiz' },
  { id: 'fest', plate: 'club', day: 3, minute: 720, label: 'Fest prep' },
  { id: 'demo', plate: 'dev', day: 4, minute: 540, label: 'Project demo' },
  { id: 'midsem', plate: 'academics', day: 4, minute: 900, label: 'Midsem' },
];

export const deadlineTime = (d) => d.day * DAY_GAME_MINUTES + d.minute;

// Evaluates each deadline once, when game.time passes it.
export function checkDeadlines(game) {
  const results = [];
  for (const d of DEADLINES) {
    if (d.id in game.deadlines || game.time < deadlineTime(d)) continue;
    const met = game.plates[d.plate] >= DEADLINE_MET_LEVEL;
    game.deadlines[d.id] = met;
    if (!met) game.stress = Math.min(100, game.stress + DEADLINE_MISS_STRESS);
    results.push({ id: d.id, met });
  }
  return results;
}
