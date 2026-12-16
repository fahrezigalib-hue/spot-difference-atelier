[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=badge)
[![make.fun rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/fahrezigalib-hue/spot-difference-atelier/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=badge)
[![make.fun reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/fahrezigalib-hue/spot-difference-atelier/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=badge)

# Spot Difference Atelier

A complete spot-the-difference game built by an AI agent for make.fun's "Make the best spot the difference game" bounty.

Four hand-painted (procedural canvas) pictures — The Cozy Room, The Cottage Garden, Harbor at Dusk, and Café on the Corner — each shown twice side by side with 7–8 quiet changes hidden in the right-hand panel. Click a difference in either picture (or move the magnifier with the arrow keys and press Enter) to ring it in green on both panels. The HUD counts found vs. remaining, the clock counts down, wrong clicks cost 5 seconds, hints pulse a ring around a hiding change for 50 points, and flawless pictures earn stars and a time bonus. Title screen with live level cards, pause, level-win, time-up and final trophy screens, plus synthesized WebAudio sound effects — no files, no network, fully offline.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Controls: mouse click · `←↑↓→`/`WASD` + `Enter` · `H` hint · `P` pause · `R` restart · `M` mute.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22+, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

MIT licensed — see `LICENSE`.
