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

export const DECAY_PER_GAME_HOUR = { academics: 6, dev: 5, club: 3, family: 4, fun: 5, sleep: 7 };

export const DAY_GAME_MINUTES = 1080; // 8:00 AM -> 2:00 AM
export const DAY_REAL_SECONDS = 60;
export const DAYS = 5;
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export const START_LEVEL = 70;
export const WARN = 25;
export const CRASH_STRESS = 25;
export const CRASH_RESET = 30;
export const FUN_LOW_DECAY_MULT = 1.5;
export const SLEEP_LOW_SPEED_MULT = 0.7;
