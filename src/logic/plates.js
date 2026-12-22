import {
  PLATES, DECAY_PER_GAME_HOUR, START_LEVEL, WARN, CRASH_STRESS, CRASH_RESET, FUN_LOW_DECAY_MULT,
} from '../config.js';

const clamp = (v) => Math.max(0, Math.min(100, v));

export function createPlates() {
  return Object.fromEntries(PLATES.map((p) => [p, START_LEVEL]));
}

// Mutates plates; returns names of plates that hit 0 during this decay.
export function decayPlates(plates, gameMin, { funLow = false } = {}) {
  const crashed = [];
  for (const name of PLATES) {
    if (plates[name] <= 0) continue;
    const mult = funLow && name !== 'fun' ? FUN_LOW_DECAY_MULT : 1;
    const next = plates[name] - (DECAY_PER_GAME_HOUR[name] * mult * gameMin) / 60;
    plates[name] = clamp(next);
    if (next <= 0) crashed.push(name);
  }
  return crashed;
}

export function addGain(plates, name, amount) {
  plates[name] = clamp(plates[name] + amount);
}

export function applyCrashes(state, crashed) {
  for (const name of crashed) {
    state.stress = Math.min(100, state.stress + CRASH_STRESS);
    state.plates[name] = CRASH_RESET;
  }
}

export const isRed = (v) => v < WARN;
export const redCount = (plates) => PLATES.filter((p) => isRed(plates[p])).length;
