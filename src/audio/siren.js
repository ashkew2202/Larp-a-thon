// Police siren for the restraining order: a synthesised wail (no audio files).
let ctx = null, osc = null, osc2 = null, gain = null, lfo = null, lfoGain = null;

// police: fast 650-1350 Hz wail. airraid: slow rise-and-fall drone, 180-620 Hz.
const KINDS = {
  police: { lfo: 0.55, depth: 350, base: 1000, type: 'sawtooth', vol: 0.09, cut: 2400 },
  airraid: { lfo: 0.16, depth: 220, base: 400, type: 'sawtooth', vol: 0.13, cut: 1400 },
};
let playing = null;

export function startSiren(kind = 'police') {
  if (osc && playing === kind) return;
  if (osc) stopSiren();
  playing = kind;
  const k = KINDS[kind];
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  gain = ctx.createGain(); gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(k.vol, ctx.currentTime + (kind === 'airraid' ? 1.2 : 0.15));
  gain.connect(ctx.destination);
  // wail: pitch swept 650 -> 1350 Hz by a slow LFO
  lfo = ctx.createOscillator(); lfo.type = kind === 'airraid' ? 'sine' : 'triangle'; lfo.frequency.value = k.lfo;
  lfoGain = ctx.createGain(); lfoGain.gain.value = k.depth;
  osc = ctx.createOscillator(); osc.type = k.type; osc.frequency.value = k.base;
  osc2 = ctx.createOscillator(); osc2.type = kind === 'airraid' ? 'sawtooth' : 'square'; osc2.frequency.value = kind === 'airraid' ? k.base * 1.5 + 2 : k.base + 3; // air raid: two-tone fifth
  lfo.connect(lfoGain); lfoGain.connect(osc.frequency); lfoGain.connect(osc2.frequency);
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = k.cut;
  osc.connect(tone); osc2.connect(tone); tone.connect(gain);
  lfo.start(); osc.start(); osc2.start();
}

export function stopSiren() {
  if (!osc) return;
  const t = ctx.currentTime, [o1, o2, l, g] = [osc, osc2, lfo, gain];
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.2);
  setTimeout(() => { o1.stop(); o2.stop(); l.stop(); g.disconnect(); }, 260);
  osc = osc2 = lfo = gain = null; playing = null;
}
