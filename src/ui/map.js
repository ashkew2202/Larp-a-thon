// Campus map (N): the whole campus, your position, and places you can
// travel to by auto (costs game time).
const MAX_W = 860, MAX_H = 540; // must fit under the HUD in the 720 px tall stage

export function openMap({ image, worldW, worldH, player, places, onTravel, onClose }) {
  const root = document.getElementById('mapView');
  const W_PX = Math.min(MAX_W, Math.round((MAX_H * worldW) / worldH));
  const hpx = Math.round((W_PX * worldH) / worldW);
  root.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'map-wrap';
  wrap.innerHTML = `<div class="map-head"><b>🗺 BITS PILANI</b><span>Click a place to take an auto there (10 min) · N / Esc to close</span></div>`;
  const board = document.createElement('div');
  board.className = 'map-board';
  board.style.width = `${W_PX}px`; board.style.height = `${hpx}px`;
  const img = document.createElement('img');
  img.src = image; img.width = W_PX; img.height = hpx;
  board.append(img);
  const at = (x, y, el) => { el.style.left = `${(x / worldW) * 100}%`; el.style.top = `${(y / worldH) * 100}%`; board.append(el); };
  for (const p of places) {
    const b = document.createElement('button');
    b.className = `map-pin ${p.kind || ''}`;
    b.innerHTML = `<i>${p.icon}</i><span>${p.label}</span>`;
    b.onclick = () => onTravel(p);
    at(p.x, p.y, b);
  }
  const me = document.createElement('div');
  me.className = 'map-me'; me.textContent = 'YOU';
  at(player.x, player.y, me);
  wrap.append(board);
  root.append(wrap);
  root.hidden = false;
  const key = (e) => { if (e.key === 'Escape' || e.key === 'n' || e.key === 'N') { e.stopPropagation(); close(); } };
  const close = () => { root.hidden = true; root.innerHTML = ''; window.removeEventListener('keydown', key, true); onClose(); };
  setTimeout(() => window.addEventListener('keydown', key, true), 0);
  root.onclick = (e) => { if (e.target === root) close(); };
  return close;
}
