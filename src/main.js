import { TitleScene } from './scenes/TitleScene.js';
import { CampusScene } from './scenes/CampusScene.js';
import { HudScene } from './scenes/HudScene.js';
import { EndScene } from './scenes/EndScene.js';
import { RoomScene } from './scenes/RoomScene.js';
import { HowToScene } from './scenes/HowToScene.js';
import { CreditsScene } from './scenes/CreditsScene.js';
import { GW, GH } from './screen.js';
import { installTouch, IS_TOUCH } from './ui/touch.js';

installTouch();

// Scale evenly to fit the window (no stretching). GW already matches the
// window's shape, so this fills the screen; F toggles fullscreen.
function fit() {
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  const st = document.getElementById('stage').style;
  st.setProperty('--gw', `${GW}px`);
  st.setProperty('--scale', Math.min(vw / GW, vh / GH).toFixed(4));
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
    width: GW,
    height: GH,
    parent: 'game',
    backgroundColor: '#0e1320',
    pixelArt: true,
    roundPixels: true,
    scene: [TitleScene, HowToScene, CampusScene, HudScene, RoomScene, EndScene, CreditsScene],
  });
});
