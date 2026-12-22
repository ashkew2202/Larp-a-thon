// Fun at an eatery: your craving flashes; click it on the menu within 3 seconds.
import { h, wait, pick, shuffle, timerBar } from './overlay.js';

const MENUS = {
  ANC: ['Maggi', 'Egg roll', 'Cold coffee', 'Aloo paratha', 'Chicken roll', 'Lassi', 'Paneer roll', 'Masala chai'],
  "C'not": ['Momos', 'Oreo shake', 'Veg sandwich', 'Pizza slice', 'Kulhad chai', 'Pav bhaji', 'Burger', 'Kachori'],
  FM: ['Grilled sandwich', 'Fresh juice', 'White pasta', 'Brownie', 'Iced tea', 'Fries', 'Wrap', 'Pastry'],
};

export async function run(root, ctx) {
  const place = MENUS[ctx.place] ? ctx.place : 'ANC';
  const items = shuffle(MENUS[place]);
  const want = pick(items);
  const t = timerBar(3000);
  const msg = h('p', { class: 'sub' }, 'Quick, order before the line moves!');
  let chosen = null;
  const grid = h('div', { class: 'menu' }, items.map((it) => h('button', { onclick: () => { chosen = it; } }, it)));
  root.append(h('div', { class: 'panel' }, h('h2', {}, `🍜 ${place.toUpperCase()}`), h('div', { class: 'crave' }, 'Craving: ', h('b', {}, want)), msg, t.el, grid));
  await Promise.race([t.done, new Promise((r) => { const iv = setInterval(() => { if (chosen) { clearInterval(iv); r(); } }, 30); })]);
  t.cancel();
  grid.querySelectorAll('button').forEach((b) => (b.disabled = true));
  const ok = chosen === want;
  msg.textContent = ok ? `😋 ${want}! Exactly what you needed.` : chosen ? `🙃 Got ${chosen} instead… still fun.` : '⏳ Too slow, grabbed whatever was left.';
  ctx.onJuiceBonus?.(15);
  await wait(1100);
  return { gain: ok ? 30 : 10 };
}
