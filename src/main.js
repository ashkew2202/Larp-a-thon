import { TitleScene } from './scenes/TitleScene.js';
import { CampusScene } from './scenes/CampusScene.js';
import { HudScene } from './scenes/HudScene.js';
import { EndScene } from './scenes/EndScene.js';

function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720, 1.25);
  document.getElementById('stage').style.setProperty('--scale', s.toFixed(3));
}
window.addEventListener('resize', fit);
fit();

// eslint-disable-next-line no-undef
new Phaser.Game({
  type: Phaser.AUTO,
  width: 1280,
  height: 720,
  parent: 'game',
  backgroundColor: '#7fb069',
  scene: [TitleScene, CampusScene, HudScene, EndScene],
});
