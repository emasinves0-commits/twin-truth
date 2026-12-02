# Twin Truth — one word, two meanings, both true

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/emasinves0-commits/twin-truth/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/emasinves0-commits/twin-truth/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A double-meaning word game. Every round shows **two meaning cards** — two different
definitions, each with an example sentence — and exactly **one English word fits both**.
`BANK` is the edge of a river *and* a place that keeps money. Find the word where both
meanings are true at once.

![Twin Truth mid-round: a guess that fits Meaning 1 lights its card](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in a desktop browser (or serve the folder: `node serve.ts`,
then visit http://localhost:8080). No install, no network.

- **Read both cards.** Meaning 1 (amber) and Meaning 2 (teal) each give a definition
  and a sentence with a blank.
- **Type the one word that fits both** and press CHECK (or Enter). The letter tiles
  fill as you type.
- **Partial fits teach.** A guess that satisfies only one meaning lights that card and
  the banner says so — *“EASY fits Meaning 1 — now find a word that ALSO fits Meaning 2.”*
  A guess that fits neither costs 3 seconds.
- **Beat the clock.** 25 seconds per word. Solving scores 100 + 2 per second left,
  multiplied by your streak (×1.5 at 3 in a row, ×2 at 5).
- **Hints** reveal a letter for −25 points. **Skip** gives the word up.
- **Three strikes end the run.** Finish all 12 rounds (difficulty ramps across three
  tiers) for a grade from S to C, then review every word with both its meanings.

Keyboard: Enter = check, H = hint, S = skip.

## Screenshots

| How to play | Solved — both meanings fit | Run complete |
|---|---|---|
| ![How to play](screenshots/2-howto.jpg) | ![Solved](screenshots/3-solved.jpg) | ![End screen](screenshots/4-end.jpg) |

## Structure

- `game/src/puzzles.js` — the 36-word puzzle bank: definitions, example sentences,
  and the per-meaning plausible guesses that power partial-fit feedback
- `game/src/engine.js` — rules and state: seeded 12-round runs, guess judging
  (both / one / neither), scoring, streaks, strikes, grades
- `game/src/render.js` — every screen: title + how-to-play, the two converging
  meaning cards, the reveal moment, the end screen with its review table
- `game/src/audio.js` — synthesised WebAudio feedback sounds (no audio files)
- `game/src/shots.js` — deterministic screenshot staging (`?shot=…&seed=…`)
- `game/src/main.js` — boot, screen flow, the countdown timer, keyboard input
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library

Runs are seeded (`?seed=42` deals the same 12 words every time), so a run is fully
reproducible. Built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
MIT licensed.
