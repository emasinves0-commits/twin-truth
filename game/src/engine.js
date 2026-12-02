// engine.js — Twin Truth game rules and state. Pure logic, no DOM: builds a seeded
// 12-round run from the puzzle bank, judges guesses (full fit, partial fit per meaning,
// or miss), scores with time bonus and streak multipliers, and ends the run on three
// strikes or after the last round. The renderer only reads this state.

import { PUZZLES } from "./puzzles.js";

export const ROUNDS_PER_RUN = 12;
export const SECONDS_PER_ROUND = 25;
export const MAX_STRIKES = 3;
export const HINT_COST = 25;
export const WRONG_TIME_PENALTY = 3;

// mulberry32: small deterministic PRNG so a seed always deals the same run.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, random) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// A run deals four tier-1, four tier-2 and four tier-3 puzzles, shuffled within tier,
// so difficulty ramps: warm-up words first, sly pairs last.
export function buildRun(seed) {
  const random = makeRandom(seed);
  const byTier = (tier) => shuffled(PUZZLES.filter((p) => p.tier === tier), random);
  return [...byTier(1).slice(0, 4), ...byTier(2).slice(0, 4), ...byTier(3).slice(0, 4)];
}

export function newGame(seed) {
  return {
    seed,
    run: buildRun(seed),
    roundIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    strikes: 0,
    secondsLeft: SECONDS_PER_ROUND,
    revealed: new Set(), // letter positions revealed by hints this round
    feedback: null, // { kind: 'both'|'one'|'none'|'timeout'|'skip', side?, word }
    history: [], // { puzzle, solved, points }
    phase: "playing", // 'playing' | 'reveal' | 'over'
    won: false,
  };
}

export function currentPuzzle(game) {
  return game.run[game.roundIndex];
}

export function streakMultiplier(streak) {
  if (streak >= 5) return 2;
  if (streak >= 3) return 1.5;
  return 1;
}

function normalise(text) {
  return text.trim().toUpperCase().replace(/[^A-Z]/g, "");
}

// Judges one guess. Returns 'both' (the word satisfies both meanings — solved),
// 'one' with side 1|2 (fits only that meaning), or 'none'.
export function judgeGuess(puzzle, rawGuess) {
  const guess = normalise(rawGuess);
  if (!guess) return { kind: "empty" };
  if (guess === puzzle.word) return { kind: "both" };
  const fits1 = puzzle.fits1.includes(guess);
  const fits2 = puzzle.fits2.includes(guess);
  if (fits1 && fits2) return { kind: "both" };
  if (fits1) return { kind: "one", side: 1, guess };
  if (fits2) return { kind: "one", side: 2, guess };
  return { kind: "none", guess };
}

// Applies a guess to the state. Solved rounds score 100 + 2 per second left, times
// the streak multiplier. A wrong guess costs seconds; a partial fit costs nothing —
// it is information, and the card it fits stays lit.
export function applyGuess(game, rawGuess) {
  const puzzle = currentPuzzle(game);
  const verdict = judgeGuess(puzzle, rawGuess);
  if (verdict.kind === "empty") return verdict;
  if (verdict.kind === "both") {
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    const points = Math.round((100 + 2 * Math.ceil(game.secondsLeft)) * streakMultiplier(game.streak));
    game.score += points;
    game.history.push({ puzzle, solved: true, points });
    game.feedback = { kind: "both", word: puzzle.word, points };
    game.phase = "reveal";
    return verdict;
  }
  if (verdict.kind === "one") {
    game.feedback = { kind: "one", side: verdict.side, guess: verdict.guess };
    return verdict;
  }
  game.secondsLeft = Math.max(0, game.secondsLeft - WRONG_TIME_PENALTY);
  game.feedback = { kind: "none", guess: verdict.guess };
  return verdict;
}

// A hint reveals the leftmost still-hidden letter and costs points (never below zero).
export function applyHint(game) {
  const puzzle = currentPuzzle(game);
  for (let i = 0; i < puzzle.word.length; i++) {
    if (!game.revealed.has(i)) {
      game.revealed.add(i);
      game.score = Math.max(0, game.score - HINT_COST);
      return i;
    }
  }
  return -1;
}

function endRoundMissed(game, kind) {
  const puzzle = currentPuzzle(game);
  game.strikes += 1;
  game.streak = 0;
  game.history.push({ puzzle, solved: false, points: 0 });
  game.feedback = { kind, word: puzzle.word };
  game.phase = "reveal";
}

export function applySkip(game) {
  endRoundMissed(game, "skip");
}

export function applyTimeout(game) {
  endRoundMissed(game, "timeout");
}

// Moves past the reveal: next round, or game over (three strikes, or run complete).
export function advance(game) {
  if (game.strikes >= MAX_STRIKES) {
    game.phase = "over";
    game.won = false;
    return;
  }
  if (game.roundIndex + 1 >= game.run.length) {
    game.phase = "over";
    game.won = true;
    return;
  }
  game.roundIndex += 1;
  game.secondsLeft = SECONDS_PER_ROUND;
  game.revealed = new Set();
  game.feedback = null;
  game.phase = "playing";
}

export function gradeFor(game) {
  const solved = game.history.filter((h) => h.solved).length;
  if (!game.won) return "—";
  if (game.score >= 1900 && solved === ROUNDS_PER_RUN) return "S";
  if (game.score >= 1500) return "A";
  if (game.score >= 1100) return "B";
  return "C";
}
