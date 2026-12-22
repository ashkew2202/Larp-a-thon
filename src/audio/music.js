// Original rave loop made with WebAudio (no audio files, no samples).
// 138 BPM, four-on-the-floor kick, off-beat open hats, claps on 2 & 4,
// sidechain-pumping detuned-saw chords and a squelchy arpeggio lead.
let ctx = null, master = null, pad = null, timer = null, step = 0, nextTime = 0;
const BPM = 138;
const STEP = 60 / BPM / 4; // sixteenth notes
const CHORDS = [ // Am - F - C - G
  [57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62],
];
const ARP = [0, 1, 2, 3, 2, 1, 0, 2, 0, 1, 2, 3, 2, 3, 1, 2];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function osc(type, freq, t, dur, gain, dest = master, detune = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq; o.detune.value = detune;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(dest);
  o.start(t); o.stop(t + dur + 0.05);
}

function kick(t) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.32);
  // sidechain pump on the chords
  pad.gain.cancelScheduledValues(t);
  pad.gain.setValueAtTime(0.15, t);
  pad.gain.linearRampToValueAtTime(1, t + STEP * 3);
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

function lead(freq, t, cutoff) {
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.value = freq;
  f.type = 'lowpass'; f.Q.value = 9;
  f.frequency.setValueAtTime(cutoff, t);
  f.frequency.exponentialRampToValueAtTime(300, t + STEP * 0.9);
  g.gain.setValueAtTime(0.035, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + STEP * 0.95);
  o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + STEP);
}

function schedule() {
  while (nextTime < ctx.currentTime + 0.2) {
    const bar = Math.floor(step / 16);
    const chord = CHORDS[bar % CHORDS.length];
    const i = step % 16;
    const build = bar % 8 >= 6; // every 8 bars, 2 bars of build-up snare roll
    if (i % 4 === 0) kick(nextTime);
    if (i % 4 === 2) noise(nextTime, 0.12, 0.05, 8000);                 // open hat
    noise(nextTime, 0.02, 0.015, 10000);                                  // closed hat
    if (i === 4 || i === 12) for (const dt of [0, 0.01, 0.02]) noise(nextTime + dt, 0.1, 0.07, 1500, 'bandpass');
    if (build && i % 2 === 0) noise(nextTime, 0.06, 0.04 + 0.03 * (i / 16), 2500, 'bandpass');
    if (i === 0) for (const m of chord) for (const d of [-12, 0, 12]) osc('sawtooth', hz(m), nextTime, STEP * 15, 0.012, pad, d);
    if (i % 2 === 0) osc('square', hz(chord[0] - 24), nextTime, STEP * 1.6, 0.06);     // rolling bass
    const notes = [...chord, chord[0] + 12];
    const cutoff = 900 + 2400 * (0.5 + 0.5 * Math.sin(step / 24));
    lead(hz(notes[ARP[i]] + 12), nextTime, cutoff);
    nextTime += STEP;
    step++;
  }
}

// ---- Track 2: "In the Hall of the Mountain King" (Edvard Grieg, 1875).
// The composition is public domain; this is our own synthesised performance
// (no recording). Melody in eighth notes, speeding up every phrase.
const A = [[59,1],[61,1],[62,1],[64,1],[66,1],[62,1],[66,2],[65,1],[61,1],[65,2],[64,1],[60,1],[64,2],
  [59,1],[61,1],[62,1],[64,1],[66,1],[62,1],[66,1],[71,1],[69,1],[66,1],[62,1],[66,1],[69,4]];
const B = [[66,1],[68,1],[70,1],[71,1],[73,1],[70,1],[73,2],[74,1],[70,1],[74,2],[73,1],[70,1],[73,2],
  [66,1],[68,1],[70,1],[71,1],[73,1],[70,1],[73,1],[78,1],[76,1],[73,1],[70,1],[73,1],[76,4]];
const PHRASES = [[A, 47], [A, 47], [B, 42], [A, 47]];
let mk = null;

function scheduleGrieg() {
  while (nextTime < ctx.currentTime + 0.25) {
    const [notes, root] = PHRASES[mk.phrase % PHRASES.length];
    const [m, len] = notes[mk.note];
    const e = 60 / mk.bpm / 2;                       // one eighth note
    const dur = e * len;
    // melody: bassoon-ish then strings as it speeds up
    const loud = Math.min(1, 0.45 + mk.loop * 0.12 + (mk.bpm - 96) / 200);
    osc('square', hz(m - 12), nextTime, dur * 0.8, 0.05 * loud);
    osc('triangle', hz(m), nextTime, dur * 0.85, 0.07 * loud);
    if (mk.bpm > 130) osc('sawtooth', hz(m + 12), nextTime, dur * 0.6, 0.018 * loud, pad);
    // pizzicato bass + drums on every quarter note
    if (mk.eighth % 2 === 0) {
      osc('triangle', hz(root + (mk.eighth % 4 === 0 ? 0 : 7)), nextTime, e * 0.9, 0.12);
      if (mk.bpm > 120) kick(nextTime);
      if (mk.bpm > 150) noise(nextTime, 0.08, 0.05, 2000, 'bandpass');
    }
    nextTime += dur;
    mk.eighth += len;
    if (++mk.note >= notes.length) {
      mk.note = 0; mk.phrase++;
      mk.bpm = Math.min(200, mk.bpm * 1.09);         // the famous accelerando
      if (mk.phrase % PHRASES.length === 0) {
        mk.loop++;
        if (mk.bpm >= 200) { mk.bpm = 96; mk.loop = 0; nextTime += 0.8; } // breathe, start again
      }
    }
  }
}

// ---- Track 0: original calm lo-fi beat. 75 BPM, swung soft drums, warm
// 7th chords with tremolo, round bass, vinyl crackle. Made to wind down to.
const LOFI_BPM = 75, LOFI_STEP = 60 / LOFI_BPM / 4;
const LOFI_CHORDS = [ // Fmaj7 - Em7 - Dm7 - Cmaj7 (+9ths)
  [53, 57, 60, 64, 67], [52, 55, 59, 62, 66], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62],
];
const LOFI_MELODY = [76, null, 74, null, 72, null, null, 69, 71, null, 72, null, null, null, 67, null];

function keys(freq, t, dur, gain) { // soft electric-piano: sine + quiet octave, slow tremolo
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), trem = ctx.createOscillator(), tg = ctx.createGain();
  o.type = 'sine'; o.frequency.value = freq; o2.type = 'triangle'; o2.frequency.value = freq * 2;
  trem.frequency.value = 4.5; tg.gain.value = gain * 0.25; trem.connect(tg).connect(g.gain);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const og = ctx.createGain(); og.gain.value = 0.15; o2.connect(og).connect(g);
  o.connect(g).connect(lofiBus);
  for (const x of [o, o2, trem]) { x.start(t); x.stop(t + dur + 0.05); }
}

let lofiBus = null;
function scheduleLofi() {
  while (nextTime < ctx.currentTime + 0.25) {
    const bar = Math.floor(step / 16), i = step % 16;
    const chord = LOFI_CHORDS[bar % 4];
    const swing = i % 2 ? LOFI_STEP * 0.18 : 0;           // lazy swung sixteenths
    const t = nextTime + swing;
    // soft kick on 1 and the "and" of 2, rimshot-ish snare on 2 and 4
    if (i === 0 || i === 7 || (i === 10 && bar % 2)) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.15);
      g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(lofiBus); o.start(t); o.stop(t + 0.4);
    }
    if (i === 4 || i === 12) noise(t, 0.18, 0.05, 1800, 'bandpass');
    if (i % 2 === 0) noise(t, 0.03, i % 4 ? 0.006 : 0.01, 7000);          // brushed hats
    if (i === 0) for (const m of chord) keys(hz(m), t + Math.random() * 0.03, LOFI_STEP * 15, 0.028);
    if (i === 8 && bar % 2) for (const m of chord.slice(1, 4)) keys(hz(m), t, LOFI_STEP * 7, 0.016);
    if (i === 0 || i === 6 || i === 10) osc('sine', hz(chord[0] - 12 + (i === 10 ? 7 : 0)), t, LOFI_STEP * 5, 0.11, lofiBus);
    const mel = LOFI_MELODY[i];
    if (mel && bar % 4 >= 2) keys(hz(mel), t, LOFI_STEP * 3, 0.03);       // little melody every other phrase
    if (Math.random() < 0.35) noise(nextTime + Math.random() * LOFI_STEP, 0.004, 0.02, 3000);  // vinyl crackle
    nextTime += LOFI_STEP;
    step++;
  }
}

export const TRACKS = ['lofi', 'rave', 'grieg'];
export const TRACK_NAMES = { lofi: 'Chill lo-fi beats', rave: 'Original rave loop', grieg: 'In the Hall of the Mountain King (Grieg)' };

export function startMusic(track = 'lofi') {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.7;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    pad = ctx.createGain(); pad.gain.value = 1;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000;
    pad.connect(lp).connect(master);
  }
  ctx.resume();
  if (timer) stopMusic();
  step = 0;
  nextTime = ctx.currentTime + 0.05;
  if (track === 'lofi') {
    if (!lofiBus) { lofiBus = ctx.createGain(); lofiBus.gain.value = 0.9; const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 1600; lofiBus.connect(warm).connect(master); }
    timer = setInterval(scheduleLofi, 40);
  } else if (track === 'grieg') { mk = { phrase: 0, note: 0, eighth: 0, bpm: 96, loop: 0 }; timer = setInterval(scheduleGrieg, 40); }
  else timer = setInterval(schedule, 40);
}

export function stopMusic() {
  clearInterval(timer); timer = null;
}
