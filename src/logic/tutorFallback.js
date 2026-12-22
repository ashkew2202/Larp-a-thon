// Offline stand-in for the AI tutor: scores the prompt by simple rules and
// returns the canned explanation that prompt quality earns.
export function scorePrompt(topic, prompt) {
  const p = String(prompt || '').toLowerCase();
  let s = 0;
  if (p.includes(topic.keyword.toLowerCase()) || p.includes(topic.name.toLowerCase().split(':')[0])) s += 3;
  if (/\b(simple|simply|easy|eli5|beginner|plain)\b/.test(p)) s += 2;
  if (/\bexample/.test(p)) s += 2;
  if (/\b(key points?|summary|summari[sz]e|steps|bullet)/.test(p)) s += 2;
  if (p.length > 40) s += 1;
  return Math.min(10, s);
}

const FEEDBACK = {
  vague: 'Too vague. Name the exact concept and ask for simple words, an example and key points.',
  okay: 'Decent. Ask for an example and the key points to get a fuller answer.',
  great: 'Great prompt: specific, asks for simple words, an example and key points.',
};

export function fallbackFor(topic, score) {
  const tier = score >= 7 ? 'great' : score >= 4 ? 'okay' : 'vague';
  return { explanation: topic.tiers[tier], prompt_score: score, prompt_feedback: FEEDBACK[tier], questions: topic.questions };
}
