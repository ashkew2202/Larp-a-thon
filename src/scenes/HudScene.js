import { PLATES, PLATE_INFO, WARN } from '../config.js';
import { toDayTime } from '../logic/clock.js';

const BAR_W = 128;
const SHORT = { academics: 'ACADS', dev: 'DEV', club: 'CLUB', family: 'FAMILY', fun: 'FUN', sleep: 'SLEEP' };

export class HudScene extends Phaser.Scene {
  constructor() { super('Hud'); }

  create() {
    this.add.graphics().fillStyle(0x0e1320, 0.88).fillRect(0, 0, 1280, 74);
    this.bars = {};
    PLATES.forEach((p, i) => {
      const x = 14 + i * 148;
      const label = this.add.text(x, 8, `${PLATE_INFO[p].icon} ${SHORT[p]}`, {
        fontFamily: '"Press Start 2P"', fontSize: '9px', color: '#dfe6f3',
      });
      const g = this.add.graphics();
      const hit = this.add.zone(x + BAR_W / 2, 37, BAR_W + 10, 60).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this.scene.get('Campus').onPlateClicked(p));
      this.bars[p] = { x, g, label };
    });
    this.stressLabel = this.add.text(910, 8, 'STRESS', { fontFamily: '"Press Start 2P"', fontSize: '9px', color: '#ffb4b4' });
    this.stressG = this.add.graphics();
    this.clock = this.add.text(1060, 10, '', { fontFamily: '"Press Start 2P"', fontSize: '13px', color: '#ffffff' });
    this.clockSub = this.add.text(1060, 40, '', { fontFamily: '"Press Start 2P"', fontSize: '8px', color: '#9fb0cc' });

    // Larp Juice can
    this.canG = this.add.graphics();
    this.canLabel = this.add.text(1238, 62, '', { fontFamily: '"Press Start 2P"', fontSize: '7px', color: '#b9ff7a' }).setOrigin(0.5);
    const canHit = this.add.zone(1238, 37, 40, 70).setInteractive({ useHandCursor: true });
    canHit.on('pointerdown', () => this.scene.get('Campus').tryDrink?.());
  }

  update(time) {
    const game = this.registry.get('game');
    if (!game) return;
    for (const p of PLATES) {
      const { x, g } = this.bars[p];
      const v = game.plates[p];
      const red = v < WARN;
      const linked = game.juice.links.includes(p);
      const shake = red ? Math.sin(time / 40) * 2 : 0;
      g.clear();
      g.fillStyle(0x26324d).fillRoundedRect(x + shake, 30, BAR_W, 16, 5);
      g.fillStyle(red ? 0xff5d5d : v < 50 ? 0xf5b83d : 0x39d353).fillRoundedRect(x + shake, 30, Math.max(4, BAR_W * v / 100), 16, 5);
      if (linked) g.lineStyle(3, 0x8cff3f).strokeRoundedRect(x - 2, 28, BAR_W + 4, 20, 6);
      g.fillStyle(0xffffff, 0.8);
      // deadline tick at 50%
      g.fillRect(x + BAR_W / 2, 48, 1, 4);
    }
    this.stressG.clear();
    this.stressG.fillStyle(0x26324d).fillRoundedRect(910, 30, 130, 16, 5);
    this.stressG.fillStyle(0xff3b3b).fillRoundedRect(910, 30, Math.max(4, 130 * game.stress / 100), 16, 5);

    const { label } = toDayTime(game.time);
    this.clock.setText(label);
    this.clockSub.setText(game.juice.active ? 'LARP JUICE!' : game.music.on ? `MUSIC -${Math.round(15 - game.music.relief)} LEFT` : 'M: MUSIC');

    // can: dark green body, fill shows meter
    const j = game.juice;
    const g = this.canG.clear();
    g.fillStyle(0x0b1a0b).fillRoundedRect(1222, 8, 32, 46, 6);
    const fill = j.active ? j.remaining / 10 : j.meter / 100;
    g.fillStyle(j.active ? 0xb9ff7a : 0x39d353).fillRoundedRect(1224, 10 + 42 * (1 - fill), 28, 42 * fill, 5);
    g.lineStyle(2, 0x8cff3f).strokeRoundedRect(1222, 8, 32, 46, 6);
    // claw scratches
    g.lineStyle(2, 0x0b1a0b, 0.9);
    for (const dx of [-6, 0, 6]) g.beginPath().moveTo(1238 + dx - 3, 18).lineTo(1238 + dx + 2, 40).strokePath();
    this.canLabel.setText(j.active ? 'GO!' : j.meter >= 100 ? 'Q: DRINK' : 'LARP JUICE');
  }
}
