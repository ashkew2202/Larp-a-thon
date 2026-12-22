// "Do not go there" signboards around Birla Balika Vidyapeeth and Meera Bhawan.
// Walk up and press E for a close-up.
export const WARNING_SIGNS = [
  { x: 474, y: 778, style: 'red', title: 'BEWARE', lines: ['MEERA BHAWAN AHEAD'] },
  { x: 300, y: 818, style: 'yellow', title: 'CAUTION', lines: ['MEERA BHAWAN AHEAD', 'HOSTEL WARDEN ON PATROL'] },
  { x: 274, y: 935, style: 'wood', title: 'TURN BACK', lines: ['MEERA BHAWAN AHEAD', 'ANC IS THE OTHER WAY'] },
  { x: 474, y: 935, style: 'red', title: 'BEWARE', lines: ['MEERA BHAWAN AHEAD', 'GUARD DOGS ON DUTY'] },
  { x: 365, y: 990, style: 'yellow', title: 'LAST WARNING', lines: ['MEERA BHAWAN AHEAD', 'NO ENTRY FOR BOYS'] },
  { x: 274, y: 1062, style: 'wood', title: 'YOU WERE WARNED', lines: ['THIS IS MEERA BHAWAN', 'GO BACK TO KRISHNA'] },
];

const STYLES = {
  red: { board: 0xd81e1e, inner: 0xffffff, mark: 0xffffff },
  yellow: { board: 0xf2c31b, inner: 0x111111, mark: 0x111111 },
  wood: { board: 0x8a5a2b, inner: 0xf0d9a8, mark: 0x3a2410 },
};

export function makeSignTexture(scene) {
  for (const [name, c] of Object.entries(STYLES)) {
    const key = `warnSign_${name}`;
    if (scene.textures.exists(key)) continue;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x5a3a1a).fillRect(6, 14, 3, 14).fillRect(19, 14, 3, 14);   // posts
    g.fillStyle(0x111111).fillRect(0, 0, 28, 16);                            // border
    g.fillStyle(c.board).fillRect(1, 1, 26, 14);
    g.fillStyle(c.inner).fillRect(3, 3, 22, 10);
    g.fillStyle(c.board).fillRect(4, 4, 20, 8);
    g.fillStyle(c.mark);
    if (name === 'yellow') g.fillRect(13, 5, 2, 4).fillRect(13, 10, 2, 1);  // "!"
    else if (name === 'wood') g.fillRect(6, 6, 9, 1).fillRect(6, 9, 13, 1); // painted text
    else g.fillRect(7, 7, 14, 2);                                            // no-entry bar
    g.generateTexture(key, 28, 28);
    g.destroy();
  }
}

export function openSignCard(sign, onClose) {
  const root = document.getElementById('signView');
  root.innerHTML = `<div class="sign-card"><div class="sign-board ${sign.style}"><div class="sign-title">${sign.style === 'yellow' ? '⚠' : sign.style === 'wood' ? '' : '⛔'} ${sign.title} ${sign.style === 'yellow' ? '⚠' : sign.style === 'wood' ? '' : '⛔'}</div>${sign.lines.map((l) => `<div class="sign-line">${l}</div>`).join('')}<div class="sign-foot">— CHIEF WARDEN, MEERA BHAWAN</div></div><div class="sign-posts"><i></i><i></i></div><div class="sign-hint">E / Esc to step back</div></div>`;
  root.hidden = false;
  const close = () => { root.hidden = true; root.innerHTML = ''; window.removeEventListener('keydown', key, true); onClose(); };
  const key = (e) => { if (['Escape', 'e', 'E'].includes(e.key)) { e.stopPropagation(); close(); } };
  setTimeout(() => window.addEventListener('keydown', key, true), 50);
  root.onclick = close;
  return close;
}
