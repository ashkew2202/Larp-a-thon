// The family call (press P): three relatives, pick the reply that keeps everyone happy.
import { h, wait, shuffle } from './overlay.js';
import { FAMILY_ROUNDS } from '../content/dialogue.js';

export async function run(root) {
  const chat = h('div', { class: 'chat' });
  const replies = h('div', { class: 'row replies' });
  root.append(h('div', { class: 'panel' }, h('h2', {}, '📞 CALLING HOME…'), h('p', { class: 'sub' }, 'Pick the reply that keeps the family happy.'), chat, replies));
  let gain = 0;
  for (const round of shuffle(FAMILY_ROUNDS).slice(0, 3)) {
    chat.append(h('div', { class: 'bubble them' }, h('b', {}, `${round.who}: `), round.q));
    const [text, g] = await new Promise((r) => {
      replies.replaceChildren(...shuffle(round.a).map((a) => h('button', { onclick: () => r(a) }, a[0])));
    });
    replies.replaceChildren();
    chat.append(h('div', { class: 'bubble me' }, text));
    chat.append(h('div', { class: 'muted' }, g >= 15 ? '❤️ They loved that.' : g > 0 ? '😐 Okay…' : '😠 Uh oh.'));
    gain += g;
    chat.scrollTop = chat.scrollHeight;
    await wait(700);
  }
  chat.append(h('div', { class: 'bubble them' }, 'Okay beta, take care, call more often! ❤️'));
  await wait(1200);
  return { gain };
}
