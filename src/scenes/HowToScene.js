// How to play: one screen between the title and the first morning.
import { GW } from '../screen.js';
import { FONT } from './CampusScene.js';
import { IS_TOUCH } from '../ui/touch.js';

const PLATES = [
  ['🎓 ACADEMICS', 'Library: prompt the Gemini tutor, then pass its quiz'],
  ['💻 DEV', 'Your room, laptop: squash the bugs in your projects'],
  ['🎭 CLUB', 'SAC: write the fest mail, chase your juniors'],
  ['📱 FAMILY', 'Call home anytime: pick the reply that keeps them happy'],
  ['🎮 FUN', 'ANC, C\'not, FM: order your craving before the line moves'],
  ['😴 SLEEP', 'Your room, bed: sleep, and do not touch the phone'],
];

export class HowToScene extends Phaser.Scene {
  constructor() { super('HowTo'); }

  create() {
    this.cameras.main.setBackgroundColor('#141026');
    const cx = GW / 2;
    const t = (x, y, s, size, color, o = 0.5) => this.add.text(x, y, s, {
      fontFamily: FONT, fontSize: `${size}px`, color, lineSpacing: 10, align: o === 0.5 ? 'center' : 'left',
    }).setOrigin(o, 0);
    const left = cx - 560;

    t(cx, 34, 'HOW TO PLAY', 30, '#ffd36b');
    t(cx, 86, 'SURVIVE ONE WEEK, MONDAY TO FRIDAY. SIX PLATES NEVER STOP DRAINING.', 12, '#e4ddff');
    t(cx, 110, 'KEEP THEM UP. EMPTY PLATES RAISE YOUR STRESS, AND STRESS 100 IS BURNOUT.', 12, '#ff9b9b');

    PLATES.forEach(([name, how], i) => {
      const y = 158 + i * 44;
      this.add.rectangle(cx, y + 10, 1120, 38, i % 2 ? 0x1d1838 : 0x241d45).setStrokeStyle(2, 0x3a2f63);
      t(left + 20, y, name, 13, '#b9ff7a', 0);
      t(left + 250, y + 2, how, 11, '#ffffff', 0);
    });

    t(cx, 440, '⏰ DEADLINES: THERMO QUIZ (WED) · FEST PREP (THU) · PROJECT DEMO & MIDSEM (FRI)', 11, '#ffd36b');
    t(cx, 470, '🥤 LARP JUICE: THE CAN FILLS AS YOU WORK. DRINK IT TO TURN INTO A THREE-ARMED MONSTER', 11, '#8cff3f');
    t(cx, 492, 'AND LINK UP TO 3 PLATES THAT FILL THEMSELVES. THEN YOU CRASH.', 11, '#8cff3f');

    const keys = IS_TOUCH
      ? 'JOYSTICK WALK   E USE   HOME CALL FAMILY   MAP TRAVEL   JUICE DRINK   ✕ LEAVE AN ACTIVITY'
      : 'WASD WALK   E / SPACE USE   P CALL HOME   N MAP   Q LARP JUICE   ESC LEAVE   M MUSIC   F FULLSCREEN';
    this.add.rectangle(cx, 560, 1180, 50, 0x0b0816).setStrokeStyle(3, 0x5a4a8a);
    t(cx, 552, keys, 11, '#ffffff');
    t(cx, 600, 'LOOK FOR THE GLOWING YELLOW RINGS: STAND ON ONE AND PRESS E.', 11, '#ffd36b');

    const go = t(cx, 650, IS_TOUCH ? 'TAP TO START MONDAY' : 'PRESS SPACE TO START MONDAY', 18, '#b9ff7a');
    this.tweens.add({ targets: go, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });
    let done = false;
    const start = () => { if (!done) { done = true; this.scene.start('Campus'); } };
    this.time.delayedCall(400, () => { // don't let the title's key press skip this screen
      this.input.keyboard.once('keydown-SPACE', start);
      this.input.keyboard.once('keydown-ENTER', start);
      this.input.once('pointerdown', start);
    });
  }
}
