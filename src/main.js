import { TitleScene } from './scenes/TitleScene.js';
import { CampusScene } from './scenes/CampusScene.js';
import { HudScene } from './scenes/HudScene.js';
import { EndScene } from './scenes/EndScene.js';
import { RoomScene } from './scenes/RoomScene.js';

// Fill the entire browser window, edge to edge (stretches slightly if the
// window isn't 16:9; F for fullscreen gives an exact fit on a 16:9 screen).
function fit() {
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const st = document.getElementById('stage').style;
  st.setProperty('--sx', (vw / 1280).toFixed(4));
  st.setProperty('--sy', (vh / 720).toFixed(4));
}
window.addEventListener('resize', fit);
window.visualViewport?.addEventListener('resize', fit);
document.addEventListener('fullscreenchange', fit);
fit();
// F: toggle fullscreen
window.addEventListener('keydown', (e) => {
  if ((e.key === 'f' || e.key === 'F') && !e.target.closest?.('textarea, input')) {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.();
  }
});

// Wait for the pixel fonts so Phaser text renders with them.
Promise.race([
  Promise.all([document.fonts.load('16px "Press Start 2P"'), document.fonts.load('20px "VT323"')]),
  new Promise((r) => setTimeout(r, 2500)),
]).finally(() => {
  new Phaser.Game({
    type: Phaser.AUTO,
    width: 1280,
    height: 720,
    parent: 'game',
    backgroundColor: '#0e1320',
    pixelArt: true,
    roundPixels: true,
    scene: [TitleScene, CampusScene, HudScene, RoomScene, EndScene],
  });
});
