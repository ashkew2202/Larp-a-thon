// Dev at your desk: your projects are all open at once and bugs keep popping
// up across them. Squash as many as you can in 7 seconds.
import { h, wait, shuffle, timerBar } from './overlay.js';
import { laptop, win } from './laptop.js';

const PROJECTS = ['Swiggy-Sense', 'Wispr-Galla', 'Tether', 'ServerlessBench', 'pepFinder', 'Percept', 'Radar', 'Cloud-Security-Ingester', 'LiveLarper'];
const ERRORS = ['TypeError: undefined', 'build failed', '404 on /api', 'merge conflict', 'segfault', 'CORS blocked', 'flaky test', 'NaN everywhere'];
const MS = 7000;

export async function run(root, ctx) {
  const screen = laptop(root, { title: 'Juggling projects', active: 'Terminal' });
  const projects = shuffle(PROJECTS).slice(0, 4);
  let squashed = 0;
  const score = h('b', {}, '0');
  const t = timerBar(MS);
  const wins = projects.map((p) => {
    const body = h('div', { class: 'dev-pane' }, h('pre', {}, `~/${p} $ npm run dev\n> ready`));
    return { p, body, el: win(p, body) };
  });
  screen.append(h('div', { class: 'lt-head' }, h('span', {}, 'Click the 🐛 bugs before they spread!  Squashed: ', score)), t.el,
    h('div', { class: 'dev-grid' }, wins.map((w) => w.el)));

  const life = ctx.sleepLow ? 1600 : 2400; // tired = bugs vanish sooner
  let over = false;
  const spawn = async () => {
    while (!over) {
      const w = wins[Math.floor(Math.random() * wins.length)];
      const bug = h('button', { class: 'bug', title: 'squash' }, '🐛');
      bug.style.left = `${4 + Math.random() * 62}%`; bug.style.top = `${18 + Math.random() * 40}%`;
      const err = h('div', { class: 'dev-err' }, `✖ ${ERRORS[Math.floor(Math.random() * ERRORS.length)]}`);
      bug.onpointerdown = () => { if (bug.disabled) return; squashed++; score.textContent = squashed; bug.textContent = '💥'; bug.disabled = true; err.remove(); setTimeout(() => bug.remove(), 150); };
      w.body.append(err, bug);
      setTimeout(() => { if (!bug.disabled) { bug.remove(); err.classList.add('stale'); } }, life);
      await wait(ctx.juice ? 260 : 420);
    }
  };
  spawn();
  await t.done;
  over = true;
  screen.querySelectorAll('.bug').forEach((b) => (b.disabled = true));
  screen.append(h('div', { class: 'lt-result' }, `Shipped fixes in ${projects.join(', ')}: ${squashed} bugs squashed`));
  await wait(1200);
  return { gain: Math.min(45, squashed * 5) };
}
