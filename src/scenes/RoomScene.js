import { GW } from '../screen.js';
// Your room in Krishna Bhawan. The game clock keeps running (Campus still
// ticks underneath); here you walk to the laptop (Dev) or the bed (Sleep),
// or leave through the door.
import { makeRoomTextures, fairyBulbs, ROOM_W, ROOM_H, FLOOR_TOP, BED, DESK, SPOTS, WINDOW } from '../art/room.js';
import { toDayTime } from '../logic/clock.js';
import { FONT } from './CampusScene.js';

const HUD_H = 74;
const WALK = 70;
const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const inSpot = (s, x, y) => Math.abs(x - s.x) <= s.w / 2 + 18 && Math.abs(y - s.y) <= s.h / 2 + 20; // generous

export class RoomScene extends Phaser.Scene {
  constructor() { super('Room'); }

  create() {
    this.campus = this.scene.get('Campus');
    makeRoomTextures(this);
    const cam = this.cameras.main;
    const zoom = (720 - HUD_H) / ROOM_H;
    cam.setViewport(0, HUD_H, GW, 720 - HUD_H).setZoom(zoom).centerOn(ROOM_W / 2, ROOM_H / 2).setBackgroundColor('#140f0a');
    cam.roundPixels = true;

    this.add.image(0, 0, 'room').setOrigin(0);
    this.windowTint = this.add.rectangle(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h, 0x0b1430, 0).setOrigin(0);
    this.dark = this.add.rectangle(0, 0, ROOM_W, ROOM_H, 0x0a0820, 0).setOrigin(0).setDepth(900);

    // twinkling golden fairy lights
    this.bulbs = fairyBulbs().map(([x, y], i) => {
      const b = this.add.image(x, y, 'fairy').setDepth(950).setBlendMode(Phaser.BlendModes.ADD);
      b.phase = i * 0.7;
      return b;
    });

    this.player = this.add.sprite(396, 150, 'p_down_0').setOrigin(0.5, 1);
    this.facing = 'down';
    for (const sp of SPOTS) {
      const m = this.add.ellipse(sp.x, sp.y, Math.max(40, sp.w * 0.6), 12, 0xffd36b, 0.3).setStrokeStyle(2, 0xfff1b0, 0.9);
      this.tweens.add({ targets: m, alpha: 0.3, scaleX: 1.15, scaleY: 1.15, yoyo: true, repeat: -1, duration: 700 });
    }
    this.prompt = this.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '8px', color: '#1b1430', backgroundColor: '#ffd36b', padding: { x: 5, y: 4 },
    }).setOrigin(0.5, 1).setDepth(1000).setVisible(false);
    this.add.text(ROOM_W / 2, ROOM_H - 6, 'KRISHNA BHAWAN  ·  YOUR ROOM', {
      fontFamily: FONT, fontSize: '8px', color: '#ffe9a8', backgroundColor: '#00000088', padding: { x: 3, y: 2 },
    }).setOrigin(0.5, 1).setDepth(1000);

    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,M,Q,P,ESC', false);
    this.scene.bringToTop('Hud');
  }

  blocked(x, y) {
    if (x < 12 || x > ROOM_W - 12 || y < FLOOR_TOP + 36 || y > ROOM_H - 14) return true;
    return [BED, DESK].some((r) => inRect(r, x, y));
  }

  update(time, deltaMs) {
    const dt = Math.min(0.1, deltaMs / 1000);
    const k = this.keys;
    const busy = this.campus.activityOpen;
    const p = this.player;

    // light: evenings get dark, fairy lights glow more; window shows the sky
    const { hour, minute } = toDayTime(this.campus.game_.time);
    const h = hour + minute / 60;
    const night = Phaser.Math.Clamp((h - 17) / 3, 0, 1);
    this.dark.setFillStyle(0x0a0820, night * 0.45);
    this.windowTint.setFillStyle(0x0b1430, night * 0.9);
    for (const b of this.bulbs) b.setAlpha(0.65 + 0.35 * night * (0.6 + 0.4 * Math.sin(time / 400 + b.phase)) + 0.1 * Math.sin(time / 300 + b.phase));

    let moving = false;
    if (!busy) {
      const x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
      const y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
      const len = Math.hypot(x, y) || 1;
      const nx = p.x + (x / len) * WALK * dt, ny = p.y + (y / len) * WALK * dt;
      if (!this.blocked(nx, p.y)) p.x = nx;
      if (!this.blocked(p.x, ny)) p.y = ny;
      moving = !!(x || y);
      if (moving) this.facing = y < 0 && !x ? 'up' : y > 0 && !x ? 'down' : 'side';
      if (x) p.setFlipX(x < 0);

      const spot = SPOTS.find((s) => inSpot(s, p.x, p.y));
      this.prompt.setVisible(!!spot);
      if (spot) this.prompt.setText(spot.label.replace('E: ', '[E] ')).setPosition(Math.round(p.x), Math.round(p.y - 44));
      if (spot && (Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE))) this.use(spot.id);
      if (Phaser.Input.Keyboard.JustDown(k.ESC)) this.use('door');
      if (Phaser.Input.Keyboard.JustDown(k.M)) this.campus.toggleMusic();
      if (Phaser.Input.Keyboard.JustDown(k.Q)) this.campus.tryDrink();
      if (Phaser.Input.Keyboard.JustDown(k.P)) this.campus.startActivity('family');
    } else {
      this.prompt.setVisible(false);
    }
    const j = this.campus.game_.juice;
    if (j.active) p.play('monster_stomp', true);
    else if (moving) p.play(`walk_${this.facing}`, true);
    else { p.stop(); p.setTexture(`p_${this.facing}_0`); }
    if (!j.active && j.crashRemaining > 0) p.setTint(0x8f8fb8); else p.clearTint();
    p.setDepth(p.y);
    if (this.campus.game_.over) this.scene.stop();
  }

  use(id) {
    if (id === 'door') { this.campus.leaveRoom(); return; }
    this.campus.startActivity(id === 'laptop' ? 'dev' : 'sleep');
  }
}
