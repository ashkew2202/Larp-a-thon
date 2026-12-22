// Larp Juice on screen: drink the can (Q or click it), turn into the green
// three-armed monster, link up to 3 plates with glowing green lines (click a
// HUD bar or a building sign), then crash when it wears off.
import { drink, link } from '../logic/juice.js';
import { PLATE_INFO } from '../config.js';
import { toast } from '../ui/toast.js';

const glowEl = () => document.getElementById('juiceGlow');

export function installJuice(SceneClass) {
  const P = SceneClass.prototype;

  P.initJuice = function () {
    this.input.keyboard.on('keydown-Q', () => { if (!this.inRoom && !this.activityOpen) this.tryDrink(); });
    if (this.debug) this.input.keyboard.on('keydown-J', () => { this.game_.juice.meter = 100; toast('debug: juice full'); });
    this.events.once('shutdown', () => glowEl()?.classList.remove('on'));
  };

  P.tryDrink = function () {
    const j = this.game_.juice;
    if (this.game_.over) return;
    if (j.active) return;
    if (!drink(j)) { toast(`🥤 Larp Juice is ${Math.floor(j.meter)}% full. Not yet!`); return; }
    this.lookOverride = true;
    this.transform();
  };

  // Close-up: the camera pushes in on you, you flicker between yourself and the
  // three-armed monster faster and faster, then a green flash and LARP MODE!
  P.transform = function () {
    const p = this.player, cam = this.cameras.main, z0 = cam.zoom;
    const done = () => {
      this.transforming = false;
      p.clearTint().setScale(1).play('monster_stomp', true);
      glowEl()?.classList.add('on');
      toast('🥤 *CRACK* *FIZZ* LARP JUICE! Click up to 3 bars to multitask', 'good', 3500);
    };
    if (this.inRoom) { done(); larpSign(this); return; } // you're off-screen in your room
    this.transforming = true;
    p.stop().clearTint().setTexture('p_down_0');
    this.facing = 'down';
    cam.stopFollow();
    cam.pan(p.x, p.y - 20, 380, 'Cubic.easeOut', true);
    cam.zoomTo(z0 * 3, 380, 'Cubic.easeOut', true);
    const can = this.add.text(p.x + 9, p.y - 34, '🥤', { fontSize: '10px' }).setOrigin(0.5).setDepth(5000);
    const fizz = this.add.text(p.x, p.y - 50, '*CRACK* *FIZZ*', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '5px', color: '#b9ff7a', stroke: '#0b3a0b', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(5000).setResolution(4);
    this.tweens.add({ targets: can, angle: -70, y: can.y - 4, duration: 300, delay: 120 });
    // the flicker: gaps shrink from 160 ms to 40 ms
    const gaps = [160, 140, 120, 100, 85, 70, 60, 50, 45, 40, 40, 40];
    let t = 420;
    gaps.forEach((g, i) => {
      t += g;
      this.time.delayedCall(t, () => {
        const monster = i % 2 === 0;
        p.setTexture(monster ? 'monster_0' : 'p_down_0').setTint(monster ? 0xb9ff7a : 0xffffff);
        p.setScale(1 + i * 0.012);
        cam.shake(60, 0.002 + i * 0.0004);
      });
    });
    t += 60;
    this.time.delayedCall(t, () => {
      can.destroy(); fizz.destroy();
      p.setTexture('monster_0').clearTint();
      cam.flash(320, 140, 255, 90);
      cam.shake(320, 0.01);
      larpSign(this);
      this.tweens.add({ targets: p, scale: { from: 1.35, to: 1 }, duration: 380, ease: 'Back.easeOut' });
    });
    this.time.delayedCall(t + 900, () => {
      cam.zoomTo(z0, 600, 'Cubic.easeInOut', true);
      cam.startFollow(p, true, 0.12, 0.12);
      done();
    });
  };

  P.tryLink = function (plate) {
    const r = link(this.game_.juice, plate);
    if (r === 'ok') toast(`🧠 Multitasking: ${PLATE_INFO[plate].label}`, 'good', 1500);
    else if (r === 'max') { toast('🧠 MAX 3! Even a monster has limits', 'bad', 1800); this.cameras.main.shake(150, 0.003); }
    else if (r === 'inactive') toast('Drink Larp Juice first to multitask (Q)', '', 1500);
  };

  P.updateJuice = function () {
    if (this.transforming) return;
    const j = this.game_.juice;
    if (j.active) {
      if (this.player.anims.currentAnim?.key !== 'monster_stomp') this.player.play('monster_stomp', true);
    } else if (j.crashRemaining > 0) {
      this.player.setTint(0x8f8fb8); // slumped, drained
    } else if (this.player.isTinted) {
      this.player.clearTint();
    }
  };

  P.onJuiceEnd = function () {
    this.lookOverride = false;
    this.player.stop();
    this.player.setTexture(`p_${this.facing || 'down'}_0`);
    glowEl()?.classList.remove('on');
    this.cameras.main.shake(300, 0.006);
    toast('💤 CRASH. Juice wore off: Sleep -20, you feel slow…', 'bad', 3500);
  };

  // Where the player is on screen (canvas px), for drawing links from the HUD.
  P.playerScreenPos = function () {
    const r = this.inRoom ? this.scene.get('Room') : null;
    const room = r && r.player && r.sys.isActive() ? r : null; // room may still be loading
    const cam = room ? room.cameras.main : this.cameras.main;
    const p = room ? room.player : this.player;
    const wv = cam.worldView;
    return { x: cam.x + (p.x - wv.x) * cam.zoom, y: cam.y + (p.y - 20 - wv.y) * cam.zoom };
  };
}

// The LARP MODE! cut-in: a green banner sweeps across, a giant you-as-the-monster
// slides in from the left, and the sign slams down beside it.
function larpSign(scene) {
  const stage = document.getElementById('stage');
  if (!stage) return;
  document.getElementById('larpCut')?.remove();
  const cut = document.createElement('div');
  cut.id = 'larpCut';
  let src = '';
  try { src = scene?.textures.getBase64('monster_0') || ''; } catch { /* no art: sign only */ }
  cut.innerHTML = `<div class="stripe"></div>${src ? `<img class="hero" alt="" src="${src}">` : ''}
    <div id="larpSign"><span class="bang">!</span>LARP MODE<span class="bang">!</span><small>3 ARMS · EVERYTHING FASTER · LINK 3 PLATES</small></div>`;
  stage.append(cut);
  setTimeout(() => cut.remove(), 2400);
}
