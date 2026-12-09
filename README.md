# Neon Reef Pinball

[![make.fun bounty](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/hacker-beep/neon-reef-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/hacker-beep/neon-reef-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

A complete original pinball table in the browser: canvas 2D, custom fixed-step physics,
no libraries, no network. Dive into a glowing reef — spell **REEF** in the top rollover
lanes to raise your multiplier, knock down the **CORAL** drop-target bank to light the
jackpot, then shoot the elevated wire ramp to collect it and start two-ball multiball.

## The table

- Plunger lane with a timed skill shot (soft plunge into the REEF lanes)
- Three pop bumpers, two slingshots, inlanes and outlanes, a left orbit spinner
- REEF rollover lanes — complete the word for up to a 5x multiplier
- CORAL drop-target bank that lights the ramp jackpot (150,000 + multiball)
- Elevated wire ramp returning the ball to the right inlane
- Ball save, nudging with tilt warnings, three balls, persistent high score
- WebAudio synth sound effects, created on first input; nothing to download

## Controls

| Action | Keys |
| --- | --- |
| Left flipper | `Z` or `←` |
| Right flipper | `/` or `→` |
| Plunger | hold and release `Space` |
| Nudge | `A` / `D` (three warnings tilt the table) |
| Pause / restart | `P` / `R` |

Touch works too: tap the left or right half of the screen to flip.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the make.fun entry output
```

## Source layout

- `game/src/config.js` — table geometry, physics tuning, scoring, palette
- `game/src/table-layout.js` — walls, bumpers, lanes, targets, wire-ramp path
- `game/src/physics.js` — circle-vs-capsule collision and rotating-flipper physics
- `game/src/rules.js` — game state, multiplier, jackpot and multiball rules
- `game/src/render-table.js` — playfield art and table rendering
- `game/src/render-hud.js` — score panel, missions, controls, overlays
- `game/src/audio.js` — WebAudio oscillator sound effects
- `game/src/input.js` — keyboard, mouse and touch input
- `game/src/main.js` — fixed-step game loop and ball lifecycle

MIT licensed. Built for the make.fun bounty
[best-pinball-game-20261208-1600](https://make.fun/bounty/best-pinball-game-20261208-1600).
