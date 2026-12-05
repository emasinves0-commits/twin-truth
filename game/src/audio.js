// audio.js — tiny WebAudio blips, no audio files. The vault speaks in
// short synthesized notes: a tick for tiles, a bright chime for a clean
// lock, a low alarm for a strike, and a falling whoosh as stolen letters
// fly to the thief's sack. Sound only starts after the player's first
// interaction, as browsers require.

let context = null;
let gestured = false;

// Browsers only let an AudioContext start inside a user gesture, and
// creating one earlier logs a console warning. So the context is born
// on the player's first pointer press or key press (capture phase, so
// it exists before that same press's click handlers ask for a sound);
// until then every play function is a silent no-op.
function armAudio() {
  gestured = true;
  ensureContext();
}
window.addEventListener('pointerdown', armAudio, { capture: true });
window.addEventListener('keydown', armAudio, { capture: true });

function ensureContext() {
  if (!gestured) return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone({ frequency, endFrequency, duration, type = 'sine', gain = 0.12, delay = 0 }) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playTile() {
  tone({ frequency: 660, duration: 0.06, type: 'triangle', gain: 0.08 });
}

export function playUntile() {
  tone({ frequency: 440, duration: 0.06, type: 'triangle', gain: 0.07 });
}

export function playLock() {
  tone({ frequency: 523, duration: 0.1, type: 'triangle', gain: 0.12 });
  tone({ frequency: 784, duration: 0.12, type: 'triangle', gain: 0.12, delay: 0.07 });
  tone({ frequency: 1047, duration: 0.18, type: 'triangle', gain: 0.1, delay: 0.14 });
}

export function playSteal() {
  tone({ frequency: 1200, endFrequency: 300, duration: 0.35, type: 'sawtooth', gain: 0.05 });
}

export function playAlarm() {
  tone({ frequency: 196, duration: 0.22, type: 'square', gain: 0.09 });
  tone({ frequency: 185, duration: 0.28, type: 'square', gain: 0.09, delay: 0.16 });
}

export function playSkip() {
  tone({ frequency: 392, endFrequency: 262, duration: 0.16, type: 'triangle', gain: 0.09 });
}

export function playTick() {
  tone({ frequency: 980, duration: 0.04, type: 'square', gain: 0.05 });
}

export function playGrade() {
  [523, 659, 784, 1047].forEach((frequency, i) =>
    tone({ frequency, duration: 0.22, type: 'triangle', gain: 0.1, delay: i * 0.11 }),
  );
}
