import { PLATE_INFO } from '../config.js';
import { createGame, tick } from '../logic/game.js';
import { toDayTime } from '../logic/clock.js';
import { addGain, isRed } from '../logic/plates.js';
import { speedMult } from '../logic/juice.js';
import { score } from '../logic/score.js';
import { DEADLINES } from '../logic/deadlines.js';
import { drawPlayer, drawMonster, drawNpc, drawClockTower, drawBuilding } from '../art/draw.js';
import { toast } from '../ui/toast.js';

const PARAMS = new URLSearchParams(location.search);
export const DEBUG = PARAMS.has('debug');
const SPEED = Number(PARAMS.get('speed')) || 1;

// Campus layout. `plate` is what the building's activity fills.
export const BUILDINGS = [
  { plate: 'academics', label: 'Library', icon: '🎓', x: 220, y: 270, w: 250, h: 130, color: 0xb7553d, roof: 0x7d3527 },
  { plate: 'club', label: 'Club Room', icon: '🎭', x: 1060, y: 270, w: 220, h: 120, color: 0x5d6fb3, roof: 0x3a477d },
  { plate: 'sleep', label: 'Your Bhawan', icon: '😴', x: 180, y: 570, w: 230, h: 140, color: 0xc9a46a, roof: 0x8f7040 },
  { plate: 'fun', label: 'ANC', icon: '🎮', x: 1090, y: 570, w: 210, h: 110, color: 0xd97a3a, roof: 0x9c5120 },
  { plate: 'dev', label: 'Lab', icon: '💻', x: 420, y: 700, w: 190, h: 100, color: 0x4f8f8a, roof: 0x2f5f5b },
];

const WALK = 220;

export class CampusScene extends Phaser.Scene {
  constructor() { super('Campus'); }

  create() {
    this.game_ = createGame();
    this.registry.set('game', this.game_);
    if (DEBUG) window.__campus = this;
    this.activityOpen = false;
    this.lastDay = 0;

    this.drawGround();
    this.tower = drawClockTower(this, 690, 610, 0.9);
    for (const b of BUILDINGS) {
      drawBuilding(this, b);
      const zone = this.add.zone(b.x, b.y - b.h / 2, b.w, b.h + 40).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => this.onPlateClicked(b.plate));
    }

    this.npcs = [];
    for (let i = 0; i < 7; i++) {
      const n = drawNpc(this, i);
      n.setPosition(Phaser.Math.Between(320, 960), Phaser.Math.Between(330, 690));
      n.target = new Phaser.Math.Vector2(n.x, n.y);
      this.npcs.push(n);
    }

    this.player = this.add.container(690, 690);
    this.normalLook = drawPlayer(this);
    this.monsterLook = drawMonster(this).setVisible(false);
    this.player.add([this.normalLook, this.monsterLook]);
    this.bob = this.tweens.add({ targets: this.normalLook, y: -2, yoyo: true, repeat: -1, duration: 300 });

    this.night = this.add.graphics().setDepth(900);
    this.prompt = this.add.text(0, 0, '', {
      fontFamily: 'Segoe UI, Arial', fontSize: '15px', color: '#ffffff', backgroundColor: '#000000aa',
      padding: { x: 6, y: 3 },
    }).setOrigin(0.5).setDepth(1000);

    // Keys: capture disabled so typing in activity panels still works.
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,P,Q,J,I', false);

    this.scene.launch('Hud');
    this.events.once('shutdown', () => this.scene.stop('Hud'));

    this.initJuice?.();
    this.initInterruptions?.();
    toast('Monday, 8:00 AM. Keep every plate spinning.', 'good');
  }

  drawGround() {
    const g = this.add.graphics();
    g.fillStyle(0x7fb069).fillRect(0, 0, 1280, 720);
    g.fillStyle(0x8cbd75);
    for (let i = 0; i < 40; i++) g.fillCircle((i * 197) % 1280, 90 + ((i * 131) % 620), 18 + (i % 3) * 6);
    g.fillStyle(0xd8c49a);
    g.fillRect(0, 300, 1280, 44); // main road
    g.fillRect(668, 80, 44, 640); // central avenue
    g.fillRect(180, 300, 40, 280);
    g.fillRect(1070, 300, 40, 280);
    g.fillRect(400, 344, 40, 360);
    g.fillStyle(0x5e8f4b);
    for (const [x, y] of [[40, 120], [520, 140], [880, 150], [1240, 130], [620, 420], [780, 460], [960, 680], [40, 690], [1240, 690]]) {
      g.fillCircle(x, y, 22);
      g.fillStyle(0x4b7a3a).fillCircle(x - 6, y - 6, 12).fillStyle(0x5e8f4b);
    }
  }

  // --- input helpers -------------------------------------------------------

  axis() {
    const k = this.keys;
    const x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    return { x, y };
  }

  buildingAt(px, py) {
    return BUILDINGS.find((b) => Math.abs(px - b.x) < b.w / 2 + 10 && py > b.y - 30 && py < b.y + 50);
  }

  // Click on a building or HUD bar: link it while on juice, otherwise just a hint.
  onPlateClicked(plate) {
    if (this.tryLink) this.tryLink(plate);
  }

  // --- activities ----------------------------------------------------------

  async startActivity(plate) {
    if (this.activityOpen || this.game_.over) return;
    this.activityOpen = true;
    try {
      const gain = this.runActivity ? await this.runActivity(plate) : 20;
      if (gain == null) return;
      const mult = this.game_.juice.active ? 2 : 1;
      addGain(this.game_.plates, plate, gain * mult);
      if (gain > 0) toast(`${PLATE_INFO[plate].icon} ${PLATE_INFO[plate].label} +${Math.round(gain * mult)}`, 'good');
    } finally {
      this.activityOpen = false;
      this.onActivityClosed?.();
    }
  }

  // --- loop ----------------------------------------------------------------

  update(_t, deltaMs) {
    const dt = Math.min(0.1, deltaMs / 1000) * SPEED;
    const game = this.game_;
    tick(game, dt);
    this.handleEvents();
    if (game.over) return this.finish();

    const { day, hour, minute } = toDayTime(game.time);
    this.tower.setTime(hour, minute);
    if (day !== this.lastDay) {
      this.lastDay = day;
      toast(`☀️ ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][day]} begins`, 'good');
    }
    this.drawNight(hour);

    // movement (frozen while a panel is open)
    const near = this.activityOpen ? null : this.buildingAt(this.player.x, this.player.y);
    if (!this.activityOpen) {
      const { x, y } = this.axis();
      const len = Math.hypot(x, y) || 1;
      const sp = WALK * speedMult(game.juice, isRed(game.plates.sleep)) * dt / SPEED;
      this.player.x = Phaser.Math.Clamp(this.player.x + (x / len) * sp, 20, 1260);
      this.player.y = Phaser.Math.Clamp(this.player.y + (y / len) * sp, 120, 712);
      this.bob.paused = !!(x || y);

      if (near && Phaser.Input.Keyboard.JustDown(this.keys.E)) this.startActivity(near.plate);
      if (Phaser.Input.Keyboard.JustDown(this.keys.P)) this.startActivity('family');
    }
    this.player.setDepth(this.player.y);

    this.prompt.setVisible(!!near);
    if (near) this.prompt.setText(`E: ${near.label}`).setPosition(this.player.x, this.player.y - 104);

    for (const n of this.npcs) {
      if (Phaser.Math.Distance.Between(n.x, n.y, n.target.x, n.target.y) < 4) {
        n.target.set(Phaser.Math.Between(300, 980), Phaser.Math.Between(330, 700));
      }
      const a = Math.atan2(n.target.y - n.y, n.target.x - n.x);
      n.x += Math.cos(a) * 40 * dt; n.y += Math.sin(a) * 40 * dt;
      n.setDepth(n.y);
    }
    this.updateJuice?.(dt);
    this.updateInterruptions?.(dt);
  }

  drawNight(hour) {
    // darken from 6 PM, darkest after midnight
    let a = 0;
    if (hour >= 18) a = (hour - 18) / 6 * 0.35;
    else if (hour < 3) a = 0.35 + hour * 0.03;
    this.night.clear().fillStyle(0x0a1030, a).fillRect(0, 0, 1280, 720);
  }

  handleEvents() {
    const game = this.game_;
    for (const e of game.events.splice(0)) {
      if (e.type === 'crash') {
        toast(`💥 ${PLATE_INFO[e.plate].label} crashed! Stress +25`, 'bad');
        this.cameras.main.shake(250, 0.006);
      } else if (e.type === 'deadline') {
        const d = DEADLINES.find((x) => x.id === e.id);
        toast(e.met ? `✅ ${d.label}: made it` : `❌ ${d.label}: missed (stress +15)`, e.met ? 'good' : 'bad', 3500);
      } else if (e.type === 'juiceEnd') {
        this.onJuiceEnd?.();
      }
    }
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.closeActivity?.();
    const game = this.game_;
    setTimeout(() => this.scene.start('End', { game, result: score(game) }), 600);
  }
}
