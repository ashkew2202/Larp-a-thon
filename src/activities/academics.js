// Library: open the laptop, prompt the AI tutor (Gemini) to explain the topic,
// then take a 3-question quiz on it. Better prompts get better explanations.
import { h, wait, pick } from './overlay.js';
import { laptop, win } from './laptop.js';
import { TOPICS } from '../content/topics.js';
import { scorePrompt, fallbackFor } from '../logic/tutorFallback.js';
import { validateTutorResponse } from '../logic/tutorCore.js';

let calls = 0;
const MAX_CALLS = 20;

async function askTutor(topic, prompt) {
  if (calls >= MAX_CALLS) return { ...fallbackFor(topic, scorePrompt(topic, prompt)), offline: true };
  calls++;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 13000);
  let why = 'no answer';
  try {
    const r = await fetch('/api/tutor', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: topic.name, prompt }), signal: ctl.signal,
    });
    const raw = await r.json().catch(() => null);
    const data = r.ok ? validateTutorResponse(raw) : null;
    if (data) return data;
    why = r.status === 404 ? 'no /api/tutor here (static server)' : [raw?.error, raw?.detail?.[0]].filter(Boolean).join(': ') || `HTTP ${r.status}`;
    console.warn('[tutor] Gemini unavailable:', r.status, raw);
  } catch (e) {
    why = e.name === 'AbortError' ? 'Gemini took over 13 s' : 'network error';
    console.warn('[tutor] Gemini unavailable:', e);
  } finally { clearTimeout(timer); }
  return { ...fallbackFor(topic, scorePrompt(topic, prompt)), offline: true, why };
}

export async function run(root) {
  const topic = pick(TOPICS);
  const screen = laptop(root, { title: `Library · ${topic.course}`, active: 'Gemini' });
  const chat = h('div', { class: 'ai-chat' },
    h('div', { class: 'ai-msg bot' }, `Tomorrow's ${topic.course} is on `, h('b', {}, topic.name), '. Ask me to explain it. The better your prompt, the better I explain.'));
  const box = h('textarea', { maxlength: '300', placeholder: `e.g. Explain ${topic.keyword} simply with an example and key points` });
  const count = h('span', { class: 'muted' }, '0/300');
  box.addEventListener('input', () => { count.textContent = `${box.value.length}/300`; });
  box.addEventListener('keydown', (e) => e.stopPropagation());
  const ask = h('button', { class: 'primary' }, 'Ask Gemini ➤');
  const input = h('div', { class: 'ai-input' }, box, h('div', { class: 'row' }, ask, count));
  screen.append(win('Gemini · AI tutor', chat, input));
  setTimeout(() => box.focus(), 50);

  const prompt = await new Promise((res) => {
    const go = () => { if (box.value.trim()) res(box.value.trim()); };
    ask.onclick = go;
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
  });
  input.remove();
  chat.append(h('div', { class: 'ai-msg me' }, prompt));
  const dots = h('div', { class: 'ai-msg bot typing' }, '● ● ●');
  chat.append(dots);
  const ans = await askTutor(topic, prompt);
  dots.remove();
  chat.append(h('div', { class: 'ai-msg bot' }, ans.explanation),
    h('div', { class: 'ai-score' }, `Prompt score: ${ans.prompt_score}/10 · ${ans.prompt_feedback}${ans.offline ? ` (offline tutor: ${ans.why || 'limit reached'})` : ' (Gemini)'}`));
  const next = h('button', { class: 'primary' }, 'Take the quiz →');
  chat.append(h('div', { class: 'row' }, next));
  chat.scrollTop = chat.scrollHeight;
  await new Promise((r) => { next.onclick = r; });

  // quiz
  chat.replaceChildren();
  let correct = 0;
  for (const [i, q] of ans.questions.entries()) {
    const opts = h('div', {});
    const qEl = h('div', { class: 'quizq' }, h('b', {}, `Q${i + 1}. ${q.q}`), opts);
    chat.append(qEl);
    const choice = await new Promise((r) => q.options.forEach((o, k) => opts.append(h('button', { class: 'opt', onclick: () => r(k) }, o))));
    opts.querySelectorAll('button').forEach((b, k) => { b.disabled = true; if (k === q.answer) b.classList.add('right'); else if (k === choice) b.classList.add('wrong'); });
    if (choice === q.answer) correct++;
    await wait(500);
  }
  const gain = Math.round(ans.prompt_score * 3 + correct * 10);
  chat.append(h('div', { class: 'lt-result' }, `${correct}/3 correct · Academics +${gain}`));
  await wait(1500);
  return { gain };
}
