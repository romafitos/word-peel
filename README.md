# Word Peel

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/romafitos/word-peel/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/romafitos/word-peel/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Peel** — peel one letter, keep it a word. A small, complete word game that runs in a desktop browser with no install and no network.

## The twist

Most word games ask you to *build* words. Word Peel asks you to take them apart: start from a 7-letter word and peel one letter at a time. Every peel must leave a real English word — peel wrong and you lose a life. Peel down to 4 letters to finish the round. Three rounds, three lives each.

`STREAMS → STREAM → STEAM → TEAM` — find the one letter that keeps it a word.

## How to play

- **Click a letter** (or press its key) to peel it off.
- **★ Golden letter** pays double points.
- **Ways forward** shows how many valid peels the word still has.
- **H** reveals a peel (-10 pts, 3 per round). **M** toggles sound. **R** restarts.
- Wrong peel: -1 life. 3 lives per round. Reach 4 letters: +50 Clean Peel bonus.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network: everything the game loads lives under `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=romafitos&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
