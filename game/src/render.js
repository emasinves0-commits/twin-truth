// render.js — drawing the vault. Every function here takes the game state
// and paints one slice of the DOM; none of them decide anything about the
// game itself. Keeping rendering dumb means main.js owns every rule and
// this file can be re-skinned without touching gameplay.

import { describeStealPlan, validateChain } from './thief.js';
import { isWord } from './wordlist.js';
import { letterValue, scoreLock, streakMultiplier, nextVaultLabel, TOTAL_ROUNDS, ROUND_SECONDS } from './rounds.js';

const $ = (id) => document.getElementById(id);

// A dial is a round brass vault disc: a bright engraved letter in the
// centre and its point value printed small beneath the letter — the
// number the score is built from, visible everywhere a letter is played.
function fillDial(dial, letter) {
  const face = document.createElement('span');
  face.className = 'dial-letter';
  face.textContent = letter;
  const value = document.createElement('span');
  value.className = 'dial-value';
  value.textContent = String(letterValue(letter));
  dial.append(face, value);
}

function makeDial(letter, { small = false, stolen = false, title = '' } = {}) {
  const dial = document.createElement('span');
  dial.className = 'dial' + (small ? ' small' : '') + (stolen ? ' stolen' : '');
  fillDial(dial, letter);
  if (title) dial.title = title;
  return dial;
}

// The survivor plate: one horizontal vault plate with the survivor's
// letters engraved in a row, a screw at each end, and a red wax seal
// at the right end — ✓ when the seal's test passes, ✗ when it does
// not. Letters the next theft will take carry a wax X on the plate.
function makeVaultPlate(survivor, { small = false, doomed = new Set(), sealOk = false } = {}) {
  const plate = document.createElement('span');
  plate.className = 'vault-plate' + (small ? ' small' : '');

  const screwLeft = document.createElement('span');
  screwLeft.className = 'plate-screw';
  plate.append(screwLeft);

  if (survivor.length === 0) {
    const none = document.createElement('span');
    none.className = 'plate-none';
    none.textContent = '(nothing left)';
    plate.append(none);
  } else {
    const letters = document.createElement('span');
    letters.className = 'plate-letters';
    [...survivor].forEach((letter, index) => {
      const el = document.createElement('span');
      el.className = 'plate-letter' + (doomed.has(index + 1) ? ' doomed' : '');
      el.textContent = letter;
      if (doomed.has(index + 1)) el.title = 'The thief will steal this letter next';
      letters.append(el);
    });
    plate.append(letters);
  }

  const screwRight = document.createElement('span');
  screwRight.className = 'plate-screw';
  plate.append(screwRight);

  const seal = document.createElement('span');
  seal.className = 'wax-seal ' + (sealOk ? 'ok' : 'bad');
  seal.textContent = sealOk ? '✓' : '✗';
  seal.title = sealOk ? 'Sealed: this survivor passes' : 'Not sealed: this survivor fails';
  plate.append(seal);

  return plate;
}

export function currentWord(state) {
  return state.wordTiles.map((t) => t.letter).join('');
}

export function currentRound(state) {
  return state.run[state.roundIndex];
}

export function renderHud(state) {
  $('hud-round').textContent = `${Math.min(state.roundIndex + 1, TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}`;
  $('hud-score').textContent = String(state.score);
  $('hud-streak').textContent = `×${streakMultiplier(state.streak + 1)}`;
  const marks = [];
  for (let i = 0; i < 3; i++) marks.push(i < state.strikes ? '✕' : '○');
  $('hud-strikes').textContent = marks.join('');
  $('hud-skips').textContent = String(state.skipsLeft);
}

export function renderTimer(state) {
  const fraction = Math.max(0, state.secondsLeft / ROUND_SECONDS);
  const bar = $('timer-bar');
  bar.style.width = `${fraction * 100}%`;
  bar.classList.toggle('low', state.secondsLeft <= 8);
  $('timer-text').textContent = String(Math.ceil(state.secondsLeft));
}

export function renderBanner(state) {
  $('thief-banner').textContent = describeStealPlan(currentRound(state).entry.plan);
}

// The two clue cards: the word the player builds must fit the first,
// the survivor the thief leaves must fit the second.
export function renderClue(state) {
  const entry = currentRound(state).entry;
  $('word-clue-text').textContent = entry.wordClue;
  $('clue-text').textContent = entry.clue;
}

// The vault pips under the timer: one rivet per vault — gold for a
// clean lock, red for a strike or a timeout, dim for a skip, a
// pulsing ring on the vault being played, hollow for vaults to come.
// History holds exactly one entry per finished vault, in order.
export function renderPips(state) {
  const holder = $('vault-pips');
  holder.replaceChildren();
  for (let i = 0; i < TOTAL_ROUNDS; i++) {
    const pip = document.createElement('span');
    const done = state.history[i];
    let kind = 'todo';
    if (done) kind = done.kind === 'locked' ? 'done' : done.kind === 'skipped' ? 'skipped' : 'strike';
    else if (i === state.roundIndex && state.screen === 'play') kind = 'current';
    pip.className = 'pip ' + kind;
    pip.title =
      kind === 'done' ? `Vault ${i + 1}: locked clean`
      : kind === 'strike' ? `Vault ${i + 1}: strike`
      : kind === 'skipped' ? `Vault ${i + 1}: skipped`
      : kind === 'current' ? `Vault ${i + 1}: in play`
      : `Vault ${i + 1}: to come`;
    holder.append(pip);
  }
}

// The chip beside the thief's sack previewing the next vault's theft.
export function renderNextVault(state) {
  $('next-vault').textContent = nextVaultLabel(state.run, state.roundIndex);
}

export function renderSack(state) {
  const holder = $('sack-letters');
  holder.replaceChildren();
  if (state.sack.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'sack-empty';
    empty.textContent = 'empty — for now';
    holder.append(empty);
    return;
  }
  for (const letter of state.sack) {
    const chip = document.createElement('span');
    chip.className = 'sack-chip';
    chip.textContent = letter;
    holder.append(chip);
  }
}

// The played word's dials, with the first steal stage's doomed letters
// stamped with a red wax X. Clicking a dial hands it back to the rack
// (main.js listens for the data-index attribute).
export function renderWord(state) {
  const holder = $('word-tiles');
  holder.replaceChildren();
  const word = currentWord(state);
  if (word.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'word-empty';
    empty.textContent = 'Tap rack dials or type letters to build your word…';
    holder.append(empty);
    return;
  }
  const doomed = new Set(currentRound(state).entry.plan[0]);
  [...word].forEach((letter, index) => {
    const dial = makeDial(letter, {
      stolen: doomed.has(index + 1),
      title: doomed.has(index + 1) ? 'The thief will steal this letter' : 'Click to return to rack',
    });
    dial.dataset.index = String(index);
    holder.append(dial);
  });
}

// Survivor previews: one vault plate per steal stage, its letters
// engraved in a row (the next stage's doomed letters wax-X'd on the
// plate) and a red wax seal at its right end. The final plate's seal
// judges the survivor clue; an earlier chain plate's seal judges
// whether that survivor is a real word. Below them, the four-line
// lock checklist — your word, its clue, the survivor, its clue —
// each lit green or red live, and the score breakdown a lock would
// bank.
export function renderPreview(state) {
  const holder = $('survivor-rows');
  holder.replaceChildren();
  const feedback = $('feedback-lines');
  feedback.replaceChildren();
  const word = currentWord(state);
  const entry = currentRound(state).entry;
  const plan = entry.plan;
  const preview = $('score-preview');

  if (word.length === 0) {
    preview.textContent = 'Build a word that fits the first clue — its survivor must fit the second.';
    preview.className = 'hint';
    return;
  }

  const verdict = validateChain(word, plan, entry.answers, entry.wordAnswers);
  verdict.stages.forEach((stage, stageIndex) => {
    const row = document.createElement('div');
    row.className = 'survivor-row';

    const label = document.createElement('span');
    label.className = 'survivor-label';
    label.textContent = plan.length === 1 ? 'SURVIVOR' : `SURVIVOR ${stageIndex + 1}`;
    row.append(label);

    const stageOk =
      stage.stolen.length === stage.positions.length && stage.survivor.length >= 3 && isWord(stage.survivor);
    const isFinalStage = stageIndex === verdict.stages.length - 1;
    const sealOk = isFinalStage ? stageOk && verdict.clueOk : stageOk;
    const nextDoomed = new Set(plan[stageIndex + 1] || []);
    row.append(
      makeVaultPlate(stage.survivor, {
        small: plan.length > 1 && !isFinalStage,
        doomed: nextDoomed,
        sealOk,
      }),
    );

    holder.append(row);
  });

  const line = (text, ok) => {
    const el = document.createElement('div');
    el.className = 'feedback-line ' + (ok ? 'ok' : 'bad');
    el.textContent = text;
    feedback.append(el);
  };
  line(`Your word: ${word} ${verdict.wordOk ? '✓' : '✗'}`, verdict.wordOk);
  line(
    verdict.wordClueOk ? 'Fits its clue ✓' : 'Misses its clue ✗',
    verdict.wordClueOk,
  );
  if (plan.length === 1) {
    const survivor = verdict.finalSurvivor || '—';
    line(
      verdict.stagesOk ? `Survivor: ${survivor} is a word ✓` : `Survivor: ${survivor} is not a word ✗`,
      verdict.stagesOk,
    );
  } else {
    const marks = verdict.stages.map((stage, i) => {
      const stageOk =
        stage.stolen.length === stage.positions.length && stage.survivor.length >= 3 && isWord(stage.survivor);
      return `${stage.survivor || '—'} ${stageOk ? '✓' : '✗'}`;
    });
    line(`Survivors: ${marks.join(' → ')}`, verdict.stagesOk);
  }
  line(
    verdict.clueOk ? 'Fits the survivor clue ✓' : 'Misses the survivor clue ✗',
    verdict.clueOk,
  );

  if (verdict.ok) {
    const scored = scoreLock(word, verdict.survivors, state.secondsLeft, state.streak + 1);
    const streakNote = scored.multiplier > 1 ? ` ×${scored.multiplier} streak` : '';
    preview.textContent =
      `letters ${scored.letterPoints} + speed ${scored.speedBonus}${streakNote} = +${scored.total} if you lock this in`;
    preview.className = '';
  } else if (!verdict.wordOk) {
    preview.textContent = 'Your word must be a real word…';
    preview.className = 'hint';
  } else if (!verdict.wordClueOk) {
    preview.textContent = `A real word — but your word must mean “${entry.wordClue}”.`;
    preview.className = 'hint';
  } else if (!verdict.stagesOk) {
    preview.textContent = 'The survivor must be a real word too…';
    preview.className = 'hint';
  } else {
    preview.textContent = `Real words — but the survivor must mean “${entry.clue}”.`;
    preview.className = 'hint';
  }
}

export function renderRack(state, onTile) {
  const holder = $('rack');
  holder.replaceChildren();
  for (const tile of currentRound(state).rack) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dial rack-dial' + (tile.eliminated ? ' eliminated' : '');
    fillDial(button, tile.letter);
    button.disabled = tile.used || tile.eliminated || state.locked;
    if (tile.eliminated) button.title = 'Eliminated by your hint — the solution does not need this dial';
    button.addEventListener('click', () => onTile(tile.id));
    holder.append(button);
  }
}

export function renderControls(state) {
  $('btn-lock').disabled = state.locked || currentWord(state).length === 0;
  const hintBtn = $('btn-hint');
  hintBtn.disabled = state.locked || state.hintUsed;
  const kbd = document.createElement('kbd');
  kbd.textContent = 'H';
  hintBtn.replaceChildren(document.createTextNode(state.hintUsed ? 'HINT USED ' : 'HINT −30 '), kbd);
  $('btn-skip').disabled = state.locked || state.skipsLeft <= 0;
  $('btn-clear').disabled = state.locked || currentWord(state).length === 0;
}

export function renderMessage(state) {
  $('message').textContent = state.message;
}

export function renderAll(state, onTile) {
  renderHud(state);
  renderTimer(state);
  renderPips(state);
  renderBanner(state);
  renderNextVault(state);
  renderClue(state);
  renderSack(state);
  renderWord(state);
  renderPreview(state);
  renderRack(state, onTile);
  renderControls(state);
  renderMessage(state);
}

export function showPanel(name) {
  $('howto').classList.toggle('hidden', name !== 'howto');
  $('end').classList.toggle('hidden', name !== 'end');
}

// Animate the doomed word dials flying into the thief's sack. Returns a
// promise that resolves when the flight lands, so main.js can advance
// the round only after the player has seen the theft happen.
export function animateSteal(state) {
  const plan = currentRound(state).entry.plan;
  const doomed = new Set(plan[0]);
  const dials = [...$('word-tiles').children];
  const sackRect = $('sack').getBoundingClientRect();
  const flights = [];

  dials.forEach((tile, index) => {
    if (!doomed.has(index + 1)) return;
    const rect = tile.getBoundingClientRect();
    const clone = tile.cloneNode(true);
    clone.classList.add('flying-dial');
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.margin = '0';
    document.body.append(clone);
    tile.style.visibility = 'hidden';
    const dx = sackRect.left + sackRect.width / 2 - (rect.left + rect.width / 2);
    const dy = sackRect.top + sackRect.height / 2 - (rect.top + rect.height / 2);
    flights.push(
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          clone.style.transform = `translate(${dx}px, ${dy}px) scale(0.35) rotate(18deg)`;
          clone.style.opacity = '0.25';
        });
        setTimeout(() => {
          clone.remove();
          resolve();
        }, 640);
      }),
    );
  });

  return Promise.all(flights);
}

export function flashAlarm() {
  document.body.classList.add('alarm');
  const zone = $('word-zone');
  zone.classList.remove('shaking');
  void zone.offsetWidth; // restart the shake animation
  zone.classList.add('shaking');
  setTimeout(() => document.body.classList.remove('alarm'), 650);
}

export function renderEnd(state, grade) {
  $('grade').textContent = grade;
  $('end-title').textContent =
    state.strikes >= 3 ? 'THE THIEF GOT AWAY' : grade === 'S' ? 'A FLAWLESS HEIST' : 'THE VAULT IS YOURS';
  $('end-score').textContent = `Final score: ${state.score}`;
  const list = $('end-rounds');
  list.replaceChildren();
  for (const entry of state.history) {
    const li = document.createElement('li');
    if (entry.kind === 'locked') {
      // Both clues ride along: the word with its clue, the final
      // survivor with its own — START (to begin) → TART (a small pie).
      const clueSpan = (text) => {
        const span = document.createElement('span');
        span.className = 'end-clue';
        span.textContent = ` (${text})`;
        return span;
      };
      li.append(document.createTextNode(entry.word));
      if (entry.wordClue) li.append(clueSpan(entry.wordClue));
      entry.survivors.forEach((survivor, index) => {
        li.append(document.createTextNode(` → ${survivor}`));
        if (index === entry.survivors.length - 1 && entry.clue) li.append(clueSpan(entry.clue));
      });
      li.append(document.createTextNode(' '));
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = `+${entry.points}`;
      li.append(pts);
    } else if (entry.kind === 'strike') {
      li.className = 'failed';
      li.textContent = `${entry.word || '(no word)'} ✗ strike`;
    } else if (entry.kind === 'timeout') {
      li.className = 'failed';
      li.textContent = `${entry.word || '(no word)'} ✗ out of time`;
    } else {
      li.className = 'skipped';
      li.textContent = '— skipped';
    }
    list.append(li);
  }
  const sackLine = $('end-sack');
  sackLine.replaceChildren();
  sackLine.append(document.createTextNode('The thief escaped with: '));
  if (state.sack.length === 0) {
    sackLine.append(document.createTextNode('nothing'));
  } else {
    for (const letter of state.sack) {
      const chip = document.createElement('span');
      chip.className = 'sack-chip';
      chip.textContent = letter;
      sackLine.append(chip);
    }
  }
}
