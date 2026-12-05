// tests.mjs — WORDTHIEF's local proof. Run: node tests.mjs
//
// Verifies the whole bank against the wordlist and the clue rules:
// every bank word is real, its steal plan leaves exactly the listed
// survivors, the final survivor is an accepted answer for the clue,
// every accepted answer is itself a real word, and no clue gives its
// answer away. Then the negative cases: a real survivor that misses
// the clue must be refused by validateChain, and the scoring math
// must match the numbers printed on the tiles.

import { BANK } from './game/src/bank.js';
import { isWord, WORD_COUNT } from './game/src/wordlist.js';
import { applyStealPlan, validateChain } from './game/src/thief.js';
import { LETTER_VALUES, wordPoints, scoreLock, createRun } from './game/src/rounds.js';

let failures = 0;
function check(label, condition) {
  if (!condition) {
    failures++;
    console.error(`FAIL: ${label}`);
  }
}

// ---- the bank --------------------------------------------------------------

let entries = 0;
for (const [tier, list] of Object.entries(BANK)) {
  check(`tier ${tier} holds at least 8 entries`, list.length >= 8);
  for (const entry of list) {
    entries++;
    const tag = `tier ${tier} ${entry.word} ${JSON.stringify(entry.plan)}`;
    check(`${tag}: word is real`, isWord(entry.word));
    const stages = applyStealPlan(entry.word, entry.plan);
    check(
      `${tag}: plan leaves the listed survivors`,
      JSON.stringify(stages.map((s) => s.survivor)) === JSON.stringify(entry.survivors),
    );
    for (const survivor of entry.survivors) {
      check(`${tag}: survivor ${survivor} is real`, isWord(survivor));
    }
    const finalSurvivor = entry.survivors[entry.survivors.length - 1];
    check(`${tag}: final survivor ${finalSurvivor} fits the clue`, entry.answers.includes(finalSurvivor));
    check(`${tag}: clue present`, typeof entry.clue === 'string' && entry.clue.length > 0);
    check(`${tag}: 1-3 accepted answers`, entry.answers.length >= 1 && entry.answers.length <= 3);
    for (const answer of entry.answers) {
      check(`${tag}: answer ${answer} is a real word`, isWord(answer));
      check(
        `${tag}: clue does not name ${answer}`,
        !new RegExp(`\\b${answer}\\b`, 'i').test(entry.clue),
      );
    }
    const verdict = validateChain(entry.word, entry.plan, entry.answers);
    check(`${tag}: bank solution locks clean`, verdict.ok && verdict.wordOk && verdict.stagesOk && verdict.clueOk);
  }
}

// ---- the negative cases ----------------------------------------------------

// A real survivor that misses the clue is refused: LANE is a real word,
// but it does not mean "a small pie".
const wrongClue = validateChain('PLANE', [[1]], ['TART']);
check('real survivor, wrong clue: word ok', wrongClue.wordOk === true);
check('real survivor, wrong clue: survivor ok', wrongClue.stagesOk === true);
check('real survivor, wrong clue: clue refused', wrongClue.clueOk === false);
check('real survivor, wrong clue: lock refused', wrongClue.ok === false);

// The same word locks when the clue is the one it fits.
const rightClue = validateChain('PLANE', [[1]], ['LANE', 'PATH']);
check('real survivor, right clue: lock accepted', rightClue.ok === true);

// A chain judges the LAST survivor: START -> TART -> ART fits
// "paintings and sculpture", not "a small pie" (that was TART's clue).
const chainRight = validateChain('START', [[1], [1]], ['ART']);
check('chain: final survivor fits its clue', chainRight.ok === true && chainRight.finalSurvivor === 'ART');
const chainWrong = validateChain('START', [[1], [1]], ['TART']);
check('chain: intermediate survivor does not satisfy the clue', chainWrong.ok === false && chainWrong.clueOk === false);

// Non-words still fail before the clue is even consulted.
check('non-word played word refused', validateChain('ZZZZZ', [[1]], ['TART']).ok === false);
check('non-word survivor refused', validateChain('START', [[2]], ['TART']).ok === false);

// ---- scoring ---------------------------------------------------------------

check('letter values: Q=10 J=8 K=5 W=4 A=1', LETTER_VALUES.Q === 10 && LETTER_VALUES.J === 8 && LETTER_VALUES.K === 5 && LETTER_VALUES.W === 4 && LETTER_VALUES.A === 1);
check('wordPoints START = 5', wordPoints('START') === 5);
check('wordPoints TART = 4', wordPoints('TART') === 4);
const scored = scoreLock('START', ['TART'], 18, 3);
check('scoreLock letters 9 + speed 36 x2 = 90', scored.letterPoints === 9 && scored.speedBonus === 36 && scored.multiplier === 2 && scored.total === 90);
const plain = scoreLock('START', ['TART'], 24, 1);
check('scoreLock letters 9 + speed 48 = 57 (howto example)', plain.total === 57 && plain.multiplier === 1);

// ---- runs ------------------------------------------------------------------

const runA = createRun(42);
const runB = createRun(42);
check('same seed deals the same run', JSON.stringify(runA) === JSON.stringify(runB));
check('run has 10 rounds', runA.length === 10);
for (const round of runA) {
  const rackLetters = round.rack.map((t) => t.letter);
  const needed = [...round.entry.word];
  const buildable = needed.every((letter) => {
    const index = rackLetters.indexOf(letter);
    if (index === -1) return false;
    rackLetters.splice(index, 1);
    return true;
  });
  check(`round ${round.round}: rack can build ${round.entry.word}`, buildable);
}

console.log(`wordlist: ${WORD_COUNT} words; bank: ${entries} entries`);
if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('all checks passed');
