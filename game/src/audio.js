// audio.js — tiny WebAudio feedback sounds, synthesised in code (no audio files,
// no network). A soft blip per keystroke, a rising arpeggio when a word fits both
// meanings, a low buzz for a miss, and a tick in the last seconds of a round.

let context = null;

function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, startOffset, duration, type = "sine", gainValue = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + startOffset;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playKey() { tone(660, 0, 0.05, "triangle", 0.04); }
export function playPartial() { tone(520, 0, 0.09, "triangle", 0.09); tone(780, 0.07, 0.1, "triangle", 0.07); }
export function playSolved() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.16, "sine", 0.11)); }
export function playWrong() { tone(160, 0, 0.18, "sawtooth", 0.07); tone(120, 0.05, 0.2, "sawtooth", 0.06); }
export function playTick() { tone(980, 0, 0.04, "square", 0.03); }
export function playGameOver(won) {
  if (won) [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.22, "sine", 0.1));
  else [330, 262, 196].forEach((f, i) => tone(f, i * 0.13, 0.24, "triangle", 0.09));
}
