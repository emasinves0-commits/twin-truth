# Twin Truth — one word, two meanings, both true

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/emasinves0-commits/twin-truth/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/emasinves0-commits/twin-truth/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A double-meaning word game. Every round shows **two meaning cards** — two different
definitions, each with an example sentence — and exactly **one English word fits both**.
`BANK` is the edge of a river *and* a place that keeps money. Build the word from the
letter rack, lay its plank across the bridge between the two cliffs, and find the word
where both meanings are true at once.

![Twin Truth mid-round: a partial fit lights its card, the letter trail grades the guess, the rack rebuilds](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in a desktop browser (or serve the folder: `node serve.ts`,
then visit http://localhost:8080). No install, no network.

- **Read both cards.** Meaning 1 (amber) and Meaning 2 (teal) each give a definition,
  a scene icon, and a sentence with a blank.
- **Build the word from the letter rack.** Each round deals the answer's letters plus
  four plausible decoys. Tap rack tiles to fill the slots (tap a slot to remove it),
  or type — typing consumes the same tiles. Press CHECK (or Enter).
- **Every guess teaches three things.** A guess fitting only one meaning lights that
  card and fills its sentence with your word. The letter trail grades every letter —
  green = right place, amber ring = in the word, grey = not in it — and the banner
  calls out a one-letter-off guess. A guess fitting neither costs 3 seconds.
- **Lay the bridge.** Each solved round lays a plank between the cliffs; a miss breaks
  one. Solving fast (8 seconds or less) with no hint earns a **gold bolt** — three
  bolts repair a strike.
- **Beat the clock.** 25 seconds per word. Solving scores 100 + 2 per second left,
  multiplied by your streak (×1.5 at 3 in a row, ×2 at 5) — the reveal shows the
  full breakdown.
- **Hints** reveal a letter for −25 points. **Skip** gives the word up.
- **Three strikes end the run.** Finish all 12 rounds (difficulty ramps across three
  tiers from a 72-word bank) for a grade from S to C, then review every word with
  both its meanings, your fastest solve, and your gold bolts.

Keyboard: Enter = check, H = hint, S = skip.

## Screenshots

| How to play | Solved — both meanings fit | Run complete |
|---|---|---|
| ![How to play](screenshots/2-howto.jpg) | ![Solved](screenshots/3-solved.jpg) | ![End screen](screenshots/4-end.jpg) |

## Structure

- `game/src/puzzles.js` — the 72-word puzzle bank: definitions, example sentences,
  per-meaning plausible guesses, and merged synonym sets that power partial-fit feedback
- `game/src/engine.js` — rules and state: seeded 12-round runs, letter-rack dealing,
  guess judging (meaning fit + per-letter verdicts + one-letter-off), scoring with
  breakdown, gold bolts, strikes, grades
- `game/src/render.js` — every screen: title + how-to-play with the letter legend, the
  two meaning cards with scene icons, the bridge, the rack and letter trail, the reveal
  moment, the end screen with its bridge report and review table
- `game/src/audio.js` — synthesised WebAudio feedback sounds (no audio files)
- `game/src/shots.js` — deterministic screenshot staging (`?shot=…&seed=…`)
- `game/src/main.js` — boot, screen flow, the countdown timer, rack taps, keyboard input
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library

Runs are seeded (`?seed=42` deals the same 12 words every time), so a run is fully
reproducible. Built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
MIT licensed.
