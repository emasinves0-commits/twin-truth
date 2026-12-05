// main.js — the game loop and the player's hands. This file owns the
// state, listens for taps and keys, runs the clock, and decides what a
// lock, a skip or a strike means. Rendering, rules, scoring and sound
// all live in their own modules; main.js just conducts them.

import { validateChain } from './thief.js';
import { createRun, scoreLock, gradeRun, applyHintCost, hintEliminations, HINT_COST, TOTAL_ROUNDS, ROUND_SECONDS, MAX_STRIKES, MAX_SKIPS } from './rounds.js';
import { renderAll, renderTimer, showPanel, animateSteal, flashAlarm, renderEnd, currentWord, currentRound } from './render.js';
import { playTile, playUntile, playLock, playSteal, playAlarm, playSkip, playTick, playGrade } from './audio.js';
import { shotFromUrl, prepareShot } from './shots.js';

const state = {
  screen: 'howto',
  seed: 1,
  run: [],
  roundIndex: 0,
  score: 0,
  strikes: 0,
  skipsLeft: MAX_SKIPS,
  streak: 0,
  sack: [],
  history: [],
  wordTiles: [],
  secondsLeft: ROUND_SECONDS,
  locked: false,
  frozen: false,
  hintUsed: false,
  message: '',
  lastTickSecond: ROUND_SECONDS,
};

function render() {
  renderAll(state, pickTile);
}

function newRun(seed) {
  state.seed = seed;
  state.run = createRun(seed);
  state.roundIndex = 0;
  state.score = 0;
  state.strikes = 0;
  state.skipsLeft = MAX_SKIPS;
  state.streak = 0;
  state.sack = [];
  state.history = [];
  state.wordTiles = [];
  state.secondsLeft = ROUND_SECONDS;
  state.locked = false;
  state.message = 'The thief has announced his theft — and both clues are posted. Build a word he cannot ruin.';
  state.lastTickSecond = ROUND_SECONDS;
}

function startRound() {
  state.wordTiles = [];
  state.secondsLeft = ROUND_SECONDS;
  state.locked = false;
  state.hintUsed = false;
  state.lastTickSecond = ROUND_SECONDS;
  const round = currentRound(state);
  state.message =
    round.tier >= 3
      ? 'A chain vault — the thief steals twice. Your word must fit its clue, and the last survivor must fit its own.'
      : 'Build a word that fits the first clue — and whose survivor fits the second.';
  render();
}

function advance() {
  state.roundIndex++;
  if (state.roundIndex >= TOTAL_ROUNDS || state.strikes >= MAX_STRIKES) {
    endRun();
    return;
  }
  startRound();
}

function endRun() {
  state.screen = 'end';
  state.locked = true;
  const cleared = state.history.filter((entry) => entry.kind === 'locked').length;
  renderEnd(state, gradeRun(state.score, state.strikes, cleared));
  showPanel('end');
  playGrade();
}

// ---- building a word -------------------------------------------------------

function pickTile(rackId) {
  if (state.screen !== 'play' || state.locked) return;
  const tile = currentRound(state).rack.find((t) => t.id === rackId);
  if (!tile || tile.used || tile.eliminated || state.wordTiles.length >= 9) return;
  tile.used = true;
  state.wordTiles.push({ rackId, letter: tile.letter });
  playTile();
  render();
}

function typeLetter(letter) {
  const tile = currentRound(state).rack.find((t) => !t.used && !t.eliminated && t.letter === letter);
  if (tile) pickTile(tile.id);
}

function removeWordTile(index) {
  if (state.screen !== 'play' || state.locked) return;
  const [removed] = state.wordTiles.splice(index, 1);
  if (!removed) return;
  const tile = currentRound(state).rack.find((t) => t.id === removed.rackId);
  if (tile) tile.used = false;
  playUntile();
  render();
}

function clearWord() {
  if (state.screen !== 'play' || state.locked) return;
  for (const tile of currentRound(state).rack) tile.used = false;
  state.wordTiles = [];
  playUntile();
  render();
}

// ---- the three decisions ---------------------------------------------------

async function lockWord() {
  if (state.screen !== 'play' || state.locked) return;
  const word = currentWord(state);
  if (word.length < 3) {
    state.message = 'Build a word of at least three letters first.';
    render();
    return;
  }
  const round = currentRound(state);
  const verdict = validateChain(word, round.entry.plan, round.entry.answers, round.entry.wordAnswers);
  state.locked = true;
  render();

  if (verdict.ok) {
    state.streak++;
    const scored = scoreLock(word, verdict.survivors, state.secondsLeft, state.streak);
    state.score += scored.total;
    state.history.push({ kind: 'locked', word, survivors: verdict.survivors, points: scored.total, clue: round.entry.clue, wordClue: round.entry.wordClue });
    playSteal();
    await animateSteal(state);
    state.sack.push(...verdict.stolen);
    playLock();
    state.message = `${word} survives as ${verdict.survivors.join(' → ')} — both clues fit. +${scored.total} points.`;
    render();
    setTimeout(advance, 650);
  } else {
    state.strikes++;
    state.streak = 0;
    state.history.push({ kind: 'strike', word, survivors: verdict.survivors, points: 0 });
    playAlarm();
    flashAlarm();
    state.message = !verdict.wordOk
      ? `Alarm! ${word} is not a real word. Strike ${state.strikes} of ${MAX_STRIKES}.`
      : !verdict.wordClueOk
        ? `Alarm! ${word} is a real word — but your word must mean “${round.entry.wordClue}”. Strike ${state.strikes} of ${MAX_STRIKES}.`
        : !verdict.stagesOk
          ? `Alarm! ${verdict.survivors.join(' → ') || 'Nothing'} is not a real word. Strike ${state.strikes} of ${MAX_STRIKES}.`
          : `Alarm! ${verdict.finalSurvivor} is a real word — but it does not mean “${round.entry.clue}”. Strike ${state.strikes} of ${MAX_STRIKES}.`;
    render();
    setTimeout(advance, 1100);
  }
}

// One hint per vault: −30 off the banked score (never below zero)
// eliminates two rack dials the bank's solution does not need. The
// eliminated dials darken with a ✗ and leave play; the solution's
// letters are never among them.
function useHint() {
  if (state.screen !== 'play' || state.locked || state.hintUsed) return;
  const round = currentRound(state);
  const ids = hintEliminations(round.entry, round.rack, state.wordTiles);
  if (ids.length === 0) return;
  for (const tile of round.rack) {
    if (ids.includes(tile.id)) tile.eliminated = true;
  }
  state.hintUsed = true;
  state.score = applyHintCost(state.score);
  playSkip();
  const letters = ids.map((id) => round.rack.find((t) => t.id === id).letter).join(' and ');
  state.message = `Hint −${HINT_COST}: the ${letters} dials are decoys — eliminated.`;
  render();
}

function skipRound() {
  if (state.screen !== 'play' || state.locked || state.skipsLeft <= 0) return;
  state.skipsLeft--;
  state.streak = 0;
  state.history.push({ kind: 'skipped', word: currentWord(state), survivors: [], points: 0 });
  playSkip();
  state.message = 'Skipped. The thief shrugs and waits at the next vault.';
  render();
  state.locked = true;
  setTimeout(advance, 550);
}

function timeOut() {
  if (state.locked) return;
  state.locked = true;
  state.strikes++;
  state.streak = 0;
  state.history.push({ kind: 'timeout', word: currentWord(state), survivors: [], points: 0 });
  playAlarm();
  flashAlarm();
  state.message = `Out of time! Strike ${state.strikes} of ${MAX_STRIKES}.`;
  render();
  setTimeout(advance, 1100);
}

// ---- clock -----------------------------------------------------------------

setInterval(() => {
  if (state.screen !== 'play' || state.locked || state.frozen) return;
  state.secondsLeft = Math.max(0, state.secondsLeft - 0.1);
  const whole = Math.ceil(state.secondsLeft);
  if (whole !== state.lastTickSecond) {
    state.lastTickSecond = whole;
    if (whole <= 5 && whole > 0) playTick();
  }
  renderTimer(state);
  if (state.secondsLeft <= 0) timeOut();
}, 100);

// ---- input wiring ----------------------------------------------------------

document.getElementById('btn-lock').addEventListener('click', lockWord);
document.getElementById('btn-hint').addEventListener('click', useHint);
document.getElementById('btn-skip').addEventListener('click', skipRound);
document.getElementById('btn-clear').addEventListener('click', clearWord);
document.getElementById('btn-play').addEventListener('click', () => {
  state.screen = 'play';
  showPanel('play');
  startRound();
});
document.getElementById('btn-again').addEventListener('click', () => {
  newRun(Math.floor(Math.random() * 100000) + 1);
  state.screen = 'play';
  showPanel('play');
  startRound();
});
document.getElementById('word-tiles').addEventListener('click', (event) => {
  const tile = event.target.closest('[data-index]');
  if (tile) removeWordTile(Number(tile.dataset.index));
});

document.addEventListener('keydown', (event) => {
  if (state.screen !== 'play') return;
  if (event.key === 'Enter') {
    event.preventDefault();
    lockWord();
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    removeWordTile(state.wordTiles.length - 1);
  } else if (event.key === 'Escape') {
    clearWord();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    const letter = event.key.toUpperCase();
    // S means skip and H means hint — unless a dial with that letter
    // is waiting to be played, in which case the player almost
    // certainly wants the letter (HEART must stay typeable). The SKIP
    // and HINT buttons always do their jobs.
    const waiting = (l) => currentRound(state).rack.some((t) => !t.used && !t.eliminated && t.letter === l);
    if (letter === 'S' && !waiting('S')) skipRound();
    else if (letter === 'H' && !waiting('H')) useHint();
    else typeLetter(letter);
  }
});

// ---- shot controls (used only by shots.js) ---------------------------------

const shotControls = {
  freeze() {
    state.frozen = true;
  },
  newRun(seed) {
    newRun(seed);
  },
  forceRound(roundNumber, entry, rack) {
    state.roundIndex = roundNumber - 1;
    state.run[state.roundIndex] = { round: roundNumber, tier: entry.plan.length === 2 && entry.plan[0].length === 1 ? 3 : 2, entry, rack };
    state.wordTiles = [];
  },
  setWord(word) {
    state.wordTiles = [];
    for (const tile of currentRound(state).rack) tile.used = false;
    for (const letter of word) {
      const tile = currentRound(state).rack.find((t) => !t.used && t.letter === letter);
      if (!tile) break;
      tile.used = true;
      state.wordTiles.push({ rackId: tile.id, letter });
    }
  },
  setVitals(vitals) {
    Object.assign(state, vitals);
  },
  setHistory(history) {
    state.history = history;
  },
  setMessage(message) {
    state.message = message;
  },
  useHint() {
    state.screen = 'play';
    useHint();
  },
  showHowto() {
    state.screen = 'howto';
    render();
    showPanel('howto');
  },
  showPlay() {
    state.screen = 'play';
    showPanel('play');
    render();
  },
  showEnd() {
    endRun();
  },
};

// ---- boot ------------------------------------------------------------------

const shot = shotFromUrl();
if (shot) {
  prepareShot(shotControls, shot);
} else {
  const params = new URLSearchParams(window.location.search);
  const seedParam = Number.parseInt(params.get('seed') || '', 10);
  newRun(Number.isFinite(seedParam) ? seedParam : Math.floor(Math.random() * 100000) + 1);
  state.screen = 'howto';
  render();
  showPanel('howto');
}
