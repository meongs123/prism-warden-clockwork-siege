[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/meongs123/prism-warden-clockwork-siege/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/meongs123/prism-warden-clockwork-siege/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# PRISM WARDEN: CLOCKWORK SIEGE

An original arcade game for [make.fun's best-arcade-game-20261201-2000 bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Defend the crystal Warden at the heart of a clockwork arena from 100 waves of mechanical raiders — and get rich doing it dangerously close to them.

## The game

You are the Prism Warden, the last guardian of a crystal tower. Clockwork raiders pour in from the arena edges to smash it. You have a prism blaster, a dash, and a parry — and one rule that makes the whole game: **kills scored close to you pay double**.

- **Graze Ring (risk-reward):** kills inside the glowing ring around you score ×2 and grow your chain twice as fast. The chain feeds a multiplier from ×1 up to ×8. Three seconds without a kill and the chain collapses.
- **7 raiders, 7 counters:** every enemy type has one specific weakness — Ironclad armour shatters to a Dash, Spitter globs bounce back off a Parry, the Swarm is swept by a Pulse shockwave, the Dasher must be killed inside the Graze Ring, the Shielder only dies from behind, the Sniper must be rushed before it locks on, and the Bomber must be popped from range so its blast hurts its friends. The in-game Field Guide (press G) lists them all.
- **Gearheart Colossus:** a giant three-phase boss storms in on every 5th wave, with radial bursts, aimed spreads, swarm summons and enraged charges — and a health bar across the top of the screen.
- **Living arena:** every wave brings a rotating hazard — lightning storm, energy surge, or a spinning floor.
- **Instant restart:** R or click restarts in under 0.1 seconds, no reload. Three lives, three credits (C inserts a coin).

## How to play

| Input | Action |
|---|---|
| WASD / arrow keys | Move |
| Mouse (hold left click) | Shoot toward the cursor |
| Space | Dash (breaks Ironclad armour, sweeps the Swarm) |
| Right click / Shift | Parry (reflects enemy shots back at them) |
| G | Field Guide — every enemy and its counter |
| R / click on game over | Instant restart (costs 1 credit) |
| C | Insert coin (+3 credits) |

Score and the live multiplier sit at the top centre, the wave number below them, lives top-left and credits top-right, and the enemy counter panel on the right. Game over shows the final score, wave reached, max chain, counter kills, graze kills and the top-5 high scores.

## Run it

No build step, no network requests, no assets to download — everything is local files under `game/`. Serve the folder with any static server and open `game/index.html` in desktop Chrome:

```sh
npx serve game
# or: python3 -m http.server --directory game
```

Deterministic screenshot scenes (seeded, same render every time): `game/index.html?scene=cover` (Wave 3 combat), `?scene=guide` (Field Guide), `?scene=boss` (Wave 5 boss), `?scene=gameover` (game over + high scores).

## Structure

- `game/src/gameLoop.js` — main loop, input, combat, wave flow, instant restart
- `game/src/counterMatrix.js` — the 7 enemies, their counters, colours and silhouettes
- `game/src/enemyRegistry.js` — wave spawning, per-kind AI, per-wave hazards
- `game/src/bossController.js` — Gearheart Colossus: phases, attack patterns, HP bar
- `game/src/comboMultiplier.js` — score, chain, ×1–×8 multiplier, Graze Ring
- `game/src/sceneStaging.js` — deterministic screenshot scenes
- `game/src/fallbackRenderer.js` — plain-canvas painter used if a render module is absent
- `game/src/isometricRenderer.js` — 2.5D diorama rendering
- `game/src/lightingFx.js` — lighting, glow and screen shake
- `game/src/arcadeHud.js` — score, lives, wave, counter strip, game-over screen
- `game/src/fieldGuideOverlay.js` — Cabinet Field Guide overlay
- `game/src/synthAudio.js` — 100% offline WebAudio sound effects

All art is drawn in code and all sound is synthesized in the browser — an original game, no borrowed assets.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` via `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
