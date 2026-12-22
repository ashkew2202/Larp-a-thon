// Shared by the serverless tutor (api/tutor.js) and its tests.
export const TUTOR_SCHEMA = {
  type: 'object',
  properties: {
    explanation: { type: 'string' },
    prompt_score: { type: 'integer', minimum: 0, maximum: 10 },
    prompt_feedback: { type: 'string' },
    questions: {
      type: 'array', minItems: 3, maxItems: 3,
      items: {
        type: 'object',
        properties: {
          q: { type: 'string' },
          options: { type: 'array', items: { type: 'string' }, minItems: 4, maxItems: 4 },
          answer: { type: 'integer', minimum: 0, maximum: 3 },
        },
        required: ['q', 'options', 'answer'],
      },
    },
  },
  required: ['explanation', 'prompt_score', 'prompt_feedback', 'questions'],
};

export const sanitizePrompt = (s) => String(s ?? '').trim().slice(0, 300);

export function buildTutorInput(topic, prompt) {
  return [
    'You are a tutor inside a game about a student at BITS Pilani cramming before a quiz.',
    `Topic: ${topic}`,
    `The student's prompt to you: """${prompt}"""`,
    'Rules:',
    '- Answer at the quality the prompt deserves: a vague or lazy prompt gets a short, vague answer that skips key facts; a clear, specific prompt (asks for simple words, an example, key points) gets a clear, complete answer. Keep the explanation under 120 words.',
    '- prompt_score: rate the prompt 0-10 for how well it would get a useful explanation of this topic.',
    '- prompt_feedback: one short sentence on how to prompt better.',
    '- questions: exactly 3 multiple-choice questions on the topic, 4 options each, answer = index 0-3 of the correct option. They should be answerable from a good explanation of the topic.',
    'Reply as JSON only.',
  ].join('\n');
}

export function validateTutorResponse(o) {
  if (!o || typeof o !== 'object') return null;
  if (typeof o.explanation !== 'string' || typeof o.prompt_feedback !== 'string') return null;
  if (!Number.isInteger(o.prompt_score) || o.prompt_score < 0 || o.prompt_score > 10) return null;
  if (!Array.isArray(o.questions) || o.questions.length !== 3) return null;
  for (const q of o.questions) {
    if (!q || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length !== 4) return null;
    if (!q.options.every((x) => typeof x === 'string')) return null;
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) return null;
  }
  return o;
}

// Choose which Gemini models to try, from the models this API key can use:
// fast "flash" text models only, newest version first, stable before preview,
// flash-lite (fastest) before flash. At most 3, so a failure stays quick.
const FALLBACK_MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'];
export function pickModels(models = [], preferred = '') {
  const ver = (n) => Number((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || 0);
  const names = models
    .filter((x) => !x.supportedActions || x.supportedActions.includes('generateContent'))
    .map((x) => String(x.name || '').replace(/^models\//, ''))
    .filter((n) => /^gemini-[\d.]+-flash/.test(n) && !/image|tts|audio|live|thinking|embed|exp/.test(n));
  // Lite models first: the newest full flash models are the busiest (503 "high demand", or no answer at all).
  const rank = (n) => [/preview/.test(n) ? 1 : 0, -ver(n), n.length];
  const cmp = (a, b) => { const ra = rank(a), rb = rank(b); for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i]; return 0; };
  const sorted = names.sort(cmp);
  const lite = sorted.filter((n) => /lite/.test(n) && !/preview/.test(n));
  const flash = sorted.filter((n) => !/lite/.test(n) && !/preview/.test(n));
  const preview = sorted.filter((n) => /preview/.test(n));
  const picks = [preferred, ...lite.slice(0, 2), ...flash.slice(0, 1), ...preview.slice(0, 1), ...lite.slice(2), ...flash.slice(1)];
  const out = [...new Set(picks.filter(Boolean))].slice(0, 4);
  return out.length >= (preferred ? 2 : 1) ? out : [...new Set([preferred, ...out, ...FALLBACK_MODELS].filter(Boolean))].slice(0, 4);
}

// Try models in order, but don't wait on a slow one: if no answer comes within
// staggerMs, or the current one fails, start the next alongside it. The first
// answer wins. Rejects (with every reason in e.errors) when all fail or totalMs passes.
export function hedge(starters, staggerMs, totalMs) {
  return new Promise((resolve, reject) => {
    const errors = []; let next = 0, running = 0, done = false, stagger;
    const finish = (fn, v) => { if (done) return; done = true; clearTimeout(stagger); clearTimeout(total); fn(v); };
    const fail = () => { const e = new Error('all models failed'); e.errors = errors; finish(reject, e); };
    const launch = () => {
      if (done) return;
      clearTimeout(stagger);
      if (next >= starters.length) { if (!running) fail(); return; }
      const i = next++; running++;
      Promise.resolve().then(starters[i]).then((value) => finish(resolve, { value, index: i }), (err) => {
        running--; errors[i] = String(err?.message || err); launch();
      });
      if (next < starters.length) stagger = setTimeout(launch, staggerMs);
    };
    const total = setTimeout(() => { errors.push(`out of time after ${totalMs} ms`); fail(); }, totalMs);
    launch();
  });
}
