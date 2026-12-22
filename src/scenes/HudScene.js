import { PLATES, PLATE_INFO, WARN } from '../config.js';
import { toDayTime } from '../logic/clock.js';
import { GW, DX } from '../screen.js';
import { IS_TOUCH } from '../ui/touch.js';

const BAR_W = 128;
const SHORT = { academics: 'ACADS', dev: 'DEV', club: 'CLUB', family: 'FAMILY', fun: 'FUN', sleep: 'SLEEP' };

export class HudScene extends Phaser.Scene {
  constructor() { super('Hud'); }

  create() {
    this.add.graphics().fillStyle(0x0e1320, 0.88).fillRect(0, 0, GW, 74);
    this.bars = {};
    PLATES.forEach((p, i) => {
      const x = 14 + i * 148;
      const label = this.add.text(x, 8, `${PLATE_INFO[p].icon} ${SHORT[p]}`, {
        fontFamily: '"Press Start 2P"', fontSize: IS_TOUCH ? '12px' : '9px', color: '#dfe6f3',
      });
      const g = this.add.graphics();
      const hit = this.add.zone(x + BAR_W / 2, 37, BAR_W + 10, 60).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this.scene.get('Campus').onPlateClicked(p));
      this.bars[p] = { x, g, label };
    });
    this.stressLabel = this.add.text((910 + DX), 8, 'STRESS', { fontFamily: '"Press Start 2P"', fontSize: IS_TOUCH ? '12px' : '9px', color: '#ffb4b4' });
    this.stressG = this.add.graphics();
    this.clock = this.add.text((1060 + DX), 10, '', { fontFamily: '"Press Start 2P"', fontSize: IS_TOUCH ? '15px' : '13px', color: '#ffffff' });
    this.clockSub = this.add.text((1060 + DX), 40, '', { fontFamily: '"Press Start 2P"', fontSize: '8px', color: '#9fb0cc' });

    const callBtn = this.add.text((1124 + DX), 56, '[P] CALL HOME', { fontFamily: '"Press Start 2P"', fontSize: '8px', color: '#ff9fd0' }).setInteractive({ useHandCursor: true });
    callBtn.on('pointerdown', () => this.scene.get('Campus').startActivity?.('family'));

    // always-visible controls strip along the bottom
    if (!IS_TOUCH) this.add.graphics().fillStyle(0x0e1320, 0.78).fillRect(0, 700, GW, 20);
    if (!IS_TOUCH) this.add.text(GW / 2, 710, 'WASD WALK   E USE / ENTER   P CALL HOME   N MAP   Q LARP JUICE   M MUSIC   F FULLSCREEN', {
      fontFamily: '"Press Start 2P"', fontSize: '8px', color: '#cfd8ea',
    }).setOrigin(0.5);

    const mapBtn = this.add.text((1060 + DX), 56, '[N] MAP', { fontFamily: '"Press Start 2P"', fontSize: '8px', color: '#ffd36b' }).setInteractive({ useHandCursor: true });
    mapBtn.on('pointerdown', () => this.scene.get('Campus').openMapView?.());

    // Larp Juice links: glowing green lines from you to each linked bar
    this.linkG = this.add.graphics().setDepth(-1);

    // Larp Juice can
    this.canG = this.add.graphics();
    this.canLabel = this.add.text((1238 + DX), 62, '', { fontFamily: '"Press Start 2P"', fontSize: '7px', color: '#b9ff7a' }).setOrigin(0.5);
    const canHit = this.add.zone((1238 + DX), 37, 40, 70).setInteractive({ useHandCursor: true });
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
    this.stressG.fillStyle(0x26324d).fillRoundedRect((910 + DX), 30, 130, 16, 5);
    this.stressG.fillStyle(0xff3b3b).fillRoundedRect((910 + DX), 30, Math.max(4, 130 * game.stress / 100), 16, 5);

    const { label } = toDayTime(game.time);
    this.clock.setText(label);
    this.clockSub.setText(game.juice.active ? 'LARP JUICE!' : game.music.on ? `MUSIC -${Math.round(15 - game.music.relief)} LEFT` : 'M: MUSIC');

    // green multitask lines from the player up to each linked bar
    const lg = this.linkG.clear();
    const campus = this.scene.get('Campus');
    if (game.juice.links.length && campus?.playerScreenPos) {
      const from = campus.playerScreenPos();
      for (const p of game.juice.links) {
        const tx = this.bars[p].x + BAR_W / 2, ty = 76;
        const wob = Math.sin(time / 90 + tx) * 6;
        const mx = (from.x + tx) / 2 + wob, my = (from.y + ty) / 2 - 30;
        const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(from.x, from.y), new Phaser.Math.Vector2(mx, my), new Phaser.Math.Vector2(tx, ty));
        const pts = curve.getPoints(24);
        lg.lineStyle(10, 0x39d353, 0.18).strokePoints(pts);
        lg.lineStyle(4, 0x8cff3f, 0.55).strokePoints(pts);
        lg.lineStyle(2, 0xeaffd0, 1).strokePoints(pts);
        const t = (time / 600) % 1, q = curve.getPoint(t);
        lg.fillStyle(0xffffff, 1).fillCircle(q.x, q.y, 3);
      }
    }

    // can: dark green body, fill shows meter
    const j = game.juice;
    const g = this.canG.clear();
    g.fillStyle(0x0b1a0b).fillRoundedRect((1222 + DX), 8, 32, 46, 6);
    const fill = j.active ? j.remaining / 10 : j.meter / 100;
    g.fillStyle(j.active ? 0xb9ff7a : 0x39d353).fillRoundedRect((1224 + DX), 10 + 42 * (1 - fill), 28, 42 * fill, 5);
    g.lineStyle(2, 0x8cff3f).strokeRoundedRect((1222 + DX), 8, 32, 46, 6);
    // claw scratches
    g.lineStyle(2, 0x0b1a0b, 0.9);
    for (const dx of [-6, 0, 6]) g.beginPath().moveTo((1238 + DX) + dx - 3, 18).lineTo((1238 + DX) + dx + 2, 40).strokePath();
    this.canLabel.setText(j.active ? 'GO!' : j.meter >= 100 ? 'Q: DRINK' : 'LARP JUICE');
  }
}
