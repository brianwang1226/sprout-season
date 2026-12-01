# 🌱 Sprout Season — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/brianwang1226/sprout-season/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/brianwang1226/sprout-season/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A make.fun entry for **Make the best gardening game**
([best-gardening-game-20261201-2200](https://make.fun/competitions/best-gardening-game-20261201-2200)):
an original, complete gardening game that runs offline in a desktop browser
from static files — no network requests, no libraries, keyboard + mouse.

## How to play

Grow a garden through four seasons — 20 days, 5 crops, 1 watering can.

- **Plant** a seed in a bed (keys `1`, seeds `Q/W/E/R/T`).
- **Water** it (`2`) — damp soil grows the crop overnight, and moisture carries
  between days. The can holds 12 pours and refills at dawn.
- **Pull weeds** (`4`) — weeds sprout at dawn and block growth.
- **Harvest** (`3`) when a crop says READY! — each season has a star crop that
  pays double (Spring Lettuce, Summer Tomato, Autumn Pumpkin, Winter Carrot),
  and winter makes every crop need one extra day.
- Harvest 3 crops in one day for a **+$5 bonus**. `Enter` ends the day,
  `M` mutes the sound.

Crops: Radish 2 days $4 · Lettuce 3 days $6 · Carrot 3 days $7 ·
Tomato 4 days $11 · Pumpkin 5 days $18. Start with $20 and a pocket of seeds;
buy more seeds with your harvest coins.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with the kit's `buildDossier`.
- `game/index.html` + `game/style.css` — the page around the canvas.
- `game/src/config.js` — crops, seasons, tuning, palette.
- `game/src/rng.js` — seeded randomness (deterministic screenshots).
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files.
- `game/src/garden.js` — plots, planting, watering, growth, weeds, harvest, days.
- `game/src/render.js` — all canvas drawing: beds, plants at every stage,
  watering can, inventories, season calendar, title and year-end screens.
- `game/src/game.js` — loop, state machine, input, screenshot setups.
- `screenshots/` — 4 renders of the game's own code (1280×720 JPEG):
  title over a planted garden, summer watering, autumn harvest, year-end summary.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

Screenshots are deterministic: `?shot=start|play|harvest|end&seed=20261201`.
