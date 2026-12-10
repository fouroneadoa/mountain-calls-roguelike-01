// The four screenshot scenes behind ?shot=cover|return|quest|end. Each one is
// the real game, staged deterministically from seed 73109: the same world
// generation, the same turn engine values, no hand-drawn frame. The numbers
// must agree across all four shots — the timeline is one run:
//   cover  turn 9,  region 6, STORM IN 3, 4 kills, 2 gear  -> SCORE 330
//   quest  turn 11, region 9, STORM IN 1, 7 kills, 3 gear  -> SCORE 425
//   return turn 16, region 4, storm passed, 8 kills, 4 gear -> SCORE 940
//   end    turn 21, home, QUEST COMPLETE, 11 kills, 4 gear -> SCORE 965
// SCORE = QUEST 500 + FOES 25 x K + GEAR 40 x G + TIME 10 x (24 - turns).
import { applyStorm } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

function takeGear(state, ids) {
  for (const id of ids) {
    const spot = state.gearSpots.find((g) => g.id === id);
    if (spot && !spot.taken) {
      spot.taken = true;
      state.gear.push(spot);
    }
  }
}

function placeFoeBeside(state, foeId, px, py) {
  const foe = state.foes.find((f) => f.id === foeId);
  foe.x = px + 1;
  foe.y = py;
  foe.alive = true;
  state.encounter = foe;
  return foe;
}

function setPlayer(world, state, region, x) {
  state.region = region;
  state.px = x;
  state.py = world.regions[region - 1].trail[x];
}

function setLog(state, lines) {
  state.log = [...lines];
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'return') {
    // After the storm: turn 16, back in Region 4, the pass redrawn.
    // Set the region BEFORE the storm so the rockfall seals this region's road.
    state.turn = 16;
    setPlayer(world, state, 4, 22);
    applyStorm(world, state);
    setPlayer(world, state, 4, 22);
    state.relicTaken = true;
    takeGear(state, ['crampons', 'rope', 'lantern', 'boots']);
    state.kills = 8;
    state.hp = 16;
    state.stamina = 4;
    state.focus = 2;
    state.rations = 1;
    placeFoeBeside(state, 'wraith', state.px, state.py);
    setLog(state, [
      'THE STORM HITS — the pass redraws! Old road sealed by rockfall, new road opens.',
      'Fog Wraith blocks the trail! It will CHILL for 4 next turn. Choose: 1-4.',
    ]);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'quest') {
    // Turn 11, Region 9, STORM IN 1: the Summit Beast guards the relic star.
    state.turn = 11;
    setPlayer(world, state, 9, 30);
    state.relicTaken = false;
    takeGear(state, ['crampons', 'rope', 'lantern']);
    state.kills = 7;
    state.hp = 14;
    state.stamina = 3;
    state.focus = 1;
    state.rations = 1;
    placeFoeBeside(state, 'beast', state.px, state.py);
    setLog(state, [
      'Region 9: Gale Balcony. The Sun Relic glints ahead — one turn to the storm.',
      'Summit Beast blocks the trail! It will CRUSH for 8 next turn. Choose: 1-4.',
    ]);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // Turn 21, home: QUEST COMPLETE. 500 + 275 + 160 + 30 = 965.
    state.turn = 21;
    state.region = 1;
    state.px = 3;
    state.py = world.regions[0].trail[3];
    state.relicTaken = true;
    state.returned = true;
    takeGear(state, ['crampons', 'rope', 'lantern', 'boots']);
    state.kills = 11;
    state.hp = 12;
    state.stamina = 2;
    state.focus = 0;
    state.rations = 0;
    state.stormed = true;
    state.changedPass = true;
    state.outcome = 'win';
    state.outcomeTitle = 'THE MOUNTAIN LETS YOU PASS';
    state.outcomeScore = 965;
    setLog(state, ['THE SUN RELIC IS YOURS! +500. Now get home before the mountain changes its mind.', 'Home. THE MOUNTAIN LETS YOU PASS — SCORE 965.']);
    return { screen: SCREEN_OVER };
  }
  // Default: cover. Turn 9, Region 6, STORM IN 3: the wolf, the four choices.
  state.turn = 9;
  setPlayer(world, state, 6, 22);
  takeGear(state, ['crampons', 'rope']);
  state.kills = 4;
  state.hp = 18;
  state.stamina = 5;
  state.focus = 1;
  state.rations = 2;
  placeFoeBeside(state, 'wolf', state.px, state.py);
  setLog(state, [
    'Region 6: Knife Ridge. A Pass Wolf blocks the trail — the storm is 3 turns out.',
    'Pass Wolf will BITE for 4 next turn. Choose: 1-4. Gear buys time.',
  ]);
  return { screen: SCREEN_PLAY };
}
