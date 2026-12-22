// Vercel serverless function: POST /api/tutor { topic, prompt } -> tutor JSON.
// The API key stays on the server (env GEMINI_API_KEY); the browser never sees it.
import { GoogleGenAI } from '@google/genai';
import { TUTOR_SCHEMA, buildTutorInput, validateTutorResponse, sanitizePrompt } from '../src/logic/tutorCore.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

// The only place that knows the SDK's call shape.
async function callGemini(input) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const interaction = await ai.interactions.create({
    model: MODEL,
    input,
    generation_config: { thinking_level: 'low', max_output_tokens: 1200 },
    response_format: { type: 'text', mime_type: 'application/json', schema: TUTOR_SCHEMA },
  });
  return interaction.output_text;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const prompt = sanitizePrompt(body.prompt);
  const topic = String(body.topic || '').slice(0, 80);
  if (!prompt || !topic) return res.status(400).json({ error: 'topic and prompt required' });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'tutor not configured' });
  try {
    const out = validateTutorResponse(JSON.parse(await callGemini(buildTutorInput(topic, prompt))));
    if (!out) return res.status(502).json({ error: 'bad tutor response' });
    return res.status(200).json(out);
  } catch (e) {
    return res.status(502).json({ error: 'tutor failed' });
  }
}
