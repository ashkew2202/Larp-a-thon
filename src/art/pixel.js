// Pixel art for LiveLarper. Everything is drawn with 1-px rectangles into
// Phaser Graphics, baked into textures, and shown with pixelArt filtering
// and a zoomed camera, so it reads as crisp pixel art.

// ---------------------------------------------------------------- helpers

export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const R = (g, c, x, y, w = 1, h = 1) => g.fillStyle(c, 1).fillRect(x, y, w, h);

export function disc(g, c, cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
    R(g, c, cx - half, cy + dy, half * 2 + 1, 1);
  }
}

function dome(g, c, cxL, cxR, baseY, h, shade) {
  // half-ellipse from baseY up h pixels, spanning cxL..cxR
  const cx = (cxL + cxR) / 2, rx = (cxR - cxL) / 2;
  for (let i = 0; i < h; i++) {
    const t = 1 - (i + 0.5) / h;
    const half = Math.round(rx * Math.sqrt(1 - (1 - t) * (1 - t)));
    R(g, c, Math.round(cx - half), baseY - i, half * 2, 1);
    if (shade) R(g, shade, Math.round(cx + half) - 2, baseY - i, 2, 1);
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
  cream: 0xf3ead6, creamD: 0xdcd0b3, creamDD: 0xbfb08e,
  white: 0xf7f5ef, whiteD: 0xdedbd2,
  sand: 0xe0b878, sandD: 0xc99d5c, sandDD: 0xa87f43,
  red: 0xc8372d, orange: 0xe2622e,
  win: 0x2d3b55, winL: 0x47607f, lit: 0xffd36b,
  dark: 0x1b1b1f, gold: 0xe8b93a,
  skin: 0xf3d6c2, skinD: 0xd9b39b,
  hair: 0x2b1d14,
  jacket: 0x7a1f2b, jacketD: 0x5e1520, jacketL: 0x93303d,
  jeans: 0x2a3a5c, jeansD: 0x1e2a44, shoe: 0xeeeeee,
  phones: 0x1c1c1c, neon: 0x39d353,
  brick: 0xb5533c, brickD: 0x913f2c, roof: 0x6b3a2a,
  tree: 0x3e8a3a, treeD: 0x2c6b2b, treeL: 0x58a84f, trunk: 0x6b4a2b,
  water: 0x5aa9d6,
};

// ---------------------------------------------------------------- characters

// Player: 16x32 canvas, ~30 px tall. dir: 'down' | 'up' | 'side'; step: 0,1,2
function drawPlayer(g, dir, step) {
  const legL = step === 1 ? -1 : 0, legR = step === 2 ? -1 : 0;
  // shadow
  g.fillStyle(0x000000, 0.28).fillRect(4, 30, 8, 2);
  // legs + shoes
  R(g, P.jeans, 5, 21, 2, 7 + legL); R(g, P.jeans, 9, 21, 2, 7 + legR);
  R(g, P.jeansD, 6, 21, 1, 7 + legL); R(g, P.jeansD, 10, 21, 1, 7 + legR);
  R(g, P.shoe, 5, 28 + legL, 2, 2); R(g, P.shoe, 9, 28 + legR, 2, 2);
  // jacket body
  R(g, P.jacket, 4, 11, 8, 10); R(g, P.jacketD, 11, 11, 1, 10);
  R(g, P.jacketL, 4, 11, 1, 10);
  R(g, P.jacketD, 4, 20, 8, 1); // hem
  // sleeves + hands (swing a little)
  const armL = step === 2 ? 1 : 0, armR = step === 1 ? 1 : 0;
  R(g, P.jacketD, 3, 12 + armL, 1, 8); R(g, P.jacketD, 12, 12 + armR, 1, 8);
  R(g, P.skin, 3, 20 + armL); R(g, P.skin, 12, 20 + armR);
  if (dir === 'down') {
    R(g, P.whiteD, 8, 11, 1, 10); // zipper
    R(g, P.white, 5, 13, 2, 1); R(g, P.white, 5, 15, 2, 1); // BITS print on chest
    R(g, P.jacketD, 5, 11, 6, 1); // collar
    // laptop under arm (black with green edge)
    R(g, P.dark, 13, 13, 2, 7); R(g, P.neon, 14, 14, 1, 5);
  } else if (dir === 'up') {
    R(g, P.white, 5, 13, 6, 1); R(g, P.white, 5, 15, 6, 1); R(g, P.white, 6, 14, 1); R(g, P.white, 9, 14, 1); // BITS print on back
    R(g, P.jacketD, 5, 10, 6, 2); // hood
    R(g, P.dark, 1, 13, 2, 7);
  } else {
    R(g, P.whiteD, 11, 11, 1, 10);
    R(g, P.dark, 5, 13, 2, 7); R(g, P.neon, 5, 14, 1, 5);
  }
  // neck + head
  R(g, P.skin, 7, 10, 2, 1);
  R(g, P.skin, 5, 3, 6, 7); R(g, P.skinD, 10, 4, 1, 6);
  // hair
  if (dir === 'up') {
    R(g, P.hair, 5, 2, 6, 8);
  } else {
    R(g, P.hair, 5, 2, 6, 2); R(g, P.hair, 4, 3, 1, 3);
    if (dir === 'down') R(g, P.hair, 10, 3, 1, 2); else R(g, P.hair, 5, 3, 2, 3);
  }
  // glasses (black) + mouth
  if (dir === 'down') {
    R(g, P.dark, 5, 6, 6, 1); R(g, P.dark, 5, 7); R(g, P.dark, 7, 7); R(g, P.dark, 8, 7); R(g, P.dark, 10, 7);
    R(g, 0xbfe3ff, 6, 7); R(g, 0xbfe3ff, 9, 7);
    R(g, P.skinD, 7, 9, 2, 1);
  } else if (dir === 'side') {
    R(g, P.dark, 8, 6, 3, 1); R(g, P.dark, 8, 7); R(g, P.dark, 10, 7); R(g, 0xbfe3ff, 9, 7);
    R(g, P.dark, 6, 6, 2, 1);
    R(g, P.skinD, 9, 9, 1, 1);
  }
  // headphones: band over the head + ear cups
  R(g, P.phones, 5, 1, 6, 1); R(g, P.phones, 4, 2); R(g, P.phones, 11, 2);
  if (dir === 'side') { R(g, P.phones, 6, 4, 2, 4); R(g, P.neon, 6, 5); }
  else { R(g, P.phones, 3, 4, 2, 4); R(g, P.phones, 11, 4, 2, 4); R(g, P.neon, 3, 5); R(g, P.neon, 12, 5); }
}

// NPC: 12x26 canvas, ~24 px tall (the player stands a head taller)
function drawNpc(g, v, step) {
  const jackets = [0x3c6fd1, 0xd18a3c, 0x5b9c6a, 0x8a5bd1, 0xd14f7a, 0x5a5a66, 0x2f8f8a];
  const skins = [0xc68c63, 0xa8754f, 0xe0b48f, 0x8d5a3b, 0xf0c8a8];
  const j = jackets[v % jackets.length], s = skins[v % skins.length];
  const a = step === 1 ? -1 : 0, b = step === 2 ? -1 : 0;
  g.fillStyle(0x000000, 0.25).fillRect(3, 24, 6, 2);
  R(g, 0x33333f, 3, 17, 2, 6 + a); R(g, 0x33333f, 7, 17, 2, 6 + b);
  R(g, 0x222222, 3, 23 + a, 2, 1); R(g, 0x222222, 7, 23 + b, 2, 1);
  R(g, j, 2, 9, 8, 8); R(g, 0x000000, 9, 9, 1, 8); g.fillStyle(0x000000, 0.2).fillRect(9, 9, 1, 8);
  R(g, s, 1, 16); R(g, s, 10, 16);
  R(g, s, 3, 3, 6, 6);
  R(g, v % 3 === 0 ? 0x1a1410 : 0x2a1e18, 3, 2, 6, 2);
  if (v % 2) R(g, 0x1a1410, 2, 3, 1, 5); // long hair
  R(g, 0x1a1410, 4, 6); R(g, 0x1a1410, 7, 6);
}

// Larp Juice form: 24x36 green three-armed monster, keeps glasses + headphones
function drawMonster(g, step) {
  const G = 0x4fd13a, GD = 0x2f9a22, GL = 0x7cf064;
  const up = step === 1 ? 1 : 0;
  g.fillStyle(0x000000, 0.3).fillRect(5, 34, 14, 2);
  R(g, GD, 7, 26, 4, 8); R(g, GD, 13, 26, 4, 8);
  R(g, G, 5, 12, 14, 14); R(g, GL, 5, 12, 2, 14); R(g, GD, 17, 12, 2, 14);
  R(g, P.jacket, 5, 22, 14, 3); // jacket remnants
  R(g, GD, 2, 13 + up, 3, 10); R(g, GD, 19, 13, 3, 10); // arms
  R(g, GD, 16, 3 - up, 3, 9); // third arm raised
  R(g, G, 1, 23 + up, 4, 3); R(g, G, 19, 23, 4, 3); R(g, G, 15, 1 - up, 5, 3);
  R(g, G, 7, 4, 10, 9); R(g, GD, 16, 5, 1, 8);
  R(g, P.dark, 7, 7, 10, 1); R(g, P.dark, 7, 8); R(g, P.dark, 11, 8); R(g, P.dark, 12, 8); R(g, P.dark, 16, 8);
  R(g, 0xffff66, 9, 8, 2, 1); R(g, 0xffff66, 13, 8, 2, 1);
  R(g, 0xffffff, 9, 11, 6, 1); R(g, P.dark, 10, 11); R(g, P.dark, 13, 11);
  R(g, P.phones, 7, 3, 10, 1); R(g, P.phones, 5, 5, 2, 4); R(g, P.phones, 17, 5, 2, 4); R(g, P.neon, 5, 6);
}

export function makeCharacterTextures(scene) {
  for (const dir of ['down', 'up', 'side']) {
    for (const s of [0, 1, 2]) bake(scene, `p_${dir}_${s}`, 16, 32, (g) => drawPlayer(g, dir, s));
  }
  for (let v = 0; v < 7; v++) for (const s of [0, 1, 2]) bake(scene, `npc${v}_${s}`, 12, 26, (g) => drawNpc(g, v, s));
  for (const s of [0, 1]) bake(scene, `monster_${s}`, 24, 36, (g) => drawMonster(g, s));

  const A = scene.anims;
  for (const dir of ['down', 'up', 'side']) {
    if (!A.exists(`walk_${dir}`)) {
      A.create({ key: `walk_${dir}`, frames: [1, 0, 2, 0].map((s) => ({ key: `p_${dir}_${s}` })), frameRate: 8, repeat: -1 });
    }
  }
  for (let v = 0; v < 7; v++) {
    if (!A.exists(`npc${v}_walk`)) A.create({ key: `npc${v}_walk`, frames: [1, 0, 2, 0].map((s) => ({ key: `npc${v}_${s}` })), frameRate: 6, repeat: -1 });
  }
  if (!A.exists('monster_stomp')) A.create({ key: 'monster_stomp', frames: [{ key: 'monster_0' }, { key: 'monster_1' }], frameRate: 6, repeat: -1 });
}

// ---------------------------------------------------------------- clock tower

// Draws the BITS Clock Tower (art-deco, three black window strips, stepped
// crown, clock stage, bell pavilion with orange trim, dome, spire) with its
// base centred at (cx, baseY). Height ~160 px. Returns clock-face centre.
export function drawClockTower(g, cx, baseY) {
  const x = (dx) => cx + dx, y = (dy) => baseY + dy;
  // base block with entrance bars
  R(g, P.cream, x(-26), y(-24), 52, 24); R(g, P.creamD, x(18), y(-24), 8, 24);
  R(g, P.creamDD, x(-26), y(-24), 52, 2);
  R(g, P.orange, x(-27), y(-2), 54, 2);
  for (let i = 0; i < 7; i++) R(g, P.dark, x(-10 + i * 3), y(-16), 1, 12);
  R(g, P.creamD, x(-12), y(-18), 24, 2);
  // shaft: pilasters + body
  R(g, P.cream, x(-16), y(-104), 32, 80);
  R(g, P.white, x(-16), y(-104), 4, 80); R(g, P.creamD, x(12), y(-104), 4, 80);
  R(g, P.creamDD, x(15), y(-104), 1, 80);
  // three vertical black window strips with horizontal breaks
  for (const sx of [-6, -1, 4]) {
    for (let seg = 0; seg < 4; seg++) {
      R(g, P.dark, x(sx), y(-96 + seg * 17), 2, 14);
    }
  }
  // little balcony ledge near the bottom
  R(g, P.creamDD, x(-9), y(-30), 18, 3); R(g, P.white, x(-9), y(-30), 18, 1);
  // stepped crown
  R(g, P.creamD, x(-19), y(-108), 38, 4); R(g, P.white, x(-19), y(-108), 38, 1);
  R(g, P.cream, x(-15), y(-132), 30, 24); R(g, P.creamD, x(10), y(-132), 5, 24);
  R(g, P.white, x(-15), y(-132), 3, 24);
  // clock face
  disc(g, P.creamDD, x(0), y(-120), 9);
  disc(g, 0xfffdf6, x(0), y(-120), 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    R(g, P.dark, Math.round(x(Math.sin(a) * 7)), Math.round(y(-120 - Math.cos(a) * 7)));
  }
  // cornice with orange trim
  R(g, P.creamD, x(-17), y(-136), 34, 4); R(g, P.orange, x(-17), y(-136), 34, 1);
  // bell pavilion (chhatri) with arched opening
  R(g, P.cream, x(-9), y(-150), 18, 14); R(g, P.creamD, x(6), y(-150), 3, 14);
  R(g, P.dark, x(-4), y(-146), 8, 10); dome(g, P.dark, x(-4), x(4), y(-146), 3);
  R(g, P.orange, x(-11), y(-153), 22, 3); R(g, 0xb8481f, x(-11), y(-151), 22, 1);
  // dome + spire
  dome(g, P.white, x(-8), x(8), y(-154), 7, P.creamD);
  R(g, P.gold, x(0), y(-168), 1, 8); R(g, P.gold, x(-1), y(-162), 3, 1);
  return { cx, cy: baseY - 120 };
}

// pixel clock hands into a Graphics (cleared by caller)
export function drawClockHands(g, cx, cy, hour, minute) {
  const ma = (minute / 60) * Math.PI * 2;
  const ha = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
  for (let r = 0; r <= 6; r++) R(g, 0x1a120a, Math.round(cx + Math.sin(ma) * r), Math.round(cy - Math.cos(ma) * r));
  for (let r = 0; r <= 4; r++) R(g, 0x8a1d12, Math.round(cx + Math.sin(ha) * r), Math.round(cy - Math.cos(ha) * r));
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
  R(g, P.white, cx - 6, baseY - 8, 12, 8); R(g, P.dark, cx - 2, baseY - 7, 4, 6);
  R(g, P.whiteD, cx - 7, baseY - 9, 14, 1);
  dome(g, P.white, cx - 6, cx + 6, baseY - 10, 6, P.whiteD);
  R(g, P.gold, cx, baseY - 18, 1, 3);
}

// Long white main building that the Clock Tower rises from.
function mainBuilding(g, x0, x1, baseY, lights) {
  const top = baseY - 46;
  R(g, P.whiteD, x0, top, x1 - x0, 6); // roof edge
  R(g, P.white, x0, top + 6, x1 - x0, 40);
  R(g, P.whiteD, x0, baseY - 2, x1 - x0, 2);
  windowsRow(g, x0 + 6, x1 - 6, top + 12, 6, 8, 4, P.win, lights);
  windowsRow(g, x0 + 6, x1 - 6, top + 28, 6, 8, 4, P.win, lights);
  R(g, P.whiteD, x0, top + 24, x1 - x0, 1);
  // raised end pavilions with chhatris
  for (const ex of [x0 + 4, x1 - 30]) {
    R(g, P.white, ex, top - 10, 26, 10); R(g, P.whiteD, ex, top - 10, 26, 2);
    chhatri(g, ex + 13, top - 10);
  }
}

// Sandstone academic wing: flat roof, red stripe, white pillars.
function wing(g, x0, x1, baseY, lights) {
  const top = baseY - 44;
  R(g, P.sandDD, x0, top, x1 - x0, 3);
  R(g, P.sand, x0, top + 3, x1 - x0, 9);
  R(g, P.red, x0, top + 7, x1 - x0, 1);
  R(g, P.sandD, x0, top + 12, x1 - x0, 32);
  // recessed corridor + pillars
  R(g, 0x7a5a36, x0 + 3, top + 14, x1 - x0 - 6, 30);
  windowsRow(g, x0 + 8, x1 - 8, top + 18, 5, 7, 7, 0x3a2f2a, lights);
  for (let px = x0 + 3; px < x1 - 2; px += 12) {
    R(g, P.white, px, top + 13, 3, 31); R(g, P.whiteD, px + 2, top + 13, 1, 31);
  }
  R(g, P.sandDD, x0, baseY - 1, x1 - x0, 1);
}

// Domed Rotunda (the Club Room).
function rotunda(g, cx, baseY, lights) {
  const w = 76;
  R(g, P.cream, cx - w / 2, baseY - 30, w, 30);
  R(g, P.creamD, cx + w / 2 - 10, baseY - 30, 10, 30);
  for (let i = 0; i < 9; i++) {
    const px = cx - w / 2 + 3 + i * 8.6;
    R(g, P.white, Math.round(px), baseY - 28, 3, 26);
    if (i < 8) { R(g, 0x6b4f2e, Math.round(px) + 4, baseY - 22, 3, 14); lights.push([Math.round(px) + 4, baseY - 21, 3, 13]); }
  }
  R(g, P.creamDD, cx - w / 2 - 2, baseY - 33, w + 4, 3);
  R(g, P.orange, cx - w / 2 - 2, baseY - 33, w + 4, 1);
  R(g, P.cream, cx - 30, baseY - 40, 60, 7);
  dome(g, 0xf0dfc0, cx - 30, cx + 30, baseY - 40, 22, P.creamD);
  R(g, P.white, cx - 4, baseY - 66, 8, 5); dome(g, P.white, cx - 4, cx + 4, baseY - 66, 3);
  R(g, P.gold, cx, baseY - 72, 1, 4);
  R(g, P.creamDD, cx - w / 2 - 4, baseY - 1, w + 8, 2);
}

// Hostel block (Bhawan): brick with rows of windows and a sloped roof edge.
function bhawan(g, x0, x1, baseY, lights) {
  const top = baseY - 50;
  R(g, P.roof, x0 - 2, top, x1 - x0 + 4, 6);
  R(g, P.brick, x0, top + 6, x1 - x0, 44);
  R(g, P.brickD, x1 - 6, top + 6, 6, 44);
  for (let row = 0; row < 3; row++) windowsRow(g, x0 + 5, x1 - 5, top + 10 + row * 12, 5, 7, 5, P.win, lights);
  R(g, 0x4a2b1a, (x0 + x1) / 2 - 5, baseY - 12, 10, 12);
  R(g, P.brickD, x0, baseY - 1, x1 - x0, 1);
}

// ANC: food kiosk with striped awning, counter and plastic tables.
function anc(g, x0, baseY, lights) {
  const w = 70;
  R(g, P.cream, x0, baseY - 34, w, 34); R(g, P.creamD, x0 + w - 6, baseY - 34, 6, 34);
  for (let i = 0; i < w; i += 6) R(g, i % 12 ? P.white : P.orange, x0 + i, baseY - 40, 6, 7);
  R(g, 0xb8481f, x0, baseY - 33, w, 1);
  R(g, 0x3a2f2a, x0 + 6, baseY - 28, w - 12, 12); lights.push([x0 + 6, baseY - 27, w - 12, 11]);
  R(g, 0x8a5a2b, x0 + 4, baseY - 16, w - 8, 4);
  for (const [tx, ty] of [[x0 - 18, baseY + 10], [x0 + 24, baseY + 14], [x0 + 62, baseY + 10]]) {
    R(g, 0xd23b3b, tx, ty, 12, 6); R(g, 0x9b2525, tx, ty + 6, 12, 1);
    R(g, 0xd23b3b, tx - 5, ty + 2, 3, 4); R(g, 0xd23b3b, tx + 14, ty + 2, 3, 4);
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
  for (let i = 0; i < 20; i++) R(g, P.trunk, x + Math.round(Math.sin(i / 6) * 1), y - i, 2, 1);
  const top = y - 20;
  for (const [dx, dy] of [[-8, 2], [8, 2], [-6, -3], [6, -3], [0, -5]]) {
    for (let t = 0; t <= 6; t++) R(g, t % 2 ? P.hedge : P.hedgeL, x + Math.round((dx * t) / 6), top + Math.round((dy * t) / 6) + Math.round(t * t / 12), 2, 2);
  }
}

function lamp(g, x, y, lamps) {
  R(g, 0x3a3a44, x, y - 14, 1, 14); R(g, 0x3a3a44, x - 1, y - 15, 3, 1); R(g, 0xfff1b8, x - 1, y - 17, 3, 2);
  lamps.push([x, y - 16]);
}

function bin(g, x, y) { R(g, P.red, x, y - 5, 4, 5); R(g, 0x8f2219, x, y - 5, 4, 1); }

function hedgeBox(g, x, y, w, h) {
  R(g, P.hedgeD, x, y + h - 2, w, 2);
  R(g, P.hedge, x, y, w, h - 2);
  R(g, P.hedgeL, x, y, w, 1);
}

function flowers(g, rand, x, y, w, h) {
  R(g, P.grassD, x, y, w, h);
  for (let i = 0; i < (w * h) / 6; i++) {
    const c = [0xffd23f, 0xff6b6b, 0xffffff, 0xff9f1c][Math.floor(rand() * 4)];
    R(g, c, x + Math.floor(rand() * w), y + Math.floor(rand() * h));
  }
}

// ---------------------------------------------------------------- the campus

export const WORLD_W = 720;
export const WORLD_H = 600;

export const TOWER = { cx: 360, baseY: 190 };

// Building footprints in world px. zone = where you stand to interact.
export const PLACES = [
  { plate: 'academics', label: 'Library', icon: '🎓', zone: { x: 150, y: 298, w: 120, h: 26 }, sign: [150, 238] },
  { plate: 'dev', label: 'Lab', icon: '💻', zone: { x: 570, y: 298, w: 120, h: 26 }, sign: [570, 238] },
  { plate: 'club', label: 'Club Room', icon: '🎭', zone: { x: 585, y: 486, w: 80, h: 26 }, sign: [585, 400] },
  { plate: 'sleep', label: 'Your Bhawan', icon: '😴', zone: { x: 110, y: 486, w: 120, h: 26 }, sign: [110, 410] },
  { plate: 'fun', label: 'ANC', icon: '🍔', zone: { x: 250, y: 560, w: 110, h: 30 }, sign: [250, 500] },
];

// Path centre-line: winding from the tower plaza down to the bottom.
export const pathX = (y) => 360 + Math.round(34 * Math.sin((y - 200) / 46));

export function makeWorldTextures(scene) {
  const lights = [];
  const lamps = [];
  bake(scene, 'world', WORLD_W, WORLD_H, (g) => {
    const rand = rng(7);
    // grass with dither
    R(g, P.grass, 0, 0, WORLD_W, WORLD_H);
    for (let i = 0; i < 5200; i++) {
      R(g, rand() < 0.5 ? P.grassD : P.grassL, Math.floor(rand() * WORLD_W), Math.floor(rand() * WORLD_H));
    }
    // sky behind the main building (blue, lighter toward the horizon)
    const sky = [0x6f9fd8, 0x7aa9dd, 0x86b3e2, 0x93bde6, 0xa1c7ea, 0xb0d1ee, 0xc0dbf1];
    sky.forEach((c, i) => R(g, c, 0, i * 20, WORLD_W, 20));
    for (let i = 0; i < 500; i++) { const yy = Math.floor(rand() * 140); R(g, sky[Math.min(6, Math.floor(yy / 20) + 1)], Math.floor(rand() * WORLD_W), yy); }
    for (const [cx, cy] of [[90, 40], [300, 25], [520, 55], [660, 30]]) {
      R(g, 0xffffff, cx, cy, 34, 6); R(g, 0xffffff, cx + 6, cy - 4, 18, 4); R(g, 0xe6eef7, cx, cy + 6, 34, 2);
    }
    // back row of big trees behind the main building
    for (let tx = 10; tx < WORLD_W; tx += 26) tree(g, tx + Math.floor(rand() * 8), 150 + Math.floor(rand() * 6), 1.3);

    // plaza in front of the tower
    R(g, P.pathD, 250, 190, 220, 26); R(g, P.path, 252, 191, 216, 24);
    for (let px = 252; px < 468; px += 8) R(g, P.pathL, px, 191, 1, 24);

    // cross paths to the wings and the bottom row
    R(g, P.pathD, 30, 312, 660, 14); R(g, P.path, 30, 313, 660, 12);
    R(g, P.pathD, 30, 500, 660, 14); R(g, P.path, 30, 501, 660, 12);
    R(g, P.pathD, 140, 326, 14, 176); R(g, P.path, 141, 326, 12, 176);
    R(g, P.pathD, 576, 326, 14, 176); R(g, P.path, 577, 326, 12, 176);

    // winding main path through the gardens
    for (let yy = 214; yy < WORLD_H; yy++) {
      const cx = pathX(yy);
      R(g, P.pathD, cx - 12, yy, 24, 1);
      R(g, P.path, cx - 11, yy, 22, 1);
      if (yy % 7 === 0) R(g, P.pathL, cx - 9, yy, 18, 1);
    }

    // gardens either side of the path: hedges, flower beds, palms
    for (let yy = 226; yy < 300; yy += 22) {
      const cx = pathX(yy);
      hedgeBox(g, cx - 64, yy, 36, 10); hedgeBox(g, cx + 28, yy + 8, 36, 10);
      flowers(g, rand, cx - 26, yy + 12, 10, 6);
    }
    for (let yy = 340; yy < 490; yy += 26) {
      const cx = pathX(yy);
      hedgeBox(g, cx - 70, yy, 40, 12); hedgeBox(g, cx + 30, yy + 10, 40, 12);
      flowers(g, rand, cx + 16, yy - 4, 12, 7); flowers(g, rand, cx - 30, yy + 14, 12, 7);
    }
    for (const yy of [250, 330, 410, 470]) { palm(g, pathX(yy) - 22, yy); palm(g, pathX(yy + 30) + 24, yy + 30); }
    for (const yy of [232, 296, 360, 430, 548]) { lamp(g, pathX(yy) + 15, yy, lamps); lamp(g, pathX(yy) - 15, yy + 18, lamps); }
    for (const yy of [270, 390, 520]) bin(g, pathX(yy) + 14, yy);

    // buildings (back to front)
    mainBuilding(g, 120, 600, 190, lights);
    wing(g, 40, 260, 300, lights);
    wing(g, 460, 680, 300, lights);
    bhawan(g, 40, 180, 488, lights);
    rotunda(g, 585, 488, lights);
    anc(g, 215, 556, lights);

    // side trees + small water feature near the tower
    for (const [tx, ty] of [[20, 380], [24, 440], [700, 360], [702, 440], [330, 590], [690, 580], [16, 590], [460, 590], [520, 590]]) tree(g, tx, ty);
    R(g, P.creamDD, 300, 224, 18, 10); R(g, P.water, 301, 225, 16, 8);
    R(g, P.creamDD, 402, 224, 18, 10); R(g, P.water, 403, 225, 16, 8);
  });

  makeTowerTexture(scene);

  // night lights layer: windows + lamp glows
  bake(scene, 'lights', WORLD_W, WORLD_H, (g) => {
    for (const [x, y, w, h] of lights) R(g, P.lit, x, y, w, h);
    for (const [x, y] of lamps) {
      for (let r = 6; r >= 2; r -= 2) {
        g.fillStyle(0xfff1b8, 0.18);
        for (let dy = -r; dy <= r; dy++) { const h = Math.floor(Math.sqrt(r * r - dy * dy)); g.fillRect(x - h, y + dy, h * 2 + 1, 1); }
      }
      R(g, 0xffffff, x - 1, y - 1, 3, 2);
    }
  });
}

// The tower as its own texture (origin: bottom centre), used on every screen.
export function makeTowerTexture(scene) {
  bake(scene, 'tower', 60, 175, (g) => drawClockTower(g, 30, 174));
}

// Title-screen backdrop: sunset sky with the main building and tower.
export function makeTitleTextures(scene) {
  bake(scene, 'title_bg', 427, 240, (g) => {
    const bands = [0x2b3f7a, 0x3d5590, 0x5a6fa8, 0x8a80b0, 0xc08aa0, 0xe89a7c, 0xf6b26b, 0xf9cf7a];
    bands.forEach((c, i) => R(g, c, 0, i * 20, 427, 20));
    const rand = rng(3);
    for (let i = 0; i < 400; i++) { const yy = Math.floor(rand() * 160); R(g, bands[Math.min(7, Math.floor(yy / 20) + 1)], Math.floor(rand() * 427), yy); }
    for (let tx = 0; tx < 427; tx += 22) tree(g, tx + Math.floor(rand() * 6), 190, 1.2);
    R(g, P.grass, 0, 200, 427, 40);
    for (let i = 0; i < 600; i++) R(g, rand() < 0.5 ? P.grassD : P.grassL, Math.floor(rand() * 427), 200 + Math.floor(rand() * 40));
    mainBuilding(g, 60, 368, 206, []);
    R(g, P.pathD, 196, 206, 36, 34); R(g, P.path, 198, 206, 32, 34);
  });
}
