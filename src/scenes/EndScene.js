import { DEADLINES } from '../logic/deadlines.js';
import { drawClockTower } from '../art/draw.js';

export class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create({ game, result }) {
    this.add.graphics().fillStyle(0x0e1320).fillRect(0, 0, 1280, 720);
    drawClockTower(this, 1100, 700, 1).container.setAlpha(0.35);
    const burnout = game.over === 'burnout';
    this.add.text(640, 90, burnout ? 'BURNOUT 🫠' : 'YOU SURVIVED THE WEEK 🎉', {
      fontFamily: 'Arial Black, Arial', fontSize: '54px', color: burnout ? '#ff6b6b' : '#b9ff7a',
    }).setOrigin(0.5);
    this.add.text(640, 150, burnout ? 'Stress hit 100. Even LiveLarpers need a break.' : 'Friday, 2 AM. Somehow you juggled it all.', {
      fontFamily: 'Segoe UI, Arial', fontSize: '22px', color: '#cdd6e6',
    }).setOrigin(0.5);

    const lines = DEADLINES.map((d) => {
      const v = game.deadlines[d.id];
      const mark = v === true ? '✅' : v === false ? '❌' : '⏳';
      return `${mark}  ${d.label}`;
    });
    this.add.text(360, 230, ['Deadlines', '', ...lines].join('\n'), {
      fontFamily: 'Segoe UI, Arial', fontSize: '22px', color: '#ffffff', lineSpacing: 8,
    });
    this.add.text(700, 230, [
      'Score', '',
      `Deadlines met   ${result.met} × 100`,
      `Avg plate level  +${Math.round(result.avgPlate)}`,
      `Stress           −${Math.round(result.stress)}`,
      '',
      `TOTAL  ${result.total}`,
    ].join('\n'), { fontFamily: 'Consolas, monospace', fontSize: '22px', color: '#ffffff', lineSpacing: 8 });

    this.add.text(640, 640, 'Press SPACE to play again', {
      fontFamily: 'Arial Black, Arial', fontSize: '26px', color: '#b9ff7a',
    }).setOrigin(0.5);
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Campus'));
  }
}
