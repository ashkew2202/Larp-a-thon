// Original hardcore track made with WebAudio (no audio files, no samples).
// 175 BPM: distorted gabber kick on every beat, rolling off-beat bass,
// hoover-style detuned saw stabs, claps, and a snare build + drop every 16 bars.
let ctx = null, master = null, dist = null, stabBus = null, timer = null, step = 0, nextTime = 0;
const BPM = 175;
const STEP = 60 / BPM / 4; // sixteenth notes
const ROOTS = [45, 45, 41, 43];            // A  A  F  G   (minor, driving)
const STAB = [0, 3, 7];                    // minor triad stabs
const RIFF = [12, 0, 0, 12, 0, 0, 15, 0, 12, 0, 0, 10, 0, 7, 0, 0]; // hoover riff, semitones over the root
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function curve(amount) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x)); }
  return c;
}

// The gabber kick: pitch-dropping sine pushed hard into a distortion.
function kick(t, punch = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(52, t + 0.07);
  o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
  g.gain.setValueAtTime(0.9 * punch, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  o.connect(g).connect(dist); o.start(t); o.stop(t + 0.3);
  // duck the stabs so the kick punches through
  stabBus.gain.cancelScheduledValues(t);
  stabBus.gain.setValueAtTime(0.25, t);
  stabBus.gain.linearRampToValueAtTime(1, t + STEP * 2.5);
}

function noise(t, len, gain, freq, type = 'highpass') {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ctx.createBufferSource(); s.buffer = buf;
  const g = ctx.createGain(); g.gain.value = gain;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  s.connect(f).connect(g).connect(master); s.start(t);
}

function tone(type, freq, t, dur, gain, dest, detune = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; o.detune.value = detune;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
}

// Hoover-ish lead: a stack of detuned saws with a quick pitch dip.
function hoover(freq, t, dur) {
  for (const d of [-22, -8, 0, 9, 21]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth'; o.detune.value = d;
    o.frequency.setValueAtTime(freq * 0.94, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.04);
    g.gain.setValueAtTime(0.022, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(stabBus); o.start(t); o.stop(t + dur + 0.02);
  }
}

function schedule() {
  while (nextTime < ctx.currentTime + 0.15) {
    const bar = Math.floor(step / 16), i = step % 16;
    const section = bar % 16;               // 12 bars full power, 2 build, 2 breakdown
    const root = ROOTS[bar % ROOTS.length];
    const build = section >= 12 && section < 14;
    const breakdown = section >= 14;
    const t = nextTime;

    if (!breakdown && i % 4 === 0) kick(t);
    if (!breakdown && i % 4 === 2) tone('square', hz(root - 12), t, STEP * 1.6, 0.09, dist);  // off-beat bass
    if (!breakdown && i % 2 === 1) noise(t, 0.025, 0.03, 9000);                               // hats
    if (!breakdown && (i === 4 || i === 12)) for (const dt of [0, 0.008, 0.016]) noise(t + dt, 0.09, 0.08, 1700, 'bandpass'); // clap
    if (build) noise(t, 0.05, 0.03 + 0.07 * ((section - 12) * 16 + i) / 32, 2600, 'bandpass'); // snare roll
    if (section === 0 && i === 0) noise(t, 1.2, 0.08, 5000);                                  // crash on the drop

    const r = RIFF[i];
    if (r !== 0 || i === 1 || i === 4) hoover(hz(root + 12 + r), t, STEP * (breakdown ? 3.5 : 1.4));
    if (i === 0 || i === 8) for (const s of STAB) tone('sawtooth', hz(root + 24 + s), t, STEP * 2, 0.02, stabBus, 7);
    nextTime += STEP;
    step++;
  }
}

export const TRACKS = ['hardcore'];
export const TRACK_NAMES = { hardcore: 'Hardcore mode' };

export function startMusic() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.6;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    master.connect(comp).connect(ctx.destination);
    dist = ctx.createWaveShaper(); dist.curve = curve(28); dist.oversample = '4x';
    const kickTone = ctx.createBiquadFilter(); kickTone.type = 'lowpass'; kickTone.frequency.value = 3200;
    const kickGain = ctx.createGain(); kickGain.gain.value = 0.55;
    dist.connect(kickTone).connect(kickGain).connect(master);
    stabBus = ctx.createGain(); stabBus.gain.value = 1;
    const bright = ctx.createBiquadFilter(); bright.type = 'lowpass'; bright.frequency.value = 4200;
    stabBus.connect(bright).connect(master);
  }
  ctx.resume();
  if (timer) return;
  step = 0;
  nextTime = ctx.currentTime + 0.05;
  timer = setInterval(schedule, 25);
}

export const isMusicOn = () => !!timer;

export function stopMusic() {
  clearInterval(timer); timer = null;
}
