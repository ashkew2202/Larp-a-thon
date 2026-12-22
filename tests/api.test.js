import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/tutor.js';

const res = () => { const r = { code: 0, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };

test('tutor rejects PUT with 405', async () => {
  const r = res(); await handler({ method: 'PUT' }, r); assert.equal(r.code, 405);
});
test('GET is a health check that never reveals the key', async () => {
  const saved = process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY = 'secret-test-value';
  const r = res(); await handler({ method: 'GET' }, r);
  if (saved) process.env.GEMINI_API_KEY = saved; else delete process.env.GEMINI_API_KEY;
  assert.equal(r.code, 200);
  assert.equal(r.body.configured, true);
  assert.ok(!JSON.stringify(r.body).includes('secret-test-value'));
});
test('tutor rejects an empty prompt with 400', async () => {
  const r = res(); await handler({ method: 'POST', body: { topic: 'x', prompt: '   ' } }, r); assert.equal(r.code, 400);
});
test('tutor without a key answers 503 so the game falls back', async () => {
  const saved = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY;
  const r = res(); await handler({ method: 'POST', body: { topic: 'x', prompt: 'explain' } }, r);
  if (saved) process.env.GEMINI_API_KEY = saved;
  assert.equal(r.code, 503);
});
