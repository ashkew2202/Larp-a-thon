// The game is always 720 px tall; its width follows the browser window's shape
// (1280 for 16:9, wider for wider windows), so it fills the screen without stretching.
export const GH = 720;
const vw = window.visualViewport?.width || window.innerWidth;
const vh = window.visualViewport?.height || window.innerHeight;
export const GW = Math.max(1280, Math.min(1760, Math.round((GH * vw) / vh / 2) * 2));
export const DX = GW - 1280; // how far right-anchored HUD items move
