// Vercel serverless function for the Library AI tutor.
//   POST /api/tutor { topic, prompt } -> tutor JSON
//   GET  /api/tutor                   -> health check (is the key set? which models?)
// The API key stays on the server (env GEMINI_API_KEY); it is never sent back.
import { GoogleGenAI } from '@google/genai';
import { TUTOR_SCHEMA, buildTutorInput, validateTutorResponse, sanitizePrompt, pickModels, hedge } from '../src/logic/tutorCore.js';

// Which models to try: asked from Google once per server instance (the models
// this key can really use), so a retired model name can't break the tutor.
const TOTAL_MS = 11000;  // whole request budget (the game gives up at 13 s)
const STAGGER_MS = 2500; // no answer by then? start the next model alongside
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
  const t0 = Date.now();
  const models = await modelsFor(ai);
  const ask = (model) => async () => {
    const text = await callModel(ai, model, input, Math.max(1000, TOTAL_MS - (Date.now() - t0)));
    const out = validateTutorResponse(JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()));
    if (!out) throw new Error('answer did not match the tutor format');
    return out;
  };
  let errors;
  try {
    const { value, index } = await hedge(models.map(ask), STAGGER_MS, TOTAL_MS - (Date.now() - t0));
    return res.status(200).json({ ...value, model: models[index] });
  } catch (e) {
    errors = (e.errors || [String(e?.message || e)]).map((m, k) => (models[k] ? `${models[k]}: ${short(m)}` : short(m))).filter(Boolean);
  }
  console.error('tutor failed', errors);
  return res.status(502).json({ error: 'tutor failed', detail: errors });
}
