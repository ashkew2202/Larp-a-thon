import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/tutor.js';

const res = () => { const r = { code: 0, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };

test('tutor rejects non-POST with 405', async () => {
  const r = res(); await handler({ method: 'GET' }, r); assert.equal(r.code, 405);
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
