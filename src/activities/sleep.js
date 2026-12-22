// Sleep in your bed: your phone keeps buzzing. Don't touch anything for 4 seconds.
import { h, wait, pick, timerBar } from './overlay.js';

const NOTIFS = ['Discord: 47 new messages', 'Mom: call me when free', 'GitHub: build failed on main', 'Club group: URGENT fest meeting', 'Swiggy: 60% off at ANC??', 'Junior: bhaiya/didi one doubt', 'Instagram: you have a memory', 'Spotify: your Wrapped is ready'];

export async function run(root) {
  const phone = h('div', { class: 'phone' }, h('div', { class: 'phone-notch' }));
  const msg = h('div', { class: 'sleep-msg' }, 'Lights off. Fairy lights glowing. DON\u2019T touch your phone… (no keys, no clicks)');
  const t = timerBar(4000);
  root.append(h('div', { class: 'panel sleep' }, h('h2', {}, '💤 SLEEP'), msg, t.el, h('div', { class: 'sleepbox' }, h('div', { class: 'zzz' }, 'Z z z'), phone)));
  let touched = false;
  const fail = (e) => { if (e?.type === 'keydown' && e.repeat) return; touched = true; };
  await wait(150);
  window.addEventListener('keydown', fail, true);
  root.addEventListener('pointerdown', fail, true);
  let buzzing = true;
  (async () => { while (buzzing) { phone.append(h('div', { class: 'notif' }, pick(NOTIFS))); phone.classList.add('buzz'); await wait(250); phone.classList.remove('buzz'); await wait(450); } })();
  await Promise.race([t.done, new Promise((r) => { const iv = setInterval(() => { if (touched) { clearInterval(iv); r(); } }, 30); })]);
  buzzing = false;
  window.removeEventListener('keydown', fail, true);
  root.removeEventListener('pointerdown', fail, true);
  t.cancel();
  msg.textContent = touched ? '📱 You picked up the phone… 2 hours of reels later, no sleep.' : '😴 Slept like a baby. Sleep restored!';
  await wait(1300);
  return { gain: touched ? 0 : 35 };
}
