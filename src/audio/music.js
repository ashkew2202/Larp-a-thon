// Tiny chiptune lo-fi loop made with WebAudio (no audio files).
// Am - F - C - G, soft triangle pads, gentle square arpeggio, a little noise hat.
let ctx = null, master = null, timer = null, step = 0, nextTime = 0;
const BPM = 84;
const STEP = 60 / BPM / 2; // eighth notes
const CHORDS = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [48, 52, 55], // C
  [55, 59, 62], // G
];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function note(type, freq, t, dur, gain) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function hat(t) {
  const len = 0.04;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const g = ctx.createGain(); g.gain.value = 0.025;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
  s.connect(f).connect(g).connect(master); s.start(t);
}

function schedule() {
  while (nextTime < ctx.currentTime + 0.2) {
    const chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
    const i = step % 8;
    if (i === 0) {
      for (const m of chord) note('triangle', hz(m - 12), nextTime, STEP * 8, 0.05);
      note('triangle', hz(chord[0] - 24), nextTime, STEP * 4, 0.08);
    }
    if (i === 4) note('triangle', hz(chord[0] - 24), nextTime, STEP * 4, 0.06);
    const arp = [0, 1, 2, 1, 0, 2, 1, 2][i];
    note('square', hz(chord[arp] + 12), nextTime, STEP * 0.9, 0.018);
    if (i % 2 === 1) hat(nextTime);
    nextTime += STEP;
    step++;
  }
}

export function startMusic() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    master.connect(lp).connect(ctx.destination);
  }
  ctx.resume();
  if (timer) return;
  nextTime = ctx.currentTime + 0.05;
  timer = setInterval(schedule, 50);
}

export function stopMusic() {
  clearInterval(timer); timer = null;
}
