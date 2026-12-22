import { makeTitleTextures, makeTowerTexture, makeCharacterTextures } from '../art/pixel.js';
import { FONT } from './CampusScene.js';
import { GW, DX } from '../screen.js';
import { IS_TOUCH } from '../ui/touch.js';
import { afterTitle } from '../logic/flow.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    makeTitleTextures(this);
    makeTowerTexture(this);
    makeCharacterTextures(this);

    // world layer at 3x zoom (427x240 px of pixel art)
    const bg = this.add.image(0, 0, 'title_bg').setOrigin(0);
    const tower = this.add.image(214, 215, 'tower').setOrigin(0.5, 1);
    const hero = this.add.sprite(290, 240, 'p_down_0').setOrigin(0.5, 1).play('walk_down');
    hero.anims.timeScale = 0.6;
    const cam = this.cameras.main;
    cam.setZoom(Math.max(3, GW / 427)).centerOn(213.5, 120).setRoundPixels(true);

    // UI layer at 1x
    const title = this.add.text(255, 110, 'LIVE\nLARPER', {
      fontFamily: FONT, fontSize: '50px', color: '#ffffff', stroke: '#1d2a4a', strokeThickness: 10, align: 'center', lineSpacing: 10,
    }).setOrigin(0.5);
    const sub = this.add.text(1030 + DX, 110, 'JUGGLE YOUR\nBITS PILANI\nWEEK', {
      fontFamily: FONT, fontSize: '18px', color: '#ffe9a8', stroke: '#1d2a4a', strokeThickness: 6, align: 'center', lineSpacing: 10,
    }).setOrigin(0.5);
    const help = this.add.text(24, IS_TOUCH ? 200 : 612, (IS_TOUCH ? [
      'JOYSTICK MOVE   E USE   HOME CALL FAMILY',
      'MAP TRAVEL   JUICE BOOST, THEN TAP 3 PLATES',
    ] : [
      'WASD MOVE  E ACTIVITY  P CALL HOME  N MAP  M MUSIC',
      'Q LARP JUICE, THEN CLICK UP TO 3 PLATES',
    ]).join('\n'), {
      fontFamily: FONT, fontSize: '10px', color: '#ffffff', backgroundColor: '#1d2a4add',
      padding: { x: 10, y: 10 }, lineSpacing: 8,
    });
    const start = this.add.text(IS_TOUCH ? GW / 2 : 1050 + DX, IS_TOUCH ? 560 : 650, IS_TOUCH ? 'TAP TO START' : 'PRESS SPACE', {
      fontFamily: FONT, fontSize: '22px', color: '#b9ff7a', stroke: '#1d2a4a', strokeThickness: 8,
    }).setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });

    const ui = this.cameras.add(0, 0, GW, 720);
    const uiObjs = [title, sub, help, start];
    cam.ignore(uiObjs);
    ui.ignore([bg, tower, hero]);

    const go = () => this.scene.start(afterTitle());
    this.input.keyboard.once('keydown-SPACE', go);
    this.input.once('pointerdown', go);
  }
}
