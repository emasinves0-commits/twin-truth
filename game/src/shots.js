// shots.js — deterministic screenshot staging. With ?shot=title|play|feedback|end
// (and an optional ?seed=) the game boots straight into a staged, photogenic state
// so screenshots are real renders of the game's own code: a mid-round puzzle with a
// partial-fit card lit, the letter trail showing, the rack mid-build and three
// bridge planks already laid; a solved reveal; and a finished run.

import { newGame, applyGuess, applyHint, applyLock, advance, currentPuzzle } from "./engine.js";

// Stages a run part-way through: two solves (one earning a gold bolt), one broken
// plank, then a fourth round mid-build after a partial-fit guess.
export function stagePlay(seed, mode) {
  const game = newGame(seed);
  game.secondsLeft = 21;
  applyGuess(game, currentPuzzle(game).word);
  advance(game);
  applyHint(game);
  game.secondsLeft = 12;
  applyGuess(game, currentPuzzle(game).word);
  advance(game);
  game.history.push({ puzzle: currentPuzzle(game), solved: false, points: 0, bolt: false, secondsUsed: 25, partials: 1 });
  game.strikes += 1;
  game.streak = 0;
  advance(game);
  game.score = 486;
  game.streak = 2;
  game.bestStreak = 2;
  game.bolts = 1;
  game.secondsLeft = 14;
  if (mode === "feedback") {
    // A guess that fits Meaning 1 only: the card lights, its sentence fills with
    // the guess, the letter trail grades it, Meaning 2 is locked with an example
    // word, and the player is rebuilding from the rack.
    const puzzle = currentPuzzle(game);
    applyGuess(game, puzzle.fits1[0]);
    applyLock(game, 2);
    game.secondsLeft = 14;
    return { game, typed: puzzle.word.slice(0, 2) };
  }
  if (mode === "solved") {
    const puzzle = currentPuzzle(game);
    applyGuess(game, puzzle.word);
    return { game, typed: puzzle.word };
  }
  return { game, typed: currentPuzzle(game).word.slice(0, 2) };
}

// Stages a finished run: ten solved (some with gold bolts and partial clues),
// two broken planks, grade and bridge report on the end screen.
export function stageEnd(seed) {
  const game = newGame(seed);
  for (let i = 0; i < game.run.length; i++) {
    const puzzle = currentPuzzle(game);
    if (i === 5 || i === 9) {
      game.history.push({ puzzle, solved: false, points: 0, bolt: false, secondsUsed: 25, partials: 2 });
      game.strikes += 1;
      game.streak = 0;
    } else {
      if (i % 3 === 0) applyGuess(game, puzzle.fits1[0]);
      game.secondsLeft = 9 + (i % 7) + (i % 4 === 0 ? 9 : 0);
      applyGuess(game, puzzle.word);
    }
    advance(game);
  }
  game.phase = "over";
  game.won = game.strikes < 3;
  return game;
}
