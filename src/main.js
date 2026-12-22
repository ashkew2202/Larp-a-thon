import { TitleScene } from './scenes/TitleScene.js';
import { CampusScene } from './scenes/CampusScene.js';
import { HudScene } from './scenes/HudScene.js';
import { EndScene } from './scenes/EndScene.js';
import { RoomScene } from './scenes/RoomScene.js';

function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720, 1.25);
  document.getElementById('stage').style.setProperty('--scale', s.toFixed(3));
}
window.addEventListener('resize', fit);
fit();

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
