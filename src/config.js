// All tuning constants for LiveLarper. Values come from the design spec.
export const PLATES = ['academics', 'dev', 'club', 'family', 'fun', 'sleep'];

export const PLATE_INFO = {
  academics: { label: 'Academics', icon: '🎓', place: 'Library' },
  dev:       { label: 'Projects & Dev', icon: '💻', place: 'Lab' },
  club:      { label: 'Club', icon: '🎭', place: 'Club Room' },
  family:    { label: 'Family', icon: '📱', place: 'Phone' },
  fun:       { label: 'Fun', icon: '🎮', place: 'ANC' },
  sleep:     { label: 'Sleep', icon: '😴', place: 'Bhawan' },
};

export const DECAY_PER_GAME_HOUR = { academics: 3, dev: 2.5, club: 1.5, family: 2, fun: 2.5, sleep: 3.5 }; // halved after playtest: bars drained too fast

export const DAY_GAME_MINUTES = 1080; // 8:00 AM -> 2:00 AM
export const DAY_REAL_SECONDS = 120; // slowed after playtest (was 60)
export const DAYS = 5;
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export const START_LEVEL = 70;
export const WARN = 25;
export const CRASH_STRESS = 25;
export const CRASH_RESET = 30;
export const FUN_LOW_DECAY_MULT = 1.5;
export const SLEEP_LOW_SPEED_MULT = 0.7;

// Larp Juice
export const JUICE_FILL_PER_GAME_MIN = 100 / 1080;
export const JUICE_PANIC_MULT = 3;
export const JUICE_PANIC_RED_PLATES = 3;
export const JUICE_FUN_BONUS = 15;
export const JUICE_DURATION_S = 10;
export const JUICE_LINK_FILL_PER_S = 8;
export const JUICE_MAX_LINKS = 3;
export const JUICE_SPEED_MULT = 2;
export const JUICE_GAIN_MULT = 2;
export const JUICE_TIME_SCALE = 0.5;
export const JUICE_CRASH_SLEEP = 20;
export const JUICE_CRASH_SLOW_S = 4;
export const JUICE_CRASH_SPEED_MULT = 0.5;

export const DEADLINE_MET_LEVEL = 50;
export const DEADLINE_MISS_STRESS = 15;

// Music (headphones): small, capped stress relief
export const MUSIC_RELIEF_PER_GAME_HOUR = 2;
export const MUSIC_RELIEF_CAP_PER_DAY = 15;
