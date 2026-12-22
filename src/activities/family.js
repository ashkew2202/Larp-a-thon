// The family call (press P): three relatives, pick the reply that keeps everyone happy.
import { h, wait, shuffle } from './overlay.js';
import { FAMILY_ROUNDS } from '../content/dialogue.js';

export async function run(root) {
  const chat = h('div', { class: 'chat' });
  const replies = h('div', { class: 'row replies' });
  const step = h('div', { class: 'fam-step' });
  const total = h('b', {}, '0');
  root.append(h('div', { class: 'panel' },
    h('h2', {}, '📞 CALL HOME'),
    h('div', { class: 'fam-how' },
      h('div', {}, '1. Three relatives will ask you a question, one at a time.'),
      h('div', {}, '2. Click the reply you would send. No timer: take your time.'),
      h('div', {}, '3. Warm, reassuring replies keep them happy and fill your ❤️ Family bar.')),
    h('div', { class: 'fam-bar' }, step, h('span', {}, '❤️ Family: +', total)),
    chat, replies));
  let gain = 0, n = 0;
  for (const round of shuffle(FAMILY_ROUNDS).slice(0, 3)) {
    n++;
    step.textContent = `Question ${n} of 3`;
    chat.append(h('div', { class: 'bubble them' }, h('b', {}, `${round.who} asks: `), round.q));
    const [text, g] = await new Promise((r) => {
      replies.replaceChildren(
        h('div', { class: 'fam-prompt' }, `👉 How do you reply to ${round.who}?`),
        ...shuffle(round.a).map((a) => h('button', { onclick: () => r(a) }, a[0])));
    });
    replies.replaceChildren();
    chat.append(h('div', { class: 'bubble me' }, h('b', {}, 'You: '), text));
    chat.append(h('div', { class: `fam-result ${g >= 15 ? 'good' : g > 0 ? 'meh' : 'bad'}` },
      g >= 15 ? `❤️ ${round.who} loved that! +${g} Family` : g > 0 ? `😐 ${round.who} is not convinced. +${g} Family` : `😠 ${round.who} is upset. +0 Family`));
    gain += g; total.textContent = gain;
    chat.scrollTop = chat.scrollHeight;
    await wait(1100);
  }
  chat.append(h('div', { class: 'bubble them' }, 'Okay beta, take care, call more often! ❤️'));
  chat.append(h('div', { class: 'fam-result good' }, `Call ended. Family +${gain}`));
  chat.scrollTop = chat.scrollHeight;
  await wait(1600);
  return { gain };
}
