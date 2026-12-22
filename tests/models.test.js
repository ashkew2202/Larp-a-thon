import test from 'node:test';
import assert from 'node:assert/strict';
import { pickModels, hedge } from '../src/logic/tutorCore.js';

const m = (name, actions = ['generateContent']) => ({ name: `models/${name}`, supportedActions: actions });
const LIST = [
  m('gemini-2.0-flash'), m('gemini-3.5-flash'), m('gemini-3.5-flash-lite'), m('gemini-3.8-flash-preview-11-2026'),
  m('gemini-3.5-pro'), m('gemini-3.5-flash-image'), m('gemini-3.5-flash-tts'), m('text-embedding-004', ['embedContent']),
];

test('picks flash-lite first, then the newest flash, then a preview', () => {
  assert.deepEqual(pickModels(LIST), ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash-preview-11-2026', 'gemini-2.0-flash']);
});
// The list a real key returned on 22 Dec 2026: the newest flash models were overloaded, only the lite ones answered.
const REAL = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-3.5-flash-lite',
  'gemini-omni-flash-preview', 'gemini-omni-1.2-flash', 'gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-3.8-flash'].map((n) => m(n));
test('every lite model comes before the busy full flash models', () => {
  const got = pickModels(REAL);
  assert.deepEqual(got.slice(0, 2), ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
  assert.equal(got.length, 4);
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

const later = (ms, v, fail) => () => new Promise((res, rej) => setTimeout(() => (fail ? rej(new Error(v)) : res(v)), ms));
test('hedge: a slow first model is overtaken by the next one started after the stagger', async () => {
  const t = Date.now();
  const r = await hedge([later(400, 'slow'), later(20, 'fast')], 50, 2000);
  assert.deepEqual(r, { value: 'fast', index: 1 });
  assert.ok(Date.now() - t < 300);
});
test('hedge: a model that fails starts the next one at once', async () => {
  const t = Date.now();
  const r = await hedge([later(5, 'busy', true), later(10, 'ok')], 5000, 9000);
  assert.equal(r.value, 'ok');
  assert.ok(Date.now() - t < 200);
});
test('hedge: no extra model is started when the first answers in time', async () => {
  let started = 0;
  const count = (f) => () => { started++; return f(); };
  await hedge([count(later(10, 'a')), count(later(10, 'b'))], 200, 2000);
  assert.equal(started, 1);
});
test('hedge: when every model fails it rejects with all their reasons', async () => {
  await assert.rejects(hedge([later(5, 'x busy', true), later(5, 'y quota', true)], 10, 2000), (e) => e.errors.join('|') === 'x busy|y quota');
});
test('hedge: gives up after the total time', async () => {
  const t = Date.now();
  await assert.rejects(hedge([later(5000, 'never')], 10000, 100), (e) => /out of time/.test(e.errors.join(' ')));
  assert.ok(Date.now() - t < 400);
});
