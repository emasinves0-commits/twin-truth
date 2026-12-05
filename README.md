# WORDTHIEF

Play a word. The thief steals letters. What survives must fit the clue.

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## How to play

Every vault, the thief announces his theft **before** you play — "STEALS
LETTERS 1 + 5" — and the vault posts a clue: "THE SURVIVOR MUST MEAN:
a small pie". Build a word from the rack of ten tiles. When you lock it
in, he steals those letters. What is left behind must be a real word
**and** mean what the clue says. Three checks run live as you build —
your word is real, the survivor is real, the survivor fits the clue —
each lit green or red, with the score breakdown underneath.

> START — steals letter 1 → TART ✓ fits "a small pie"
> letters 9 + speed 48 = 57 pts

- 10 vaults per run: first one letter is stolen, then two, then the
  theft chains — steal one, then steal again from the survivor. The
  clue judges the last survivor standing.
- Every tile shows its letter value (Scrabble-style: K = 5, W = 4,
  Q = 10…). Score: letter points of your word plus every survivor,
  +2 per second left on the 30-second clock. Clean streaks multiply:
  ×1.5, then ×2.
- Fail any check — a non-word, a non-word survivor, or a survivor
  that misses the clue — and you take a strike. Three strikes end
  the run. Two skips per run.
- Any word whose survivor fits the clue counts — the bank's solution
  is a floor, not a cage. Words are checked against an embedded
  English wordlist.

Controls: tap tiles or type letters, **Enter** locks in, **S** skips,
**Backspace** undoes a tile, **Esc** clears the word.

## Run it

Open `game/index.html` through any static file server, for example:

```sh
python3 -m http.server --directory game
```

Add `?seed=42` for a repeatable run, or `?shot=cover&seed=7` (also
`howto`, `chain`, `end`) for the deterministic screenshot poses.
