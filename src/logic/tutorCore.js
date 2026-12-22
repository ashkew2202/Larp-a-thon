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
