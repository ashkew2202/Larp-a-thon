import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTutorResponse, sanitizePrompt, buildTutorInput } from '../src/logic/tutorCore.js';
import { scorePrompt, fallbackFor } from '../src/logic/tutorFallback.js';
import { TOPICS } from '../src/content/topics.js';

const good = {
  explanation: 'x', prompt_score: 7, prompt_feedback: 'ok',
  questions: [0, 1, 2].map(() => ({ q: 'q?', options: ['a', 'b', 'c', 'd'], answer: 1 })),
};

test('validateTutorResponse accepts a well-formed answer', () => {
  assert.ok(validateTutorResponse(good));
});
test('validateTutorResponse rejects bad shapes', () => {
  assert.equal(validateTutorResponse(null), null);
  assert.equal(validateTutorResponse('hi'), null);
  assert.equal(validateTutorResponse({ ...good, questions: undefined }), null);
  assert.equal(validateTutorResponse({ ...good, questions: good.questions.slice(0, 2) }), null);
  assert.equal(validateTutorResponse({ ...good, questions: [...good.questions.slice(0, 2), { q: 'q', options: ['a', 'b', 'c', 'd'], answer: 5 }] }), null);
  assert.equal(validateTutorResponse({ ...good, prompt_score: 11 }), null);
});
test('sanitizePrompt trims and caps at 300 characters', () => {
  assert.equal(sanitizePrompt('x'.repeat(400)).length, 300);
  assert.equal(sanitizePrompt('  hi  '), 'hi');
});
test('buildTutorInput includes the topic and the prompt', () => {
  const s = buildTutorInput('Stacks and queues', 'explain stacks simply');
  assert.ok(s.includes('Stacks and queues') && s.includes('explain stacks simply'));
});
test('scorePrompt: vague prompt scores low, specific prompt scores high', () => {
  const t = TOPICS[0];
  assert.ok(scorePrompt(t, 'explain') < 4);
  assert.ok(scorePrompt(t, `Explain ${t.keyword} simply with an example and the key points`) >= 7);
});
test('fallbackFor gives a valid answer for every topic and tier', () => {
  for (const t of TOPICS) for (const s of [1, 5, 9]) assert.ok(validateTutorResponse(fallbackFor(t, s)), `${t.id} ${s}`);
});
test('there are at least 3 topics', () => {
  assert.ok(TOPICS.length >= 3);
});
