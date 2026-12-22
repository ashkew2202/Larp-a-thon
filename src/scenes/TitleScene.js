import { drawClockTower, drawPlayer } from '../art/draw.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const g = this.add.graphics();
    g.fillGradientStyle(0xf6a95c, 0xf6a95c, 0x5b7fc7, 0x5b7fc7, 1).fillRect(0, 0, 1280, 720);
    g.fillStyle(0x6f9e57).fillRect(0, 600, 1280, 120);
    g.fillStyle(0xd8c49a).fillRect(560, 600, 160, 120);

    const tower = drawClockTower(this, 640, 660, 1.08);
    tower.setTime(8, 0);
    const p = drawPlayer(this);
    p.setPosition(780, 700).setScale(1.6);

    this.add.text(640, 70, 'LiveLarper', {
      fontFamily: 'Arial Black, Arial', fontSize: '84px', color: '#ffffff',
      stroke: '#1d2a4a', strokeThickness: 10,
    }).setOrigin(0.5);
    this.add.text(640, 140, 'Juggle your BITS Pilani week. Academics, projects, club, family, fun, sleep.', {
      fontFamily: 'Segoe UI, Arial', fontSize: '22px', color: '#ffffff', stroke: '#1d2a4a', strokeThickness: 4,
    }).setOrigin(0.5);

    const box = this.add.text(150, 360,
      'WASD / Arrows  walk\nE  do the activity here\nP  call home\nQ  crack open LARP JUICE\n     then click up to 3 plates\n     to multitask', {
        fontFamily: 'Consolas, monospace', fontSize: '18px', color: '#ffffff',
        backgroundColor: '#1d2a4acc', padding: { x: 14, y: 12 }, lineSpacing: 6,
      }).setOrigin(0.5);
    box.setX(190);

    const start = this.add.text(1040, 420, 'Press SPACE to start', {
      fontFamily: 'Arial Black, Arial', fontSize: '28px', color: '#b9ff7a', stroke: '#1d2a4a', strokeThickness: 6,
    }).setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.35, yoyo: true, repeat: -1, duration: 650 });
    this.tweens.add({ targets: p, y: 696, yoyo: true, repeat: -1, duration: 320 });

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Campus'));
    this.input.once('pointerdown', () => this.scene.start('Campus'));
  }
}
