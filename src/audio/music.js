// Original happy chiptune loop made with WebAudio (no audio files).
// Bright major key, bouncy bass, off-beat chords, handclaps on 2 and 4.
let ctx = null, master = null, timer = null, step = 0, nextTime = 0;
const BPM = 150;
const STEP = 60 / BPM / 2; // eighth notes
// F - Bb - C - F  /  Dm - Bb - C - C  (I - IV - V - I, vi - IV - V - V)
const BARS = [
  [53, 57, 60], [58, 62, 65], [60, 64, 67], [53, 57, 60],
  [50, 53, 57], [58, 62, 65], [60, 64, 67], [60, 64, 67],
];
// original melody, one note per eighth (null = rest), two bars per row
const MELODY = [
  72, null, 69, 72, 74, 72, 69, null,   77, null, 74, 77, 79, 77, 74, null,
  76, 76, 74, 72, 74, null, 76, null,   77, null, 72, null, 69, 72, null, null,
  69, null, 72, 74, 76, 74, 72, null,   74, null, 77, 74, 72, 70, 69, null,
  72, 72, 74, 76, 79, null, 76, 74,     72, null, null, 67, 72, null, null, null,
];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function note(type, freq, t, dur, gain) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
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

function clap(t) { // a few quick noise bursts = handclap
  for (const dt of [0, 0.012, 0.024]) noise(t + dt, 0.09, 0.09, 1500, 'bandpass');
}

function schedule() {
  while (nextTime < ctx.currentTime + 0.2) {
    const bar = Math.floor(step / 8) % BARS.length;
    const chord = BARS[bar];
    const i = step % 8;
    // bouncy bass: root on 1, octave on the "and"s
    if (i % 2 === 0) note('triangle', hz(chord[0] - 24 + (i % 4 === 2 ? 12 : 0)), nextTime, STEP * 1.6, 0.12);
    // off-beat chord stabs
    if (i % 2 === 1) for (const m of chord) note('square', hz(m), nextTime, STEP * 0.5, 0.012);
    // melody
    const m = MELODY[step % MELODY.length];
    if (m) note('square', hz(m), nextTime, STEP * 0.95, 0.03);
    // drums: kick on 1 and 3, claps on 2 and 4, hats on eighths
    if (i === 0 || i === 4) note('sine', 70, nextTime, 0.18, 0.25);
    if (i === 2 || i === 6) clap(nextTime);
    noise(nextTime, 0.03, 0.02, 7000);
    nextTime += STEP;
    step++;
  }
}

export function startMusic() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.8;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200;
    master.connect(lp).connect(ctx.destination);
  }
  ctx.resume();
  if (timer) return;
  step = 0;
  nextTime = ctx.currentTime + 0.05;
  timer = setInterval(schedule, 50);
}

export function stopMusic() {
  clearInterval(timer); timer = null;
}
