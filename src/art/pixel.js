// Pixel art for LiveLarper. Everything is drawn with 1-px rectangles into
// Phaser Graphics, baked into textures, and shown with pixelArt filtering
// and a zoomed camera, so it reads as crisp pixel art.

// ---------------------------------------------------------------- helpers

export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const R = (g, c, x, y, w = 1, h = 1) => g.fillStyle(c, 1).fillRect(Math.round(x), Math.round(y), w, h);

export function disc(g, c, cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
    R(g, c, cx - half, cy + dy, half * 2 + 1, 1);
  }
}

// half-ellipse dome from baseY up h pixels spanning x0..x1, with right-side shade
function dome(g, c, x0, x1, baseY, h, shade, light) {
  const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2;
  for (let i = 0; i < h; i++) {
    const t = (i + 0.5) / h;
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)));
    R(g, c, cx - half, baseY - i, half * 2, 1);
    if (shade && half > 2) R(g, shade, cx + half - Math.max(2, Math.round(half / 3)), baseY - i, Math.max(2, Math.round(half / 3)), 1);
    if (light && half > 4) R(g, light, cx - half + 1, baseY - i, Math.max(1, Math.round(half / 5)), 1);
  }
}

function bake(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

// ---------------------------------------------------------------- palette

const P = {
  grass: 0x6aa84f, grassD: 0x5a9443, grassL: 0x7cbc5d,
  hedge: 0x3f7d34, hedgeD: 0x2f6227, hedgeL: 0x4f9a40,
  path: 0xb9b6ae, pathD: 0xa19e96, pathL: 0xcfccc4,
  cream: 0xf3ead6, creamD: 0xdcd0b3, creamDD: 0xbfb08e, creamL: 0xfffaf0,
  white: 0xf7f5ef, whiteD: 0xdedbd2, marble: 0xfbfbfb, marbleD: 0xe3e3ea,
  sand: 0xe0b878, sandD: 0xc99d5c, sandDD: 0xa87f43,
  red: 0xc8372d, orange: 0xe2622e, orangeD: 0xb8481f,
  win: 0x2d3b55, winL: 0x47607f, lit: 0xffd36b,
  dark: 0x1b1b1f, gold: 0xe8b93a,
  skin: 0xf3d6c2, skinD: 0xdcb49c, skinL: 0xfde6d6,
  hair: 0x2b1d14, hairL: 0x4a3324,
  jacket: 0x1f1f24, jacketD: 0x121215, jacketL: 0x3a3a42,
  jeans: 0x2a3a5c, jeansD: 0x1e2a44, jeansL: 0x3a4d75, shoe: 0xf1f1f1, shoeD: 0xb9b9b9,
  phones: 0x1c1c1c, phonesL: 0x3a3a3a, neon: 0x39d353,
  brick: 0xb5533c, brickD: 0x913f2c, roof: 0x6b3a2a,
  pink: 0xe9a7b8, pinkD: 0xcf8496,
  tree: 0x3e8a3a, treeD: 0x2c6b2b, treeL: 0x58a84f, trunk: 0x6b4a2b,
  water: 0x5aa9d6,
};

// ---------------------------------------------------------------- characters

// Player: 20x42 canvas, ~40 px tall (6 ft: a head taller than everyone).
// dir: 'down' | 'up' | 'side'; step: 0 idle, 1/2 walk.
function drawPlayer(g, dir, step) {
  const lA = step === 1 ? -2 : 0, lB = step === 2 ? -2 : 0;
  g.fillStyle(0x000000, 0.28).fillRect(5, 40, 10, 2);
  for (const [x, lift] of [[6, lA], [11, lB]]) {
    R(g, P.jeans, x, 26, 3, 10 + lift); R(g, P.jeansD, x + 2, 26, 1, 10 + lift); R(g, P.jeansL, x, 26, 1, 10 + lift);
    R(g, P.shoe, x, 36 + lift, 4, 3); R(g, P.shoeD, x, 38 + lift, 4, 1);
    R(g, P.dark, x + 1, 37 + lift, 2, 1);
  }
  R(g, P.jacket, 5, 14, 10, 13); R(g, P.jacketL, 5, 14, 1, 13); R(g, P.jacketD, 14, 14, 1, 13);
  R(g, P.jacketD, 5, 26, 10, 1);
  R(g, 0x08080a, 5, 27, 10, 1);
  const aA = step === 2 ? 1 : step === 1 ? -1 : 0, aB = -aA;
  if (dir !== 'side') {
    R(g, P.jacket, 3, 15 + aA, 2, 10); R(g, P.jacketD, 3, 24 + aA, 2, 1); R(g, P.skin, 3, 25 + aA, 2, 2);
    R(g, P.jacket, 15, 15 + aB, 2, 10); R(g, P.jacketD, 16, 15 + aB, 1, 10); R(g, P.jacketD, 15, 24 + aB, 2, 1); R(g, P.skin, 15, 25 + aB, 2, 2);
  } else {
    R(g, P.jacketD, 9, 15 + aA, 3, 10); R(g, P.skin, 9, 25 + aA, 3, 2);
  }
  if (dir === 'down') {
    R(g, 0x9a9aa6, 10, 14, 1, 13); R(g, 0xd8d8e0, 10, 19, 1, 2);
    R(g, P.white, 8, 15, 1, 3); R(g, P.white, 12, 15, 1, 3);
    R(g, P.jacketD, 6, 22, 3, 3); R(g, P.jacketD, 12, 22, 3, 3);
    R(g, P.creamL, 6, 17, 3, 1); R(g, P.creamL, 6, 19, 2, 1);
    R(g, P.dark, 17, 16, 2, 9); R(g, P.neon, 18, 17, 1, 7); R(g, P.phonesL, 17, 16, 2, 1);
  } else if (dir === 'up') {
    // BITS print across the back
    R(g, P.creamL, 6, 17, 8, 1); R(g, P.creamL, 6, 21, 8, 1);
    for (const x of [6, 8, 10, 13]) R(g, P.creamL, x, 18, 1, 3);
    R(g, P.creamL, 11, 18, 2, 1); R(g, P.creamL, 12, 20, 1, 1);
    R(g, P.jacketD, 6, 12, 8, 3); R(g, P.jacket, 7, 12, 6, 2);
    R(g, P.dark, 1, 16, 2, 9);
  } else {
    R(g, P.whiteD, 14, 14, 1, 13);
    R(g, P.dark, 6, 16, 2, 9); R(g, P.neon, 6, 17, 1, 7);
  }
  R(g, P.skinD, 9, 12, 3, 2);
  R(g, P.skin, 6, 3, 9, 10); R(g, P.skinD, 14, 4, 1, 8); R(g, P.skinL, 7, 4, 1, 2);
  if (dir === 'side') { R(g, P.skin, 15, 7, 1, 3); R(g, P.skinD, 7, 7, 2, 2); }
  if (dir === 'up') {
    R(g, P.hair, 6, 1, 9, 11); R(g, P.hairL, 8, 3, 1, 4); R(g, P.hairL, 11, 2, 1, 5);
  } else {
    R(g, P.hair, 6, 1, 9, 3); R(g, P.hair, 5, 2, 1, 5); R(g, P.hairL, 8, 1, 3, 1);
    if (dir === 'down') { R(g, P.hair, 15, 2, 1, 4); R(g, P.hair, 7, 4, 3, 1); R(g, P.hair, 12, 4, 2, 1); }
    else { R(g, P.hair, 6, 4, 4, 3); }
  }
  if (dir === 'down') {
    R(g, P.dark, 6, 7, 9, 1);
    R(g, P.dark, 6, 8, 1, 2); R(g, P.dark, 9, 8, 1, 2); R(g, P.dark, 11, 8, 1, 2); R(g, P.dark, 14, 8, 1, 2);
    R(g, P.dark, 6, 9, 4, 1); R(g, P.dark, 11, 9, 4, 1);
    R(g, 0xcfe8ff, 7, 8, 2, 1); R(g, 0xcfe8ff, 12, 8, 2, 1); R(g, 0xffffff, 7, 8);
    R(g, P.hair, 7, 6, 2, 1); R(g, P.hair, 12, 6, 2, 1);
    R(g, 0xb07b66, 9, 11, 3, 1); R(g, 0xb07b66, 8, 10); R(g, 0xb07b66, 12, 10);
  } else if (dir === 'side') {
    R(g, P.dark, 10, 7, 5, 1); R(g, P.dark, 10, 8, 1, 2); R(g, P.dark, 14, 8, 1, 2); R(g, P.dark, 10, 9, 5, 1);
    R(g, 0xcfe8ff, 11, 8, 3, 1); R(g, P.dark, 7, 7, 3, 1);
    R(g, P.hair, 11, 6, 3, 1); R(g, 0xb07b66, 12, 11, 2, 1);
  }
  R(g, P.phones, 6, 0, 9, 1); R(g, P.phonesL, 8, 0, 4, 1); R(g, P.phones, 5, 1, 1, 2); R(g, P.phones, 15, 1, 1, 2);
  if (dir === 'side') {
    R(g, P.phones, 7, 5, 3, 5); R(g, P.phonesL, 7, 5, 3, 1); R(g, P.neon, 8, 7);
  } else {
    R(g, P.phones, 3, 5, 3, 5); R(g, P.phones, 15, 5, 3, 5); R(g, P.phonesL, 3, 5, 3, 1); R(g, P.phonesL, 15, 5, 3, 1);
    R(g, P.neon, 4, 7); R(g, P.neon, 16, 7);
  }
}

const NPC_JACKETS = [0x3c6fd1, 0xd18a3c, 0x5b9c6a, 0x8a5bd1, 0xd14f7a, 0x5a5a66, 0x2f8f8a, 0xc9b23a];
const NPC_SKINS = [0xc68c63, 0xa8754f, 0xe0b48f, 0x8d5a3b, 0xf0c8a8];
// NPC students: 16x34 canvas, ~32 px tall (about 0.8x the player).
// Variants 8-9: purple hair, all-black outfit (short spiky / long).
export const NPC_VARIANTS = 10;
const isPurple = (v) => v >= 8;
function drawNpc(g, v, step) {
  const purple = isPurple(v);
  const j = purple ? 0x16161c : NPC_JACKETS[v % NPC_JACKETS.length], s = NPC_SKINS[v % NPC_SKINS.length];
  const a = step === 1 ? -1 : 0, b = step === 2 ? -1 : 0;
  const pants = purple ? 0x0c0c10 : v % 3 === 0 ? 0x3b3b48 : v % 3 === 1 ? 0x2a3a5c : 0x6b5a45;
  g.fillStyle(0x000000, 0.25).fillRect(4, 32, 8, 2);
  R(g, pants, 5, 21, 3, 9 + a); R(g, pants, 9, 21, 3, 9 + b);
  R(g, 0x2a2a2a, 5, 30 + a, 3, 2); R(g, 0x2a2a2a, 9, 30 + b, 3, 2);
  R(g, j, 4, 11, 9, 11); g.fillStyle(0x000000, 0.2).fillRect(11, 11, 2, 11);
  g.fillStyle(0xffffff, 0.15).fillRect(4, 11, 1, 11);
  R(g, j, 2, 12 + a, 2, 8); R(g, j, 13, 12 + b, 2, 8);
  R(g, s, 2, 20 + a, 2, 2); R(g, s, 13, 20 + b, 2, 2);
  if (v % 4 === 1 && !purple) R(g, 0x8a3b2b, 12, 12, 3, 7);
  if (purple) { R(g, 0x2a2a34, 8, 11, 1, 11); R(g, 0x3a3a46, 4, 21, 9, 1); } // zip + hem
  R(g, s, 7, 9, 3, 2);
  R(g, s, 5, 2, 7, 8); g.fillStyle(0x000000, 0.12).fillRect(11, 3, 1, 7);
  const hair = purple ? 0x8b2fe0 : v % 3 === 0 ? 0x1a1410 : 0x2a1e18;
  R(g, hair, 5, 1, 7, 2); R(g, hair, 4, 2, 1, 4);
  if (purple) {
    R(g, 0xc58bff, 6, 1, 3, 1); R(g, 0xc58bff, 10, 0, 1, 1); R(g, hair, 6, 0, 1, 1); R(g, hair, 9, 0, 2, 1); R(g, hair, 12, 2, 1, 3); // spikes + shine
    if (v === 9) { R(g, hair, 4, 2, 1, 10); R(g, hair, 12, 2, 1, 10); R(g, 0x5a1d99, 4, 10, 1, 2); R(g, 0x5a1d99, 12, 10, 1, 2); }
  } else if (v % 2) { R(g, hair, 4, 2, 1, 9); R(g, hair, 12, 2, 1, 9); }
  R(g, 0x1a1410, 6, 5); R(g, 0x1a1410, 10, 5); R(g, 0x8a5a4a, 7, 8, 3, 1);
}

// Larp Juice form: 28x46 green three-armed monster; same glasses + headphones.
function drawMonster(g, step) {
  const G = 0x4fd13a, GD = 0x2f9a22, GL = 0x86f56a, GDD = 0x1f6e16;
  const up = step === 1 ? 1 : 0;
  g.fillStyle(0x000000, 0.3).fillRect(6, 44, 16, 2);
  R(g, GD, 8, 33, 5, 10); R(g, GD, 15, 33, 5, 10); R(g, GDD, 8, 42, 5, 2); R(g, GDD, 15, 42, 5, 2);
  R(g, G, 6, 16, 16, 18); R(g, GL, 6, 16, 2, 18); R(g, GD, 20, 16, 2, 18);
  R(g, GD, 10, 22, 8, 1); R(g, GD, 10, 26, 8, 1);
  R(g, P.jacket, 6, 29, 16, 4); R(g, P.jacketD, 6, 32, 16, 1); R(g, P.jacketD, 9, 29, 2, 3);
  R(g, GD, 2, 17 + up, 4, 12); R(g, G, 1, 28 + up, 5, 4);
  R(g, GD, 22, 17, 4, 12); R(g, G, 22, 28, 5, 4);
  R(g, GD, 19, 4 - up, 4, 12); R(g, G, 18, 1 - up, 6, 4);
  R(g, G, 8, 4, 12, 12); R(g, GD, 18, 5, 2, 11); R(g, GL, 9, 5, 2, 3);
  R(g, P.dark, 8, 8, 12, 1); R(g, P.dark, 8, 9, 1, 2); R(g, P.dark, 13, 9, 2, 2); R(g, P.dark, 19, 9, 1, 2); R(g, P.dark, 8, 10, 12, 1);
  R(g, 0xffff66, 9, 9, 4, 1); R(g, 0xffff66, 15, 9, 4, 1);
  R(g, 0xffffff, 10, 13, 8, 2); R(g, P.dark, 12, 13, 1, 2); R(g, P.dark, 15, 13, 1, 2);
  R(g, P.phones, 8, 3, 12, 1); R(g, P.phones, 5, 6, 3, 6); R(g, P.phones, 20, 6, 3, 6); R(g, P.neon, 6, 8); R(g, P.neon, 21, 8);
}

export function makeCharacterTextures(scene) {
  for (const dir of ['down', 'up', 'side']) {
    for (const s of [0, 1, 2]) bake(scene, `p_${dir}_${s}`, 20, 42, (g) => drawPlayer(g, dir, s));
  }
  for (let v = 0; v < NPC_VARIANTS; v++) for (const s of [0, 1, 2]) bake(scene, `npc${v}_${s}`, 16, 34, (g) => drawNpc(g, v, s));
  for (const s of [0, 1]) bake(scene, `monster_${s}`, 28, 46, (g) => drawMonster(g, s));
  const A = scene.anims;
  for (const dir of ['down', 'up', 'side']) {
    if (!A.exists(`walk_${dir}`)) A.create({ key: `walk_${dir}`, frames: [1, 0, 2, 0].map((s) => ({ key: `p_${dir}_${s}` })), frameRate: 8, repeat: -1 });
  }
  for (let v = 0; v < NPC_VARIANTS; v++) {
    if (!A.exists(`npc${v}_walk`)) A.create({ key: `npc${v}_walk`, frames: [1, 0, 2, 0].map((s) => ({ key: `npc${v}_${s}` })), frameRate: 6, repeat: -1 });
  }
  if (!A.exists('monster_stomp')) A.create({ key: 'monster_stomp', frames: [{ key: 'monster_0' }, { key: 'monster_1' }], frameRate: 6, repeat: -1 });
}

// ---------------------------------------------------------------- clock tower

// The BITS Clock Tower: broad art-deco tower — stepped plinth, base block with
// entrance bars, a wide shaft of three slabs (centre slab with three black
// window strips, setback side slabs with slit windows), balcony, stepped
// shoulders, square clock stage with a working clock, orange-trimmed cornice,
// arched bell pavilion, dome and gold finial. Base centred at (cx, baseY).
export const TOWER_FACE_DY = -132;

export function drawClockTower(g, cx, baseY) {
  const X = (dx) => cx + dx, Y = (dy) => baseY + dy;
  R(g, P.creamDD, X(-42), Y(-4), 84, 4); R(g, P.creamD, X(-38), Y(-8), 76, 4); R(g, P.orange, X(-42), Y(-2), 84, 1);
  R(g, P.cream, X(-36), Y(-38), 72, 30); R(g, P.creamL, X(-36), Y(-38), 3, 30); R(g, P.creamD, X(28), Y(-38), 8, 30);
  R(g, P.creamDD, X(-36), Y(-38), 72, 2);
  R(g, P.creamD, X(-14), Y(-30), 28, 2);
  for (let i = 0; i < 9; i++) R(g, P.dark, X(-12 + i * 3), Y(-27), 1, 17);
  for (const sx of [-30, 22]) { R(g, P.win, X(sx), Y(-30), 6, 10); R(g, P.winL, X(sx), Y(-30), 6, 1); }
  R(g, P.creamD, X(-26), Y(-118), 10, 80); R(g, P.cream, X(-26), Y(-118), 2, 80);
  R(g, P.creamD, X(16), Y(-118), 10, 80); R(g, P.creamDD, X(24), Y(-118), 2, 80);
  for (let i = 0; i < 5; i++) { R(g, P.win, X(-22), Y(-110 + i * 15), 2, 9); R(g, P.win, X(20), Y(-110 + i * 15), 2, 9); }
  R(g, P.cream, X(-16), Y(-124), 32, 86); R(g, P.creamL, X(-16), Y(-124), 3, 86); R(g, P.creamD, X(13), Y(-124), 3, 86);
  for (const sx of [-8, -1, 6]) {
    for (let seg = 0; seg < 5; seg++) R(g, P.dark, X(sx), Y(-116 + seg * 15), 3, 12);
  }
  R(g, P.creamDD, X(-16), Y(-124), 1, 86); R(g, P.creamDD, X(16), Y(-124), 1, 86);
  R(g, P.creamDD, X(-12), Y(-44), 24, 3); R(g, P.creamL, X(-12), Y(-44), 24, 1);
  for (let i = 0; i < 6; i++) R(g, P.creamDD, X(-11 + i * 4), Y(-41), 1, 3);
  R(g, P.creamD, X(-30), Y(-122), 60, 4); R(g, P.creamL, X(-30), Y(-122), 60, 1);
  R(g, P.creamD, X(-26), Y(-126), 52, 4); R(g, P.creamL, X(-26), Y(-126), 52, 1);
  R(g, P.cream, X(-21), Y(-152), 42, 26); R(g, P.creamL, X(-21), Y(-152), 3, 26); R(g, P.creamD, X(16), Y(-152), 5, 26);
  R(g, P.creamDD, X(-21), Y(-152), 42, 1);
  disc(g, P.creamDD, X(0), Y(TOWER_FACE_DY), 11);
  disc(g, P.orangeD, X(0), Y(TOWER_FACE_DY), 10);
  disc(g, 0xfffdf6, X(0), Y(TOWER_FACE_DY), 9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = i % 3 === 0 ? 2 : 1;
    for (let r = 0; r < len; r++) R(g, P.dark, X(Math.sin(a) * (8 - r)), Y(TOWER_FACE_DY - Math.cos(a) * (8 - r)));
  }
  R(g, P.creamD, X(-24), Y(-157), 48, 5); R(g, P.orange, X(-24), Y(-157), 48, 2); R(g, P.creamL, X(-24), Y(-155), 48, 1);
  R(g, P.cream, X(-14), Y(-175), 28, 18); R(g, P.creamD, X(10), Y(-175), 4, 18);
  for (const ax of [-10, -2, 6]) { R(g, P.dark, X(ax), Y(-170), 4, 12); R(g, P.dark, X(ax + 1), Y(-171), 2, 1); }
  R(g, P.orange, X(-17), Y(-179), 34, 4); R(g, P.orangeD, X(-17), Y(-176), 34, 1);
  dome(g, P.white, X(-12), X(12), Y(-180), 10, P.whiteD, P.creamL);
  R(g, P.gold, X(0), Y(-196), 1, 7); R(g, P.gold, X(-1), Y(-192), 3, 1); R(g, P.gold, X(0), Y(-198));
}

export function drawClockHands(g, cx, cy, hour, minute) {
  const ma = (minute / 60) * Math.PI * 2;
  const ha = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
  for (let r = 0; r <= 7; r++) R(g, 0x1a120a, cx + Math.sin(ma) * r, cy - Math.cos(ma) * r);
  for (let r = 0; r <= 5; r++) R(g, 0x8a1d12, cx + Math.sin(ha) * r, cy - Math.cos(ha) * r);
  R(g, 0x1a120a, cx, cy);
}

// ---------------------------------------------------------------- buildings

function windowsRow(g, x0, x1, yy, w, h, gap, color = P.win, lights = null) {
  for (let xx = x0; xx + w <= x1; xx += w + gap) {
    R(g, color, xx, yy, w, h);
    R(g, P.winL, xx, yy, w, 1);
    if (lights) lights.push([xx, yy + 1, w, h - 1]);
  }
}

function chhatri(g, cx, baseY) {
  R(g, P.white, cx - 7, baseY - 9, 14, 9); R(g, P.dark, cx - 4, baseY - 8, 3, 7); R(g, P.dark, cx + 1, baseY - 8, 3, 7);
  R(g, P.whiteD, cx - 8, baseY - 10, 16, 1);
  dome(g, P.white, cx - 7, cx + 7, baseY - 11, 7, P.whiteD);
  R(g, P.gold, cx, baseY - 20, 1, 3);
}

function mainBuilding(g, x0, x1, baseY, lights) {
  const top = baseY - 50;
  R(g, P.whiteD, x0, top, x1 - x0, 6);
  R(g, P.white, x0, top + 6, x1 - x0, 44);
  R(g, P.whiteD, x0, baseY - 2, x1 - x0, 2);
  windowsRow(g, x0 + 6, x1 - 6, top + 13, 6, 9, 4, P.win, lights);
  windowsRow(g, x0 + 6, x1 - 6, top + 31, 6, 9, 4, P.win, lights);
  R(g, P.whiteD, x0, top + 27, x1 - x0, 1);
  for (const ex of [x0 + 4, x1 - 34]) {
    R(g, P.white, ex, top - 12, 30, 12); R(g, P.whiteD, ex, top - 12, 30, 2);
    chhatri(g, ex + 15, top - 12);
  }
}

function wing(g, x0, x1, baseY, lights) {
  const top = baseY - 48;
  R(g, P.sandDD, x0, top, x1 - x0, 3);
  R(g, P.sand, x0, top + 3, x1 - x0, 10);
  R(g, P.red, x0, top + 8, x1 - x0, 1);
  R(g, P.sandD, x0, top + 13, x1 - x0, 35);
  R(g, 0x7a5a36, x0 + 3, top + 15, x1 - x0 - 6, 33);
  windowsRow(g, x0 + 8, x1 - 8, top + 20, 5, 8, 7, 0x3a2f2a, lights);
  for (let px = x0 + 3; px < x1 - 2; px += 12) {
    R(g, P.white, px, top + 14, 3, 34); R(g, P.whiteD, px + 2, top + 14, 1, 34);
  }
  R(g, P.sandDD, x0, baseY - 1, x1 - x0, 1);
}

// (old domed-hall rotunda, unused)
function rotunda(g, cx, baseY, lights) {
  const w = 104;
  R(g, P.creamDD, cx - w / 2 - 6, baseY - 3, w + 12, 3); R(g, P.creamD, cx - w / 2 - 3, baseY - 6, w + 6, 3);
  R(g, P.cream, cx - w / 2, baseY - 38, w, 32);
  R(g, P.creamD, cx + w / 2 - 14, baseY - 38, 14, 32); R(g, P.creamL, cx - w / 2, baseY - 38, 3, 32);
  for (let i = 0; i < 12; i++) {
    const px = Math.round(cx - w / 2 + 3 + i * 8.6);
    R(g, P.creamL, px, baseY - 36, 3, 30); R(g, P.creamDD, px + 2, baseY - 36, 1, 30);
    if (i < 11) { R(g, 0x5b4430, px + 4, baseY - 30, 4, 20); lights.push([px + 4, baseY - 29, 4, 19]); }
  }
  R(g, 0x3a2a1a, cx - 7, baseY - 22, 14, 16);
  R(g, P.creamDD, cx - w / 2 - 3, baseY - 42, w + 6, 4); R(g, P.orange, cx - w / 2 - 3, baseY - 42, w + 6, 1);
  R(g, P.cream, cx - 40, baseY - 50, 80, 8); R(g, P.creamD, cx + 28, baseY - 50, 12, 8);
  for (let i = 0; i < 10; i++) R(g, P.win, cx - 36 + i * 8, baseY - 48, 3, 4);
  dome(g, 0xf4e6c8, cx - 40, cx + 40, baseY - 50, 30, P.creamD, P.creamL);
  for (const dx of [-24, -12, 0, 12, 24]) R(g, P.creamDD, cx + dx, baseY - 50 - Math.round(28 * Math.sqrt(Math.max(0, 1 - (dx / 40) ** 2))), 1, 6);
  R(g, P.white, cx - 5, baseY - 84, 10, 6); dome(g, P.white, cx - 5, cx + 5, baseY - 84, 4);
  R(g, P.gold, cx, baseY - 92, 1, 5);
}

// Sharda Peeth: white marble Saraswati temple on a high plinth with pillars.
function temple(g, cx, baseY) {
  R(g, P.marbleD, cx - 50, baseY - 10, 100, 10); R(g, P.marble, cx - 50, baseY - 10, 100, 2);
  R(g, P.marbleD, cx - 12, baseY, 24, 6); R(g, P.marble, cx - 12, baseY, 24, 1); R(g, P.marble, cx - 12, baseY + 3, 24, 1);
  R(g, P.marble, cx - 44, baseY - 36, 88, 26);
  for (let i = 0; i < 12; i++) { const px = cx - 42 + i * 7.6; R(g, P.marbleD, px, baseY - 34, 2, 24); R(g, 0xffffff, px - 1, baseY - 34, 1, 24); }
  R(g, P.marbleD, cx - 46, baseY - 39, 92, 3); R(g, P.orange, cx - 46, baseY - 39, 92, 1);
  for (let i = 0; i < 9; i++) {
    const w2 = 30 - i * 3;
    R(g, i % 2 ? P.marbleD : P.marble, cx - w2, baseY - 43 - i * 5, w2 * 2, 5);
    R(g, P.marbleD, cx + w2 - 3, baseY - 43 - i * 5, 3, 5);
  }
  dome(g, P.marble, cx - 5, cx + 5, baseY - 86, 5, P.marbleD);
  R(g, P.gold, cx, baseY - 95, 1, 6); R(g, 0xff8a1c, cx + 1, baseY - 95, 4, 2);
}

function bhawan(g, x0, x1, baseY, lights, wall = P.brick, wallD = P.brickD) {
  const top = baseY - 56;
  R(g, P.roof, x0 - 2, top, x1 - x0 + 4, 6);
  R(g, wall, x0, top + 6, x1 - x0, 50);
  R(g, wallD, x1 - 6, top + 6, 6, 50);
  for (let row = 0; row < 3; row++) windowsRow(g, x0 + 5, x1 - 5, top + 11 + row * 13, 5, 8, 5, P.win, lights);
  R(g, 0x4a2b1a, (x0 + x1) / 2 - 6, baseY - 14, 12, 14);
  R(g, wallD, x0, baseY - 1, x1 - x0, 1);
}

// Meera Bhawan (girls' hostel): pink walls, gate, guard post.
function meera(g, x0, x1, baseY, lights) {
  bhawan(g, x0, x1, baseY, lights, P.pink, P.pinkD);
  const gx = (x0 + x1) / 2;
  R(g, P.pinkD, x0 - 10, baseY + 14, x1 - x0 + 20, 4);
  R(g, 0x2a2a2a, gx - 12, baseY + 6, 24, 12);
  for (let i = 0; i < 6; i++) R(g, 0x777777, gx - 11 + i * 4, baseY + 7, 1, 10);
  R(g, P.cream, x0 - 16, baseY + 2, 12, 16); R(g, P.win, x0 - 13, baseY + 6, 6, 5);
}

// SAC (Student Activity Centre): the club room.
function sac(g, x0, x1, baseY, lights) {
  const top = baseY - 46;
  R(g, P.creamDD, x0, top, x1 - x0, 4);
  R(g, P.cream, x0, top + 4, x1 - x0, 42); R(g, P.creamD, x1 - 8, top + 4, 8, 42);
  R(g, 0x3a6fb0, x0 + 6, top + 10, x1 - x0 - 12, 18); lights.push([x0 + 6, top + 11, x1 - x0 - 12, 17]);
  for (let px = x0 + 6; px < x1 - 6; px += 10) R(g, P.cream, px, top + 10, 1, 18);
  R(g, 0x3a2a1a, (x0 + x1) / 2 - 8, baseY - 16, 16, 16);
  R(g, P.red, x0, top + 4, x1 - x0, 1);
}

function anc(g, x0, baseY, lights) {
  const w = 72;
  R(g, P.cream, x0, baseY - 34, w, 34); R(g, P.creamD, x0 + w - 6, baseY - 34, 6, 34);
  for (let i = 0; i < w; i += 6) R(g, i % 12 ? P.white : P.orange, x0 + i, baseY - 41, 6, 8);
  R(g, P.orangeD, x0, baseY - 33, w, 1);
  R(g, 0x3a2f2a, x0 + 6, baseY - 28, w - 12, 12); lights.push([x0 + 6, baseY - 27, w - 12, 11]);
  R(g, 0x8a5a2b, x0 + 4, baseY - 16, w - 8, 4);
  for (const [tx, ty] of [[x0 - 20, baseY + 8], [x0 + 28, baseY + 12], [x0 + 74, baseY + 8]]) {
    R(g, 0xd23b3b, tx, ty, 12, 6); R(g, 0x9b2525, tx, ty + 6, 12, 1);
    R(g, 0xd23b3b, tx - 5, ty + 2, 3, 4); R(g, 0xd23b3b, tx + 14, ty + 2, 3, 4);
  }
}

// C'not: a row of small shops with awnings.
function cnot(g, x0, baseY, lights) {
  const colors = [0x3c8fd1, 0xe2a32e, 0x6bbf59, 0xd14f7a, 0x8a5bd1];
  for (let i = 0; i < 5; i++) {
    const sx = x0 + i * 26;
    R(g, P.creamD, sx, baseY - 26, 24, 26); R(g, P.cream, sx, baseY - 26, 22, 26);
    R(g, colors[i], sx - 1, baseY - 30, 26, 6);
    for (let k = 0; k < 26; k += 4) R(g, 0xffffff, sx - 1 + k, baseY - 25, 2, 1);
    R(g, 0x3a2f2a, sx + 3, baseY - 20, 16, 10); lights.push([sx + 3, baseY - 19, 16, 9]);
  }
}

// ---------------------------------------------------------------- props

function tree(g, x, y, s = 1) {
  g.fillStyle(0x000000, 0.2).fillRect(x - 8 * s, y - 1, 16 * s, 3);
  R(g, P.trunk, x - 1, y - 8 * s, 3, 8 * s);
  disc(g, P.treeD, x, y - 14 * s, Math.round(8 * s));
  disc(g, P.tree, x - 1, y - 15 * s, Math.round(7 * s));
  disc(g, P.treeL, x - 3, y - 18 * s, Math.round(3 * s));
}

function palm(g, x, y) {
  for (let i = 0; i < 22; i++) R(g, i % 4 ? P.trunk : 0x543a22, x + Math.round(Math.sin(i / 6)), y - i, 2, 1);
  const top = y - 22;
  for (const [dx, dy] of [[-9, 2], [9, 2], [-7, -3], [7, -3], [0, -6]]) {
    for (let t = 0; t <= 7; t++) R(g, t % 2 ? P.hedge : P.hedgeL, x + Math.round((dx * t) / 7), top + Math.round((dy * t) / 7) + Math.round((t * t) / 12), 2, 2);
  }
}

function lamp(g, x, y, lamps) {
  R(g, 0x3a3a44, x, y - 15, 1, 15); R(g, 0x3a3a44, x - 1, y - 16, 3, 1); R(g, 0xfff1b8, x - 1, y - 18, 3, 2);
  lamps.push([x, y - 17]);
}

function bin(g, x, y) { R(g, P.red, x, y - 5, 4, 5); R(g, 0x8f2219, x, y - 5, 4, 1); }

function hedgeBox(g, x, y, w, h) {
  R(g, P.hedgeD, x, y + h - 2, w, 2);
  R(g, P.hedge, x, y, w, h - 2);
  R(g, P.hedgeL, x, y, w, 1);
  for (let i = 2; i < w; i += 5) R(g, P.hedgeL, x + i, y + 2);
}

function flowers(g, rand, x, y, w, h) {
  R(g, P.grassD, x, y, w, h);
  for (let i = 0; i < (w * h) / 5; i++) {
    const c = [0xffd23f, 0xff6b6b, 0xffffff, 0xff9f1c][Math.floor(rand() * 4)];
    R(g, c, x + Math.floor(rand() * w), y + Math.floor(rand() * h));
  }
}

const road = (g, x, y, w, h) => { R(g, P.pathD, x, y, w, h); R(g, P.path, x + 1, y + 1, w - 2, h - 2); };


// Long academic wing seen from above: sand roof running north-south with a
// red stripe and a colonnade along the snake-path side, and its south facade.
function vwing(g, x0, x1, y0, y1, innerRight, lights) {
  const roofBottom = y1 - 48;
  R(g, P.sandDD, x0 - 1, y0 - 1, x1 - x0 + 2, roofBottom - y0 + 2);
  R(g, P.sand, x0, y0, x1 - x0, roofBottom - y0);
  for (let yy = y0 + 6; yy < roofBottom; yy += 12) R(g, P.sandD, x0 + 2, yy, x1 - x0 - 4, 1);
  const stripeX = innerRight ? x1 - 8 : x0 + 6;
  R(g, P.red, stripeX, y0, 2, roofBottom - y0);
  // colonnade along the inner edge (pillar tops + shadow on the ground)
  const colX = innerRight ? x1 + 1 : x0 - 5;
  g.fillStyle(0x000000, 0.18).fillRect(innerRight ? x1 : x0 - 6, y0, 6, roofBottom - y0);
  for (let yy = y0 + 4; yy < roofBottom - 2; yy += 10) { R(g, P.white, colX, yy, 4, 4); R(g, P.whiteD, colX + 3, yy + 1, 1, 3); }
  wing(g, x0, x1, y1, lights);
}

// Institute Canteen: low building with a big serving hatch and benches.
function ic(g, x0, baseY, lights) {
  const w = 90;
  R(g, 0xd7c2a0, x0, baseY - 36, w, 36); R(g, 0xbca681, x0 + w - 8, baseY - 36, 8, 36);
  R(g, 0x8a4a2a, x0 - 3, baseY - 42, w + 6, 7); R(g, 0x6d3a20, x0 - 3, baseY - 36, w + 6, 1);
  R(g, 0x3a2f2a, x0 + 8, baseY - 30, w - 16, 14); lights.push([x0 + 8, baseY - 29, w - 16, 13]);
  R(g, 0x8a5a2b, x0 + 6, baseY - 16, w - 12, 3);
  for (const bx of [x0 - 4, x0 + 38, x0 + 80]) { R(g, 0x6b4a2b, bx, baseY + 8, 16, 3); R(g, 0x4a321c, bx, baseY + 11, 16, 1); }
}

// Food Ministry: small green-awning kiosk.
function fm(g, x0, baseY, lights) {
  const w = 60;
  R(g, P.cream, x0, baseY - 30, w, 30); R(g, P.creamD, x0 + w - 5, baseY - 30, 5, 30);
  for (let i = 0; i < w; i += 6) R(g, i % 12 ? P.white : 0x3f9a4a, x0 + i, baseY - 36, 6, 7);
  R(g, 0x3a2f2a, x0 + 6, baseY - 24, w - 12, 10); lights.push([x0 + 6, baseY - 23, w - 12, 9]);
  R(g, 0x8a5a2b, x0 + 4, baseY - 14, w - 8, 3);
}

// Redi: a tea cart with an umbrella.
function redi(g, x, baseY) {
  R(g, 0x3a3a44, x - 8, baseY - 2, 2, 2); R(g, 0x3a3a44, x + 6, baseY - 2, 2, 2);
  R(g, 0x2f7fbf, x - 10, baseY - 12, 20, 10); R(g, 0x245f8f, x - 10, baseY - 3, 20, 1);
  R(g, 0xd8d8d8, x - 6, baseY - 16, 4, 4); R(g, 0x8a5a2b, x + 1, baseY - 15, 5, 3);
  R(g, 0x3a3a44, x, baseY - 30, 1, 18);
  for (let i = 0; i < 8; i++) R(g, i % 2 ? 0xffffff : 0xe23b3b, x - 12 + i * 3, baseY - 32 + Math.abs(i - 3.5) * 0.6, 3, 3);
}

// SAC (Student Activity Centre): big glass-fronted hall with columns.
function sacBig(g, x0, x1, baseY, lights) {
  const top = baseY - 60;
  R(g, P.creamDD, x0 - 2, top, x1 - x0 + 4, 6);
  R(g, P.cream, x0, top + 6, x1 - x0, 54); R(g, P.creamD, x1 - 10, top + 6, 10, 54);
  R(g, 0x3a6fb0, x0 + 8, top + 14, x1 - x0 - 16, 30); lights.push([x0 + 8, top + 15, x1 - x0 - 16, 29]);
  for (let px = x0 + 8; px < x1 - 8; px += 12) R(g, P.creamL, px, top + 14, 2, 30);
  R(g, 0x6aa0d8, x0 + 8, top + 14, x1 - x0 - 16, 1);
  R(g, P.red, x0, top + 6, x1 - x0, 2);
  R(g, 0x3a2a1a, (x0 + x1) / 2 - 10, baseY - 14, 20, 14);
  R(g, P.creamDD, x0 - 4, baseY - 2, x1 - x0 + 8, 2);
}

// ---------------------------------------------------------------- the campus
// Layout follows the BITS Pilani aerial map (north = main building at the top).

export const WORLD_W = 1560;
export const WORLD_H = 1100;
export const TOWER = { cx: 700, baseY: 225 };
export const ROTUNDA = { cx: 700, cy: 292, rx: 82, ry: 60 };
export const MEERA_GATE = { x: 365, y: 1045 };
const ROAD_Y = 720;                      // the Gandhi Statue - Patel Statue road
const GANDHI_C = [450, 728], PATEL_C = [950, 728], ANC_C = [1330, 728];

// The snake path: winds south through the long garden from the Rotunda to the road.
export const SNAKE_TOP = 350, SNAKE_BOTTOM = ROAD_Y;
export const snakeX = (y) => 700 + Math.round(40 * Math.sin((y - SNAKE_TOP) / 34));

// Hostels and blocks (top-down quadrangles), [x0, y0, x1, y1].
const QUADS = {
  ram: [400, 352, 540, 470], budh: [380, 520, 540, 690],
  krishna: [860, 352, 1000, 470], gandhi: [860, 520, 1020, 690],
  malviya: [160, 300, 320, 420], vk: [1090, 290, 1270, 400], bhagirath: [1090, 450, 1270, 560],
  shankar: [1130, 770, 1280, 890], vyas: [1130, 930, 1280, 1040],
};
// New Academic Block: a row of blocks on both sides of the snake path.
const NABS = [380, 470, 560, 646].flatMap((y) => [[572, y, 640, y + 54], [760, y, 828, y + 54]]);
const SAC = [110, 520, 330, 640];
const MEERA = [285, 1016, 445, 1072];        // just south of Birla Balika Vidyapeeth
const LIBRARY = [1070, 1200, 228];         // x0, x1, baseY (north-east of the tower)
const FM = [1230, 228];
const TEMPLE = { cx: 700, baseY: 1010 };   // Saraswati Mandir, in line with the Clock Tower
const AKSHAY = [1312, 990, 1412, 1040];      // Akshay Supermarket, next to Vyas
const SPORTS_X = 1286;                        // path between the bhawans and the football ground
export const BBV = [290, 790, 440, 890];       // Birla Balika Vidyapeeth

// Interaction zones (where you stand) and sign positions, in world px.
export const PLACES = [
  { plate: 'academics', label: 'Library', zone: { x: 1135, y: 242, w: 110, h: 20 }, sign: [1135, 160] },
  { plate: 'fun', label: 'FM', zone: { x: 1260, y: 242, w: 70, h: 20 }, sign: [1260, 178] },
  { plate: 'room', label: 'Enter your room', zone: { x: 930, y: 482, w: 130, h: 22 }, sign: [930, 494] },
  { plate: 'club', label: 'SAC Club Room', zone: { x: 220, y: 654, w: 120, h: 22 }, sign: [220, 506] },
  { plate: 'fun', label: 'ANC', zone: { x: 1330, y: 704, w: 90, h: 16 }, sign: [1330, 640] },
  { plate: 'fun', label: "C'not", zone: { x: 1486, y: 1052, w: 140, h: 18 }, sign: [1486, 990] },
];

export const LANDMARKS = [
  { label: 'ROTUNDA', at: [700, 254] },
  { label: 'RAM', at: [470, 340] }, { label: 'KRISHNA (YOU)', at: [930, 340] }, { label: 'NEW ACADEMIC BLOCK', at: [700, 366] }, { label: 'BUDH', at: [460, 508] },
  { label: 'GANDHI', at: [940, 528] }, { label: 'MALVIYA', at: [240, 288] },
  { label: 'VISHVAKARMA', at: [1180, 278] }, { label: 'BHAGIRATH', at: [1180, 438] },
  { label: 'SHANKAR', at: [1205, 758] }, { label: 'VYAS', at: [1205, 918] },
  { label: 'GANDHI STATUE', at: [450, 760] }, { label: 'PATEL STATUE', at: [950, 760] },
  { label: 'SARASWATI MANDIR', at: [700, 900] }, { label: 'MEERA BHAWAN', at: [365, 998] },
  { label: 'FOOTBALL', at: [1395, 778] }, { label: 'AKSHAY', at: [1362, 966] },
  { label: 'BIRLA BALIKA VIDYAPEETH', at: [365, 778] },
];

// Routes NPCs walk back and forth along (all on roads/paths).
const NAB_EAST_PATH = 837;

export function npcRoutes() {
  const snake = [];
  for (let y = SNAKE_TOP; y <= SNAKE_BOTTOM; y += 6) snake.push([snakeX(y), y]);
  const road = [], front = [], west = [], east = [], south = [], east2 = [];
  for (let x = 20; x <= WORLD_W - 20; x += 30) road.push([x, ROAD_Y + 8]);
  for (let x = 360; x <= 1300; x += 30) front.push([x, 236]);
  for (let y = 236; y <= ROAD_Y; y += 16) { west.push([357, y]); east.push([1047, y]); }
  for (let y = ROAD_Y + 8; y <= 960; y += 16) south.push([457, y]);
  for (let y = ROAD_Y + 8; y <= 1000; y += 16) east2.push([957, y]);
  const toTemple = []; for (let y = ROAD_Y + 8; y <= 1010; y += 16) toTemple.push([700, y]);
  const bottom = []; for (let x = 1293; x <= 1540; x += 24) bottom.push([x, 1053]);
  const sports = []; for (let y = ROAD_Y + 8; y <= 1053; y += 16) sports.push([SPORTS_X + 7, y]);
  const nabEast = []; for (let y = 244; y <= ROAD_Y; y += 16) nabEast.push([NAB_EAST_PATH + 7, y]);
  const extra = [toTemple, bottom, sports, nabEast, nabEast.slice().reverse()];
  const ring = [];
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 16) ring.push([ROTUNDA.cx + Math.cos(a) * (ROTUNDA.rx - 5), ROTUNDA.cy + 4 + Math.sin(a) * (ROTUNDA.ry - 5)]);
  return [...extra, snake, road, front, west, east, south, east2, ring, snake.slice().reverse(), road.slice().reverse(), west.slice().reverse(), east.slice().reverse()];
}

export const BLOCK_RECTS = [
  ...Object.values(QUADS), ...NABS, SAC, MEERA, BBV,
  [1290, 668, 1370, 708],                    // ANC kiosk
  [1418, 1012, 1552, 1040],                  // C'not shops
  AKSHAY,
  [650, 916, 750, 1012],                     // Saraswati Mandir
].map(([x0, y0, x1, y1]) => ({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }));

// A hostel seen from above: pale roof ring with solar panels, green courtyard,
// south facade with windows (the side you walk up to).
function quad(g, rand, [x0, y0, x1, y1], lights) {
  const fh = 14; // facade height
  const ry1 = y1 - fh;
  g.fillStyle(0x000000, 0.2).fillRect(x0 + 4, y1, x1 - x0, 4);
  R(g, 0xb9b2a3, x0, y0, x1 - x0, ry1 - y0);
  R(g, 0xe4ded0, x0 + 1, y0 + 1, x1 - x0 - 2, ry1 - y0 - 2);
  const t = 20;
  R(g, 0xb9b2a3, x0 + t - 1, y0 + t - 1, x1 - x0 - 2 * t + 2, ry1 - y0 - 2 * t + 2);
  R(g, P.grass, x0 + t, y0 + t, x1 - x0 - 2 * t, ry1 - y0 - 2 * t);
  for (let i = 0; i < 4; i++) tree(g, x0 + t + 10 + Math.floor(rand() * (x1 - x0 - 2 * t - 20)), y0 + t + 18 + Math.floor(rand() * Math.max(1, ry1 - y0 - 2 * t - 20)), 0.8);
  for (let xx = x0 + 4; xx < x1 - 10; xx += 12) { R(g, 0x3a5a9a, xx, y0 + 5, 9, 6); R(g, 0x5a7fc0, xx, y0 + 5, 9, 1); }
  for (let yy = y0 + t + 4; yy < ry1 - t - 6; yy += 10) { R(g, 0x3a5a9a, x0 + 5, yy, 8, 6); R(g, 0x3a5a9a, x1 - 13, yy, 8, 6); }
  R(g, 0xc9b89a, x0, ry1, x1 - x0, fh); R(g, 0xa8977a, x0, y1 - 1, x1 - x0, 1);
  windowsRow(g, x0 + 4, x1 - 4, ry1 + 3, 4, 6, 4, P.win, lights);
  R(g, 0x4a2b1a, (x0 + x1) / 2 - 5, ry1 + 4, 10, fh - 4);
}

function ell(g, c, cx, cy, rx, ry) {
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
    R(g, c, cx - half, cy + dy, half * 2 + 1, 1);
  }
}

// The Rotunda: big open circle in front of the clock tower.
function rotundaCircle(g, rand, lamps) {
  const { cx, cy, rx, ry } = ROTUNDA;
  ell(g, P.pathD, cx, cy, rx + 2, ry + 2);
  ell(g, P.path, cx, cy, rx, ry);
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) R(g, P.pathL, cx + Math.cos(a) * (rx - 5), cy + Math.sin(a) * (ry - 4));
  ell(g, P.creamL, cx, cy, rx - 11, ry - 9);
  ell(g, P.creamDD, cx, cy + 1, rx - 12, ry - 10);
  ell(g, P.grass, cx, cy, rx - 13, ry - 11);
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2, t = Math.sqrt(rand());
    R(g, rand() < 0.5 ? P.grassD : P.grassL, cx + Math.cos(a) * t * (rx - 14), cy + Math.sin(a) * t * (ry - 12));
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    for (let t = 0.22; t < 1; t += 0.02) R(g, P.path, cx + Math.cos(a) * t * (rx - 13) - 1, cy + Math.sin(a) * t * (ry - 11) - 1, 3, 2);
  }
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 40) {
    const c = [0xffd23f, 0xff6b6b, 0xffffff, 0xff9f1c][Math.floor(rand() * 4)];
    R(g, c, cx + Math.cos(a) * (rx - 30), cy + Math.sin(a) * (ry - 23), 2, 1);
  }
  ell(g, P.hedge, cx, cy, 24, 17); ell(g, P.hedgeL, cx, cy - 1, 23, 15);
  ell(g, P.creamL, cx, cy, 16, 11); ell(g, P.creamDD, cx, cy + 1, 15, 10);
  ell(g, P.water, cx, cy, 13, 9); ell(g, 0x7cc0e6, cx - 3, cy - 2, 6, 3);
  R(g, P.creamL, cx - 2, cy - 7, 4, 7); R(g, 0xbfe6ff, cx - 1, cy - 12, 2, 5);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    lamp(g, Math.round(cx + Math.cos(a) * (rx + 5)), Math.round(cy + Math.sin(a) * (ry + 4)), lamps);
  }
}

function statueCircle(g, [cx, cy], lamps) {
  ell(g, P.pathD, cx, cy, 30, 22); ell(g, P.path, cx, cy, 28, 20);
  ell(g, P.creamDD, cx, cy, 15, 11); ell(g, P.grass, cx, cy, 13, 9);
  R(g, P.creamD, cx - 4, cy - 4, 8, 6); R(g, P.creamL, cx - 4, cy - 4, 8, 1);
  R(g, 0x6b6b72, cx - 1, cy - 14, 3, 10); R(g, 0x8a8a92, cx - 1, cy - 17, 3, 3);
  lamp(g, cx + 32, cy - 20, lamps); lamp(g, cx - 32, cy + 20, lamps);
}

function nab(g, [x0, y0, x1, y1], lights) {
  g.fillStyle(0x000000, 0.2).fillRect(x0 + 3, y1, x1 - x0, 3);
  R(g, 0xb9b2a3, x0, y0, x1 - x0, y1 - y0 - 14); R(g, 0xe9e4d8, x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 16);
  R(g, 0x6aa84f, x0 + 6, y0 + 6, x1 - x0 - 12, 8); // roof garden
  R(g, P.sandD, x0, y1 - 14, x1 - x0, 14); R(g, P.sandDD, x0, y1 - 1, x1 - x0, 1);
  windowsRow(g, x0 + 3, x1 - 3, y1 - 11, 4, 7, 3, 0x3a2f2a, lights);
}

function football(g, x0, y0, w, h) {
  ell(g, 0xb5533c, x0 + w / 2, y0 + h / 2, w / 2, h / 2);
  ell(g, 0x5fa64a, x0 + w / 2, y0 + h / 2, w / 2 - 6, h / 2 - 5);
  R(g, 0xffffff, x0 + w / 2, y0 + 10, 1, h - 20);
  R(g, 0xffffff, x0 + 18, y0 + h / 2 - 8, 1, 16); R(g, 0xffffff, x0 + w - 18, y0 + h / 2 - 8, 1, 16);
}

export function makeWorldTextures(scene) {
  const lights = [];
  const lamps = [];
  bake(scene, 'world', WORLD_W, WORLD_H, (g) => {
    const rand = rng(7);
    R(g, P.grass, 0, 0, WORLD_W, WORLD_H);
    for (let i = 0; i < 20000; i++) R(g, rand() < 0.5 ? P.grassD : P.grassL, Math.floor(rand() * WORLD_W), Math.floor(rand() * WORLD_H));
    const sky = [0x6f9fd8, 0x7aa9dd, 0x86b3e2, 0x93bde6, 0xa1c7ea, 0xb0d1ee, 0xc0dbf1, 0xcde3f3];
    sky.forEach((c, i) => R(g, c, 0, i * 20, WORLD_W, 20));
    for (let i = 0; i < 1100; i++) { const yy = Math.floor(rand() * 160); R(g, sky[Math.min(7, Math.floor(yy / 20) + 1)], Math.floor(rand() * WORLD_W), yy); }
    for (const [cx, cy] of [[90, 40], [300, 20], [640, 54], [880, 26], [1150, 60], [1300, 30]]) {
      R(g, 0xffffff, cx, cy, 36, 6); R(g, 0xffffff, cx + 6, cy - 4, 20, 4); R(g, 0xe6eef7, cx, cy + 6, 36, 2);
    }
    for (let tx = 4; tx < WORLD_W; tx += 24) tree(g, tx + Math.floor(rand() * 8), 178 + Math.floor(rand() * 5), 1.35);

    // open sandy field south of the road (towards Meera / the temple)
    R(g, 0xcdb58a, 480, 760, 420, 140);
    for (let i = 0; i < 2200; i++) R(g, rand() < 0.5 ? 0xbfa678 : 0xd9c39a, 480 + Math.floor(rand() * 420), 760 + Math.floor(rand() * 140));
    for (let i = 0; i < 12; i++) { const tx = 490 + Math.floor(rand() * 400); if (Math.abs(tx - 700) > 20) tree(g, tx, 780 + Math.floor(rand() * 110), 0.9); }
    // temple garden (G.D. Birla statue lawn)
    R(g, P.grassL, 620, 900, 160, 130); for (let xx = 624; xx < 776; xx += 10) R(g, P.grassD, xx, 902, 1, 126);

    // the long garden (lawn terraces) between the hostels
    R(g, P.grassL, 560, 350, 280, ROAD_Y - 350);
    for (let yy = 360; yy < ROAD_Y - 10; yy += 8) { R(g, P.grassD, 566, yy, 70, 1); R(g, P.grassD, 764, yy, 70, 1); }
    for (let yy = 500; yy < ROAD_Y - 10; yy += 40) { hedgeBox(g, 566, yy, 64, 8); hedgeBox(g, 770, yy + 20, 64, 8); }
    R(g, P.hedgeD, 558, 350, 3, ROAD_Y - 350); R(g, P.hedgeD, 839, 350, 3, ROAD_Y - 350);

    // roads
    road(g, 340, 228, 980, 16);                         // front of the main building + Library + FM
    road(g, 0, ROAD_Y, WORLD_W, 16);                    // Gandhi - Patel - ANC road
    road(g, 350, 244, 14, ROAD_Y - 244);                // west of Ram / Budh
    road(g, 1040, 244, 14, ROAD_Y - 244);               // east of Krishna / Gandhi
    road(g, 330, 480, 30, 12); road(g, 1054, 480, 30, 12);
    road(g, 60, 420, 300, 12); road(g, 1054, 420, 250, 12);
    road(g, 450, ROAD_Y + 16, 14, 340);                 // south past Birla Balika Vidyapeeth to Meera
    road(g, 693, ROAD_Y + 16, 14, 280);                 // straight south to the Mandir
    road(g, 950, ROAD_Y + 16, 14, 280);                 // south past the field
    road(g, SPORTS_X, ROAD_Y + 16, 14, 330);            // path between Shankar/Vyas and the football ground
    road(g, SPORTS_X, 1046, WORLD_W - SPORTS_X - 4, 14); // Akshay + C'not street
    road(g, 1323, 640, 14, 80);                         // up to ANC
    road(g, NAB_EAST_PATH, 244, 14, ROAD_Y - 244);      // between the NAB row and Krishna / Gandhi
    road(g, 782, 296, NAB_EAST_PATH - 782, 12);         // Rotunda -> that path


    rotundaCircle(g, rand, lamps);
    statueCircle(g, GANDHI_C, lamps); statueCircle(g, PATEL_C, lamps); statueCircle(g, ANC_C, lamps);

    // snake path with stone edging
    for (let yy = SNAKE_TOP; yy <= SNAKE_BOTTOM; yy++) {
      const cx = snakeX(yy);
      R(g, P.creamDD, cx - 12, yy, 24, 1);
      R(g, P.pathD, cx - 10, yy, 20, 1);
      R(g, P.path, cx - 9, yy, 18, 1);
      if (yy % 6 === 0) R(g, P.pathL, cx - 6, yy, 12, 1);
      if (yy % 4 === 0) { R(g, P.creamL, cx - 12, yy, 2, 1); R(g, P.creamL, cx + 10, yy, 2, 1); }
    }
    for (let yy = SNAKE_TOP + 20; yy < SNAKE_BOTTOM; yy += 46) { const cx = snakeX(yy); lamp(g, cx + 16, yy, lamps); lamp(g, cx - 16, yy + 23, lamps); }
    for (const yy of [400, 560, 650]) palm(g, snakeX(yy) + (snakeX(yy) > 700 ? -24 : 24), yy);

    // tree avenues along the hostel roads (like the aerial view)
    for (let yy = 260; yy < ROAD_Y - 10; yy += 28) { tree(g, 340, yy, 0.9); tree(g, 372, yy + 14, 0.9); tree(g, 1030, yy, 0.9); tree(g, 1062, yy + 14, 0.9); tree(g, 552, yy + 7, 0.8); tree(g, 848, yy + 7, 0.8); }
    for (let xx = 20; xx < WORLD_W; xx += 34) { if (Math.abs(xx - 450) > 40 && Math.abs(xx - 950) > 40 && Math.abs(xx - 1220) > 40) { tree(g, xx, ROAD_Y - 4, 0.8); } }

    // buildings, back to front
    mainBuilding(g, 380, 1020, 225, lights);
    for (const b of NABS) nab(g, b, lights);
    for (const q of Object.values(QUADS)) quad(g, rand, q, lights);
    sacBig(g, SAC[0], SAC[2], SAC[3], lights);
    quad(g, rand, BBV, lights);
    meera(g, MEERA[0], MEERA[2], MEERA[3], lights);
    temple(g, TEMPLE.cx, TEMPLE.baseY);
    football(g, 1310, 790, 170, 66);
    anc(g, 1294, 708, lights);
    bhawan(g, LIBRARY[0], LIBRARY[1], LIBRARY[2], lights, P.cream, P.creamD);
    fm(g, FM[0], FM[1], lights);
    cnot(g, 1420, 1040, lights);
    bhawan(g, AKSHAY[0], AKSHAY[2], AKSHAY[3], lights, 0x3c8fd1, 0x2d6fa8);
    redi(g, 520, 714); redi(g, 1000, 714); redi(g, 300, 714);

    for (let i = 0; i < 60; i++) {
      const tx = Math.floor(rand() * WORLD_W), ty = 300 + Math.floor(rand() * (WORLD_H - 300));
      const inside = BLOCK_RECTS.some((b) => tx > b.x - 12 && tx < b.x + b.w + 12 && ty > b.y - 4 && ty < b.y + b.h + 20);
      const onRoad = Math.abs(ty - ROAD_Y - 8) < 22 || (tx > 540 && tx < 860 && ty < ROAD_Y + 30) || (tx > 470 && tx < 910 && ty > 750 && ty < 1030) || Math.abs(ty - 1053) < 20 || Math.abs(tx - SPORTS_X - 7) < 18 || (tx > SPORTS_X && ty > 780 && ty < 870) || Math.abs(tx - 957) < 18 || Math.abs(tx - 700) < 18;
      if (!inside && !onRoad) tree(g, tx, ty);
    }
  });

  makeTowerTexture(scene);

  bake(scene, 'lights', WORLD_W, WORLD_H, (g) => {
    for (const [x, y, w, h] of lights) R(g, P.lit, x, y, w, h);
    for (const [x, y] of lamps) {
      for (let r = 7; r >= 2; r -= 2) {
        g.fillStyle(0xfff1b8, 0.16);
        for (let dy = -r; dy <= r; dy++) { const h = Math.floor(Math.sqrt(r * r - dy * dy)); g.fillRect(x - h, y + dy, h * 2 + 1, 1); }
      }
      R(g, 0xffffff, x - 1, y - 1, 3, 2);
    }
  });
}

export function makeTowerTexture(scene) {
  bake(scene, 'tower', 90, 202, (g) => drawClockTower(g, 45, 201));
}

export function makeTitleTextures(scene) {
  makeTowerTexture(scene);
  bake(scene, 'title_bg', 427, 240, (g) => {
    const bands = [0x2b3f7a, 0x3d5590, 0x5a6fa8, 0x8a80b0, 0xc08aa0, 0xe89a7c, 0xf6b26b, 0xf9cf7a];
    bands.forEach((c, i) => R(g, c, 0, i * 20, 427, 20));
    const rand = rng(3);
    for (let i = 0; i < 400; i++) { const yy = Math.floor(rand() * 160); R(g, bands[Math.min(7, Math.floor(yy / 20) + 1)], Math.floor(rand() * 427), yy); }
    for (let tx = 0; tx < 427; tx += 22) tree(g, tx + Math.floor(rand() * 6), 176, 1.2);
    R(g, P.grass, 0, 214, 427, 26);
    for (let i = 0; i < 500; i++) R(g, rand() < 0.5 ? P.grassD : P.grassL, Math.floor(rand() * 427), 214 + Math.floor(rand() * 26));
    mainBuilding(g, 40, 388, 214, []);
    R(g, P.pathD, 160, 214, 108, 26); R(g, P.path, 161, 215, 106, 25);
  });
}
