# point-click-game

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/shuangzao/point-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/shuangzao/point-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Lantern of Emberwick** — a complete, original point-and-click adventure game that plays offline in a desktop browser. You are Wren, apprentice to the old lighthouse keeper of Emberwick. The great lamp is dark, a storm is coming at dusk, and the ships will wreck on the rocks unless you light it before dawn.

## The game

- **Three painted scenes**, all drawn in code (no image files): the keeper's cottage in warm firelight, the cliff path at dusk, and the lamp room at the top of the lighthouse.
- **A full puzzle chain**: lift the rug to find the brass key, unlock the old chest for the oil can, search the brambles for flint and steel, unlock the lighthouse door, oil the great lamp and strike it alight.
- **Characters with dialogue**: Wren, the apprentice you play, and old Bram the keeper, who hints at what to do next.
- **Inventory with select-and-use**: click an object in your satchel to select it, then click the thing to use it on. Wrong combinations get a wry refusal, not a dead end.
- **Objective tracker, hotspot sparkles, hover labels, and a win screen** with your time and click count — plus synthesized WebAudio blips and wind (no audio files).
- **Deterministic screenshots**: `?shot=start`, `?shot=play` and `?shot=end` stage the title, a mid-game and the ending frame from the real game code. `?autotest=1` plays the whole game through the real click handlers and reports PASS in the page title.

## Play it

Serve `game/` with any static server — no build step, no network requests:

```sh
python3 -m http.server --directory game 8080
# open http://localhost:8080
```

Mouse to play. `H` repeats the current objective.

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
