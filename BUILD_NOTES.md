# BUILD NOTES — Turkey on the Loose (turkey-run-game-01)

Build: ZCode CLI (GLM-5.3-Flash) from BRIEF.md; verification, screenshots,
README and this file by the supervising agent after the build session hit
the provider's 5-hour usage cap near the end (files were already on disk).

## Deliverables checklist (per BRIEF)

- [x] `main.ts` (Node 22, kit starter structure) — validates game/ +
      screenshots/, writes dossier.json via vendor; run verified:
      `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0, dossier.json 834,403 B
      (cap 1.5 MiB), source text 103,096 / 163,840 B
- [x] `vendor/makefun-game.ts` — copied unchanged from the official kit
      (kit.tar.gz, program/v1)
- [x] `LICENSE` — MIT
- [x] `README.md` — game, controls, rules, layout, run command
- [x] `.makefun/owner.json` — wallet of the make.fun account
- [x] `game/index.html` — single file, 102,895 B, zero network requests
      (no external URLs found), zero console/page errors in all test runs
- [x] `screenshots/` — 4 real renders, JPEG, 1280x800, each < 262,144 B:
      01-title.jpg (cover), 02-gameplay.jpg, 03-caught.jpg, 04-escaped.jpg

## Game design (as built)

- Side-scrolling chase runner: turkey auto-runs right across 3 zones
  (The Farmyard / The Harvest Fields / The Woods' Edge), 1000 m to escape
- 3 lanes (↑/↓, W/S, or mouse steer), Space/click to jump, P/Esc pause,
  M mute; title screen, HUD (score / distance / lives / farmer gap bar),
  result screens for both endings with restart (Enter/Space or button)
- Farmer chases from the left; the gap bar shrinks on collisions and
  recovers on clean running; caught when hearts run out or he closes in
- Obstacles: oven, flying carving knife, fence, hay bale; golden corn +10,
  clean dodge +5, combo streaks; 3 hearts, hit = -1 heart + brief
  invincibility
- Canvas hand-drawn original art (no emoji as game art), parallax farm
  background, WebAudio synthesized sounds, fixed 1280x720 logical canvas
  with CSS scaling
- `window.TurkeyGame` debug hook (start / warp / step / caught / escaped /
  pause / resume / state) used for screenshot QA

## Verification performed (Playwright, Chromium, swiftshader)

- Load: 0 console errors, 0 page errors; TurkeyGame hook present
- Simulation runs: hazards spawn (oven/fence/hay/knife), hearts deplete,
  farmer gap moves, caught-by-hearts ending reached organically at 462 m
  and 634 m in unattended runs; escape ending reached at 1000 m with
  ending "escaped:distance", score 500
- Real keyboard input: Enter starts, ArrowDown/ArrowUp switch lanes
  (1→2→1), Space jumps (airborne, jumpHeight 102), P pauses and resumes —
  all confirmed through state()
- Screenshots captured from the game's own rendering via CDP
  (Playwright's page.screenshot stalls under swiftshader once the game
  loop runs; the title PNG was 540 KB so finals were re-encoded as
  JPEG q85, 120–175 KB each)

## Known notes

- `step(n)` in the debug hook advances roughly n seconds of game time;
  screenshot runs used step(1) increments for fine control.
- localStorage best score persists between runs on the same machine;
  screenshots were taken on a fresh profile (best 0 at title).
