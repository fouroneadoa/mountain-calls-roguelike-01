# When the Mountain Calls — The Storm Clock Pass

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/fouroneadoa/mountain-calls-roguelike-01/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/fouroneadoa/mountain-calls-roguelike-01/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

A seeded 9-region ASCII roguelike. One adventurer `@`, one quest per seed, one
true clue — and one rule, printed large on every frame:

> **THE STORM ARRIVES IN 12 TURNS — EVERY MOVE COSTS 1. GEAR BUYS TIME.**

When the storm hits, the pass redraws: the old road is sealed by rockfall and a
new road opens. Walk back and the mountain is not the place you left.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play with the keyboard:

- **Arrows / WASD / HJKL** — move and bump (every move costs 1 turn)
- **`.`** — wait a turn
- **1–4** — answer an encounter: STRIKE, GUARD, FEINT, SHOVE (each priced; the
  foe telegraphs its intent one turn ahead, and shove pays what the terrain pays)
- **Q then K / R / L / B** — use gear: Crampons kick, Rope lash, Lantern flare,
  River Boots splash
- **R** — eat a ration (+6 HP)
- **N** — new seed

## The run

- **9 regions**, west to east: Trailhead Pines, Goat Ledge, Frozen Tarn,
  Lantern Cave, Pale Hollow, Knife Ridge, Scree Steps, Beast Hollow, Gale Balcony.
- **1 quest per seed**: recover the Sun Relic (seed 73109), break the Pale Curse,
  or drive out the Summit Beast. The clue on screen is true: the relic glints in
  Region 9, Gale Balcony.
- **4 gear pieces**, each gating one danger: Crampons (ice), Rope & Pitons
  (chasm/river), Storm Lantern (fog), River Boots (river).
- **6 foes**, each with a named intent: Pass Wolf, Ridge-Rat, Crag Hound,
  Fog Wraith, Ice Wight, Summit Beast.
- **Score** (live on the top bar, broken down at the end):
  `SCORE = QUEST 500 + FOES 25×K + GEAR 40×G + TIME 10×T`, with
  `T = max(0, 24 − turns used)`. Death ends the run and reports its outcome.

## Screenshots

Four real renders of the game's own code (seed 73109): the cover at turn 9 on
Knife Ridge with the storm 3 turns out, the return at turn 16 after the storm
redrew the pass, the quest at turn 11 on the Gale Balcony, and the end screen
— SCORE 965 = 500 + 275 + 160 + 30.

## Credit

Original ASCII art & code by the entrant for this bounty — no itch.io assets, no libraries.
