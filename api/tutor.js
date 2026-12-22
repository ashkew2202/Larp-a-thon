// Vercel serverless function for the Library AI tutor.
//   POST /api/tutor { topic, prompt } -> tutor JSON
//   GET  /api/tutor                   -> health check (is the key set? which models?)
// The API key stays on the server (env GEMINI_API_KEY); it is never sent back.
import { GoogleGenAI } from '@google/genai';
import { TUTOR_SCHEMA, buildTutorInput, validateTutorResponse, sanitizePrompt } from '../src/logic/tutorCore.js';

// Tried in order until one answers (GEMINI_MODEL, if set, goes first). Fast models first:
// the player is mid-day with plates draining, so speed beats depth here.
const MODELS = [...new Set([process.env.GEMINI_MODEL, 'gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash'].filter(Boolean))];
const TOTAL_MS = 9000;   // whole request budget (the game gives up at 12 s)
const PER_MODEL_MS = 6000;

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
    throw new Error('empty response');
  } finally { clearTimeout(timer); }
}

const short = (e) => String(e?.message || e).replace(keyOf() || '\u0000', '[key]').slice(0, 240);

export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ configured: !!keyOf(), models: MODELS });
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
  for (const model of MODELS) {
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
