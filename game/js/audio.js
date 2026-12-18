// Tiny WebAudio synth: every sound is generated, no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { at = 0, dur = 0.16, type = 'sine', gain = 0.12, slide = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ at = 0, dur = 0.18, gain = 0.1, lowpass = 900 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// A soft plucked scale so card plays feel like notes on a harbour bell.
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
export function soundPlay(chain = 0) {
  tone(SCALE[Math.min(chain + 2, SCALE.length - 1)], { type: 'triangle', dur: 0.22, gain: 0.14 });
  noiseBurst({ dur: 0.07, gain: 0.03, lowpass: 2400 });
}
export function soundDeal() { noiseBurst({ dur: 0.09, gain: 0.05, lowpass: 1800 }); }
export function soundHit(big = false) {
  tone(big ? 90 : 130, { type: 'sine', dur: 0.25, gain: 0.22, slide: -50 });
  noiseBurst({ dur: 0.16, gain: big ? 0.16 : 0.09, lowpass: 700 });
}
export function soundDown() { tone(220, { type: 'triangle', dur: 0.35, gain: 0.12, slide: -140 }); }
export function soundHeal() { [523, 659, 784].forEach((f, i) => tone(f, { at: i * 0.07, type: 'sine', dur: 0.24, gain: 0.08 })); }
export function soundFreeze() { tone(1245, { type: 'sine', dur: 0.3, gain: 0.07, slide: 500 }); }
export function soundChain(chain = 1) {
  [0, 1, 2].slice(0, chain + 1).forEach((i) => tone(SCALE[3 + i], { at: i * 0.06, type: 'triangle', dur: 0.2, gain: 0.12 }));
}
export function soundRefused() { tone(160, { type: 'square', dur: 0.1, gain: 0.05 }); }
export function soundWin() {
  [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.13, type: 'triangle', dur: 0.5, gain: 0.14 }));
  noiseBurst({ at: 0.5, dur: 0.6, gain: 0.05, lowpass: 3000 });
}
export function soundLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, { at: i * 0.18, type: 'triangle', dur: 0.55, gain: 0.12 }));
}
