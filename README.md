# 🌱 Sunpatch Farm

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/helloESA/sunpatch-farm/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/helloESA/sunpatch-farm/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A cosy gardening game for the [best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200) on make.fun.

Plant four crops across three seasons — Spring, Summer, Autumn — keep them
watered, harvest them ripe, and sell the harvest at the market stall. Earn
**300 coins before Autumn ends** to win the season.

## How to play

- **Click a bed** to select it, then **Plant**, **Water**, **Harvest** or
  **Clear** from the action bar.
- **Seeds** cost coins; buy them in the Seed Shop. Carrots flip fast,
  pumpkins are the slow jackpot.
- **Water** with the watering can (25 per bed). Click the **well** to refill.
  Rain waters every bed for free.
- **In-season crops sell for +50%** — plant what the season rewards.
- A thirsty bed stalls, then withers. A ripe bed says **READY!**
- Keys: `1–4` pick a seed, `W` water, `H` harvest, `P` pause,
  `Enter` to play again after the season ends.

## Run it

```sh
node serve.mjs
# open http://localhost:8080
```

No build step, no network requests: `game/` is plain static files.

## Layout

- `game/index.html` — the page, one 1280×720 canvas
- `game/src/config.js` — crops, seasons, prices, palette
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/world.js` — beds, growth, weather, days/seasons, economy, score
- `game/src/render.js` — the garden scene, panels, calendar, summary screen
- `game/src/input.js` — pointer + keyboard
- `game/src/shots.js` — staged scenes for the screenshots
- `game/src/main.js` — fixed 1/60 s loop, `window.__shotReady`
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

## Screenshots

`1-start.png` title over an empty spring garden · `2-play.png` mid-season
watering · `3-harvest.png` harvest day with a full basket ·
`4-end.png` the end-of-season summary.

## License

MIT — see [LICENSE](LICENSE).
