# WORDTHIEF

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/emasinves0-commits/twin-truth/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/emasinves0-commits/twin-truth/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game about survival under attack: your word must live through the theft of its letters. Every vault steals letters from the word you are building — the full word must match its clue, and the survivor left behind after the theft must still be a real word that matches its own clue.

Entry for the make.fun bounty [Build a word game people want to play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

Ten escalating vaults: the thief takes one letter, then two, then chains of thefts, then two letters and a chain together. A round brass dial tracks the vault, a wax-sealed survivor plate shows what is left of your word, letter values score your answer, a hint costs 30 points, progress pips mark the vaults you have cracked, and a next-vault chip previews what the thief will do next. The wordlist holds 13,603 words and the bank holds 55 tested entries.

## How to play

1. Read the clue and build the full word it describes.
2. Watch the thief strike: the vault takes its letters, and the survivor plate shows what remains.
3. The survivor must be a real word matching its own clue — if it is not, the vault stays locked.
4. Crack all ten vaults. Spend a hint only when the 30 points are worth less than the vault.

## Run

Open `game/index.html` in a browser, or serve the folder with any static file server. The dossier generator `main.ts` renders the entry screenshots with `node --experimental-strip-types main.ts`.
