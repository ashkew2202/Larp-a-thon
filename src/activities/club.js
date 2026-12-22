// Club at the SAC: either draft the club mail (fill the blanks against the clock)
// or ask a junior whether the work is done.
import { h, wait, pick, shuffle, timerBar } from './overlay.js';
import { CLUB_MAIL, JUNIOR_NAMES, JUNIOR_REPLIES } from '../content/dialogue.js';

async function mail(root) {
  const t = timerBar(10000);
  const body = h('div', { class: 'mail' });
  const opts = h('div', { class: 'row' });
  root.append(h('div', { class: 'panel' }, h('h2', {}, '✉️ DRAFT THE CLUB MAIL'), h('p', { class: 'sub' }, 'Pick the right tone for each line before time runs out.'), t.el, body, opts));
  body.append(h('div', {}, h('b', {}, 'To: '), 'fest-core@bits'), h('div', {}, h('b', {}, 'Subject: '), 'Fest posters: deadline tonight'));
  let gain = 0; let timeUp = false;
  t.done.then(() => { timeUp = true; });
  for (const line of CLUB_MAIL) {
    const blank = h('div', { class: 'blank' }, `[${line.slot}]`);
    body.append(blank);
    const picked = await Promise.race([
      new Promise((r) => opts.replaceChildren(...shuffle(line.opts).map((o) => h('button', { onclick: () => r(o) }, o[0])))),
      t.done.then(() => null),
    ]);
    if (!picked || timeUp) { blank.textContent = '…'; break; }
    blank.textContent = picked[0]; blank.classList.add(picked[1] >= 10 ? 'good' : 'meh');
    gain += picked[1];
  }
  t.cancel(); opts.replaceChildren();
  body.append(h('div', { class: 'muted' }, timeUp ? '⏰ Sent half-written…' : '📨 Sent!'));
  await wait(1200);
  return { gain };
}

async function junior(root, ctx) {
  const name = pick(JUNIOR_NAMES);
  const chat = h('div', { class: 'chat wa' });
  const actions = h('div', { class: 'row' });
  root.append(h('div', { class: 'panel' }, h('h2', {}, `💬 ${name.toUpperCase()} (JUNIOR)`), h('p', { class: 'sub' }, 'Is the fest work done?'), chat, actions));
  chat.append(h('div', { class: 'bubble me' }, 'Hey! Is the fest work done? 🙏'));
  await wait(900);
  const roll = Math.random();
  const outcome = roll < 0.5 ? 'done' : roll < 0.8 ? 'almost' : 'seen';
  if (outcome === 'seen') {
    chat.append(h('div', { class: 'muted' }, '✓✓ Seen 2:47 PM'));
    await wait(1400);
    chat.append(h('div', { class: 'muted' }, `${name} left you on seen. 💀`));
    await wait(1000);
    return { gain: 0 };
  }
  chat.append(h('div', { class: 'bubble them' }, pick(JUNIOR_REPLIES[outcome])));
  if (outcome === 'done') { await wait(1000); return { gain: 40 }; }
  const nudge = await new Promise((r) => actions.replaceChildren(
    h('button', { class: 'primary', onclick: () => r(true) }, 'Nudge: "pls finish today 🙏" (takes 30 min)'),
    h('button', { onclick: () => r(false) }, 'Okay, cool'),
  ));
  actions.replaceChildren();
  if (!nudge) { await wait(400); return { gain: 20 }; }
  chat.append(h('div', { class: 'bubble me' }, 'Pls finish today 🙏'));
  ctx.spendGameMinutes?.(30);
  await wait(900);
  chat.append(h('div', { class: 'bubble them' }, 'Done now! Sorry for the delay 😅'));
  await wait(900);
  return { gain: 40 };
}

export function run(root, ctx) {
  return Math.random() < 0.5 ? mail(root) : junior(root, ctx);
}
