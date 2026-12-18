// audio.js — every sound is synthesized with WebAudio: card snaps, tide floods,
// coin chimes and a low harbour drone. No audio files, no network, muted until
// the player's first click or keypress unlocks the context.

let context = null;
let droneNodes = null;

export function unlockAudio() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
}

function tone(freq, seconds, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!context) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(context.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, gain = 0.1, delay = 0, cutoff = 900) {
  if (!context) return;
  const start = context.currentTime + delay;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const amp = context.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(context.destination);
  source.start(start);
}

export const sfx = {
  draw() { noiseBurst(0.08, 0.05); tone(520, 0.07, 'triangle', 0.05, 760); },
  play() { noiseBurst(0.12, 0.09); tone(340, 0.12, 'triangle', 0.1, 190); },
  hit() { tone(150, 0.16, 'square', 0.08, 70); noiseBurst(0.1, 0.07); },
  block() { tone(240, 0.14, 'sine', 0.1, 180); tone(360, 0.1, 'sine', 0.06, null, 0.03); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.1); },
  tideRise() { noiseBurst(0.45, 0.07, 0, 600); tone(196, 0.45, 'sine', 0.07, 294); },
  flood() { noiseBurst(0.7, 0.16, 0, 1200); tone(90, 0.7, 'sine', 0.14, 45); tone(660, 0.3, 'triangle', 0.06, 220, 0.05); },
  coin() { tone(988, 0.09, 'square', 0.05); tone(1319, 0.16, 'square', 0.05, null, 0.07); },
  draft() { tone(659, 0.14, 'triangle', 0.08); tone(880, 0.2, 'triangle', 0.08, null, 0.09); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.07, 110); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)); },
  click() { tone(700, 0.05, 'triangle', 0.05); },
};

export function startHarbourDrone() {
  if (!context || droneNodes) return;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = 'sine';
  osc.frequency.value = 73.4;
  amp.gain.value = 0.025;
  const lfo = context.createOscillator();
  const lfoGain = context.createGain();
  lfo.frequency.value = 0.13;
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain).connect(amp.gain);
  osc.connect(amp).connect(context.destination);
  osc.start();
  lfo.start();
  droneNodes = { osc, lfo };
}
