import test from 'node:test';
import assert from 'node:assert/strict';
import { pickModels } from '../src/logic/tutorCore.js';

const m = (name, actions = ['generateContent']) => ({ name: `models/${name}`, supportedActions: actions });
const LIST = [
  m('gemini-2.0-flash'), m('gemini-3.5-flash'), m('gemini-3.5-flash-lite'), m('gemini-3.8-flash-preview-11-2026'),
  m('gemini-3.5-pro'), m('gemini-3.5-flash-image'), m('gemini-3.5-flash-tts'), m('text-embedding-004', ['embedContent']),
];

test('picks the newest stable flash-lite, then flash, from what the key can use', () => {
  assert.deepEqual(pickModels(LIST), ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash-preview-11-2026']);
});
test('a model named in GEMINI_MODEL goes first', () => {
  assert.equal(pickModels(LIST, 'gemini-3.5-pro')[0], 'gemini-3.5-pro');
});
test('skips image, speech, pro and embedding models', () => {
  const got = pickModels(LIST).join(' ');
  assert.ok(!/image|tts|pro|embedding/.test(got));
});
test('with no list it falls back to known names', () => {
  assert.ok(pickModels([]).length >= 2);
});
