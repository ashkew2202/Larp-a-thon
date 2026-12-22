// Phone / tablet controls: a joystick (left thumb) and action buttons (right
// thumb). They press the same keys as a keyboard, so the game logic is shared.
export const IS_TOUCH = (() => {
  const q = new URLSearchParams(location.search);
  if (q.has('touch')) return true;
  return window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
})();

const KEYS = {
  w: ['w', 'KeyW', 87], a: ['a', 'KeyA', 65], s: ['s', 'KeyS', 83], d: ['d', 'KeyD', 68],
  e: ['e', 'KeyE', 69], p: ['p', 'KeyP', 80], n: ['n', 'KeyN', 78], q: ['q', 'KeyQ', 81],
  m: ['m', 'KeyM', 77], esc: ['Escape', 'Escape', 27],
};
const send = (type, k) => {
  const [key, code, keyCode] = KEYS[k];
  window.dispatchEvent(new KeyboardEvent(type, { key, code, keyCode, which: keyCode, bubbles: true }));
};
const tap = (k) => { send('keydown', k); setTimeout(() => send('keyup', k), 90); };

export function installTouch() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');
  const root = document.createElement('div');
  root.id = 'touchUI';
  root.innerHTML = `
    <div class="joy"><div class="joy-knob"></div></div>
    <div class="tbtns">
      <button data-k="e" class="big">E<small>USE</small></button>
      <button data-k="p">📞<small>HOME</small></button>
      <button data-k="n">🗺<small>MAP</small></button>
      <button data-k="q">🥤<small>JUICE</small></button>
      <button data-k="m">🎧<small>MUSIC</small></button>
      <button data-k="esc">✖<small>BACK</small></button>
      <button class="tfull" aria-label="Fullscreen">⛶<small>FULL</small></button>
    </div>
    <div id="rotate"><div>📱↻<br>Turn your phone sideways to play</div></div>`;
  document.body.append(root);

  for (const b of root.querySelectorAll('.tbtns button[data-k]')) {
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); b.classList.add('on'); tap(b.dataset.k); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => b.classList.remove('on'));
  }
  root.querySelector('.tfull').addEventListener('click', () => {
    const el = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el).then?.(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch?.(() => {});
  });

  // joystick -> WASD held down
  const joy = root.querySelector('.joy'), knob = root.querySelector('.joy-knob');
  const held = new Set();
  let id = null;
  const setDir = (dx, dy) => {
    const want = new Set();
    const dead = 0.32;
    if (dx < -dead) want.add('a'); if (dx > dead) want.add('d');
    if (dy < -dead) want.add('w'); if (dy > dead) want.add('s');
    for (const k of held) if (!want.has(k)) { send('keyup', k); held.delete(k); }
    for (const k of want) if (!held.has(k)) { send('keydown', k); held.add(k); }
  };
  const move = (ev) => {
    const r = joy.getBoundingClientRect();
    const R = r.width / 2;
    let dx = (ev.clientX - r.left - R) / R, dy = (ev.clientY - r.top - R) / R;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
    setDir(dx, dy);
  };
  const end = () => { id = null; knob.style.transform = ''; setDir(0, 0); };
  joy.addEventListener('pointerdown', (ev) => { ev.preventDefault(); id = ev.pointerId; try { joy.setPointerCapture(id); } catch { /* not a live pointer */ } move(ev); });
  joy.addEventListener('pointermove', (ev) => { if (ev.pointerId === id) move(ev); });
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);

  // a game loaded in portrait has the wrong shape once turned: reload to refit
  const landscape = () => window.innerWidth >= window.innerHeight;
  let wasLandscape = landscape();
  window.addEventListener('resize', () => {
    if (landscape() !== wasLandscape) { wasLandscape = landscape(); if (wasLandscape && !window.__started) location.reload(); }
  });

  // hide the pad while a tap-based screen (activity, map, sign) is open
  const screens = ['overlay', 'mapView', 'signView'].map((s) => document.getElementById(s));
  setInterval(() => {
    const busy = screens.some((el) => el && !el.hidden);
    if (busy && held.size) setDir(0, 0);
    root.classList.toggle('busy', busy);
  }, 150);
}
