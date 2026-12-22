// Vercel serverless function for the Library AI tutor.
//   POST /api/tutor { topic, prompt } -> tutor JSON
//   GET  /api/tutor                   -> health check (is the key set? which models?)
// The API key stays on the server (env GEMINI_API_KEY); it is never sent back.
import { GoogleGenAI } from '@google/genai';
import { TUTOR_SCHEMA, buildTutorInput, validateTutorResponse, sanitizePrompt, pickModels } from '../src/logic/tutorCore.js';

// Which models to try: asked from Google once per server instance (the models
// this key can really use), so a retired model name can't break the tutor.
const TOTAL_MS = 10000;  // whole request budget (the game gives up at 13 s)
const PER_MODEL_MS = 7000;
let modelsPromise = null;
async function modelsFor(ai) {
  if (!modelsPromise) {
    modelsPromise = (async () => {
      const found = [];
      try {
        const pager = await Promise.race([ai.models.list({ config: { pageSize: 100 } }), new Promise((_, rej) => setTimeout(() => rej(new Error('list timeout')), 2500))]);
        for await (const m of pager) found.push(m);
      } catch { /* fall back to known names */ }
      if (!found.length) setTimeout(() => { modelsPromise = null; }, 0); // ask Google again next time
      return pickModels(found, (process.env.GEMINI_MODEL || '').trim());
    })();
  }
  return modelsPromise;
}

const keyOf = () => (process.env.GEMINI_API_KEY || '').trim();

// Little or no thinking: 2.5 models take a budget, newer ones a level.
const thinkingFor = (model) => (/^gemini-2\./.test(model) ? { thinkingBudget: 0 } : { thinkingLevel: 'low' });

async function callModel(ai, model, input, ms) {
  const ctl = new AbortController();
  let timer;
  const timeout = new Promise((_, rej) => { timer = setTimeout(() => { ctl.abort(); rej(new Error(`no answer in ${ms} ms`)); }, ms); });
  try {
    const r = await Promise.race([timeout, ai.models.generateContent({
      model, contents: input,
      config: {
        responseMimeType: 'application/json', responseJsonSchema: TUTOR_SCHEMA,
        maxOutputTokens: 700, thinkingConfig: thinkingFor(model), abortSignal: ctl.signal,
      },
    })]);
    if (r?.text) return r.text;
    throw new Error(`empty response (${r?.candidates?.[0]?.finishReason || 'no text'})`);
  } finally { clearTimeout(timer); }
}

const short = (e) => String(e?.message || e).replace(keyOf() || '\u0000', '[key]').slice(0, 240);

export default async function handler(req, res) {
  if (req.method === 'GET' && req.query?.probe && keyOf()) {
    // TEMPORARY timing probe: how long does Gemini really take here? Reports timings only.
    const ai = new GoogleGenAI({ apiKey: keyOf() });
    if (req.query.probe === 'all') {
      const all = []; for await (const x of await ai.models.list({ config: { pageSize: 100 } })) all.push(x);
      const names = all.filter((x) => (x.supportedActions || []).includes('generateContent')).map((x) => x.name.replace(/^models\//, '')).filter((n) => /^gemini-.*flash/.test(n) && !/image|tts|audio|live|embed/.test(n));
      const one = async (n) => { const t = Date.now(); try { const r = await Promise.race([ai.models.generateContent({ model: n, contents: 'Reply with the word OK.', config: { thinkingConfig: thinkingFor(n) } }), new Promise((_, rej) => setTimeout(() => rej(new Error('8 s timeout')), 8000))]); return { n, ms: Date.now() - t, ok: !!r?.text }; } catch (e) { return { n, ms: Date.now() - t, err: short(e).slice(0, 90) }; } };
      return res.status(200).json(await Promise.all(names.map(one)));
    }
    const models = await modelsFor(ai);
    const time = async (label, fn) => { const t = Date.now(); try { const r = await fn(); return { label, ms: Date.now() - t, ok: true, finish: r?.candidates?.[0]?.finishReason, chars: (r?.text || '').length }; } catch (e) { return { label, ms: Date.now() - t, ok: false, err: short(e) }; } };
    const m = models[Number(req.query.m || 0)] || models[0];
    const out = [];
    out.push(await time(`${m} tiny`, () => ai.models.generateContent({ model: m, contents: 'Reply with the word OK.' })));
    out.push(await time(`${m} tiny low`, () => ai.models.generateContent({ model: m, contents: 'Reply with the word OK.', config: { thinkingConfig: thinkingFor(m) } })));
    out.push(await time(`${m} real`, () => ai.models.generateContent({ model: m, contents: buildTutorInput('Thermodynamics', 'Explain the first law simply with one everyday example'), config: { responseMimeType: 'application/json', responseJsonSchema: TUTOR_SCHEMA, maxOutputTokens: 700, thinkingConfig: thinkingFor(m) } })));
    return res.status(200).json({ models, out });
  }
  if (req.method === 'GET') {
    const models = keyOf() ? await modelsFor(new GoogleGenAI({ apiKey: keyOf() })) : [];
    return res.status(200).json({ configured: !!keyOf(), models });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { body = {}; } }
  const prompt = sanitizePrompt(body.prompt);
  const topic = String(body.topic || '').slice(0, 80);
  if (!prompt || !topic) return res.status(400).json({ error: 'topic and prompt required' });
  if (!keyOf()) return res.status(503).json({ error: 'tutor not configured: GEMINI_API_KEY is not set for this deployment' });

  const ai = new GoogleGenAI({ apiKey: keyOf() });
  const input = buildTutorInput(topic, prompt);
  const errors = [];
  const t0 = Date.now();
  const models = await modelsFor(ai);
  for (const model of models) {
    const left = TOTAL_MS - (Date.now() - t0);
    if (left < 1500) { errors.push(`${model}: skipped, out of time`); break; }
    try {
      const text = await callModel(ai, model, input, Math.min(PER_MODEL_MS, left));
      const out = validateTutorResponse(JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()));
      if (out) return res.status(200).json({ ...out, model });
      errors.push(`${model}: answer did not match the tutor format`);
    } catch (e) {
      errors.push(`${model}: ${short(e)}`);
    }
  }
  console.error('tutor failed', errors);
  return res.status(502).json({ error: 'tutor failed', detail: errors });
}
