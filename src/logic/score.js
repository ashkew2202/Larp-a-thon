import { PLATES } from '../config.js';

export function score(game) {
  const vals = Object.values(game.deadlines);
  const met = vals.filter(Boolean).length;
  const missed = vals.length - met;
  const avgPlate = PLATES.reduce((s, p) => s + game.plates[p], 0) / PLATES.length;
  const total = met * 100 + Math.round(avgPlate) - Math.round(game.stress);
  return { total, met, missed, avgPlate, stress: game.stress };
}
