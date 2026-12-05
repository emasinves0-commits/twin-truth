# WORDTHIEF

Play a word. The thief steals letters. Both words must be real.

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## How to play

Every vault, the thief announces his theft **before** you play — "STEALS
LETTERS 1 + 5". Build a word from the rack of ten tiles. When you lock it
in, he steals those letters, and what is left behind must **also** be a
real word.

> START — steals letter 1 → TART = 90 pts

- 10 vaults per run: first one letter is stolen, then two, then the
  theft chains — steal one, then steal again from the survivor.
- Score: 10 points per surviving letter, +2 per second left on the
  30-second clock. Clean streaks multiply: ×1.5, then ×2.
- Lock a non-word (yours or the survivor) and you take a strike.
  Three strikes end the run. Two skips per run.
- Any pair of real words counts — the bank's solution is a floor, not
  a cage. Words are checked against an embedded English wordlist.

Controls: tap tiles or type letters, **Enter** locks in, **S** skips,
**Backspace** undoes a tile, **Esc** clears the word.

## Run it

Open `game/index.html` through any static file server, for example:

```sh
python3 -m http.server --directory game
```

Add `?seed=42` for a repeatable run, or `?shot=cover&seed=7` (also
`howto`, `chain`, `end`) for the deterministic screenshot poses.
