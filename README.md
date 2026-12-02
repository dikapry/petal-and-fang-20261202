# PETAL & FANG

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/dikapry/petal-and-fang-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/dikapry/petal-and-fang-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**A botanical-noir arcade game in one screen.** You are a carnivorous flower rooted in a dark
garden. Beetles crawl in from every edge toward your maw. Aim with the mouse, click to snap your
tongue, and eat them before they bite. The bees are not food: snap one and you lose a petal. Let a
bee reach your bloom and it pollinates you for a bonus and a combo step.

- One screen, keyboard and mouse, plays offline in a desktop browser from static files
- `SCORE` at the top, three petal lives in the corner, `WAVE` counter, `COMBO` multiplier
- Crawlers, two-hit shellbacks whose carapace cracks, fast golden beetles, and bees
- Waves escalate every twelve kills, with a **NIGHT BLOOM** every fifth wave
- A catch inside the close-call ring pays half again, so the scoring rewards risk
- Instant restart, pause, mute, and a game over that shows the final score

![PETAL & FANG cover](screenshots/1-cover.jpg)

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or hand it in the way make.fun expects:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

| Input | Action |
| --- | --- |
| Move the mouse | Aim the tongue |
| Left click / `Space` | Snap |
| `P` or `Esc` | Pause |
| `R` | Replant after a game over |
| `M` | Mute |

## How it is built

`game/` is the whole game: plain static files, no build step, no network request, no library, and
every sound synthesised with WebAudio after the first click. `main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from the
vendored `vendor/makefun-game.ts`.

```
game/index.html          the page: one canvas, letterboxed to the window
game/src/main.js         boot, the loop, the keyboard map, the screenshot scenes
game/src/game.js         the rules: score, combo, waves, lives, collisions
game/src/flower.js       the bloom, its petals, its maw, the wilt
game/src/tongue.js       the snap, its reach, the aim reticle
game/src/bugs.js         crawlers, shellbacks, golden beetles
game/src/bees.js         the bees that must be let through
game/src/particles.js    pollen, shell shards, falling petals, score pops
game/src/background.js   the garden: layered leaves, light shaft, spores
game/src/hud.js          the glass: score row, petal lives, cards
game/src/render.js       the camera: composes one frame
game/src/audio.js        WebAudio synthesis, no sound files
game/src/input.js        pointer and keyboard
game/src/config.js       every number and colour
game/src/utils.js        maths, seeded random, drawing helpers
main.ts                  the hand-in
screenshots/             four real renders: cover, swarm, game over, title
```

The screenshot scenes are the game's own renderer at `?shot=cover`, `?shot=swarm`, `?shot=gameover`
and `?shot=title`, all at 1280x720.

## License

MIT. See [LICENSE](LICENSE).

Entered in make.fun's [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000)
bounty. Want to try make.fun yourself? <https://make.fun/r/ze040za7>
