[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Qzimoo/turkey-on-the-loose/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Qzimoo/turkey-on-the-loose/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey on the Loose

A Thanksgiving chase game built for make.fun's **turkey-run-game-01** bounty.

You are the turkey. The farmer — carving fork in hand — would like you to be
Thanksgiving dinner. Run **1000 m** across the farmyard, the harvest fields and
the woods' edge to escape. Dodge ovens, flying carving knives, fences and hay
bales, grab golden corn, and do not let him close the gap.

## Play it

Open `game/index.html` in a desktop browser. That is the whole game: one
self-contained file, no network requests, no build step.

- **Title screen** → click START or press Enter
- **↑ / ↓ or W / S** — switch lane (3 lanes)
- **Mouse** — steer between lanes, click to jump
- **Space** — jump (fences and low hazards)
- **P / Esc** — pause
- **M** — mute (all sound is synthesized live with WebAudio; there are no audio files)

## Rules

- 3 hearts. Hitting an obstacle costs a heart and a brief moment of
  invincibility — and lets the farmer gain on you.
- The **farmer gap** bar shows how close he is. Clean running pushes him back;
  collisions let him lunge.
- Golden corn **+10**, clean dodge **+5**, combo streaks multiply.
- Reach **1000 m** to escape into the woods; lose all hearts or let the farmer
  catch up and it is the result screen — with your score, distance, corn and
  best, and a one-key restart.

## Layout of this entry

- `game/index.html` — the game itself (canvas, hand-drawn original art,
  synthesized sound, fixed logical resolution with CSS scaling)
- `main.ts` — the hand-in program (Node 22, standard library only): validates
  the entry, copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored library
- `vendor/makefun-game.ts` — the official make.fun library, copied unchanged
- `screenshots/` — four real renders of the game running: title, mid-run,
  caught ending, escaped ending
- `.makefun/owner.json` — entry ownership record

Run the hand-in program with:

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
