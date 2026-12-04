// engine.js — Twin Truth game rules and state. Pure logic, no DOM: builds a seeded
// 12-round run from the 72-word puzzle bank, deals a letter-bridge rack (the answer's
// letters plus plausible decoys) the player builds the word from, judges guesses with
// three readable signals (meaning fit per card, per-letter verdicts, one-letter-off),
// scores with a visible breakdown, lays bridge planks, and ends the run on three
// strikes or after the last round. The renderer only reads this state.

import { PUZZLES, EXTRA_FITS } from "./puzzles.js";

export const ROUNDS_PER_RUN = 12;
export const SECONDS_PER_ROUND = 25;
export const MAX_STRIKES = 3;
export const HINT_COST = 25;
export const WRONG_TIME_PENALTY = 3;
export const BOLTS_PER_REPAIR = 3;
export const FAST_SOLVE_SECONDS_LEFT = 17;
export const LOCK_TIME_COST = 5;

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

// The full partial-fit set for one meaning: the puzzle's own list plus the merged
// extra synonyms, so an honest one-meaning guess is recognised, not punished.
export function fitSet(puzzle, side) {
  const base = side === 1 ? puzzle.fits1 : puzzle.fits2;
  const extra = EXTRA_FITS[puzzle.word];
  const more = extra ? (side === 1 ? extra.fits1 : extra.fits2) : [];
  return new Set([...base, ...more]);
}

// Deals the letter rack for a round: every letter of the answer plus four decoys
// borrowed from the plausible one-meaning guesses, shuffled. The player builds the
// word by tapping rack tiles (typing works too and consumes the same tiles).
export function buildRack(puzzle, random) {
  const letters = puzzle.word.split("");
  const pool = [];
  for (const w of [...fitSet(puzzle, 1), ...fitSet(puzzle, 2)]) {
    for (const ch of w) if (!pool.includes(ch)) pool.push(ch);
  }
  const decoys = shuffled(pool.filter((ch) => !letters.includes(ch)), random).slice(0, 4);
  const fallback = shuffled("ETAOINSHRDLU".split("").filter((ch) => !letters.includes(ch) && !decoys.includes(ch)), random);
  while (decoys.length < 4 && fallback.length) decoys.push(fallback.pop());
  return shuffled([...letters, ...decoys], random);
}

export function newGame(seed) {
  const run = buildRun(seed);
  const game = {
    seed,
    run,
    roundIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    strikes: 0,
    bolts: 0,
    secondsLeft: SECONDS_PER_ROUND,
    revealed: new Set(),
    feedback: null,
    locked: null, // { side, word } — a meaning locked with an example fit word
    lastGuess: null,
    history: [],
    partialsThisRound: 0,
    phase: "playing",
    won: false,
    random: makeRandom(seed * 7919 + 13),
    rack: [],
  };
  game.rack = buildRack(run[0], game.random);
  return game;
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

// Per-letter verdicts, two passes: 'place' (right letter, right spot),
// 'in' (letter is in the word, wrong spot), 'out' (not in the word at all).
export function letterVerdicts(word, guess) {
  const counts = {};
  for (const ch of word) counts[ch] = (counts[ch] || 0) + 1;
  const out = guess.split("").map((ch, i) => ({ ch, state: "out", i }));
  for (let i = 0; i < guess.length && i < word.length; i++) {
    if (guess[i] === word[i]) { out[i].state = "place"; counts[guess[i]] -= 1; }
  }
  for (let i = 0; i < guess.length; i++) {
    if (out[i].state === "place") continue;
    if (counts[guess[i]] > 0) { out[i].state = "in"; counts[guess[i]] -= 1; }
  }
  return out;
}

// Edit distance: 1 means "one letter off the true word".
export function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

// Judges one guess: 'both' (solved), 'one' with side 1|2, or 'none' — always with
// the per-letter verdicts and a one-letter-off flag, so every guess teaches something.
export function judgeGuess(puzzle, rawGuess) {
  const guess = normalise(rawGuess);
  if (!guess) return { kind: "empty" };
  const letters = letterVerdicts(puzzle.word, guess);
  const close = editDistance(guess, puzzle.word) === 1;
  if (guess === puzzle.word) return { kind: "both", guess, letters, close: false };
  const fits1 = fitSet(puzzle, 1).has(guess);
  const fits2 = fitSet(puzzle, 2).has(guess);
  if (fits1 && fits2) return { kind: "both", guess, letters, close };
  if (fits1) return { kind: "one", side: 1, guess, letters, close };
  if (fits2) return { kind: "one", side: 2, guess, letters, close };
  return { kind: "none", guess, letters, close };
}

// Applies a guess. Solved rounds score 100 + 2 per second left, times the streak
// multiplier, breakdown kept for display. A fast hint-free solve earns a gold bolt;
// three bolts repair a strike. A partial fit costs nothing — it is information.
export function applyGuess(game, rawGuess) {
  const puzzle = currentPuzzle(game);
  const verdict = judgeGuess(puzzle, rawGuess);
  if (verdict.kind === "empty") return verdict;
  game.lastGuess = { guess: verdict.guess, letters: verdict.letters };
  if (verdict.kind === "both") {
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    const base = 100;
    const timeBonus = 2 * Math.ceil(game.secondsLeft);
    const mult = streakMultiplier(game.streak);
    const points = Math.round((base + timeBonus) * mult);
    game.score += points;
    const bolt = game.secondsLeft >= FAST_SOLVE_SECONDS_LEFT && game.revealed.size === 0;
    let repaired = false;
    if (bolt) {
      game.bolts += 1;
      if (game.bolts >= BOLTS_PER_REPAIR && game.strikes > 0) {
        game.bolts -= BOLTS_PER_REPAIR;
        game.strikes -= 1;
        repaired = true;
      }
    }
    game.history.push({ puzzle, solved: true, points, bolt, secondsUsed: SECONDS_PER_ROUND - Math.ceil(game.secondsLeft), partials: game.partialsThisRound });
    game.feedback = { kind: "both", word: puzzle.word, guess: verdict.guess, letters: verdict.letters, points, breakdown: { base, timeBonus, mult }, bolt, repaired };
    game.phase = "reveal";
    return verdict;
  }
  if (verdict.kind === "one") {
    game.partialsThisRound += 1;
    game.feedback = { kind: "one", side: verdict.side, guess: verdict.guess, letters: verdict.letters, close: verdict.close };
    return verdict;
  }
  game.secondsLeft = Math.max(0, game.secondsLeft - WRONG_TIME_PENALTY);
  game.feedback = { kind: "none", guess: verdict.guess, letters: verdict.letters, close: verdict.close };
  return verdict;
}

// A meaning lock spends seconds to pin a concrete example word onto one card:
// a real word that fits ONLY that meaning, shown in its sentence. It turns an
// abstract definition into an anchor the player can reason from. Once per round.
export function applyLock(game, side) {
  if (game.locked || game.phase !== "playing") return null;
  const puzzle = currentPuzzle(game);
  const fits = side === 1 ? puzzle.fits1 : puzzle.fits2;
  const word = fits.find((w) => w !== puzzle.word) || fits[0];
  game.secondsLeft = Math.max(0, game.secondsLeft - LOCK_TIME_COST);
  game.locked = { side, word };
  return game.locked;
}

// The next plank preview: letter count and tier of the round after this one.
export function nextPreview(game) {
  const next = game.run[game.roundIndex + 1];
  if (!next) return null;
  return { letters: next.word.length, tier: next.tier };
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
  game.history.push({ puzzle, solved: false, points: 0, bolt: false, secondsUsed: SECONDS_PER_ROUND, partials: game.partialsThisRound });
  game.feedback = { kind, word: puzzle.word };
  game.phase = "reveal";
}

export function applySkip(game) {
  endRoundMissed(game, "skip");
}

export function applyTimeout(game) {
  endRoundMissed(game, "timeout");
}

// Moves past the reveal: next round (fresh rack dealt), or game over.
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
  game.locked = null;
  game.feedback = null;
  game.lastGuess = null;
  game.partialsThisRound = 0;
  game.rack = buildRack(currentPuzzle(game), game.random);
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

// Bridge report for the end screen: fastest solve, partial-fit clues used, gold bolts.
export function bridgeReport(game) {
  const solved = game.history.filter((h) => h.solved);
  const fastest = solved.length ? Math.min(...solved.map((h) => h.secondsUsed)) : null;
  const partials = game.history.reduce((n, h) => n + (h.partials || 0), 0);
  const bolts = game.history.filter((h) => h.bolt).length;
  return { fastest, partials, bolts };
}
