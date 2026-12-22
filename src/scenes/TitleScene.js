import { makeTitleTextures, makeTowerTexture, makeCharacterTextures } from '../art/pixel.js';
import { FONT } from './CampusScene.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    makeTitleTextures(this);
    makeTowerTexture(this);
    makeCharacterTextures(this);

    // world layer at 3x zoom (427x240 px of pixel art)
    const bg = this.add.image(0, 0, 'title_bg').setOrigin(0);
    const tower = this.add.image(214, 207, 'tower').setOrigin(0.5, 1);
    const hero = this.add.sprite(262, 236, 'p_down_0').setOrigin(0.5, 1).play('walk_down');
    hero.anims.timeScale = 0.6;
    const cam = this.cameras.main;
    cam.setZoom(3).centerOn(213.5, 120).setRoundPixels(true);

    // UI layer at 1x
    const title = this.add.text(640, 70, 'LIVELARPER', {
      fontFamily: FONT, fontSize: '56px', color: '#ffffff', stroke: '#1d2a4a', strokeThickness: 10,
    }).setOrigin(0.5);
    const sub = this.add.text(640, 130, 'JUGGLE YOUR BITS PILANI WEEK', {
      fontFamily: FONT, fontSize: '16px', color: '#ffe9a8', stroke: '#1d2a4a', strokeThickness: 6,
    }).setOrigin(0.5);
    const help = this.add.text(24, 612, [
      'WASD MOVE   E ACTIVITY   P CALL HOME',
      'Q LARP JUICE, THEN CLICK UP TO 3 PLATES',
    ].join('\n'), {
      fontFamily: FONT, fontSize: '10px', color: '#ffffff', backgroundColor: '#1d2a4add',
      padding: { x: 10, y: 10 }, lineSpacing: 8,
    });
    const start = this.add.text(1050, 650, 'PRESS SPACE', {
      fontFamily: FONT, fontSize: '22px', color: '#b9ff7a', stroke: '#1d2a4a', strokeThickness: 8,
    }).setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });

    const ui = this.cameras.add(0, 0, 1280, 720);
    const uiObjs = [title, sub, help, start];
    cam.ignore(uiObjs);
    ui.ignore([bg, tower, hero]);

    const go = () => this.scene.start('Campus');
    this.input.keyboard.once('keydown-SPACE', go);
    this.input.once('pointerdown', go);
  }
}
