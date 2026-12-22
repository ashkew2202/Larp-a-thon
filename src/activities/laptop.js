// The laptop screen frame shared by your desk (Dev) and the Library (Academics):
// a black bezel, a desktop with windows, and a taskbar with your usual apps.
import { h } from './overlay.js';

export function laptop(root, { title, active }) {
  const apps = [['✳', 'Claude'], ['🦁', 'Brave'], ['>_', 'Terminal'], ['♫', 'Spotify'], ['🎙', 'Wispr Flow'], ['G', 'Gemini']];
  const screen = h('div', { class: 'lt-screen' });
  const clock = h('span', { class: 'lt-clock' }, '🔋 12%');
  const bar = h('div', { class: 'lt-bar' },
    h('span', { class: 'lt-start' }, '⊞'),
    apps.map(([icon, name]) => h('span', { class: `lt-app${name === active ? ' on' : ''}`, title: name }, icon)),
    h('span', { class: 'lt-title' }, title), clock);
  root.append(h('div', { class: 'laptop' }, h('div', { class: 'lt-bezel' }, h('div', { class: 'lt-cam' }), screen, bar), h('div', { class: 'lt-base' })));
  return screen;
}

export function win(title, ...kids) {
  return h('div', { class: 'lt-win' }, h('div', { class: 'lt-winbar' }, h('i'), h('i'), h('i'), h('span', {}, title)), h('div', { class: 'lt-winbody' }, ...kids));
}
