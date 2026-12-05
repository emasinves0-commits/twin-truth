// thief.js — the steal rules. Everything WORDTHIEF believes about theft
// lives here, pure and testable: given a word and the announced positions,
// what does the thief take, and what survives?

import { isWord } from './wordlist.js';

// Positions are 1-based, the way the banner announces them ("STEALS:
// letter 1"). A steal stage is a list of positions into the word as it
// stands at that stage: in a chain, stage 2 positions index into the
// stage-1 survivor, never back into the original word.

// Remove the letters at the given 1-based positions from a word.
// Returns the survivor plus the stolen letters in reading order.
// Positions outside the word steal nothing (a short word cannot lose a
// letter it does not have), which keeps previews honest while a player
// is still building toward the announced length.
export function applySteal(word, positions) {
  const letters = [...word.toUpperCase()];
  const wanted = new Set(positions);
  const survivor = [];
  const stolen = [];
  letters.forEach((letter, index) => {
    if (wanted.has(index + 1)) stolen.push(letter);
    else survivor.push(letter);
  });
  return { survivor: survivor.join(''), stolen };
}

// Run a whole steal plan (one stage, or two for chains) over a word.
// Returns every stage's survivor so the preview can show the full chain:
// word -> survivor -> survivor, each judged on its own.
export function applyStealPlan(word, plan) {
  const stages = [];
  let current = word.toUpperCase();
  for (const positions of plan) {
    const { survivor, stolen } = applySteal(current, positions);
    stages.push({ before: current, positions: [...positions], stolen, survivor });
    current = survivor;
  }
  return stages;
}

// The verdict the LOCK button lives by. Four conditions, all required:
// the played word is real, the played word fits the round's word clue
// (it must be one of the bank's wordAnswers), every survivor in the
// chain is real, and the FINAL survivor fits the survivor clue — it
// must be one of the accepted answers the bank lists for that clue. A
// stage that steals nothing (word too short to reach the announced
// position) is a failure, not a free pass — the thief always leaves
// with his letters. Callers that only need the word checks may omit
// either answer list; that clue check then passes vacuously, but the
// game itself always passes both of the round's lists.
export function validateChain(word, plan, answers, wordAnswers) {
  const played = (word || '').toUpperCase();
  const stages = applyStealPlan(played, plan);
  const wordOk = played.length >= 3 && isWord(played);
  const wordClueOk = !wordAnswers || wordAnswers.length === 0 || wordAnswers.includes(played);
  const stagesOk = stages.every(
    (stage) => stage.stolen.length === stage.positions.length && stage.survivor.length >= 3 && isWord(stage.survivor),
  );
  const survivors = stages.map((stage) => stage.survivor);
  const finalSurvivor = survivors.length ? survivors[survivors.length - 1] : '';
  const clueOk = !answers || answers.length === 0 || answers.includes(finalSurvivor);
  return {
    ok: wordOk && wordClueOk && stagesOk && clueOk,
    wordOk,
    wordClueOk,
    stagesOk,
    clueOk,
    finalSurvivor,
    stages,
    survivors,
    stolen: stages.flatMap((stage) => stage.stolen),
  };
}

// Human banner text for a steal plan: "STEALS LETTER 1", "STEALS LETTERS
// 1 + 5", and for chains both stages, "STEALS LETTER 1, THEN LETTER 2".
export function describeStealPlan(plan) {
  const stageText = (positions) =>
    positions.length === 1 ? `LETTER ${positions[0]}` : `LETTERS ${positions.join(' + ')}`;
  if (plan.length === 1) return `STEALS ${stageText(plan[0])}`;
  return `STEALS ${stageText(plan[0])}, THEN ${stageText(plan[1])}`;
}
