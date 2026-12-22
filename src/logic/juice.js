import {
  JUICE_FILL_PER_GAME_MIN, JUICE_PANIC_MULT, JUICE_PANIC_RED_PLATES, JUICE_DURATION_S,
  JUICE_LINK_FILL_PER_S, JUICE_MAX_LINKS, JUICE_SPEED_MULT, JUICE_GAIN_MULT, JUICE_TIME_SCALE,
  JUICE_CRASH_SLEEP, JUICE_CRASH_SLOW_S, JUICE_CRASH_SPEED_MULT, SLEEP_LOW_SPEED_MULT,
} from '../config.js';
import { addGain } from './plates.js';

export function createJuice() {
  return { meter: 0, active: false, remaining: 0, links: [], crashRemaining: 0 };
}

export function fillJuice(j, gameMin, redPlates) {
  if (j.active) return;
  const mult = redPlates >= JUICE_PANIC_RED_PLATES ? JUICE_PANIC_MULT : 1;
  j.meter = Math.min(100, j.meter + JUICE_FILL_PER_GAME_MIN * gameMin * mult);
}

export function bonusJuice(j, amt) {
  j.meter = Math.min(100, j.meter + amt);
}

export function drink(j) {
  if (j.active || j.meter < 100) return false;
  j.active = true;
  j.remaining = JUICE_DURATION_S;
  j.meter = 0;
  j.links = [];
  j.crashRemaining = 0;
  return true;
}

export function link(j, plate) {
  if (!j.active) return 'inactive';
  if (j.links.includes(plate)) return 'dup';
  if (j.links.length >= JUICE_MAX_LINKS) return 'max';
  j.links.push(plate);
  return 'ok';
}

export function tickJuice(j, realDt, plates) {
  if (!j.active) {
    j.crashRemaining = Math.max(0, j.crashRemaining - realDt);
    return { ended: false };
  }
  const dt = Math.min(realDt, j.remaining);
  for (const p of j.links) addGain(plates, p, JUICE_LINK_FILL_PER_S * dt);
  j.remaining -= dt;
  if (j.remaining > 1e-9) return { ended: false };
  j.active = false;
  j.remaining = 0;
  j.links = [];
  addGain(plates, 'sleep', -JUICE_CRASH_SLEEP);
  j.crashRemaining = JUICE_CRASH_SLOW_S;
  return { ended: true };
}

export function speedMult(j, sleepLow) {
  if (j.active) return JUICE_SPEED_MULT;
  if (j.crashRemaining > 0) return JUICE_CRASH_SPEED_MULT;
  return sleepLow ? SLEEP_LOW_SPEED_MULT : 1;
}

export const gainMult = (j) => (j.active ? JUICE_GAIN_MULT : 1);
export const timeScale = (j) => (j.active ? JUICE_TIME_SCALE : 1);
