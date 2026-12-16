// audio.js — synthesized WebAudio chimes; no audio files, no network.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}

export const audio = {
  get muted() { return muted; },
  toggleMute() { muted = !muted; return muted; },
  unlock() { ensureCtx(); },
  found(combo) {
    const base = 660 + Math.min(combo, 8) * 55;
    tone(base, 0, 0.18, 'sine', 0.18);
    tone(base * 1.5, 0.07, 0.24, 'sine', 0.16);
  },
  wrong() { tone(160, 0, 0.22, 'sawtooth', 0.07); tone(120, 0.05, 0.22, 'sawtooth', 0.06); },
  hint() { tone(1180, 0, 0.3, 'triangle', 0.12); tone(1560, 0.1, 0.34, 'triangle', 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.17)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.4, 'triangle', 0.14)); },
};
