import { GW } from '../screen.js';
import { DEADLINES } from '../logic/deadlines.js';
import { makeTowerTexture } from '../art/pixel.js';
import { FONT } from './CampusScene.js';
import { afterEnd } from '../logic/flow.js';
import { IS_TOUCH } from '../ui/touch.js';

export class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create({ game, result }) {
    makeTowerTexture(this);
    this.add.image(1120, 700, 'tower').setOrigin(0.5, 1).setScale(3).setAlpha(0.35);
    const burnout = game.over === 'burnout';
    const t = (x, y, s, size, color, origin = 0.5) => this.add.text(x, y, s, {
      fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 12,
    }).setOrigin(origin, 0.5);
    t(GW / 2, 90, burnout ? 'BURNOUT' : 'WEEK SURVIVED!', 44, burnout ? '#ff6b6b' : '#b9ff7a');
    t(GW / 2, 150, burnout ? 'STRESS HIT 100. EVEN LARPERS NEED SLEEP.' : 'FRIDAY 2 AM. YOU JUGGLED IT ALL.', 14, '#cdd6e6');

    const lines = DEADLINES.map((d) => {
      const v = game.deadlines[d.id];
      return `${v === true ? '[OK]' : v === false ? '[X] ' : '[..]'} ${d.label.toUpperCase()}`;
    });
    this.add.text(250, 230, ['DEADLINES', '', ...lines].join('\n'), { fontFamily: FONT, fontSize: '16px', color: '#ffffff', lineSpacing: 14 });
    this.add.text(700, 230, [
      'SCORE', '',
      `MET     ${result.met} x 100`,
      `PLATES  +${Math.round(result.avgPlate)}`,
      `STRESS  -${Math.round(result.stress)}`,
      '',
      `TOTAL   ${result.total}`,
    ].join('\n'), { fontFamily: FONT, fontSize: '16px', color: '#ffffff', lineSpacing: 14 });

    const nextScene = afterEnd(game);
    const verb = IS_TOUCH ? 'TAP' : 'PRESS SPACE';
    const again = t(GW / 2, 640, nextScene === 'Credits' ? `${verb} FOR THE CREDITS` : `${verb} TO PLAY AGAIN`, 18, '#b9ff7a');
    this.tweens.add({ targets: again, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });
    let gone = false;
    const go = () => { if (!gone) { gone = true; this.scene.start(nextScene); } };
    this.time.delayedCall(500, () => { this.input.keyboard.once('keydown-SPACE', go); this.input.once('pointerdown', go); });
  }
}
