import { PLATE_INFO } from '../config.js';
import { createGame, tick } from '../logic/game.js';
import { toDayTime } from '../logic/clock.js';
import { addGain, isRed } from '../logic/plates.js';
import { speedMult } from '../logic/juice.js';
import { score } from '../logic/score.js';
import { DEADLINES } from '../logic/deadlines.js';
import {
  makeCharacterTextures, makeWorldTextures, drawClockHands, WORLD_W, WORLD_H, TOWER, PLACES, pathX,
} from '../art/pixel.js';
import { toast } from '../ui/toast.js';

const PARAMS = new URLSearchParams(location.search);
export const DEBUG = PARAMS.has('debug');
const SPEED = Number(PARAMS.get('speed')) || 1;

export const FONT = '"Press Start 2P", monospace';
const ZOOM = 3;
const WALK = 70; // world px per second
const TOP_PAD = 40;

// Solid footprints the player cannot walk through (world px).
const BLOCKS = [
  { x: 0, y: 0, w: WORLD_W, h: 196 },        // main building + tower
  { x: 40, y: 256, w: 220, h: 46 },          // Library wing
  { x: 460, y: 256, w: 220, h: 46 },         // Lab wing
  { x: 40, y: 438, w: 140, h: 50 },          // Bhawan
  { x: 547, y: 452, w: 76, h: 36 },          // Rotunda
  { x: 215, y: 516, w: 70, h: 40 },          // ANC kiosk
];

const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

// Points NPCs wander between (on paths).
function walkPoints() {
  const pts = [];
  for (let y = 220; y < 590; y += 30) pts.push([pathX(y), y]);
  for (let x = 40; x < 690; x += 60) { pts.push([x, 318]); pts.push([x, 506]); }
  return pts;
}

export class CampusScene extends Phaser.Scene {
  constructor() { super('Campus'); }

  create() {
    this.game_ = createGame();
    this.registry.set('game', this.game_);
    if (DEBUG) window.__campus = this;
    this.activityOpen = false;
    this.lastDay = 0;
    this.finished = false;

    makeCharacterTextures(this);
    makeWorldTextures(this);

    // strip above the map so the whole tower fits on screen under the HUD
    this.add.rectangle(0, -TOP_PAD, WORLD_W, TOP_PAD, 0x6f9fd8).setOrigin(0).setDepth(-1);
    this.add.image(0, 0, 'world').setOrigin(0).setDepth(0);
    this.towerImg = this.add.image(TOWER.cx, TOWER.baseY + 1, 'tower').setOrigin(0.5, 1).setDepth(TOWER.baseY);
    this.hands = this.add.graphics().setDepth(TOWER.baseY + 1);
    this.clockCentre = { x: TOWER.cx, y: TOWER.baseY - 120 };

    for (const p of PLACES) {
      this.add.text(p.sign[0], p.sign[1], p.label.toUpperCase(), {
        fontFamily: FONT, fontSize: '8px', color: '#ffffff', backgroundColor: '#1d2a4acc', padding: { x: 3, y: 2 },
      }).setOrigin(0.5).setDepth(3000);
      const z = this.add.zone(p.zone.x, p.zone.y - 30, p.zone.w, p.zone.h + 60).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => this.onPlateClicked(p.plate));
    }

    // NPC students
    this.points = walkPoints();
    this.npcs = [];
    for (let i = 0; i < 9; i++) {
      const [x, y] = Phaser.Utils.Array.GetRandom(this.points);
      const n = this.add.sprite(x, y, `npc${i % 7}_0`).setOrigin(0.5, 1);
      n.play(`npc${i % 7}_walk`);
      n.target = Phaser.Utils.Array.GetRandom(this.points);
      this.npcs.push(n);
    }

    // player
    this.player = this.add.sprite(360, 226, 'p_down_0').setOrigin(0.5, 1);
    this.facing = 'down';

    // night: darkness over the world, then window/lamp lights on top
    this.night = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x0a1030, 0).setOrigin(0).setDepth(5000);
    this.lights = this.add.image(0, 0, 'lights').setOrigin(0).setDepth(5001).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);

    this.prompt = this.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '8px', color: '#ffffff', backgroundColor: '#000000bb', padding: { x: 3, y: 2 },
    }).setOrigin(0.5, 1).setDepth(6000);

    const cam = this.cameras.main;
    cam.setZoom(ZOOM).setBounds(0, -TOP_PAD, WORLD_W, WORLD_H + TOP_PAD).startFollow(this.player, true, 0.12, 0.12);
    this.updateCameraLean();
    cam.centerOn(this.player.x, this.player.y - cam.followOffset.y);
    cam.setRoundPixels(true);

    // Keys: capture disabled so typing in activity panels still works.
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,P,Q,J,I', false);

    this.scene.launch('Hud');
    this.events.once('shutdown', () => this.scene.stop('Hud'));

    this.initJuice?.();
    this.initInterruptions?.();
    toast('Monday, 8:00 AM. Keep every plate spinning.', 'good');
  }

  // --- input helpers -------------------------------------------------------

  axis() {
    const k = this.keys;
    const x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    return { x, y };
  }

  placeAt(px, py) {
    return PLACES.find((p) => Math.abs(px - p.zone.x) <= p.zone.w / 2 && Math.abs(py - p.zone.y) <= p.zone.h / 2);
  }

  blocked(x, y) {
    if (x < 6 || x > WORLD_W - 6 || y > WORLD_H - 2) return true;
    return BLOCKS.some((b) => inRect(b, x, y));
  }

  // Click on a building or HUD bar: link it while on juice.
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
    const realDt = Math.min(0.1, deltaMs / 1000);
    const game = this.game_;
    tick(game, realDt * SPEED);
    this.handleEvents();
    if (game.over) return this.finish();

    const { day, hour, minute } = toDayTime(game.time);
    this.hands.clear();
    drawClockHands(this.hands, this.clockCentre.x, this.clockCentre.y, hour, minute);
    if (day !== this.lastDay) {
      this.lastDay = day;
      toast(`☀️ ${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][day]} begins`, 'good');
    }
    this.updateNight(hour, minute);
    this.movePlayer(realDt);
    this.moveNpcs(realDt);
    this.updateJuice?.(realDt);
    this.updateInterruptions?.(realDt);
  }

  movePlayer(dt) {
    const game = this.game_;
    const p = this.player;
    let moving = false;
    if (!this.activityOpen) {
      const { x, y } = this.axis();
      const len = Math.hypot(x, y) || 1;
      const sp = WALK * speedMult(game.juice, isRed(game.plates.sleep)) * dt;
      const nx = p.x + (x / len) * sp, ny = p.y + (y / len) * sp;
      if (!this.blocked(nx, p.y)) p.x = nx;
      if (!this.blocked(p.x, ny)) p.y = ny;
      moving = !!(x || y);
      if (moving) this.facing = y < 0 && !x ? 'up' : y > 0 && !x ? 'down' : 'side';
      if (x) p.setFlipX(x < 0);

      const near = this.placeAt(p.x, p.y);
      this.prompt.setVisible(!!near);
      if (near) this.prompt.setText(`E: ${near.label}`).setPosition(Math.round(p.x), Math.round(p.y - 36));
      if (near && Phaser.Input.Keyboard.JustDown(this.keys.E)) this.startActivity(near.plate);
      if (Phaser.Input.Keyboard.JustDown(this.keys.P)) this.startActivity('family');
    } else {
      this.prompt.setVisible(false);
    }
    if (!this.lookOverride) {
      if (moving) p.play(`walk_${this.facing}`, true);
      else { p.stop(); p.setTexture(`p_${this.facing}_0`); }
    }
    p.setDepth(p.y);
    this.updateCameraLean();
  }

  // Near the tower the camera leans up so the whole Clock Tower shows under the HUD.
  updateCameraLean() {
    const lean = Phaser.Math.Clamp(112 - (this.player.y - 226) * 0.9, 25, 112);
    this.cameras.main.setFollowOffset(0, lean);
  }

  moveNpcs(dt) {
    for (const n of this.npcs) {
      const [tx, ty] = n.target;
      const dx = tx - n.x, dy = ty - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 2) { n.target = Phaser.Utils.Array.GetRandom(this.points); continue; }
      n.x += (dx / d) * 22 * dt; n.y += (dy / d) * 22 * dt;
      n.setFlipX(dx < 0);
      n.setDepth(n.y);
    }
  }

  updateNight(hour, minute) {
    const h = hour + minute / 60;
    let a = 0;
    if (h >= 17 && h < 24) a = ((h - 17) / 7) * 0.55;
    else if (h < 4) a = 0.55;
    this.night.setFillStyle(0x0a1030, a);
    this.lights.setAlpha(Math.min(1, a * 1.8));
  }

  handleEvents() {
    const game = this.game_;
    for (const e of game.events.splice(0)) {
      if (e.type === 'crash') {
        toast(`💥 ${PLATE_INFO[e.plate].label} crashed! Stress +25`, 'bad');
        this.cameras.main.shake(250, 0.004);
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
