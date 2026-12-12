// Synthesized sound effects for Ashfall Pact.
// No audio files: every sound is built with the Web Audio API.
// Mute state lives here; the M key / mute button toggles it.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function setMuted(m) { muted = !!m; }

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, when = 0, lowpass = 1200) {
  const ac = audioCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.06, 'sine', 0.12); },
  playCard() { noise(0.12, 0.18, 0, 2400); tone(520, 0.1, 'triangle', 0.14, 0, 780); },
  attack() { noise(0.16, 0.28, 0, 900); tone(160, 0.16, 'sawtooth', 0.16, 0, 60); },
  block() { tone(240, 0.12, 'square', 0.1); tone(320, 0.1, 'square', 0.08, 0.05); },
  burn() { noise(0.3, 0.16, 0, 3000); tone(880, 0.2, 'sine', 0.08, 0, 440); },
  hurt() { tone(110, 0.25, 'sawtooth', 0.2, 0, 55); },
  enemyDie() { tone(330, 0.3, 'triangle', 0.18, 0, 55); noise(0.25, 0.2, 0.05, 700); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.16, i * 0.12)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.15, i * 0.16)); },
  gold() { tone(988, 0.08, 'sine', 0.12); tone(1319, 0.14, 'sine', 0.12, 0.07); },
  heal() { tone(523, 0.25, 'sine', 0.12, 0, 784); tone(784, 0.3, 'sine', 0.1, 0.1); },
  draw() { noise(0.07, 0.1, 0, 3200); },
  relic() { tone(784, 0.15, 'triangle', 0.14); tone(1175, 0.25, 'triangle', 0.14, 0.1); },
  boss() { tone(65, 0.7, 'sawtooth', 0.2, 0, 45); tone(98, 0.7, 'sawtooth', 0.14, 0.1, 60); },
};
