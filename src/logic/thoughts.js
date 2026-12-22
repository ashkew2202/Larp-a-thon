// Reminder thoughts that pop above your head as plates run low.
// The lowest plate under 50 is what you think about; at 25 or below the
// thoughts turn urgent and come faster.
import { PLATES } from '../config.js';

export const THOUGHT_START = 50;
export const THOUGHT_URGENT = 25;

export const THOUGHTS = {
  academics: {
    calm: ['Haven\u2019t opened the quiz slides yet\u2026', 'Should hit the Library soon', 'Midsem syllabus is not small\u2026'],
    urgent: ['QUIZ IS SOON. I know nothing.', 'Library. NOW.', 'Attendance + quiz = doom'],
  },
  dev: {
    calm: ['Swiggy-Sense won\u2019t ship itself\u2026', 'Tether still has that bug\u2026', 'That demo won\u2019t build itself\u2026'],
    urgent: ['DEMO DAY. Nothing builds.', 'Laptop. Desk. Code. NOW.', '11 projects, 0 finished\u2026'],
  },
  club: {
    calm: ['Did the juniors finish the fest work?', 'Club mail still not drafted\u2026', 'Should check on the club room'],
    urgent: ['Fest is falling apart!', 'Juniors left me on seen\u2026', 'SAC. Sort the club. NOW.'],
  },
  family: {
    calm: ['Haven\u2019t called home in ages\u2026', 'Mom texted \u201ccall me\u201d hours ago', 'Should call home (P)'],
    urgent: ['Mom is getting worried. CALL (P)', '5 missed calls from home!', 'Call home before they call the warden'],
  },
  fun: {
    calm: ['When did I last go to ANC?', 'Need a break\u2026 C\u2019not run?', 'All work, no fun\u2026'],
    urgent: ['I am a robot now. Need FUN.', 'ANC. Maggi. Immediately.', 'Burning out\u2026 need a break'],
  },
  sleep: {
    calm: ['Eyes getting heavy\u2026', 'Bed is calling from Krishna\u2026', 'Maybe one nap?'],
    urgent: ['3 hrs of sleep is not a personality', 'Can\u2019t\u2026 keep\u2026 eyes\u2026 open', 'BED. NOW.'],
  },
};

// The thought for the lowest plate below THOUGHT_START, or null. `n` rotates lines.
export function pickThought(plates, n) {
  let low = null;
  for (const p of PLATES) if (plates[p] < THOUGHT_START && (!low || plates[p] < plates[low])) low = p;
  if (!low) return null;
  const urgent = plates[low] <= THOUGHT_URGENT;
  const lines = THOUGHTS[low][urgent ? 'urgent' : 'calm'];
  return { plate: low, urgent, text: lines[n % lines.length] };
}

// Seconds until the next thought: 9 s near 50, down to 2.5 s near empty.
export function thoughtInterval(level) {
  const t = Math.max(0, Math.min(THOUGHT_START, level)) / THOUGHT_START;
  return 2.5 + 6.5 * t;
}
