// rounds.js — how a run of ten vaults is dealt, scored and graded.
//
// A run is fully determined by its seed: the same seed always deals the
// same bank entries in the same order with the same rack shuffles. That
// determinism is what lets screenshots pose exact mid-game states, and it
// means a player can share a seed and challenge a friend to the same run.

import { BANK, tierForRound } from './bank.js';

export const TOTAL_ROUNDS = 10;
export const ROUND_SECONDS = 30;
export const MAX_STRIKES = 3;
export const MAX_SKIPS = 2;
export const RACK_SIZE = 10;

// Small, fast, seedable PRNG (mulberry32). Good enough for shuffling
// tiles; not used for anything security-shaped.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(items, rng) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Common letters used to pad a short solution's rack up to ten tiles.
const PADDING_LETTERS = 'EAIONRSTLEAIONRSTL';

// Build one round's rack: every letter of the bank solution is guaranteed
// present, plus the entry's three decoys, padded with common letters to
// ten tiles, then shuffled with the run's seed.
export function buildRack(entry, rng) {
  const letters = [...entry.word, ...entry.decoys];
  let padIndex = Math.floor(rng() * PADDING_LETTERS.length);
  while (letters.length < RACK_SIZE) {
    letters.push(PADDING_LETTERS[padIndex % PADDING_LETTERS.length]);
    padIndex++;
  }
  return shuffled(letters.slice(0, RACK_SIZE), rng).map((letter, index) => ({
    id: index,
    letter,
    used: false,
  }));
}

// Deal a full run: rounds 1-3 from tier 1, 4-6 from tier 2, 7-8 from
// tier 3, 9-10 from tier 4, never repeating a bank entry inside a tier.
export function createRun(seed) {
  const rng = makeRng(seed);
  const rounds = [];
  for (let round = 1; round <= TOTAL_ROUNDS; round++) {
    const tier = tierForRound(round);
    const usedWords = new Set(rounds.filter((r) => r.tier === tier).map((r) => r.entry.word + JSON.stringify(r.entry.plan)));
    const pool = BANK[tier].filter((entry) => !usedWords.has(entry.word + JSON.stringify(entry.plan)));
    const entry = pool[Math.floor(rng() * pool.length)];
    rounds.push({ round, tier, entry, rack: buildRack(entry, rng) });
  }
  return rounds;
}

// Scoring: every letter carries its vault-dial face value, printed
// small beneath the letter on its dial. A lock banks the letter points of
// the played word plus every survivor in its chain, plus two points
// per second left on the clock. A clean streak multiplies the whole
// lock: the second clean lock in a row pays x1.5, the third and beyond
// pay x2. Letter points reward building with heavy letters (K, W, J…)
// instead of merely long words.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

export function letterValue(letter) {
  return LETTER_VALUES[letter] || 0;
}

export function wordPoints(word) {
  return [...(word || '').toUpperCase()].reduce((sum, letter) => sum + letterValue(letter), 0);
}

export function streakMultiplier(streak) {
  if (streak >= 3) return 2;
  if (streak === 2) return 1.5;
  return 1;
}

export function scoreLock(word, survivors, secondsLeft, streak) {
  const letterPoints = wordPoints(word) + survivors.reduce((sum, s) => sum + wordPoints(s), 0);
  const speedBonus = Math.max(0, Math.floor(secondsLeft)) * 2;
  const multiplier = streakMultiplier(streak);
  return {
    letterPoints,
    speedBonus,
    multiplier,
    total: Math.round((letterPoints + speedBonus) * multiplier),
  };
}

// End-of-run grade. Score carries most of the weight; a spotless run
// (no strikes) lifts the grade, because the vault respects a clean thief-
// dodger. Thresholds assume most locks land near the bank solution.
export function gradeRun(score, strikes, roundsCleared) {
  if (roundsCleared === TOTAL_ROUNDS && strikes === 0 && score >= 600) return 'S';
  if (score >= 480) return 'A';
  if (score >= 320) return 'B';
  return 'C';
}
