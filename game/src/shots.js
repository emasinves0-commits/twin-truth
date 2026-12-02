// shots.js — deterministic screenshot staging. With ?shot=title|play|feedback|end
// (and an optional ?seed=) the game boots straight into a staged, photogenic state
// so screenshots are real renders of the game's own code: a mid-round puzzle with a
// partial-fit clue lit, a solved reveal, and a finished run with its review table.

import { newGame, applyGuess, applyHint, advance, currentPuzzle } from "./engine.js";

// Stages a run part-way through: solves the first rounds, misses one, then leaves
// the player mid-round with a partial-fit guess lit on one card.
export function stagePlay(seed, mode) {
  const game = newGame(seed);
  // Round 1: solve cleanly. Round 2: solve with a hint. Round 3: skip (a strike).
  applyGuess(game, currentPuzzle(game).word);
  advance(game);
  applyHint(game);
  applyGuess(game, currentPuzzle(game).word);
  advance(game);
  game.history.push({ puzzle: currentPuzzle(game), solved: false, points: 0 });
  game.strikes += 1;
  game.streak = 0;
  advance(game);
  game.score = 486;
  game.streak = 2;
  game.bestStreak = 2;
  game.secondsLeft = 14;
  if (mode === "feedback") {
    // A guess that fits Meaning 1 only: the card lights, the banner explains.
    const puzzle = currentPuzzle(game);
    applyGuess(game, puzzle.fits1[0]);
    return { game, typed: puzzle.fits1[0] };
  }
  if (mode === "solved") {
    const puzzle = currentPuzzle(game);
    applyGuess(game, puzzle.word);
    return { game, typed: puzzle.word };
  }
  return { game, typed: currentPuzzle(game).word.slice(0, 2) };
}

// Stages a finished run: ten solved, two missed, grade on the end screen.
export function stageEnd(seed) {
  const game = newGame(seed);
  for (let i = 0; i < game.run.length; i++) {
    const puzzle = currentPuzzle(game);
    if (i === 5 || i === 9) {
      game.history.push({ puzzle, solved: false, points: 0 });
      game.strikes += 1;
      game.streak = 0;
    } else {
      game.secondsLeft = 9 + (i % 7);
      applyGuess(game, puzzle.word);
    }
    advance(game);
  }
  game.phase = "over";
  game.won = game.strikes < 3;
  return game;
}
