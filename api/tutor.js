// Vercel serverless function for the Library AI tutor.
//   POST /api/tutor { topic, prompt } -> tutor JSON
//   GET  /api/tutor                   -> health check (is the key set? which models?)
// The API key stays on the server (env GEMINI_API_KEY); it is never sent back.
import { GoogleGenAI } from '@google/genai';
import { TUTOR_SCHEMA, buildTutorInput, validateTutorResponse, sanitizePrompt } from '../src/logic/tutorCore.js';

// Tried in order until one answers (GEMINI_MODEL, if set, goes first).
const MODELS = [...new Set([process.env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-2.5-flash'].filter(Boolean))];

const keyOf = () => (process.env.GEMINI_API_KEY || '').trim();

// Interactions API first, then the classic generateContent API.
async function callModel(ai, model, input) {
  try {
    const it = await ai.interactions.create({
      model, input,
      generation_config: { thinking_level: 'low', max_output_tokens: 1200 },
      response_format: { type: 'text', mime_type: 'application/json', schema: TUTOR_SCHEMA },
    });
    if (it?.output_text) return it.output_text;
    throw new Error('empty interactions response');
  } catch (first) {
    const r = await ai.models.generateContent({
      model, contents: input,
      config: { responseMimeType: 'application/json', responseJsonSchema: TUTOR_SCHEMA, maxOutputTokens: 1200 },
    });
    if (r?.text) return r.text;
    throw first;
  }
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
  for (const model of MODELS) {
    try {
      const text = await callModel(ai, model, input);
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
