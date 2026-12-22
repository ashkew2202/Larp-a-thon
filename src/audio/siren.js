// Police siren for the restraining order: a synthesised wail (no audio files).
let ctx = null, osc = null, osc2 = null, gain = null, lfo = null, lfoGain = null;

export function startSiren() {
  if (osc) return;
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  gain = ctx.createGain(); gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.15);
  gain.connect(ctx.destination);
  // wail: pitch swept 650 -> 1350 Hz by a slow LFO
  lfo = ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 0.55;
  lfoGain = ctx.createGain(); lfoGain.gain.value = 350;
  osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 1000;
  osc2 = ctx.createOscillator(); osc2.type = 'square'; osc2.frequency.value = 1003;
  lfo.connect(lfoGain); lfoGain.connect(osc.frequency); lfoGain.connect(osc2.frequency);
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2400;
  osc.connect(tone); osc2.connect(tone); tone.connect(gain);
  lfo.start(); osc.start(); osc2.start();
}

export function stopSiren() {
  if (!osc) return;
  const t = ctx.currentTime, [o1, o2, l, g] = [osc, osc2, lfo, gain];
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.2);
  setTimeout(() => { o1.stop(); o2.stop(); l.stop(); g.disconnect(); }, 260);
  osc = osc2 = lfo = gain = null;
}
