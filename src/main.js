import { TitleScene } from './scenes/TitleScene.js';
import { CampusScene } from './scenes/CampusScene.js';
import { HudScene } from './scenes/HudScene.js';
import { EndScene } from './scenes/EndScene.js';
import { RoomScene } from './scenes/RoomScene.js';

// Fill the browser window at 16:9, whatever its size (letterboxed, never cropped).
function fit() {
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const s = Math.floor(Math.min(vw / 1280, vh / 720) * 1000) / 1000;
  document.getElementById('stage').style.setProperty('--scale', s.toFixed(3));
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
