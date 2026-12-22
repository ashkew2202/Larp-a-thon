// "Do not go there" signboards around Birla Balika Vidyapeeth and Meera Bhawan.
// Walk up and press E for a close-up.
export const WARNING_SIGNS = [
  { x: 474, y: 772, title: 'NO ENTRY', lines: ['BIRLA BALIKA VIDYAPEETH', 'GIRLS SCHOOL AHEAD', 'BITSIANS TURN BACK'] },
  { x: 474, y: 884, title: 'WARNING', lines: ['YOU ARE BEING WATCHED', 'BY 3 GUARDS, 2 DOGS', 'AND 1 VERY ANGRY PRINCIPAL'] },
  { x: 474, y: 992, title: 'RESTRICTED', lines: ['MEERA BHAWAN', 'AUTHORISED PERSONNEL ONLY', 'BOYS WILL BE REPORTED TO THE WARDEN'] },
  { x: 274, y: 850, title: 'STOP', lines: ['RESTRAINING ORDER IN EFFECT', 'MINIMUM DISTANCE: 100 M', 'VIOLATORS: DISCO (DISCIPLINARY COMMITTEE)'] },
  { x: 274, y: 1004, title: 'DO NOT ENTER', lines: ['MEERA BHAWAN ZONE', 'NO BOYS AFTER 6 PM', 'NO BOYS BEFORE 6 PM EITHER'] },
  { x: 365, y: 978, title: 'TURN BACK', lines: ['THIS IS NOT THE WAY TO ANC', "NOR TO C'NOT", 'NOR TO ANYWHERE YOU SHOULD BE'] },
];

export function makeSignTexture(scene) {
  if (scene.textures.exists('warnSign')) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  g.fillStyle(0x5a3a1a).fillRect(6, 14, 3, 14).fillRect(19, 14, 3, 14);        // posts
  g.fillStyle(0x111111).fillRect(0, 0, 28, 16);                                 // border
  g.fillStyle(0xd81e1e).fillRect(1, 1, 26, 14);                                 // red board
  g.fillStyle(0xffffff).fillRect(3, 3, 22, 10);
  g.fillStyle(0xd81e1e).fillRect(4, 4, 20, 8);
  g.fillStyle(0xffffff).fillRect(7, 7, 14, 2);                                  // "no entry" bar
  g.generateTexture('warnSign', 28, 28);
  g.destroy();
}

export function openSignCard(sign, onClose) {
  const root = document.getElementById('signView');
  root.innerHTML = `<div class="sign-card"><div class="sign-board"><div class="sign-title">⛔ ${sign.title} ⛔</div>${sign.lines.map((l) => `<div class="sign-line">${l}</div>`).join('')}<div class="sign-foot">— BY ORDER OF THE CHIEF WARDEN, BITS PILANI</div></div><div class="sign-posts"><i></i><i></i></div><div class="sign-hint">E / Esc to step back</div></div>`;
  root.hidden = false;
  const close = () => { root.hidden = true; root.innerHTML = ''; window.removeEventListener('keydown', key, true); onClose(); };
  const key = (e) => { if (['Escape', 'e', 'E'].includes(e.key)) { e.stopPropagation(); close(); } };
  setTimeout(() => window.addEventListener('keydown', key, true), 50);
  root.onclick = close;
  return close;
}
