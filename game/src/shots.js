// shots.js — deterministic poses for screenshots. With ?shot=cover (or
// howto, chain, end) and a seed, the game opens frozen in one exact
// state so the store screenshots always show the same vault, the same
// rack and the same mid-game tension. The timer is frozen in shot mode:
// a screenshot must never race a countdown.

import { BANK } from './bank.js';
import { buildRack, makeRng } from './rounds.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(params.get('seed') || '7', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 7 };
}

function findEntry(tier, word, planKey) {
  return BANK[tier].find((entry) => entry.word === word && JSON.stringify(entry.plan) === planKey);
}

// controls is main.js's small remote control over the state: newRun,
// forceRound, setWord, setVitals, setHistory, showHowto, showEnd.
export function prepareShot(controls, { shot, seed }) {
  controls.freeze();

  if (shot === 'howto') {
    controls.newRun(seed);
    controls.showHowto();
    return;
  }

  if (shot === 'cover') {
    // Mid-run, tier 1: START built, letter 1 doomed, TART survives and
    // fits the clue "a small pie" — all three checklist lines green.
    controls.newRun(seed);
    const entry = findEntry(1, 'START', '[[1]]');
    controls.forceRound(3, entry, buildRack(entry, makeRng(seed + 50)));
    controls.setHistory([
      { kind: 'locked', word: 'PLANE', survivors: ['LANE'], points: 51, clue: 'a narrow road' },
      { kind: 'locked', word: 'HEART', survivors: ['HEAR'], points: 77, clue: 'to listen' },
    ]);
    controls.setVitals({ score: 128, strikes: 0, skipsLeft: 2, streak: 2, secondsLeft: 18, sack: ['P', 'T'] });
    controls.setWord('START');
    controls.setMessage('Letter 1 is marked. TART survives — and it fits the clue. Lock it in?');
    controls.showPlay();
    return;
  }

  if (shot === 'chain') {
    // Round 7, a chain: START -> TART -> ART, every stage a real word
    // and the last one fits the clue "paintings and sculpture".
    controls.newRun(seed);
    const entry = findEntry(3, 'START', '[[1],[1]]');
    controls.forceRound(7, entry, buildRack(entry, makeRng(seed + 70)));
    controls.setVitals({ score: 402, strikes: 0, skipsLeft: 1, streak: 3, secondsLeft: 22, sack: ['P', 'T', 'S', 'H', 'O'] });
    controls.setWord('START');
    controls.setMessage('A chain vault: the thief steals, then steals again. The last survivor must fit the clue.');
    controls.showPlay();
    return;
  }

  if (shot === 'end') {
    controls.newRun(seed);
    const history = [
      { kind: 'locked', word: 'PLANE', survivors: ['LANE'], points: 51, clue: 'a narrow road' },
      { kind: 'locked', word: 'HEART', survivors: ['HEAR'], points: 77, clue: 'to listen' },
      { kind: 'locked', word: 'STONE', survivors: ['TONE'], points: 98, clue: 'a musical sound' },
      { kind: 'locked', word: 'START', survivors: ['TAR'], points: 104, clue: 'black sticky road stuff' },
      { kind: 'locked', word: 'COAST', survivors: ['CAT'], points: 96, clue: 'a pet that meows' },
      { kind: 'strike', word: 'GLASS', survivors: [], points: 0 },
      { kind: 'locked', word: 'START', survivors: ['TART', 'ART'], points: 54, clue: 'paintings and sculpture' },
      { kind: 'locked', word: 'PLANET', survivors: ['PLANE', 'LANE'], points: 86, clue: 'a narrow road' },
      { kind: 'locked', word: 'STARTS', survivors: ['TART', 'ART'], points: 106, clue: 'paintings and sculpture' },
      { kind: 'locked', word: 'BRAINS', survivors: ['RAIN', 'RAN'], points: 118, clue: 'moved fast on foot' },
    ];
    const score = history.reduce((sum, entry) => sum + entry.points, 0);
    controls.setHistory(history);
    controls.setVitals({
      score,
      strikes: 1,
      skipsLeft: 1,
      streak: 4,
      secondsLeft: 0,
      sack: ['P', 'T', 'S', 'S', 'T', 'O', 'S', 'S', 'S', 'T', 'S', 'B', 'S'],
    });
    controls.showEnd();
  }
}
