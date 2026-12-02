// render.js — builds every screen of Twin Truth in the DOM: the title screen with
// its how-to-play panel, the play screen (two meaning cards converging on the answer
// tiles), the reveal moment after each round, and the end screen with the grade and
// a review of every word. Reads engine state; never mutates it.

import { ROUNDS_PER_RUN, MAX_STRIKES, SECONDS_PER_ROUND, currentPuzzle, streakMultiplier, gradeFor } from "./engine.js";

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function header(game) {
  const head = el("header", "hud");
  const brand = el("div", "brand");
  brand.append(el("span", "brand-mark", "TWIN"), el("span", "brand-mark alt", "TRUTH"));
  head.append(brand);

  const pips = el("div", "pips");
  pips.title = "Round progress";
  for (let i = 0; i < ROUNDS_PER_RUN; i++) {
    const done = game.history[i];
    const pip = el("span", "pip" + (done ? (done.solved ? " solved" : " missed") : i === game.roundIndex ? " now" : ""));
    pip.textContent = done ? (done.solved ? "✓" : "✕") : String(i + 1);
    pips.append(pip);
  }
  head.append(pips);

  const stats = el("div", "stats");
  const score = el("div", "stat");
  score.append(el("label", "", "SCORE"), el("strong", "", String(game.score)));
  const streak = el("div", "stat");
  const mult = streakMultiplier(Math.max(game.streak, 1));
  streak.append(el("label", "", "STREAK"), el("strong", "", game.streak > 0 ? `${game.streak} · ×${mult}` : "0"));
  const strikes = el("div", "stat");
  strikes.append(el("label", "", "STRIKES"), el("strong", "strikes", "✕".repeat(game.strikes) + "·".repeat(MAX_STRIKES - game.strikes)));
  stats.append(score, streak, strikes);
  head.append(stats);
  return head;
}

function timerBar(game) {
  const wrap = el("div", "timer");
  const fill = el("div", "timer-fill" + (game.secondsLeft <= 5 ? " low" : ""));
  fill.style.width = `${Math.max(0, (game.secondsLeft / SECONDS_PER_ROUND) * 100)}%`;
  const label = el("span", "timer-label", `${Math.ceil(game.secondsLeft)}s`);
  wrap.append(fill, label);
  return wrap;
}

function meaningCard(puzzle, side, state) {
  // state: '' | 'fits' | 'solved'
  const card = el("section", `card card-${side}` + (state ? ` ${state}` : ""));
  const top = el("div", "card-top");
  top.append(el("span", "card-badge", `MEANING ${side}`));
  if (state === "fits") top.append(el("span", "card-state", "✓ your word fits this one"));
  if (state === "solved") top.append(el("span", "card-state", "✓ both meanings fit"));
  card.append(top);
  card.append(el("p", "card-def", side === 1 ? puzzle.def1 : puzzle.def2));
  const sentence = el("p", "card-sent");
  const text = side === 1 ? puzzle.sent1 : puzzle.sent2;
  const [before, after] = text.split("____");
  sentence.append(document.createTextNode(`“${before}`));
  sentence.append(el("span", "blank", state === "solved" ? puzzle.word.toLowerCase() : "______"));
  sentence.append(document.createTextNode(`${after}”`));
  card.append(sentence);
  return card;
}

function answerTiles(game, typed) {
  const puzzle = currentPuzzle(game);
  const row = el("div", "tiles");
  for (let i = 0; i < puzzle.word.length; i++) {
    const hinted = game.revealed.has(i);
    const solved = game.phase === "reveal" && game.feedback?.kind === "both";
    const missed = game.phase === "reveal" && game.feedback?.kind !== "both";
    const letter = solved || missed ? puzzle.word[i] : hinted ? puzzle.word[i] : (typed[i] || "");
    const tile = el("span", "tile" + (hinted && !solved ? " hinted" : "") + (solved ? " solved" : "") + (missed ? " missed" : "") + (letter ? " filled" : ""), letter);
    row.append(tile);
  }
  return row;
}

function feedbackBanner(game) {
  const fb = game.feedback;
  const banner = el("div", "banner");
  if (!fb) {
    banner.append(el("span", "banner-idle", "One word fits BOTH meanings. Type it below."));
    return banner;
  }
  if (fb.kind === "both") banner.append(el("span", "banner-good", `“${fb.word}” — both meanings true! +${fb.points} points`));
  else if (fb.kind === "one") banner.append(el("span", "banner-half", `“${fb.guess}” fits Meaning ${fb.side} — now find a word that ALSO fits Meaning ${fb.side === 1 ? 2 : 1}.`));
  else if (fb.kind === "none") banner.append(el("span", "banner-bad", `“${fb.guess}” fits neither meaning. −3 seconds.`));
  else if (fb.kind === "timeout") banner.append(el("span", "banner-bad", `Time's up — the word was “${fb.word}”.`));
  else if (fb.kind === "skip") banner.append(el("span", "banner-bad", `Skipped — the word was “${fb.word}”.`));
  return banner;
}

export function renderPlay(root, game, typed, handlers) {
  root.replaceChildren();
  const puzzle = currentPuzzle(game);
  const fb = game.feedback;
  const solved = game.phase === "reveal" && fb?.kind === "both";
  const cardState = (side) => (solved ? "solved" : fb?.kind === "one" && fb.side === side ? "fits" : "");

  root.append(header(game));
  root.append(timerBar(game));

  const cards = el("div", "cards");
  cards.append(meaningCard(puzzle, 1, cardState(1)), meaningCard(puzzle, 2, cardState(2)));
  root.append(cards);

  const converge = el("div", "converge");
  converge.append(el("span", "arrow", "↘"), el("span", "converge-label", "ONE WORD — BOTH TRUE"), el("span", "arrow", "↙"));
  root.append(converge);

  root.append(answerTiles(game, typed));
  root.append(feedbackBanner(game));

  const controls = el("div", "controls");
  if (game.phase === "reveal") {
    const next = el("button", "btn primary big", game.strikes >= MAX_STRIKES || game.roundIndex + 1 >= ROUNDS_PER_RUN ? "SEE RESULTS →" : "NEXT WORD →");
    next.addEventListener("click", handlers.onNext);
    controls.append(next);
  } else {
    const input = el("input", "guess-input");
    input.type = "text";
    input.placeholder = "Type the word…";
    input.value = typed;
    input.maxLength = 14;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-label", "Your guess");
    input.addEventListener("input", (e) => handlers.onType(e.target.value));
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") handlers.onCheck(); });
    const check = el("button", "btn primary", "CHECK ✓");
    check.addEventListener("click", handlers.onCheck);
    const hint = el("button", "btn", "HINT −25");
    hint.addEventListener("click", handlers.onHint);
    const skip = el("button", "btn ghost", "SKIP");
    skip.addEventListener("click", handlers.onSkip);
    controls.append(input, check, hint, skip);
  }
  root.append(controls);
  root.append(el("p", "keys-hint", "Enter = check · H = hint · S = skip · 12 rounds · 3 strikes ends the run"));
  const input = root.querySelector(".guess-input");
  if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}

export function renderTitle(root, best, handlers) {
  root.replaceChildren();
  const wrap = el("div", "title-wrap");
  const logo = el("h1", "logo");
  logo.append(el("span", "logo-a", "TWIN"), el("span", "logo-b", "TRUTH"));
  wrap.append(logo);
  wrap.append(el("p", "tagline", "One word. Two meanings. Both true."));

  const panel = el("section", "howto");
  panel.append(el("h2", "", "HOW TO PLAY"));
  const steps = el("ol", "steps");
  steps.append(
    el("li", "", "Two meaning cards appear. ONE English word fits both."),
    el("li", "", "Type the word and press CHECK. A guess that fits only one meaning lights that card — use it as a clue."),
    el("li", "", "25 seconds per word. Hints reveal a letter for −25 points. Three misses end the run; finish all 12 rounds for a grade."),
  );
  panel.append(steps);
  const example = el("div", "example");
  example.append(el("span", "example-label", "EXAMPLE"));
  const exCards = el("div", "example-cards");
  const ex1 = el("div", "example-card one");
  ex1.append(el("strong", "", "MEANING 1"), el("span", "", "the edge of a river"));
  const ex2 = el("div", "example-card two");
  ex2.append(el("strong", "", "MEANING 2"), el("span", "", "a place that keeps money"));
  const exWord = el("div", "example-word", "BANK ✓");
  exCards.append(ex1, exWord, ex2);
  example.append(exCards);
  panel.append(example);
  wrap.append(panel);

  const play = el("button", "btn primary huge", "▶  PLAY");
  play.addEventListener("click", handlers.onPlay);
  wrap.append(play);
  if (best > 0) wrap.append(el("p", "best", `Best score so far: ${best}`));
  wrap.append(el("p", "keys-hint", "Keyboard and mouse · Enter = check · H = hint · S = skip"));
  root.append(wrap);
}

export function renderEnd(root, game, handlers) {
  root.replaceChildren();
  root.append(header(game));
  const wrap = el("div", "end-wrap");
  const solved = game.history.filter((h) => h.solved).length;
  wrap.append(el("h2", "end-title", game.won ? "RUN COMPLETE!" : "THE TRAIL WENT COLD"));
  const grade = el("div", "grade");
  grade.append(el("span", "grade-letter", gradeFor(game)), el("span", "grade-label", game.won ? "GRADE" : "3 STRIKES"));
  wrap.append(grade);
  const summary = el("div", "end-stats");
  const stat = (label, value) => { const s = el("div", "end-stat"); s.append(el("label", "", label), el("strong", "", value)); return s; };
  summary.append(
    stat("FINAL SCORE", String(game.score)),
    stat("WORDS SOLVED", `${solved} / ${game.history.length}`),
    stat("BEST STREAK", String(game.bestStreak)),
  );
  wrap.append(summary);

  const review = el("section", "review");
  review.append(el("h3", "", "EVERY WORD, BOTH MEANINGS"));
  for (const h of game.history) {
    const row = el("div", "review-row" + (h.solved ? " solved" : " missed"));
    row.append(el("span", "review-mark", h.solved ? "✓" : "✕"));
    row.append(el("strong", "review-word", h.puzzle.word));
    row.append(el("span", "review-defs", `${h.puzzle.def1}  ·  ${h.puzzle.def2}`));
    row.append(el("span", "review-points", h.solved ? `+${h.points}` : "missed"));
    review.append(row);
  }
  wrap.append(review);

  const again = el("button", "btn primary huge", "↻  PLAY AGAIN");
  again.addEventListener("click", handlers.onPlayAgain);
  wrap.append(again);
  root.append(wrap);
}
