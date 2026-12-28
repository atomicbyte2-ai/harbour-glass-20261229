# Harbour Glass — Curling on the Frozen Harbour

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/atomicbyte2-ai/harbour-glass-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/atomicbyte2-ai/harbour-glass-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Eight ends of curling on a sheet frozen into a harbour at dusk: dock timber,
boats locked in the ice, string lights and a lighthouse beam. Call one of
five shots — draw, guard, takeout, freeze, raise — set the turn and the
weight, then sweep the stone home and watch the brush trail bend its line.

## What is in the game

- A full 8-end match, 8 stones a team an end, hammer and last-stone
  advantage, blank ends keeping the hammer, an extra end on a tie.
- The free-guard rule: early guards cannot be removed, and breaking it
  restores the guard and removes your stone.
- Stone physics with spin curl that bites late, sweeping that stretches
  the slide and straightens the line, and equal-mass collisions.
- Six rival skips on a harbour ladder, from ferry hand Moss Tiller to
  glass champion Vesper Lune. Each plans on the real physics and throws
  with errors sized by skill; win to unlock the next.
- Three star drills: Button Draw, Clear the House, Guard the Shot.
- House-zoom inset, last-shot replay ghost, generated WebAudio rumble,
  granite clacks, brush hiss and end bells. No audio files, no network.

## Controls

- Mouse: aim the line
- Hold SPACE or mouse: charge the weight, release to deliver
- Hold and wiggle the mouse while a stone slides: sweep
- 1-5: shot call · A/D: turn · R: replay ghost
- H: help · P: pause · M: mute
- Title screen: up/down choose a skip, Enter play, T train drills

## Run it

Serve `game/` with any static file server and open `index.html`, or hand
the entry in with Node 22:

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `dossier.json`.
