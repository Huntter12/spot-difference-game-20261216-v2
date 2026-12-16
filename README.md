# The Twin Festivals — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Huntter12/spot-difference-game-20261216-v2/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Huntter12/spot-difference-game-20261216-v2/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

A bright, big-shape spot-the-difference game built for the make.fun bounty
**best-spot-the-difference-game-20261216-0400**
([bounty page](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)).
Two near-identical festival postcards fill the frame side by side under one
slim HUD bar; twelve fair differences hide in every scene — a sun that puts
its sunglasses on, a sign that misspells FIESTA, apples that turn into
oranges — never pixel noise. Found differences wear coral check-mark rings
on both twins, and a big REMAINING counter always says how many are left.
The first screen already demonstrates the game: three warm-up finds ringed,
nine still hiding.

## Scenes

1. **Sunrise Balloon Fiesta** — striped balloons over patchwork fields, a
   red barn, a windmill, a river boat and a picnic umbrella.
2. **Harbor Kite Festival** — a winking hero kite, a striped lighthouse,
   beach huts, sailboats and an ice-cream cart.
3. **Autumn Harvest Fair** — a ferris wheel at sunset, a scarecrow, string
   lights, a hay bale and a very sleepy pumpkin.

Each twin is painted by the same procedural canvas code with twelve single
conditional branches, so everything except the twelve differences is
pixel-identical — the differences are the game, not rendering noise.

## How to play

- **Click / tap** a difference in either picture to ring it on both.
- **Hold B** (or the BLINK button) for the blink comparator: the left
  picture flickers to the twin so changes jump out.
- **L** toggles the brass magnifier lens that follows your pointer.
- **H** spends one of three hints (−150 pts, −10 s) for a dashed gold ring.
- Wrong clicks cost 5 seconds and 50 points; streaks pay bonus points.
- **Arrow keys + Enter** move a keyboard crosshair and mark; **Tab** swaps
  panels; **1/2/3** choose a scene; **P** pause, **R** restart, **M** mute.
- Four minutes per scene; clearing one pays a time bonus. Clear all three
  festivals to win.

## Run it

The game is static files with no build step and no network requests. Open
`game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Screenshot states used for `screenshots/` are real frozen game states:
`?shot=cover`, `?shot=harbor`, `?shot=harvest`, `?shot=clear`.

To produce the make.fun dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and
writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.

## Tech notes

- One dependency-free ES module (`game/src/main.js`, ~1000 lines): seeded
  procedural painting, offscreen panel canvases, WebAudio synth effects.
- Deterministic deco detail (flowers, waves, confetti) is shared by both
  twins via a seeded RNG, so only the twelve intended differences differ.
- Accessible: aria-labelled canvas, live-region announcements, full
  keyboard play.
