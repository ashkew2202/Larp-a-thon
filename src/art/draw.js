// Procedural art for LiveLarper. Everything is drawn with Phaser Graphics so
// the game needs no image assets. Characters are containers whose origin is
// at their feet (y = 0 is the ground).

const SKIN_LIGHT = 0xf3d6c2;

// The player: tall guy, light skin, black glasses, headphones, BITS zipper
// jacket, carrying a black gaming laptop.
export function drawPlayer(scene) {
  const c = scene.add.container(0, 0);
  const g = scene.add.graphics();
  const H = 84; // player height in px (NPCs are drawn at 0.8x)

  // shadow
  g.fillStyle(0x000000, 0.25).fillEllipse(0, 0, 36, 8);
  // legs (dark jeans) + shoes
  g.fillStyle(0x24324f).fillRect(-10, -30, 8, 28).fillRect(2, -30, 8, 28);
  g.fillStyle(0xeeeeee).fillRect(-11, -4, 10, 4).fillRect(1, -4, 10, 4);
  // jacket body (BITS merch zipper, maroon)
  g.fillStyle(0x7a1f2b).fillRoundedRect(-14, -60, 28, 32, 5);
  // hood behind neck
  g.fillStyle(0x651a24).fillRoundedRect(-11, -63, 22, 7, 3);
  // zipper line
  g.lineStyle(2, 0xd9d9d9).beginPath().moveTo(0, -58).lineTo(0, -29).strokePath();
  g.fillStyle(0xd9d9d9).fillRect(-1.5, -52, 3, 4);
  // sleeves
  g.fillStyle(0x6a1a25).fillRoundedRect(-20, -58, 7, 24, 3).fillRoundedRect(13, -58, 7, 24, 3);
  // hands
  g.fillStyle(SKIN_LIGHT).fillCircle(-16.5, -33, 3.5).fillCircle(16.5, -33, 3.5);
  // laptop tucked under right arm (black, keyboard glow edge)
  g.fillStyle(0x111216).fillRoundedRect(14, -50, 6, 22, 2);
  g.fillStyle(0x39d353).fillRect(19, -48, 1.5, 18);
  // neck + head
  g.fillStyle(SKIN_LIGHT).fillRect(-3, -66, 6, 5).fillCircle(0, -73, 10);
  // hair
  g.fillStyle(0x2b1d14).fillEllipse(0, -80, 21, 9).fillRect(-10, -80, 3, 5);
  // glasses (black)
  g.lineStyle(2, 0x0a0a0a).strokeRoundedRect(-8.5, -76, 7, 5, 1.5).strokeRoundedRect(1.5, -76, 7, 5, 1.5);
  g.beginPath().moveTo(-1.5, -74).lineTo(1.5, -74).strokePath();
  // smile
  g.lineStyle(1.5, 0x7a4b3a).beginPath().arc(0, -69, 3, 0.2, Math.PI - 0.2).strokePath();
  // headphones: band over head + ear cups
  g.lineStyle(3, 0x1c1c1c).beginPath().arc(0, -74, 12.5, Math.PI, 0).strokePath();
  g.fillStyle(0x1c1c1c).fillRoundedRect(-14.5, -77, 5, 9, 2).fillRoundedRect(9.5, -77, 5, 9, 2);
  g.fillStyle(0x39d353).fillRect(-14, -74, 1.5, 3).fillRect(12.5, -74, 1.5, 3);

  const bits = scene.add.text(0, -46, 'BITS', {
    fontFamily: 'Arial Black, Arial', fontSize: '9px', color: '#f2e6c9',
  }).setOrigin(0.5);

  c.add([g, bits]);
  c.height = H;
  return c;
}

// The Larp Juice form: big green three-armed monster, still wearing the
// glasses and headphones so it is clearly the same guy.
export function drawMonster(scene) {
  const c = scene.add.container(0, 0);
  const g = scene.add.graphics();
  const G = 0x4fd13a, GD = 0x2f9a22;

  g.fillStyle(0x000000, 0.3).fillEllipse(0, 0, 50, 10);
  // legs
  g.fillStyle(GD).fillRoundedRect(-15, -30, 12, 30, 4).fillRoundedRect(3, -30, 12, 30, 4);
  // torso (ripped BITS jacket remnants)
  g.fillStyle(G).fillRoundedRect(-20, -66, 40, 40, 10);
  g.fillStyle(0x7a1f2b).fillRect(-20, -40, 40, 8);
  // three arms: left, right, and an extra one raised from the shoulder
  g.fillStyle(GD).fillRoundedRect(-32, -62, 12, 30, 5).fillRoundedRect(20, -62, 12, 30, 5);
  g.fillRoundedRect(14, -86, 10, 26, 5);
  g.fillStyle(G).fillCircle(-26, -30, 6).fillCircle(26, -30, 6).fillCircle(19, -88, 6);
  // head
  g.fillStyle(G).fillCircle(0, -78, 14);
  // angry brow + grin
  g.lineStyle(2, 0x173d10).beginPath().moveTo(-10, -86).lineTo(-3, -83).moveTo(10, -86).lineTo(3, -83).strokePath();
  g.fillStyle(0xffffff).fillRect(-6, -71, 12, 3);
  // glasses + headphones carried over
  g.lineStyle(2, 0x0a0a0a).strokeRoundedRect(-10, -82, 8, 6, 1.5).strokeRoundedRect(2, -82, 8, 6, 1.5);
  g.lineStyle(3, 0x1c1c1c).beginPath().arc(0, -80, 16, Math.PI, 0).strokePath();
  g.fillStyle(0x1c1c1c).fillRoundedRect(-18, -84, 6, 11, 2).fillRoundedRect(12, -84, 6, 11, 2);

  c.add(g);
  c.height = 100;
  return c;
}

const NPC_JACKETS = [0x3c6fd1, 0xd18a3c, 0x5b9c6a, 0x8a5bd1, 0xd14f7a, 0x4a4a4a];
const NPC_SKINS = [0xc68c63, 0xa8754f, 0xe0b48f, 0x8d5a3b];

// Other students, drawn at 0.8x so the player stands a head taller.
export function drawNpc(scene, seed) {
  const c = scene.add.container(0, 0);
  const g = scene.add.graphics();
  const jacket = NPC_JACKETS[seed % NPC_JACKETS.length];
  const skin = NPC_SKINS[seed % NPC_SKINS.length];
  g.fillStyle(0x000000, 0.2).fillEllipse(0, 0, 30, 7);
  g.fillStyle(0x2b2b38).fillRect(-8, -26, 7, 24).fillRect(1, -26, 7, 24);
  g.fillStyle(jacket).fillRoundedRect(-12, -52, 24, 28, 5);
  g.fillStyle(skin).fillRect(-2.5, -57, 5, 5).fillCircle(0, -63, 8.5);
  g.fillStyle(0x1a1410).fillEllipse(0, -69, 18, 8);
  c.add(g);
  c.setScale(0.8 * (84 / 70)); // drawn ~70px tall; scale so it is 0.8x the player
  return c;
}

// The BITS Clock Tower: tall sandstone tower with a working clock face.
// Returns { container, setTime(hour, minute) }.
export function drawClockTower(scene, x, baseY, scale = 1) {
  const c = scene.add.container(x, baseY);
  const g = scene.add.graphics();
  const STONE = 0xe8d3a2, STONE_D = 0xc9ab72, STONE_DD = 0xa98a55;

  // plinth / steps
  g.fillStyle(STONE_DD).fillRect(-80, -14, 160, 14);
  g.fillStyle(STONE_D).fillRect(-66, -30, 132, 16);
  // lower block with arched entrance
  g.fillStyle(STONE).fillRect(-54, -110, 108, 80);
  g.fillStyle(0x6b4f2e).fillRoundedRect(-16, -78, 32, 48, { tl: 16, tr: 16, bl: 0, br: 0 });
  g.fillStyle(STONE_D).fillRect(-54, -114, 108, 6);
  // shaft
  g.fillStyle(STONE).fillRect(-36, -270, 72, 160);
  g.fillStyle(STONE_D).fillRect(-36, -270, 8, 160).fillRect(28, -270, 8, 160);
  // narrow windows
  g.fillStyle(0x6b4f2e);
  for (const y of [-150, -195]) g.fillRoundedRect(-5, y, 10, 26, { tl: 5, tr: 5, bl: 0, br: 0 });
  // clock stage
  g.fillStyle(STONE_D).fillRect(-44, -342, 88, 76);
  g.fillStyle(STONE).fillRect(-40, -338, 80, 68);
  // clock face
  g.fillStyle(0xfdf8ec).fillCircle(0, -304, 27);
  g.lineStyle(3, 0x3b2a17).strokeCircle(0, -304, 27);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.fillStyle(0x3b2a17).fillCircle(Math.sin(a) * 22, -304 - Math.cos(a) * 22, 1.6);
  }
  // cornice + spire
  g.fillStyle(STONE_DD).fillRect(-50, -350, 100, 10);
  g.fillStyle(STONE_D).fillRect(-30, -380, 60, 30);
  g.fillStyle(STONE_DD).fillTriangle(-34, -380, 34, -380, 0, -440);
  g.fillStyle(0xd4af37).fillCircle(0, -444, 4);

  const hands = scene.add.graphics();
  c.add([g, hands]);
  c.setScale(scale);

  function setTime(hour, minute) {
    hands.clear();
    const ma = (minute / 60) * Math.PI * 2;
    const ha = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
    hands.lineStyle(3, 0x1a120a).beginPath().moveTo(0, -304).lineTo(Math.sin(ha) * 13, -304 - Math.cos(ha) * 13).strokePath();
    hands.lineStyle(2, 0x1a120a).beginPath().moveTo(0, -304).lineTo(Math.sin(ma) * 20, -304 - Math.cos(ma) * 20).strokePath();
    hands.fillStyle(0x1a120a).fillCircle(0, -304, 2.5);
  }
  setTime(8, 0);
  return { container: c, setTime };
}

// A simple campus building with a door, a sign and a zone in front of the door.
export function drawBuilding(scene, { x, y, w, h, color, roof, label, icon }) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.2).fillRect(x - w / 2 + 6, y - h + 6, w, h);
  g.fillStyle(color).fillRect(x - w / 2, y - h, w, h);
  g.fillStyle(roof).fillRect(x - w / 2 - 6, y - h - 12, w + 12, 14);
  g.fillStyle(0xbfe3ff, 0.85);
  const cols = Math.max(2, Math.floor(w / 46));
  for (let i = 0; i < cols; i++) {
    const wx = x - w / 2 + 16 + i * ((w - 32) / Math.max(1, cols - 1)) - 9;
    g.fillRect(wx, y - h + 14, 18, 16);
  }
  g.fillStyle(0x5a3d22).fillRect(x - 13, y - 34, 26, 34);
  scene.add.text(x, y - h - 26, `${icon} ${label}`, {
    fontFamily: 'Segoe UI, Arial', fontSize: '15px', color: '#ffffff', fontStyle: 'bold',
    backgroundColor: '#00000088', padding: { x: 6, y: 2 },
  }).setOrigin(0.5);
  return g;
}
