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
    this.player.play('monster_stomp', true);
    this.player.clearTint();
    glowEl()?.classList.add('on');
    this.cameras.main.flash(250, 120, 255, 90);
    this.cameras.main.shake(200, 0.004);
    toast('🥤 *CRACK* *FIZZ* LARP JUICE! Click up to 3 bars to multitask', 'good', 3500);
  };

  P.tryLink = function (plate) {
    const r = link(this.game_.juice, plate);
    if (r === 'ok') toast(`🧠 Multitasking: ${PLATE_INFO[plate].label}`, 'good', 1500);
    else if (r === 'max') { toast('🧠 MAX 3! Even a monster has limits', 'bad', 1800); this.cameras.main.shake(150, 0.003); }
    else if (r === 'inactive') toast('Drink Larp Juice first to multitask (Q)', '', 1500);
  };

  P.updateJuice = function () {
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
