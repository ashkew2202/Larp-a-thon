import { PLATE_INFO } from '../config.js';
import { createGame, tick } from '../logic/game.js';
import { toDayTime } from '../logic/clock.js';
import { addGain, isRed } from '../logic/plates.js';
import { speedMult } from '../logic/juice.js';
import { score } from '../logic/score.js';
import { DEADLINES } from '../logic/deadlines.js';
import {
  makeCharacterTextures, makeWorldTextures, drawClockHands, WORLD_W, WORLD_H, TOWER, TOWER_FACE_DY, ROTUNDA,
  PLACES, LANDMARKS, MEERA_GATE, BBV, npcRoutes, BLOCK_RECTS,
} from '../art/pixel.js';
import { setMusic } from '../logic/game.js';
import { startMusic, stopMusic, isMusicOn, TRACKS, TRACK_NAMES } from '../audio/music.js';
import { toast } from '../ui/toast.js';
import { installJuice } from './juiceFx.js';
import { createOverlay } from '../activities/overlay.js';
import * as devAct from '../activities/dev.js';
import * as sleepAct from '../activities/sleep.js';
import * as funAct from '../activities/fun.js';
import * as academicsAct from '../activities/academics.js';
import * as familyAct from '../activities/family.js';
import * as clubAct from '../activities/club.js';
import { bonusJuice } from '../logic/juice.js';
import { openMap } from '../ui/map.js';
import { startSiren, stopSiren } from '../audio/siren.js';
import { WARNING_SIGNS, makeSignTexture, openSignCard } from '../ui/warningSigns.js';

const overlay = createOverlay(document.getElementById('overlay'), {
  dev: devAct.run, sleep: sleepAct.run, fun: funAct.run, academics: academicsAct.run, family: familyAct.run, club: clubAct.run,
});
// Esc leaves the open activity (no points), like its LEAVE button
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.isOpen()) overlay.close(); }, true); // capture: the tutor's textarea stops key events
import { pickThought, thoughtInterval } from '../logic/thoughts.js';

const PARAMS = new URLSearchParams(location.search);
export const DEBUG = PARAMS.has('debug');
const SPEED = Number(PARAMS.get('speed')) || 1;

export const FONT = '"Press Start 2P", monospace';
const ZOOM = 2;
const WALK = 80; // world px per second
const TOP_PAD = 75;

// Solid footprints the player cannot walk through (world px).
const BLOCKS = [
  { x: 0, y: 0, w: WORLD_W, h: 230 },        // main building + tower
  { x: 684, y: 280, w: 32, h: 22 },          // Rotunda fountain
  ...BLOCK_RECTS,
];

const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;


export class CampusScene extends Phaser.Scene {
  constructor() { super('Campus'); }

  create() {
    this.game_ = createGame();
    this.registry.set('game', this.game_);
    if (DEBUG) window.__campus = this;
    this.debug = DEBUG;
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
    this.clockCentre = { x: TOWER.cx, y: TOWER.baseY + TOWER_FACE_DY };
    for (const l of LANDMARKS) {
      this.add.text(l.at[0], l.at[1], l.label, {
        fontFamily: FONT, fontSize: '8px', color: '#fff4d6', backgroundColor: '#3a2a1acc', padding: { x: 3, y: 2 },
      }).setOrigin(0.5).setDepth(3000);
    }

    for (const p of PLACES) {
      this.add.text(p.sign[0], p.sign[1], p.label.toUpperCase(), {
        fontFamily: FONT, fontSize: '8px', color: '#ffffff', backgroundColor: '#1d2a4acc', padding: { x: 3, y: 2 },
      }).setOrigin(0.5).setDepth(3000);
      const z = this.add.zone(p.zone.x, p.zone.y - 30, p.zone.w, p.zone.h + 60).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => this.onPlateClicked(p.plate));
    }

    makeSignTexture(this);
    for (const s of WARNING_SIGNS) this.add.image(s.x, s.y, `warnSign_${s.style}`).setOrigin(0.5, 1).setDepth(s.y);

    // NPC students walk back and forth along paths only
    const routes = npcRoutes();
    this.npcs = [];
    for (let i = 0; i < 26; i++) {
      const route = routes[i % routes.length];
      const idx = Math.floor((i * 7) % route.length);
      // about 1 in 4 students, at random: purple hair, dark skin
      const v = Math.random() < 0.25 ? 8 + (Math.random() < 0.5 ? 0 : 1) : i % 8;
      const n = this.add.sprite(route[idx][0], route[idx][1], `npc${v}_0`).setOrigin(0.5, 1);
      n.play(`npc${v}_walk`);
      n.route = route; n.idx = idx; n.dir = i % 2 ? 1 : -1; n.speed = 16 + (i % 4) * 3;
      this.npcs.push(n);
    }

    // player
    this.player = this.add.sprite(700, 360, 'p_down_0').setOrigin(0.5, 1);
    this.facing = 'down';

    // night: darkness over the world, then window/lamp lights on top
    this.night = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x0a1030, 0).setOrigin(0).setDepth(5000);
    this.lights = this.add.image(0, 0, 'lights').setOrigin(0).setDepth(5001).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);

    this.prompt = this.add.text(0, 0, '', {
      fontFamily: FONT, fontSize: '10px', color: '#1b1430', backgroundColor: '#ffd36b', padding: { x: 5, y: 4 },
    }).setOrigin(0.5, 1).setDepth(6000);
    this.tweens.add({ targets: this.prompt, scale: 1.12, yoyo: true, repeat: -1, duration: 420, ease: 'Sine.easeInOut' });
    // glowing ground markers: stand here and press E
    for (const p of PLACES) {
      const m = this.add.ellipse(p.zone.x, p.zone.y, Math.max(46, p.zone.w * 0.7), 16, 0xffd36b, 0.35).setDepth(2).setStrokeStyle(2, 0xfff1b0, 0.9);
      this.tweens.add({ targets: m, alpha: 0.35, scaleX: 1.15, scaleY: 1.15, yoyo: true, repeat: -1, duration: 700 });
    }

    const cam = this.cameras.main;
    cam.setZoom(ZOOM).setBounds(0, -TOP_PAD, WORLD_W, WORLD_H + TOP_PAD).startFollow(this.player, true, 0.12, 0.12);
    this.updateCameraLean();
    cam.centerOn(this.player.x, this.player.y - cam.followOffset.y);
    cam.setRoundPixels(true);

    // Keys: capture disabled so typing in activity panels still works.
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,P,Q,M,N,J,I', false);
    this.danger = document.getElementById('danger');
    window.__started = true;
    this.input.keyboard.on('keydown-N', () => { if (!this.mapOpen) this.openMapView(); });
    // the music keeps playing through the end screen and credits (and into the next game)
    this.events.once('shutdown', () => { this.danger?.classList.remove('on'); });
    if (isMusicOn()) { this.musicTrack = TRACKS[0]; setMusic(this.game_, true); }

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
    // generous trigger area around each place (easier to hit than the marker itself)
    return PLACES.find((p) => Math.abs(px - p.zone.x) <= p.zone.w / 2 + 26 && Math.abs(py - p.zone.y) <= p.zone.h / 2 + 30);
  }

  blocked(x, y) {
    if (x < 6 || x > WORLD_W - 6 || y > WORLD_H - 2) return true;
    return BLOCKS.some((b) => inRect(b, x, y));
  }

  // Click on a building or HUD bar: link it while on juice.
  onPlateClicked(plate) {
    if (this.tryLink) this.tryLink(plate === 'room' ? 'dev' : plate);
  }

  // --- your room (Krishna Bhawan) ----------------------------------------------

  enterRoom() {
    if (this.inRoom || this.time.now < (this.roomCooldown || 0)) return;
    if (this.scene.isActive('Room')) return;
    this.inRoom = true;
    this.player.setVisible(false);
    this.roomOpenedAt = this.time.now;
    this.scene.launch('Room');
  }

  leaveRoom() {
    if (!this.inRoom) return;
    this.scene.stop('Room');
    this.inRoom = false;
    this.roomCooldown = this.time.now + 600;
    this.player.setVisible(true);
    this.player.y = 506; // step out onto the path, off the door spot
    this.facing = 'down';
    this.input.keyboard.resetKeys();
  }

  // --- activities ----------------------------------------------------------

  runActivity(plate, place) {
    const game = this.game_;
    return overlay.open(plate, {
      place,
      juice: game.juice.active,
      sleepLow: isRed(game.plates.sleep),
      onJuiceBonus: (amt) => bonusJuice(game.juice, amt),
      spendGameMinutes: (m) => { game.time += m; },
    })?.then((r) => r.gain);
  }

  closeActivity() { overlay.close(); }

  async startActivity(plate, place) {
    if (this.activityOpen || this.game_.over) return;
    this.activityOpen = true;
    try {
      const gain = await this.runActivity(plate, place);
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
    // self-heal: never stay frozen if the room closed without telling us
    if (this.inRoom && !this.scene.isActive('Room') && this.time.now > (this.roomOpenedAt || 0) + 500) {
      this.inRoom = false;
      this.player.setVisible(true);
    }
    this.movePlayer(realDt);
    this.moveNpcs(realDt);
    this.updateDanger();
    this.updateThoughts(realDt);
    this.updateJuice?.(realDt);
    this.updateInterruptions?.(realDt);
  }

  movePlayer(dt) {
    const game = this.game_;
    const p = this.player;
    let moving = false;
    if (!this.activityOpen && !this.inRoom && !this.mapOpen && !this.signOpen && !this.transforming) {
      const { x, y } = this.axis();
      const len = Math.hypot(x, y) || 1;
      const sp = WALK * speedMult(game.juice, isRed(game.plates.sleep)) * dt;
      const nx = p.x + (x / len) * sp, ny = p.y + (y / len) * sp;
      if (!this.blocked(nx, p.y)) p.x = nx;
      if (!this.blocked(p.x, ny)) p.y = ny;
      moving = !!(x || y);
      if (moving) this.facing = y < 0 && !x ? 'up' : y > 0 && !x ? 'down' : 'side';
      if (x) p.setFlipX(x < 0);

      const sign = WARNING_SIGNS.find((s) => Math.hypot(p.x - s.x, p.y - s.y) < 30);
      const near = sign ? null : this.placeAt(p.x, p.y);
      this.prompt.setVisible(!!near || !!sign);
      const useKey = Phaser.Input.Keyboard.JustDown(this.keys.E) || Phaser.Input.Keyboard.JustDown(this.keys.SPACE);
      if (sign) this.prompt.setText('[E] READ SIGN').setPosition(Math.round(p.x), Math.round(p.y - 46));
      if (sign && useKey) this.readSign(sign);
      if (near) this.prompt.setText(`[E] ${near.label.toUpperCase()}`).setPosition(Math.round(p.x), Math.round(p.y - 46));
      if (near && useKey) {
        if (near.plate === 'room') this.enterRoom(); else this.startActivity(near.plate, near.label);
      }
      if (Phaser.Input.Keyboard.JustDown(this.keys.P)) this.startActivity('family');
      if (Phaser.Input.Keyboard.JustDown(this.keys.M)) this.toggleMusic();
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
    const lean = Phaser.Math.Clamp(175 - (this.player.y - 360), 30, 175);
    this.cameras.main.setFollowOffset(0, lean);
  }

  moveNpcs(dt) {
    for (const n of this.npcs) {
      let next = n.idx + n.dir;
      if (next < 0 || next >= n.route.length) { n.dir = -n.dir; next = n.idx + n.dir; }
      const [tx, ty] = n.route[next];
      const dx = tx - n.x, dy = ty - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) { n.idx = next; continue; }
      const st = Math.min(d, n.speed * dt);
      n.x += (dx / d) * st; n.y += (dy / d) * st;
      if (Math.abs(dx) > 0.3) n.setFlipX(dx < 0);
      n.setDepth(n.y);
    }
  }

  // Reminder thoughts above your head as plates run low.
  updateThoughts(dt) {
    const el = this.thoughtEl || (this.thoughtEl = document.getElementById('thought'));
    if (!el) return;
    this.thoughtShow = Math.max(0, (this.thoughtShow || 0) - dt);
    this.thoughtWait = (this.thoughtWait ?? 3) - dt;
    if (this.activityOpen || this.game_.over) { el.classList.remove('on'); return; }
    if (this.thoughtWait <= 0) {
      const t = pickThought(this.game_.plates, this.thoughtN = (this.thoughtN || 0) + 1);
      if (t) {
        el.textContent = t.text;
        el.classList.toggle('urgent', t.urgent);
        this.thoughtShow = t.urgent ? 3 : 2.6;
        this.thoughtWait = this.thoughtShow + thoughtInterval(this.game_.plates[t.plate]);
      } else this.thoughtWait = 2;
    }
    el.classList.toggle('on', this.thoughtShow > 0);
    if (this.thoughtShow > 0) {
      const { x, y } = this.playerScreenPos();
      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(y - 84)}px`;
    }
  }

  // Campus map with auto-rickshaw fast travel (10 game minutes per ride).
  openMapView() {
    if (this.mapOpen || this.activityOpen || this.signOpen || this.game_.over) return;
    this.mapOpen = true;
    if (!this.mapImage) this.mapImage = this.textures.getBase64('world');
    const ICONS = { Library: '📚', FM: '🥪', 'Enter your room': '🛏', 'SAC Club Room': '🎭', ANC: '🍜', "C'not": '🛍' };
    const places = [
      ...PLACES.map((p) => ({ label: p.label === 'Enter your room' ? 'Your room' : p.label, icon: ICONS[p.label] || '📍', x: p.zone.x, y: p.zone.y, kind: p.plate === 'fun' ? 'food' : p.plate === 'room' ? 'home' : '' })),
      { label: 'Rotunda', icon: '⏰', x: 700, y: 362 },
    ];
    this.closeMap = openMap({
      image: this.mapImage, worldW: WORLD_W, worldH: WORLD_H, places,
      player: this.inRoom ? { x: 930, y: 482 } : this.player, // inside: you're at Krishna Bhawan
      onTravel: (p) => {
        if (this.inRoom) this.leaveRoom();   // the auto picks you up outside Krishna
        this.player.setPosition(p.x, p.y + 4);
        this.game_.time += 10;
        this.updateCameraLean();
        this.cameras.main.centerOn(p.x, p.y + 4 - this.cameras.main.followOffset.y);
        toast(`🛺 Auto to ${p.label} (10 min)`);
        this.closeMap?.();
      },
      onClose: () => { this.mapOpen = false; this.closeMap = null; this.input.keyboard.resetKeys(); },
    });
  }

  // Jump the camera in onto the signboard, then show it full size.
  readSign(sign) {
    if (this.signOpen) return;
    this.signOpen = true;
    this.prompt.setVisible(false);
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(sign.x, sign.y - 10, 350, 'Quad.easeOut');
    cam.zoomTo(6, 350, 'Quad.easeIn');
    this.cameras.main.shake(120, 0.004);
    setTimeout(() => openSignCard(sign, () => {
      cam.zoomTo(ZOOM, 300, 'Quad.easeOut');
      cam.startFollow(this.player, true, 0.12, 0.12);
      this.input.keyboard.resetKeys();
      setTimeout(() => { this.signOpen = false; }, 300);
    }), 360);
  }

  // M cycles: rave loop -> Mountain King (Grieg) -> off.
  toggleMusic() {
    const order = [...TRACKS, null];
    const next = order[(order.indexOf(this.musicTrack ?? null) + 1) % order.length];
    this.musicTrack = next;
    setMusic(this.game_, !!next);
    if (next) { startMusic(next); toast(`🎧 ${TRACK_NAMES[next]}: stress eases a little`, 'good'); }
    else { stopMusic(); toast('🎧 Music off'); }
  }

  // Getting close to Meera Bhawan turns the screen red with a danger warning.
  updateDanger() {
    if (!this.danger) return;
    const p = this.player;
    const meera = Phaser.Math.Distance.Between(p.x, p.y, MEERA_GATE.x, MEERA_GATE.y);
    const [x0, y0, x1, y1] = BBV;
    const bbv = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(y0 - p.y, 0, p.y - y1));
    let mode = null;
    if (!this.inRoom && !this.mapOpen) {
      if (meera < 110 && meera < bbv + 40) mode = 'meera';
      else if (bbv < 45) mode = 'bbv';
    }
    if (mode !== this.dangerMode) {
      this.dangerMode = mode;
      const text = this.danger.querySelector('.dangerText');
      if (mode === 'meera') text.innerHTML = '⚠ DANGER ⚠<br><span>MEERA BHAWAN AHEAD. TURN BACK!</span>';
      if (mode === 'bbv') text.innerHTML = '🚨 RESTRAINING ORDER 🚨<br><span>STAY 100 M AWAY FROM BIRLA BALIKA VIDYAPEETH</span>';
      this.danger.classList.toggle('police', mode === 'bbv');
      if (mode === 'bbv') startSiren('police'); else if (mode === 'meera') startSiren('airraid'); else stopSiren();
    }
    this.danger.classList.toggle('on', !!mode);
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
    stopSiren();
    if (this.finished) return;
    this.finished = true;
    this.closeActivity?.();
    const game = this.game_;
    if (this.inRoom) this.leaveRoom();
    setTimeout(() => this.scene.start('End', { game, result: score(game) }), 600);
  }
}

installJuice(CampusScene);
