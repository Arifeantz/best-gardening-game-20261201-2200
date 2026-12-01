// audio.js — every sound is synthesised in code (WebAudio, no files).
// A soft pluck for planting, a splash for watering, a little chime for a
// harvest, and a slow pentatonic music loop that never repeats the same bar.
let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = !!m; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, filterFreq) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  plant() { tone(520, 0.16, 'triangle', 0.16); tone(780, 0.2, 'sine', 0.10, 0.05); },
  water() { noiseBurst(0.45, 0.22, 1400); tone(300, 0.3, 'sine', 0.05, 0.05, 180); },
  harvest() { tone(660, 0.14, 'sine', 0.16); tone(880, 0.16, 'sine', 0.16, 0.07); tone(1320, 0.22, 'sine', 0.12, 0.14); },
  coin() { tone(988, 0.1, 'square', 0.05); tone(1319, 0.18, 'square', 0.05, 0.06); },
  error() { tone(160, 0.16, 'sawtooth', 0.07, 0, 120); },
  click() { tone(700, 0.06, 'triangle', 0.08); },
  dawn() { [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.09, i * 0.09)); },
  night() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'sine', 0.08, i * 0.12)); },
};

// The music loop: a wandering pentatonic melody over a soft drone,
// one gentle note every half second. Starts on first user gesture.
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
export function startMusic() {
  if (!ctx || musicTimer) return;
  let last = 3;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    musicStep += 1;
    if (musicStep % 16 === 0) tone(131, 1.6, 'sine', 0.05); // low drone
    if (musicStep % 2 === 0) {
      const step = Math.random() < 0.5 ? 1 : -1;
      last = Math.max(0, Math.min(SCALE.length - 1, last + (Math.random() < 0.3 ? step * 2 : step)));
      tone(SCALE[last], 0.5, 'triangle', 0.05);
    }
  }, 500);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
