// render.js — builds every screen of Twin Truth in the DOM: the title screen with
// its how-to-play panel and letter-feedback legend, the play screen (two meaning
// cards with scene icons converging on the bridge, answer slots, the clickable
// letter rack, and the last-guess letter trail), the reveal moment with its score
// breakdown, and the end screen with the finished bridge and a review of every
// word. Reads engine state; never mutates it.

import { ROUNDS_PER_RUN, MAX_STRIKES, SECONDS_PER_ROUND, BOLTS_PER_REPAIR, LOCK_TIME_COST, currentPuzzle, streakMultiplier, gradeFor, bridgeReport, nextPreview } from "./engine.js";

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// Small stroke icons keyed by words in a definition, so each meaning card carries
// a picture of its scene, not just text. Fallback: the twin-circles mark.
const ICONS = [
  [/liquid|drop|rain|tear|drip/, "M12 3c3 5 6 8 6 12a6 6 0 1 1-12 0c0-4 3-7 6-12Z"],
  [/fall|drop|plunge|down|sink|descend/, "M12 3v13M6 11l6 6 6-6M5 21h14"],
  [/river|water|sea|ocean|lake|boat|ship|wave|swim|fish|seabed/, "M3 15c3-3 6-3 9 0s6 3 9 0M3 19c3-3 6-3 9 0s6 3 9 0M12 4v6M8 7l4-3 4 3"],
  [/money|bank|coin|price|fee|pay|wealth/, "M12 3v18M7 7c0-2 2-3 5-3s5 1 5 3-2 3-5 3-5 1-5 3 2 3 5 3 5-1 5-3"],
  [/dog|animal|bear|cat|horse|bird|insect|mammal|prey|hunt/, "M6 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM12 21c-4 0-7-2-7-5 0-2 3-4 7-4s7 2 7 4c0 3-3 5-7 5Z"],
  [/tree|wood|plant|leaf|garden|flower|stem/, "M12 21v-8M12 13C12 8 8 5 4 5c0 5 3 8 8 8Zm0 0c0-5 4-8 8-8 0 5-3 8-8 8Z"],
  [/fire|flame|heat|burn|light|bright|sun/, "M12 3c1 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3 2-5 1 1 1 2 2 2 0-3 0-5 1-7Z"],
  [/clock|time|watch|minute|second|hour/, "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm0-13v5l4 2"],
  [/book|letter|story|write|word|read|record|message/, "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Zm0 13a3 3 0 0 1 3-3h11"],
  [/game|sport|ball|contest|score|win|team|play/, "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm-9-9h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"],
  [/car|road|travel|train|wheel|drive/, "M5 16l2-6h10l2 6M5 16h14v4H5v-4Zm3 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm8 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"],
  [/house|building|room|hut|box|container|case/, "M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5"],
  [/food|eat|fruit|bread|drink|toast|jam/, "M5 10a7 5 0 0 1 14 0c0 2-1 3-2 3H7c-1 0-2-1-2-3Zm2 7h10M9 20h6"],
  [/eye|look|see|watch|gaze/, "M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"],
  [/hand|finger|arm|body|skin|heart|chest/, "M8 21V9a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v6a2 2 0 0 1 4 0v4c0 4-3 6-6 6s-6-2-6-6Z"],
  [/music|sound|noise|bell|ring|song/, "M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm10-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"],
  [/lock|key|metal|tool|weapon|sword/, "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6v-9Zm6 4v3"],
  [/king|rule|govern|law|queen|leader/, "M4 18h16M5 18l-1-9 5 4 3-7 3 7 5-4-1 9"],
  [/season|spring|winter|autumn|weather|rain/, "M7 18a4 4 0 1 1 1-8 5 5 0 0 1 9 2 3 3 0 0 1-1 6H7Zm2 3v2m4-2v2m4-2v2"],
  [/school|student|teach|learn|lesson/, "M12 5L2 10l10 5 10-5-10-5Zm-6 7v5c0 2 12 2 12 0v-5M22 10v6"],
];

function meaningIcon(def) {
  const lower = def.toLowerCase();
  const hit = ICONS.find(([re]) => re.test(lower));
  const path = hit ? hit[1] : "M9 16a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm6 0a5 5 0 1 1 0-10 5 5 0 0 1 0 10Z";
  const wrap = el("span", "card-icon");
  wrap.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  return wrap;
}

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
  const bolts = el("div", "stat");
  bolts.append(el("label", "", "GOLD BOLTS"), el("strong", "bolts", "⬢".repeat(game.bolts) + "·".repeat(BOLTS_PER_REPAIR - game.bolts)));
  const strikes = el("div", "stat");
  strikes.append(el("label", "", "STRIKES"), el("strong", "strikes", "✕".repeat(game.strikes) + "·".repeat(MAX_STRIKES - game.strikes)));
  stats.append(score, streak, bolts, strikes);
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

// The bridge between the two meaning cliffs: one plank per round, laid when solved,
// broken when missed, pulsing on the round in play. Gold bolts ride the deck.
function bridge(game) {
  const wrap = el("div", "bridge-wrap");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 1120 104");
  svg.setAttribute("class", "bridge");
  svg.setAttribute("aria-hidden", "true");
  const mk = (tag, attrs) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
  };
  mk("path", { d: "M0 104 L0 38 L150 38 L190 104 Z", class: "cliff cliff-1" });
  mk("path", { d: "M1120 104 L1120 38 L970 38 L930 104 Z", class: "cliff cliff-2" });
  mk("path", { d: "M190 104 L930 104 L900 78 L220 78 Z", class: "gorge" });
  mk("path", { d: "M300 92c40-8 80-8 120 0s80 8 120 0 80-8 120 0 80 8 120 0", class: "river" });
  mk("text", { x: 52, y: 30, class: "cliff-label cliff-label-1" }).textContent = "MEANING 1";
  mk("text", { x: 988, y: 30, class: "cliff-label cliff-label-2" }).textContent = "MEANING 2";
  const x0 = 160, x1 = 960, plankW = (x1 - x0) / ROUNDS_PER_RUN;
  mk("line", { x1: x0 - 12, y1: 44, x2: x1 + 12, y2: 44, class: "rope" });
  for (let i = 0; i < ROUNDS_PER_RUN; i++) {
    const done = game.history[i];
    const state = done ? (done.solved ? "laid" : "broken") : i === game.roundIndex && game.phase !== "over" ? "now" : "todo";
    const x = x0 + i * plankW + 3;
    if (state === "broken") {
      mk("path", { d: `M${x} 46 L${x + plankW * 0.42} 58 L${x + plankW * 0.36} 66 L${x} 56 Z`, class: "plank broken" });
      mk("path", { d: `M${x + plankW - 6} 46 L${x + plankW * 0.62} 58 L${x + plankW * 0.68} 66 L${x + plankW - 6} 56 Z`, class: "plank broken" });
    } else {
      mk("rect", { x, y: 46, width: plankW - 6, height: 12, rx: 3, class: `plank ${state}` });
    }
    if (done && done.bolt) mk("circle", { cx: x + plankW / 2 - 3, cy: 52, r: 5, class: "bolt-dot" });
    if (state === "now") mk("circle", { cx: x + plankW / 2 - 3, cy: 52, r: 4, class: "now-dot" });
  }
  const solved = game.history.filter((h) => h.solved).length;
  const preview = nextPreview(game);
  const previewText = preview ? ` · next plank: ${preview.letters} letters, tier ${preview.tier}` : "";
  const caption = el("p", "bridge-caption", game.phase === "over"
    ? (game.won ? `Bridge complete — ${solved} of ${ROUNDS_PER_RUN} planks laid` : `Bridge broken at ${solved} planks — three strikes`)
    : game.phase === "reveal"
      ? (game.feedback?.kind === "both" ? `Plank ${game.roundIndex + 1} laid — ${solved} of ${ROUNDS_PER_RUN} across${previewText}` : `Plank ${game.roundIndex + 1} broken — ${solved} of ${ROUNDS_PER_RUN} across${previewText}`)
      : `Plank ${game.roundIndex + 1} of ${ROUNDS_PER_RUN} — solve to lay it · fast clean solves earn gold bolts (3 repair a strike)${previewText}`);
  wrap.append(svg, caption);
  return wrap;
}

function meaningCard(puzzle, side, state, guessWord, game, handlers) {
  const lockedHere = game.locked && game.locked.side === side;
  const card = el("section", `card card-${side}` + (state ? ` ${state}` : "") + (lockedHere ? " locked" : ""));
  const top = el("div", "card-top");
  top.append(el("span", "card-badge", `MEANING ${side}`));
  top.append(meaningIcon(side === 1 ? puzzle.def1 : puzzle.def2));
  if (state === "fits") top.append(el("span", "card-state", "✓ your word fits this one"));
  if (state === "solved") top.append(el("span", "card-state", "✓ both meanings fit"));
  if (lockedHere) top.append(el("span", "card-state lock-state", `🔒 example: “${game.locked.word.toLowerCase()}” fits this one`));
  card.append(top);
  card.append(el("p", "card-def", side === 1 ? puzzle.def1 : puzzle.def2));
  const sentence = el("p", "card-sent");
  const text = side === 1 ? puzzle.sent1 : puzzle.sent2;
  const [before, after] = text.split("____");
  sentence.append(document.createTextNode(`“${before}`));
  const blankText = state === "solved" ? puzzle.word.toLowerCase() : state === "fits" && guessWord ? guessWord.toLowerCase() : lockedHere ? game.locked.word.toLowerCase() : "______";
  sentence.append(el("span", "blank" + (state === "fits" || lockedHere ? " guess-filled" : ""), blankText));
  sentence.append(document.createTextNode(`${after}”`));
  card.append(sentence);
  if (game.phase === "playing" && !game.locked && handlers.onLock) {
    const lockBtn = el("button", "lock-btn", `🔒 LOCK AN EXAMPLE −${LOCK_TIME_COST}s`);
    lockBtn.type = "button";
    lockBtn.title = "Spend seconds to pin a real example word onto this card";
    lockBtn.addEventListener("click", () => handlers.onLock(side));
    card.append(lockBtn);
  }
  return card;
}

function answerSlots(game, typed, handlers) {
  const puzzle = currentPuzzle(game);
  const row = el("div", "tiles");
  for (let i = 0; i < puzzle.word.length; i++) {
    const hinted = game.revealed.has(i);
    const solved = game.phase === "reveal" && game.feedback?.kind === "both";
    const missed = game.phase === "reveal" && game.feedback?.kind !== "both";
    const letter = solved || missed ? puzzle.word[i] : hinted ? puzzle.word[i] : (typed[i] || "");
    const tile = el("button", "tile" + (hinted && !solved ? " hinted" : "") + (solved ? " solved" : "") + (missed ? " missed" : "") + (letter ? " filled" : ""), letter);
    tile.type = "button";
    tile.title = letter && game.phase === "playing" ? "Tap to remove this letter" : "";
    if (game.phase === "playing" && typed[i]) tile.addEventListener("click", () => handlers.onRemoveAt(i));
    row.append(tile);
  }
  return row;
}

// The letter rack: tap tiles to build the word. Tiles already used by the current
// build dim out; hinted letters glow amber.
function letterRack(game, typed, handlers) {
  const wrap = el("div", "rack-wrap");
  wrap.append(el("span", "rack-label", "LETTER RACK — tap tiles to build your word"));
  const rack = el("div", "rack");
  const usedCounts = {};
  for (const ch of typed) usedCounts[ch] = (usedCounts[ch] || 0) + 1;
  const seen = {};
  game.rack.forEach((ch, idx) => {
    seen[ch] = (seen[ch] || 0) + 1;
    const used = seen[ch] <= (usedCounts[ch] || 0);
    const tile = el("button", "rack-tile" + (used ? " used" : ""), ch);
    tile.type = "button";
    tile.disabled = used || game.phase !== "playing";
    tile.addEventListener("click", () => handlers.onRackTap(ch));
    rack.append(tile);
  });
  wrap.append(rack);
  return wrap;
}

// The last-guess trail: what the previous CHECK taught, letter by letter.
function letterTrail(game) {
  if (!game.lastGuess || game.phase === "reveal") return null;
  const wrap = el("div", "trail-wrap");
  wrap.append(el("span", "trail-label", `LAST GUESS “${game.lastGuess.guess}”:`));
  const row = el("div", "trail");
  for (const l of game.lastGuess.letters) {
    const chip = el("span", `trail-chip ${l.state}`, l.ch);
    chip.title = l.state === "place" ? "Right letter, right place" : l.state === "in" ? "In the word, wrong place" : "Not in the word";
    row.append(chip);
  }
  const places = game.lastGuess.letters.filter((l) => l.state === "place").length;
  const ins = game.lastGuess.letters.filter((l) => l.state === "in").length;
  wrap.append(row, el("span", "trail-note", `${places} in place · ${ins} in the word`));
  return wrap;
}

function feedbackBanner(game) {
  const fb = game.feedback;
  const banner = el("div", "banner");
  if (!fb) {
    banner.append(el("span", "banner-idle", "One word fits BOTH meanings. Build it from the rack below."));
    return banner;
  }
  if (fb.kind === "both") {
    const b = fb.breakdown;
    let text = `“${fb.word}” — both meanings true! +${fb.points} points  (${b.base} base + ${b.timeBonus} time${b.mult > 1 ? ` × ${b.mult} streak` : ""})`;
    if (fb.bolt) text += fb.repaired ? "  ·  gold bolt — strike repaired!" : "  ·  gold bolt earned!";
    banner.append(el("span", "banner-good", text));
  } else if (fb.kind === "one") {
    let text = `“${fb.guess}” fits Meaning ${fb.side} — now find a word that ALSO fits Meaning ${fb.side === 1 ? 2 : 1}.`;
    if (fb.close) text += "  One letter off the true word!";
    banner.append(el("span", "banner-half", text));
  } else if (fb.kind === "none") {
    let text = `“${fb.guess}” fits neither meaning. −3 seconds — read the letter trail below.`;
    if (fb.close) text += "  One letter off the true word!";
    banner.append(el("span", "banner-bad", text));
  } else if (fb.kind === "timeout") banner.append(el("span", "banner-bad", `Time's up — the word was “${fb.word}”.`));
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
  cards.append(
    meaningCard(puzzle, 1, cardState(1), fb?.guess, game, handlers),
    meaningCard(puzzle, 2, cardState(2), fb?.guess, game, handlers),
  );
  root.append(cards);
  root.append(bridge(game));
  root.append(answerSlots(game, typed, handlers));
  root.append(feedbackBanner(game));
  const trail = letterTrail(game);
  if (trail) root.append(trail);
  if (game.phase === "playing") root.append(letterRack(game, typed, handlers));

  const controls = el("div", "controls");
  if (game.phase === "reveal") {
    const next = el("button", "btn primary big", game.strikes >= MAX_STRIKES || game.roundIndex + 1 >= ROUNDS_PER_RUN ? "SEE RESULTS →" : "NEXT WORD →");
    next.addEventListener("click", handlers.onNext);
    controls.append(next);
  } else {
    const input = el("input", "guess-input");
    input.type = "text";
    input.placeholder = "…or type the word";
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
  root.append(el("p", "keys-hint", "Tap rack tiles or type · Enter = check · H = hint · S = skip · 12 rounds · 3 strikes ends the run"));
  const input = root.querySelector(".guess-input");
  if (input && game.phase === "playing") { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}

export function renderTitle(root, best, handlers) {
  root.replaceChildren();
  const wrap = el("div", "title-wrap");
  const logo = el("h1", "logo");
  logo.append(el("span", "logo-a", "TWIN"), el("span", "logo-b", "TRUTH"));
  wrap.append(logo);
  wrap.append(el("p", "tagline", "One word. Two meanings. Both true. Build the bridge."));

  const panel = el("section", "howto");
  panel.append(el("h2", "", "HOW TO PLAY"));
  const steps = el("ol", "steps");
  steps.append(
    el("li", "", "Two meaning cards appear, one on each cliff. ONE English word fits both — lay its plank to cross."),
    el("li", "", "Build the word from the letter rack (tap tiles, or type) and press CHECK. A guess fitting only one meaning lights that card and fills its sentence."),
    el("li", "", "Every CHECK grades your letters: green = right place, amber ring = in the word, grey = not in it. 25 seconds per word; solve fast with no hint to earn a gold bolt — 3 bolts repair a strike."),
  );
  panel.append(steps);
  const legend = el("div", "legend");
  const chip = (cls, ch, text) => { const s = el("span", "legend-item"); s.append(el("span", `trail-chip ${cls}`, ch), el("span", "", text)); return s; };
  legend.append(chip("place", "B", "right place"), chip("in", "A", "in the word"), chip("out", "Z", "not in it"));
  panel.append(legend);
  const example = el("div", "example");
  example.append(el("span", "example-label", "EXAMPLE — RACK: K B A N + decoys P T"));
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
  wrap.append(el("p", "keys-hint", "Keyboard and mouse · Enter = check · H = hint · S = skip · 72-word bank, 12 per run"));
  root.append(wrap);
}

export function renderEnd(root, game, handlers) {
  root.replaceChildren();
  root.append(header(game));
  const wrap = el("div", "end-wrap");
  const solved = game.history.filter((h) => h.solved).length;
  const report = bridgeReport(game);
  wrap.append(el("h2", "end-title", game.won ? "BRIDGE COMPLETE!" : "THE BRIDGE BROKE"));
  wrap.append(bridge(game));
  const grade = el("div", "grade");
  grade.append(el("span", "grade-letter", gradeFor(game)), el("span", "grade-label", game.won ? "GRADE" : "3 STRIKES"));
  wrap.append(grade);
  const summary = el("div", "end-stats");
  const stat = (label, value) => { const s = el("div", "end-stat"); s.append(el("label", "", label), el("strong", "", value)); return s; };
  summary.append(
    stat("FINAL SCORE", String(game.score)),
    stat("WORDS SOLVED", `${solved} / ${game.history.length}`),
    stat("BEST STREAK", String(game.bestStreak)),
    stat("FASTEST SOLVE", report.fastest === null ? "—" : `${report.fastest}s`),
    stat("GOLD BOLTS", String(report.bolts)),
    stat("PARTIAL CLUES", String(report.partials)),
  );
  wrap.append(summary);

  const review = el("section", "review");
  review.append(el("h3", "", "EVERY WORD, BOTH MEANINGS"));
  for (const h of game.history) {
    const row = el("div", "review-row" + (h.solved ? " solved" : " missed"));
    row.append(el("span", "review-mark", h.solved ? "✓" : "✕"));
    row.append(el("strong", "review-word", h.puzzle.word + (h.bolt ? " ⬢" : "")));
    row.append(el("span", "review-defs", `${h.puzzle.def1}  ·  ${h.puzzle.def2}`));
    row.append(el("span", "review-points", h.solved ? `+${h.points} · ${h.secondsUsed}s` : "missed"));
    review.append(row);
  }
  wrap.append(review);

  const again = el("button", "btn primary huge", "↻  PLAY AGAIN");
  again.addEventListener("click", handlers.onPlayAgain);
  wrap.append(again);
  root.append(wrap);
}
