// render.js — drawing the vault. Every function here takes the game state
// and paints one slice of the DOM; none of them decide anything about the
// game itself. Keeping rendering dumb means main.js owns every rule and
// this file can be re-skinned without touching gameplay.

import { describeStealPlan, validateChain } from './thief.js';
import { isWord } from './wordlist.js';
import { letterValue, scoreLock, streakMultiplier, TOTAL_ROUNDS, ROUND_SECONDS } from './rounds.js';

const $ = (id) => document.getElementById(id);

// A tile is a letter plus its face value in the corner — the small
// number the score is built from, visible everywhere a letter appears.
function fillTile(tile, letter) {
  const face = document.createElement('span');
  face.className = 'tile-letter';
  face.textContent = letter;
  const value = document.createElement('span');
  value.className = 'tile-value';
  value.textContent = String(letterValue(letter));
  tile.append(face, value);
}

function makeTile(letter, { small = false, stolen = false, survivor = false, title = '' } = {}) {
  const tile = document.createElement('span');
  tile.className =
    'tile' + (small ? ' small' : '') + (stolen ? ' stolen' : '') + (survivor ? ' survivor-tile' : '');
  fillTile(tile, letter);
  if (title) tile.title = title;
  return tile;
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

export function renderClue(state) {
  $('clue-text').textContent = currentRound(state).entry.clue;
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

// The played word's tiles, with the first steal stage's doomed letters
// slashed in red. Clicking a tile hands it back to the rack (main.js
// listens for the data-index attribute).
export function renderWord(state) {
  const holder = $('word-tiles');
  holder.replaceChildren();
  const word = currentWord(state);
  if (word.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'word-empty';
    empty.textContent = 'Tap rack tiles or type letters to build your word…';
    holder.append(empty);
    return;
  }
  const doomed = new Set(currentRound(state).entry.plan[0]);
  [...word].forEach((letter, index) => {
    const tile = makeTile(letter, {
      stolen: doomed.has(index + 1),
      title: doomed.has(index + 1) ? 'The thief will steal this letter' : 'Click to return to rack',
    });
    tile.dataset.index = String(index);
    holder.append(tile);
  });
}

// Survivor previews: one row per steal stage, each showing the letters
// that survive that stage in emerald glass (with the next stage's doomed
// letters slashed) and a green ✓ or red ✗ verdict. Below them, the
// three-line lock checklist — your word, the survivor, the clue — each
// lit green or red live, and the score breakdown a lock would bank.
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
    preview.textContent = 'Build a word — the survivor must be real and fit the clue.';
    preview.className = 'hint';
    return;
  }

  const verdict = validateChain(word, plan, entry.answers);
  verdict.stages.forEach((stage, stageIndex) => {
    const row = document.createElement('div');
    row.className = 'survivor-row';

    const label = document.createElement('span');
    label.className = 'survivor-label';
    label.textContent = plan.length === 1 ? 'SURVIVOR' : `SURVIVOR ${stageIndex + 1}`;
    row.append(label);

    const tiles = document.createElement('span');
    tiles.className = 'survivor-tiles';
    const nextDoomed = new Set(plan[stageIndex + 1] || []);
    if (stage.survivor.length === 0) {
      const none = document.createElement('span');
      none.className = 'word-empty';
      none.textContent = '(nothing left)';
      tiles.append(none);
    } else {
      [...stage.survivor].forEach((letter, index) => {
        tiles.append(makeTile(letter, { small: true, survivor: true, stolen: nextDoomed.has(index + 1) }));
      });
    }
    row.append(tiles);

    const stageOk =
      stage.stolen.length === stage.positions.length && stage.survivor.length >= 3 && isWord(stage.survivor);
    const mark = document.createElement('span');
    mark.className = 'survivor-verdict ' + (stageOk ? 'ok' : 'bad');
    mark.textContent = stageOk ? '✓' : '✗';
    row.append(mark);

    holder.append(row);
  });

  const line = (text, ok) => {
    const el = document.createElement('div');
    el.className = 'feedback-line ' + (ok ? 'ok' : 'bad');
    el.textContent = text;
    feedback.append(el);
  };
  line(`Your word: ${word} ${verdict.wordOk ? '✓' : '✗'}`, verdict.wordOk);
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
    verdict.clueOk ? 'Fits the clue ✓' : `Does not fit the clue ✗`,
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
    button.className = 'tile rack-tile';
    fillTile(button, tile.letter);
    button.disabled = tile.used || state.locked;
    button.addEventListener('click', () => onTile(tile.id));
    holder.append(button);
  }
}

export function renderControls(state) {
  $('btn-lock').disabled = state.locked || currentWord(state).length === 0;
  $('btn-skip').disabled = state.locked || state.skipsLeft <= 0;
  $('btn-clear').disabled = state.locked || currentWord(state).length === 0;
}

export function renderMessage(state) {
  $('message').textContent = state.message;
}

export function renderAll(state, onTile) {
  renderHud(state);
  renderTimer(state);
  renderBanner(state);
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

// Animate the doomed word tiles flying into the thief's sack. Returns a
// promise that resolves when the flight lands, so main.js can advance
// the round only after the player has seen the theft happen.
export function animateSteal(state) {
  const plan = currentRound(state).entry.plan;
  const doomed = new Set(plan[0]);
  const tiles = [...$('word-tiles').children];
  const sackRect = $('sack').getBoundingClientRect();
  const flights = [];

  tiles.forEach((tile, index) => {
    if (!doomed.has(index + 1)) return;
    const rect = tile.getBoundingClientRect();
    const clone = tile.cloneNode(true);
    clone.classList.add('flying-tile');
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
      const chain = [entry.word, ...entry.survivors].join(' → ');
      li.innerHTML = '';
      li.append(document.createTextNode(`${chain} `));
      if (entry.clue) {
        const clue = document.createElement('span');
        clue.className = 'end-clue';
        clue.textContent = `(${entry.clue}) `;
        li.append(clue);
      }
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
  const letters = document.createElement('strong');
  letters.textContent = state.sack.length ? state.sack.join(' ') : 'nothing';
  sackLine.append(letters);
}
