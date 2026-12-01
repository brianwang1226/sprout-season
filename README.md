# Sprout Season — best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/brianwang1226/sprout-season/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/brianwang1226/sprout-season/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A gardening game: 12 beds, 5 crops, 4 seasons, 20 days. Plant seeds,
water them so they grow overnight, pull the weeds, and harvest ripe crops
for coins. Each season has a star crop that pays double; winter slows
growth. Soil moisture carries between days, the watering can refills at
dawn, and harvesting 3 crops in one day pays a bonus. Entry for the
[Make the best gardening game bounty on make.fun](https://make.fun/bounty/best-gardening-game-20261201-2200).

## Play

- `node serve.ts`, then open http://localhost:8080
- Click a bed to plant / water / harvest. 1–5 pick a seed, C takes the
  watering can, H takes the harvest basket, SPACE ends the day, P pauses,
  M mutes, R starts a new year after the year ends.
- A crop only grows overnight if its bed was watered. Water is limited
  (12 pours a day) and refills every morning at the pond.
- Radish ripens in 2 days ($4), Lettuce 3 ($6), Carrot 3 ($7), Tomato 4
  ($11), Pumpkin 5 ($18). The season's star crop pays double.

## Files

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with the vendored make.fun library.
- `serve.ts` — a tiny static server for local play.
- `game/index.html` — the page; `game/src/` is the game, plain ES modules:
  - `config.js` — crops, seasons, tuning numbers, palette
  - `rng.js` — seeded randomness, so a screenshot run replays
  - `audio.js` — synthesised WebAudio sounds, no audio files
  - `garden.js` — plots, planting, watering, growth, weeds, harvest, days
  - `render.js` — all drawing: beds, plants at every stage, the can in
    hand, inventories, the season calendar, title and year-end screens
  - `game.js` — the loop, state machine, input and screenshot setups
- `screenshots/` — four real renders of the game's own code: title,
  watering in Summer, a ripe Autumn harvest, and the year-end summary.
