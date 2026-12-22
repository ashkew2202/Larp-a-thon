import { DAY_GAME_MINUTES, DAY_REAL_SECONDS, DAYS, DAY_NAMES } from '../config.js';

export function gameMinutesPerRealSecond() {
  return DAY_GAME_MINUTES / DAY_REAL_SECONDS;
}

export function toDayTime(totalMin) {
  const t = Math.max(0, Math.floor(totalMin));
  const day = Math.min(DAYS - 1, Math.floor(t / DAY_GAME_MINUTES));
  const inDay = t - day * DAY_GAME_MINUTES;
  const clockMin = (8 * 60 + inDay) % (24 * 60);
  const hour = Math.floor(clockMin / 60);
  const minute = clockMin % 60;
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? 'AM' : 'PM';
  const label = `${DAY_NAMES[day]} ${h12}:${String(minute).padStart(2, '0')} ${ampm}`;
  return { day, hour, minute, label };
}

export function isWeekOver(totalMin) {
  return totalMin >= DAYS * DAY_GAME_MINUTES;
}
