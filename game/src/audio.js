// Tiny WebAudio synth: every table sound is an oscillator blip, no audio files.
// The context is created on the first user gesture, so the game is silent until played.

let ctx = null;
let master = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  ctx = new AudioCtor();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
}

function tone(freq, seconds, type = 'sine', slideTo = null, delay = 0, volume = 1) {
  if (!ctx || !master) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export const sfx = {
  flipper() { tone(180, 0.05, 'square', 90, 0, 0.35); },
  bumper() { tone(660 + Math.random() * 220, 0.12, 'triangle', 990, 0, 0.8); },
  slingshot() { tone(300, 0.07, 'square', 520, 0, 0.5); },
  lane() { tone(880, 0.1, 'sine', 1320, 0, 0.6); },
  target() { tone(520, 0.09, 'triangle', 260, 0, 0.8); },
  dropBank() { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', null, i * 0.08, 0.8)); },
  spinner() { tone(1500, 0.03, 'sine', 1800, 0, 0.25); },
  ramp() { tone(392, 0.35, 'sawtooth', 1046, 0, 0.35); },
  jackpot() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.28, 'triangle', null, i * 0.1, 0.9)); },
  launch() { tone(220, 0.3, 'sawtooth', 880, 0, 0.3); },
  drain() { tone(420, 0.5, 'sine', 70, 0, 0.7); },
  ballSave() { [784, 988].forEach((f, i) => tone(f, 0.18, 'sine', null, i * 0.1, 0.7)); },
  tiltWarning() { tone(140, 0.16, 'square', 110, 0, 0.7); },
  gameOver() { [392, 330, 262].forEach((f, i) => tone(f, 0.35, 'triangle', null, i * 0.22, 0.8)); },
};
