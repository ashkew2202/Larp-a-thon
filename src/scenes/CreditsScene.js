// End credits after a survived week: your room at night, and every credit goes
// to you, next to what you are doing (coding, sleeping, calling home...).
// Then the post-credits scene: the alarm, Monday 8:00 AM, week two.
import { GW } from '../screen.js';
import { FONT } from './CampusScene.js';
import { makeRoomTextures, fairyBulbs, ROOM_W, ROOM_H } from '../art/room.js';
import { makeCharacterTextures } from '../art/pixel.js';
import { CREDITS, CREDIT_NAME, CLOSING } from '../content/credits.js';

const SHOT_MS = 3400;

function beep(times = 3) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 1760;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.28);
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + i * 0.28 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.28 + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.28); o.stop(ctx.currentTime + i * 0.28 + 0.2);
    }
    setTimeout(() => ctx.close(), times * 300 + 400);
  } catch { /* no audio */ }
}

export class CreditsScene extends Phaser.Scene {
  constructor() { super('Credits'); }

  create() {
    makeRoomTextures(this);
    makeCharacterTextures(this);
    const cam = this.cameras.main.setBackgroundColor('#07050f');
    cam.roundPixels = true;
    this.world = [];
    const w = (o) => { this.world.push(o); return o; };
    w(this.add.image(0, 0, 'room').setOrigin(0));
    this.night = w(this.add.rectangle(0, 0, ROOM_W, ROOM_H, 0x0a0820, 0.55).setOrigin(0).setDepth(900));
    this.bulbs = fairyBulbs().map(([x, y], i) => {
      const b = w(this.add.image(x, y, 'fairy').setDepth(950).setBlendMode(Phaser.BlendModes.ADD));
      b.phase = i * 0.7;
      return b;
    });
    this.glow = w(this.add.rectangle(262, 104, 46, 24, 0x7ad0ff, 0).setDepth(940).setBlendMode(Phaser.BlendModes.ADD));
    this.hero = w(this.add.sprite(262, 192, 'p_up_0').setOrigin(0.5, 1).setDepth(500));
    this.prop = w(this.add.text(0, 0, '', { fontSize: '14px' }).setOrigin(0.5).setDepth(960));

    // credits live on their own camera so the room can zoom underneath
    this.ui = this.cameras.add(0, 0, GW, 720);
    this.ui.ignore(this.world);
    const txt = (size, color) => this.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', lineSpacing: 12, stroke: '#000', strokeThickness: 6,
    }).setOrigin(0.5);
    this.panel = this.add.rectangle(0, 0, 640, 200, 0x07050f, 0.72).setStrokeStyle(3, 0x5a4a8a);
    this.roleT = txt(16, '#ffd36b');
    this.nameT = txt(26, '#ffffff');
    this.jokeT = txt(12, '#b9ff7a');
    this.uiObjs = [this.panel, this.roleT, this.nameT, this.jokeT];
    cam.ignore(this.uiObjs);
    this.skipT = this.add.text(GW - 16, 704, 'SPACE: SKIP', { fontFamily: FONT, fontSize: '9px', color: '#6c6290' }).setOrigin(1, 1);
    cam.ignore(this.skipT);

    cam.fadeIn(600);
    this.step = -1;
    this.next();
    this.input.keyboard.on('keydown-SPACE', () => this.skip());
    this.input.on('pointerdown', () => this.skip());
  }

  skip() {
    if (this.phase === 'done') { this.scene.start('Title'); return; }
    if (this.phase === 'stinger') return;
    this.timer?.remove();
    this.next();
  }

  pose(kind) {
    const h = this.hero, p = this.prop;
    h.setAngle(0).setFlipX(false).setVisible(true).stop();
    p.setText('');
    this.glow.setFillStyle(0x7ad0ff, 0);
    if (kind === 'laptop') { h.setTexture('p_up_0').setPosition(262, 192); this.glow.setFillStyle(0x7ad0ff, 0.35); }
    if (kind === 'monster') { h.setTexture('monster_0').setPosition(262, 196).play('monster_stomp'); this.glow.setFillStyle(0x8cff3f, 0.45); p.setText('🥤').setPosition(300, 150); }
    if (kind === 'bed') { h.setTexture('p_down_0').setPosition(110, 120).setAngle(-90); p.setText('z Z z').setPosition(70, 84).setStyle({ fontFamily: FONT, fontSize: '9px', color: '#cfd8ff' }); }
    if (kind === 'phone') { h.setTexture('p_side_0').setPosition(372, 170).setFlipX(true); p.setText('📞').setPosition(360, 128).setStyle({ fontSize: '14px' }); }
    if (kind === 'window') { h.setTexture('p_up_0').setPosition(335, 150); }
  }

  show(credit, side) {
    const x = side === 'left' ? GW * 0.27 : GW * 0.73, y = 360;
    this.panel.setPosition(x, y).setSize(Math.min(640, GW * 0.42), 200);
    this.roleT.setText(credit.role).setPosition(x, y - 56);
    this.nameT.setText(credit.name).setPosition(x, y);
    this.jokeT.setText(credit.joke).setPosition(x, y + 58);
    for (const o of this.uiObjs) { o.setAlpha(0); }
    this.tweens.add({ targets: this.uiObjs, alpha: 1, duration: 450 });
  }

  next() {
    const cam = this.cameras.main;
    this.step++;
    if (this.step < CREDITS.length) {
      this.phase = 'credits';
      const c = CREDITS[this.step];
      this.pose(c.pose);
      // put the room on one half of the screen and the credit on the other
      const side = c.focus[0] > ROOM_W / 2 ? 'left' : 'right';
      const zoom = 4;
      const offset = (GW * 0.23) / zoom * (side === 'left' ? -1 : 1);
      cam.zoomTo(zoom, 700, 'Sine.easeInOut', true);
      cam.pan(c.focus[0] + offset, c.focus[1], 700, 'Sine.easeInOut', true);
      this.show({ ...c, name: CREDIT_NAME }, side);
      this.timer = this.time.delayedCall(SHOT_MS, () => this.next());
      return;
    }
    if (this.step === CREDITS.length) {
      this.phase = 'closing';
      this.pose('laptop');
      cam.zoomTo(720 / ROOM_H, 900, 'Sine.easeInOut', true);
      cam.pan(ROOM_W / 2, ROOM_H / 2, 900, 'Sine.easeInOut', true);
      this.panel.setPosition(GW / 2, 360).setSize(Math.min(900, GW * 0.6), 360);
      this.roleT.setText(CLOSING.slice(0, 1).join('\n')).setPosition(GW / 2, 220);
      this.nameT.setText(CLOSING[1]).setPosition(GW / 2, 270);
      this.jokeT.setText(CLOSING.slice(2).join('\n')).setPosition(GW / 2, 400);
      for (const o of this.uiObjs) o.setAlpha(0);
      this.tweens.add({ targets: this.uiObjs, alpha: 1, duration: 600 });
      this.timer = this.time.delayedCall(SHOT_MS + 1200, () => this.next());
      return;
    }
    this.stinger();
  }

  // post-credits: black, the alarm, and the week starts again
  stinger() {
    this.phase = 'stinger';
    const cam = this.cameras.main;
    this.tweens.add({ targets: this.uiObjs, alpha: 0, duration: 400 });
    this.skipT.setVisible(false);
    cam.fadeOut(700, 0, 0, 0);
    cam.once('camerafadeoutcomplete', () => {
      this.pose('bed');
      this.prop.setText('');
      this.night.setFillStyle(0x0a0820, 0.15);
      cam.setZoom(4).centerOn(140, 110);
      const big = (y, s, size, color) => this.add.text(GW / 2, y, s, {
        fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#000', strokeThickness: 8, align: 'center',
      }).setOrigin(0.5).setAlpha(0);
      const alarm = big(150, '⏰ BEEP BEEP BEEP', 28, '#ff6b6b');
      const when = big(220, 'MONDAY, 8:00 AM', 22, '#ffffff');
      const wk = big(560, 'WEEK 2 STARTS NOW.', 22, '#ffd36b');
      const tbc = big(620, 'TO BE CONTINUED...', 14, '#b9ff7a');
      cam.ignore([alarm, when, wk, tbc]);
      this.time.delayedCall(500, () => {
        cam.fadeIn(300);
        beep(4);
        cam.shake(900, 0.006);
        this.tweens.add({ targets: [alarm, when], alpha: 1, duration: 200 });
      });
      // you jump out of bed
      this.time.delayedCall(1900, () => {
        this.hero.setAngle(0).setTexture('p_down_0').setPosition(150, 158);
        this.tweens.add({ targets: this.hero, y: 150, yoyo: true, duration: 140, repeat: 1 });
        this.tweens.add({ targets: wk, alpha: 1, duration: 300 });
      });
      this.time.delayedCall(3200, () => {
        this.tweens.add({ targets: tbc, alpha: 1, duration: 400 });
        this.phase = 'done';
        const again = big(680, 'PRESS SPACE', 11, '#9c90c8');
        cam.ignore(again);
        this.tweens.add({ targets: again, alpha: { from: 0.2, to: 1 }, yoyo: true, repeat: -1, duration: 600 });
      });
    });
  }

  update(t) {
    for (const b of this.bulbs) b.setAlpha(0.55 + 0.45 * Math.sin(t / 380 + b.phase));
    if (this.glow.fillAlpha > 0) this.glow.setAlpha(0.7 + 0.3 * Math.sin(t / 90));
  }
}
