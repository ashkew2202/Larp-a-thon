// Your room in Krishna Bhawan, as pixel art on a 427x240 canvas.
// Back wall with golden fairy lights along the top, bed against the back wall,
// desk with the laptop in front of it, window next to the desk, door on the right.

const R = (g, c, x, y, w = 1, h = 1) => g.fillStyle(c, 1).fillRect(Math.round(x), Math.round(y), w, h);

export const ROOM_W = 427, ROOM_H = 240;
export const FLOOR_TOP = 112;
export const WINDOW = { x: 300, y: 28, w: 70, h: 58 };
export const BED = { x: 30, y: 84, w: 150, h: 64 };     // solid footprint
export const DESK = { x: 200, y: 122, w: 150, h: 52 };  // solid footprint
export const DOOR = { x: 380, y: 30, w: 34, h: 82 };

// Where you stand to use things, and what they do.
export const SPOTS = [
  { id: 'bed', label: 'E: SLEEP', x: 105, y: 170, w: 120, h: 26 },
  { id: 'laptop', label: 'E: LAPTOP', x: 275, y: 196, w: 70, h: 26 },
  { id: 'door', label: 'E: LEAVE', x: 396, y: 132, w: 40, h: 34 },
];

// Fairy-light bulb positions (sagging strands across the top of the wall).
export function fairyBulbs() {
  const bulbs = [];
  const strand = (x0, x1, y0, sag, n) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      bulbs.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + sag * 4 * t * (1 - t))]);
    }
  };
  strand(4, 140, 8, 14, 12);
  strand(140, 290, 8, 16, 13);
  strand(290, 423, 8, 12, 11);
  strand(30, 180, 52, 8, 10); // draped over the headboard
  return bulbs;
}

export function makeRoomTextures(scene) {
  if (scene.textures.exists('room')) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // back wall: warm beige with subtle vertical texture + skirting
  R(g, 0xd9c7a5, 0, 0, ROOM_W, FLOOR_TOP);
  for (let x = 0; x < ROOM_W; x += 6) R(g, 0xcfbc98, x, 0, 1, FLOOR_TOP);
  R(g, 0xb9a47e, 0, 0, ROOM_W, 3);
  R(g, 0x8a6a45, 0, FLOOR_TOP - 5, ROOM_W, 5); R(g, 0x6d5233, 0, FLOOR_TOP - 1, ROOM_W, 1);

  // wooden floor (planks with stagger)
  for (let y = FLOOR_TOP; y < ROOM_H; y += 8) {
    R(g, (y / 8) % 2 ? 0x9c6b3f : 0xa77448, 0, y, ROOM_W, 8);
    R(g, 0x7f5530, 0, y + 7, ROOM_W, 1);
    const off = ((y / 8) % 3) * 23;
    for (let x = off; x < ROOM_W; x += 70) R(g, 0x7f5530, x, y, 1, 7);
  }
  // rug
  R(g, 0x2f4a6b, 70, 186, 150, 40); R(g, 0x3f6189, 74, 190, 142, 32);
  for (let x = 80; x < 212; x += 12) R(g, 0xe2c27a, x, 205, 6, 2);

  // door (right)
  R(g, 0x5a3b22, DOOR.x, DOOR.y, DOOR.w, DOOR.h); R(g, 0x7a5232, DOOR.x + 3, DOOR.y + 3, DOOR.w - 6, DOOR.h - 3);
  R(g, 0x5a3b22, DOOR.x + 6, DOOR.y + 10, DOOR.w - 12, 26); R(g, 0x5a3b22, DOOR.x + 6, DOOR.y + 44, DOOR.w - 12, 30);
  R(g, 0xe8b93a, DOOR.x + 6, DOOR.y + 44, 3, 3);

  // window next to the desk: frame, sky (tinted by time in the scene), curtains
  R(g, 0xf3ead6, WINDOW.x - 4, WINDOW.y - 4, WINDOW.w + 8, WINDOW.h + 10);
  R(g, 0x9fd0f0, WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
  R(g, 0xf3ead6, WINDOW.x + WINDOW.w / 2 - 1, WINDOW.y, 2, WINDOW.h); R(g, 0xf3ead6, WINDOW.x, WINDOW.y + WINDOW.h / 2 - 1, WINDOW.w, 2);
  R(g, 0xdcd0b3, WINDOW.x - 6, WINDOW.y + WINDOW.h + 2, WINDOW.w + 12, 4); // sill
  R(g, 0x6b8f3a, WINDOW.x + 4, WINDOW.y + WINDOW.h - 6, 6, 6); R(g, 0x3f7d34, WINDOW.x + 3, WINDOW.y + WINDOW.h - 12, 8, 7); // plant
  for (const cx of [WINDOW.x - 12, WINDOW.x + WINDOW.w + 4]) {
    R(g, 0xb23a48, cx, WINDOW.y - 8, 8, WINDOW.h + 18);
    for (let y = WINDOW.y - 8; y < WINDOW.y + WINDOW.h + 10; y += 4) R(g, 0x8f2a37, cx + 2, y, 1, 3);
  }
  R(g, 0x6d5233, WINDOW.x - 16, WINDOW.y - 10, WINDOW.w + 32, 2); // curtain rod

  // posters / shelf on the wall above the desk area
  R(g, 0x1b1b1f, 214, 30, 30, 40); R(g, 0x7a1f2b, 216, 32, 26, 36);
  R(g, 0xfffaf0, 220, 40, 18, 2); R(g, 0xfffaf0, 220, 46, 12, 2); R(g, 0xe8b93a, 220, 56, 18, 6); // BITS-ish poster
  R(g, 0x6d5233, 250, 62, 40, 3);
  for (const [bx, c] of [[252, 0x3c6fd1], [257, 0xd14f7a], [262, 0x5b9c6a], [267, 0xe2a32e]]) R(g, c, bx, 48, 4, 14);

  // bed against the back wall (behind the desk): headboard, mattress, quilt, pillow
  R(g, 0x5a3b22, BED.x - 4, 40, BED.w + 8, 52); R(g, 0x6d4a2b, BED.x, 44, BED.w, 46);
  for (let x = BED.x + 10; x < BED.x + BED.w; x += 20) R(g, 0x5a3b22, x, 48, 2, 38);
  R(g, 0xf1ece0, BED.x, 84, BED.w, 18);                          // mattress top
  R(g, 0xffffff, BED.x + 8, 86, 40, 12); R(g, 0xe3ddd0, BED.x + 8, 96, 40, 2); // pillow
  R(g, 0x34507a, BED.x + 52, 86, BED.w - 52, 50);                 // quilt
  for (let x = BED.x + 58; x < BED.x + BED.w; x += 14) R(g, 0x4a6a99, x, 90, 7, 42);
  R(g, 0x34507a, BED.x, 100, 52, 36);
  R(g, 0x263c5e, BED.x, 134, BED.w, 4);
  R(g, 0x4a321c, BED.x, 138, BED.w, 10);                          // bed frame front
  R(g, 0x3a2614, BED.x, 147, BED.w, 1);

  // desk in front: top, legs, drawers; laptop (generic, no logo), lamp, mug, phone
  R(g, 0x000000, DESK.x + 4, DESK.y + DESK.h, DESK.w, 3);
  R(g, 0x8a5a2b, DESK.x, DESK.y, DESK.w, 10); R(g, 0xa46d36, DESK.x, DESK.y, DESK.w, 2);
  R(g, 0x6b4520, DESK.x + 2, DESK.y + 10, 6, DESK.h - 10); R(g, 0x6b4520, DESK.x + DESK.w - 8, DESK.y + 10, 6, DESK.h - 10);
  R(g, 0x7a5028, DESK.x + 100, DESK.y + 10, 42, 30); R(g, 0x5a3b1c, DESK.x + 104, DESK.y + 20, 34, 1); R(g, 0xe8b93a, DESK.x + 119, DESK.y + 15, 4, 2);
  // laptop: dark lid open, screen with code (Claude + terminal + browser windows)
  const lx = DESK.x + 38, ly = DESK.y - 34;
  R(g, 0x1b1b1f, lx, ly, 62, 36); R(g, 0x101014, lx + 2, ly + 2, 58, 30);
  R(g, 0x26262e, lx + 3, ly + 3, 27, 28); R(g, 0x1e2a44, lx + 31, ly + 3, 26, 13); R(g, 0x14301c, lx + 31, ly + 17, 26, 14);
  for (let i = 0; i < 6; i++) R(g, [0xd97757, 0xe8e8e8, 0x9a9aa6][i % 3], lx + 5, ly + 6 + i * 4, 8 + ((i * 7) % 14), 1);
  for (let i = 0; i < 3; i++) R(g, 0x6aa0d8, lx + 33, ly + 6 + i * 3, 12 + i * 4, 1);
  for (let i = 0; i < 4; i++) R(g, 0x39d353, lx + 33, ly + 20 + i * 3, 6 + ((i * 5) % 16), 1);
  R(g, 0x2a2a30, lx - 4, ly + 36, 70, 5); R(g, 0x3a3a42, lx - 2, ly + 37, 66, 2); R(g, 0x39d353, lx + 20, ly + 39, 22, 1); // keyboard glow
  // lamp
  R(g, 0x3a3a44, DESK.x + 12, DESK.y - 24, 2, 24); R(g, 0x3a3a44, DESK.x + 8, DESK.y - 2, 10, 2);
  R(g, 0xe2a32e, DESK.x + 6, DESK.y - 30, 14, 8); R(g, 0xfff1b8, DESK.x + 8, DESK.y - 22, 10, 1);
  // mug, phone, headphones stand
  R(g, 0xf3ead6, DESK.x + 112, DESK.y - 8, 7, 8); R(g, 0xf3ead6, DESK.x + 119, DESK.y - 6, 2, 4); R(g, 0x6b3a2a, DESK.x + 113, DESK.y - 7, 5, 1);
  R(g, 0x1b1b1f, DESK.x + 126, DESK.y - 2, 12, 3); R(g, 0x39d353, DESK.x + 128, DESK.y - 2, 3, 1);
  // chair in front of the desk
  R(g, 0x26262e, DESK.x + 56, DESK.y + 30, 28, 8); R(g, 0x1b1b1f, DESK.x + 56, DESK.y + 14, 28, 18);
  R(g, 0x3a3a42, DESK.x + 58, DESK.y + 16, 24, 2); R(g, 0x1b1b1f, DESK.x + 68, DESK.y + 38, 4, 10);
  R(g, 0x1b1b1f, DESK.x + 58, DESK.y + 48, 24, 2);

  // fairy-light wire (bulbs are drawn as a separate glowing layer)
  const bulbs = fairyBulbs();
  for (let i = 1; i < bulbs.length; i++) {
    const [ax, ay] = bulbs[i - 1], [bx, by] = bulbs[i];
    if (Math.abs(bx - ax) > 20) continue;
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let k = 0; k <= n; k++) R(g, 0x4a3a20, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n - 1);
  }
  g.generateTexture('room', ROOM_W, ROOM_H);
  g.clear();

  // one fairy bulb with a soft golden halo
  for (let r = 6; r >= 2; r -= 2) { g.fillStyle(0xffa820, 0.28); g.fillCircle(7, 7, r); }
  g.fillStyle(0xffd34a, 1).fillRect(6, 6, 2, 3);
  g.generateTexture('fairy', 14, 14);
  g.destroy();
}
