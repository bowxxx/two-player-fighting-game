// EMBER CLASH — all sound is synthesized live with WebAudio. No audio files,
// no network: every punch, whoosh, fireball, bell and the bassline below is
// built from oscillators and filtered noise, so the game stays fully offline.

let ctx = null;
let master = null;
let musicGain = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

/** Create the audio graph on the first user gesture (browsers require one). */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);
    return true;
  } catch {
    return false;
  }
}

export function setMuted(value) {
  muted = value;
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.02);
  return muted;
}
export function isMuted() { return muted; }

/** A short burst of filtered noise — the body of punches, whooshes and impacts. */
function noiseBurst({ duration = 0.12, frequency = 1200, type = 'bandpass', gain = 0.5, sweepTo = null }) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(frequency, t);
  if (sweepTo !== null) filter.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
  src.stop(t + duration + 0.02);
}

/** A pitched blip: thuds, bells, UI clicks and the rising uppercut. */
function tone({ frequency = 220, to = null, duration = 0.15, type = 'sine', gain = 0.4, when = 0 }) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, t);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

/** Named sound effects, one function per game event. */
export const sfx = {
  jab()    { noiseBurst({ duration: 0.09, frequency: 1800, gain: 0.45 }); tone({ frequency: 180, to: 70, duration: 0.1, type: 'triangle', gain: 0.5 }); },
  kick()   { noiseBurst({ duration: 0.14, frequency: 900, gain: 0.55 }); tone({ frequency: 140, to: 50, duration: 0.16, type: 'triangle', gain: 0.6 }); },
  sweep()  { noiseBurst({ duration: 0.16, frequency: 600, sweepTo: 200, gain: 0.5 }); tone({ frequency: 120, to: 45, duration: 0.18, gain: 0.55 }); },
  uppercut(){ tone({ frequency: 220, to: 660, duration: 0.18, type: 'sawtooth', gain: 0.25 }); noiseBurst({ duration: 0.12, frequency: 2400, sweepTo: 500, gain: 0.4 }); },
  block()  { tone({ frequency: 1250, duration: 0.06, type: 'square', gain: 0.16 }); tone({ frequency: 830, duration: 0.08, type: 'square', gain: 0.12, when: 0.02 }); },
  whiff()  { noiseBurst({ duration: 0.1, frequency: 2600, sweepTo: 700, gain: 0.16 }); },
  jump()   { tone({ frequency: 300, to: 520, duration: 0.12, type: 'sine', gain: 0.18 }); },
  dash()   { noiseBurst({ duration: 0.12, frequency: 3200, sweepTo: 900, gain: 0.2 }); },
  fireball(){ noiseBurst({ duration: 0.35, frequency: 500, sweepTo: 2400, gain: 0.4 }); tone({ frequency: 180, to: 420, duration: 0.3, type: 'sawtooth', gain: 0.14 }); },
  bolt()   { noiseBurst({ duration: 0.22, frequency: 4200, sweepTo: 800, type: 'highpass', gain: 0.35 }); tone({ frequency: 900, to: 180, duration: 0.2, type: 'square', gain: 0.12 }); },
  hit()    { noiseBurst({ duration: 0.1, frequency: 1500, gain: 0.5 }); tone({ frequency: 200, to: 60, duration: 0.12, gain: 0.55 }); },
  ko()     { tone({ frequency: 90, to: 30, duration: 0.7, gain: 0.8 }); noiseBurst({ duration: 0.6, frequency: 300, sweepTo: 60, type: 'lowpass', gain: 0.7 }); },
  bell()   { tone({ frequency: 1180, duration: 0.9, type: 'sine', gain: 0.35 }); tone({ frequency: 1760, duration: 0.7, type: 'sine', gain: 0.2, when: 0.02 }); },
  select() { tone({ frequency: 660, duration: 0.08, type: 'triangle', gain: 0.3 }); tone({ frequency: 990, duration: 0.1, type: 'triangle', gain: 0.3, when: 0.07 }); },
  roundWin(){ [523, 659, 784, 1047].forEach((f, i) => tone({ frequency: f, duration: 0.22, type: 'triangle', gain: 0.3, when: i * 0.09 })); },
};

/** A driving 8-step bassline + hats loop, scheduled ahead in small chunks. */
const BASSLINE = [55, 0, 55, 65.4, 55, 0, 82.4, 73.4]; // A1, rest, A1, C2, A1, rest, E2, D2
const HAT_FREQ = 6000;
export function startMusic() {
  if (!ctx || musicTimer) return;
  musicStep = 0;
  musicTimer = window.setInterval(() => {
    if (!ctx || muted) { musicStep += 1; return; }
    const step = musicStep % 8;
    const t = ctx.currentTime;
    const bass = BASSLINE[step];
    if (bass > 0) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = bass;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(filter).connect(g).connect(musicGain);
      osc.start(t);
      osc.stop(t + 0.24);
    }
    // Off-beat hat tick.
    if (step % 2 === 1) {
      const len = Math.floor(ctx.sampleRate * 0.03);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = HAT_FREQ;
      const g = ctx.createGain();
      g.gain.value = 0.25;
      src.connect(filter).connect(g).connect(musicGain);
      src.start(t);
    }
    musicStep += 1;
  }, 150);
}
export function stopMusic() {
  if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
}
