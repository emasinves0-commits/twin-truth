// main.js — Twin Truth boot and input. Owns the screen state machine
// (title → playing → end), the per-round countdown timer, letter-rack taps,
// keyboard shortcuts, and best-score persistence. All rules live in engine.js;
// all drawing in render.js.

import { newGame, applyGuess, applyHint, applyLock, applySkip, applyTimeout, advance, currentPuzzle } from "./engine.js";
import { renderTitle, renderPlay, renderEnd } from "./render.js";
import { stagePlay, stageEnd } from "./shots.js";
import { playKey, playPartial, playSolved, playWrong, playTick, playGameOver } from "./audio.js";

const root = document.getElementById("app");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 42;
const shot = params.get("shot");

let game = null;
let typed = "";
let timerId = null;
let lastTickSecond = -1;
let playCount = 0;

function bestScore() {
  try { return Number(localStorage.getItem("twin-truth-best")) || 0; } catch { return 0; }
}

function saveBest(score) {
  try {
    if (score > bestScore()) localStorage.setItem("twin-truth-best", String(score));
  } catch { /* storage unavailable: the game still plays */ }
}

function stopTimer() {
  if (timerId) { clearInterval(timerId); timerId = null; }
}

// The countdown updates only the timer bar and its label — never the whole screen,
// so the guess input keeps its focus and caret while the player types.
function paintTimer() {
  const fill = root.querySelector(".timer-fill");
  const label = root.querySelector(".timer-label");
  if (!fill || !label || !game) return;
  fill.style.width = `${Math.max(0, (game.secondsLeft / 25) * 100)}%`;
  fill.classList.toggle("low", game.secondsLeft <= 5);
  label.textContent = `${Math.ceil(game.secondsLeft)}s`;
}

function startTimer() {
  stopTimer();
  lastTickSecond = -1;
  timerId = setInterval(() => {
    if (!game || game.phase !== "playing") return;
    game.secondsLeft -= 0.1;
    const whole = Math.ceil(game.secondsLeft);
    if (whole <= 5 && whole !== lastTickSecond) { lastTickSecond = whole; playTick(); }
    if (game.secondsLeft <= 0) {
      game.secondsLeft = 0;
      applyTimeout(game);
      playWrong();
      showPlay();
      return;
    }
    paintTimer();
  }, 100);
}

function showPlay() {
  renderPlay(root, game, typed, handlers);
}

function finishIfOver() {
  if (game.phase === "over") {
    stopTimer();
    saveBest(game.score);
    playGameOver(game.won);
    renderEnd(root, game, handlers);
    return true;
  }
  return false;
}

const handlers = {
  onPlay() {
    playCount += 1;
    game = newGame(seed + playCount - 1);
    typed = "";
    showPlay();
    startTimer();
  },
  onPlayAgain() {
    handlers.onPlay();
  },
  onType(value) {
    typed = value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, currentPuzzle(game).word.length);
    playKey();
    showPlay();
  },
  onRackTap(letter) {
    if (!game || game.phase !== "playing") return;
    if (typed.length >= currentPuzzle(game).word.length) return;
    typed += letter;
    playKey();
    showPlay();
  },
  onRemoveAt(index) {
    if (!game || game.phase !== "playing") return;
    typed = typed.slice(0, index) + typed.slice(index + 1);
    playKey();
    showPlay();
  },
  onCheck() {
    if (!game || game.phase !== "playing") return;
    const verdict = applyGuess(game, typed);
    if (verdict.kind === "both") { playSolved(); typed = ""; }
    else if (verdict.kind === "one") { playPartial(); typed = ""; }
    else if (verdict.kind === "none") { playWrong(); typed = ""; }
    showPlay();
  },
  onLock(side) {
    if (!game || game.phase !== "playing") return;
    if (applyLock(game, side)) playPartial();
    showPlay();
  },
  onHint() {
    if (!game || game.phase !== "playing") return;
    if (applyHint(game) >= 0) playPartial();
    showPlay();
  },
  onSkip() {
    if (!game || game.phase !== "playing") return;
    applySkip(game);
    playWrong();
    typed = "";
    showPlay();
  },
  onNext() {
    if (!game) return;
    advance(game);
    typed = "";
    if (!finishIfOver()) showPlay();
  },
};

document.addEventListener("keydown", (event) => {
  if (!game || game.phase !== "playing") return;
  if (event.target && event.target.classList.contains("guess-input")) return;
  const key = event.key.toLowerCase();
  if (key === "h") handlers.onHint();
  else if (key === "s") handlers.onSkip();
});

// Screenshot staging: ?shot=title|play|feedback|solved|end renders that exact state.
if (shot === "title") {
  renderTitle(root, 1240, handlers);
} else if (shot === "play" || shot === "feedback" || shot === "solved") {
  const staged = stagePlay(seed, shot === "play" ? "play" : shot);
  game = staged.game;
  typed = staged.typed;
  showPlay();
} else if (shot === "end") {
  game = stageEnd(seed);
  renderEnd(root, game, handlers);
} else {
  renderTitle(root, bestScore(), handlers);
}
