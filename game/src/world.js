// The mountain itself: nine connected regions grown from one seed, the storm
// that redraws the pass, and the turn engine. Every move costs 1 turn;
// the storm arrives after STORM_TURNS turns and seals the old road.
import {
  DEMO_SEED, STORM_TURNS, TIME_CAP, HP_MAX, STAMINA_MAX, RATIONS_START,
  SCORE_QUEST, SCORE_FOE, SCORE_GEAR, SCORE_TIME,
  MAP_W, MAP_H, REGIONS, GEAR, FOES, QUEST_KINDS,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_QUEST = 2;
export const EVENT_STORM = 4;

// Terrain glyphs, all plain ASCII. '.' is the warm trail (only the trail uses
// it, so the road reads at a glance), ',' and '`' are hand-drawn ground texture.
const GROUND = [',', '`', ',', "'", ',', '`'];

function trailRow(rng, stormed) {
  // The trail winds across the region; the storm's trail winds differently,
  // which is what makes the changed pass visible on the map.
  const base = stormed ? rng.int(13, 17) : rng.int(5, 9);
  const rows = [];
  let y = base;
  for (let x = 0; x < MAP_W; x += 1) {
    y += rng.int(-1, 1);
    if (y < 3) y = 3;
    if (y > MAP_H - 4) y = MAP_H - 4;
    rows.push(y);
  }
  return rows;
}

function buildRegion(region, seed, stormed) {
  const rng = createRandom(seed * 31 + region.id * 977 + (stormed ? 5003 : 0));
  const grid = [];
  for (let y = 0; y < MAP_H; y += 1) {
    const row = [];
    for (let x = 0; x < MAP_W; x += 1) {
      if (y === 0 || y === MAP_H - 1 || x === 0 || x === MAP_W - 1) row.push('#');
      else if (y <= 2) row.push(rng.next() < 0.55 ? '^' : GROUND[rng.int(0, GROUND.length - 1)]);
      else row.push(GROUND[rng.int(0, GROUND.length - 1)]);
    }
    grid.push(row);
  }
  // Near layer: pines cluster on the lower slopes, denser in pine regions.
  const pineChance = region.mood === 'pines' ? 0.16 : region.mood === 'cave' ? 0.02 : 0.07;
  for (let i = 0; i < 26; i += 1) {
    const x = rng.int(2, MAP_W - 3);
    const y = rng.int(MAP_H - 7, MAP_H - 3);
    if (rng.next() < pineChance * 10 && grid[y][x] !== '.') grid[y][x] = 'T';
  }
  // The trail: a warm footpath from the west gate to the east gate.
  const rows = trailRow(rng, stormed);
  for (let x = 1; x < MAP_W - 1; x += 1) {
    grid[rows[x]][x] = '.';
    if (rows[x] + 1 < MAP_H - 1 && rng.next() < 0.5) grid[rows[x] + 1][x] = '.';
  }
  grid[rows[1]][1] = '>'; // west gate (back toward home)
  grid[rows[MAP_W - 2]][MAP_W - 2] = region.id === 9 ? '*' : '>'; // east gate, or the relic
  // One hazard band per region, laid across the trail so gear matters.
  const hz = region.hazard;
  if (hz !== 'none') {
    const hx = rng.int(14, 28);
    const hy = rows[hx];
    const glyph = hz === 'ice' ? '=' : hz === 'river' ? '~' : hz === 'fog' ? '"' : 'x';
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const gx = hx + dx;
        const gy = hy + dy;
        if (gx > 1 && gx < MAP_W - 2 && gy > 1 && gy < MAP_H - 2) grid[gy][gx] = glyph;
      }
    }
    // Keep the trail crossable: the hazard band never covers the whole width.
    grid[hy][hx] = glyph;
  }
  return { grid, trail: rows };
}

export function questForSeed(seed) {
  // Seed 73109 is the demo seed: it always recovers the Sun Relic on the Gale Balcony.
  if (seed === DEMO_SEED) return { ...QUEST_KINDS[0], target: 9, targetName: 'Gale Balcony' };
  const rng = createRandom(seed ^ 0x9e3779b9);
  const kind = QUEST_KINDS[rng.int(0, QUEST_KINDS.length - 1)];
  return { ...kind, target: 9, targetName: 'Gale Balcony' };
}

export function createWorld(seed) {
  const quest = questForSeed(seed);
  const world = {
    seed,
    quest,
    regions: REGIONS.map((r) => ({ ...r, ...buildRegion(r, seed, false) })),
    state: null,
  };
  world.reset = () => {
    const rng = createRandom(seed);
    const foes = [];
    for (const f of FOES) {
      const region = world.regions[f.region - 1];
      const x = rng.int(10, MAP_W - 12);
      const y = region.trail[x] + rng.int(-2, 2);
      foes.push({ ...f, x, y: Math.max(2, Math.min(MAP_H - 3, y)), region: f.region, alive: true, blinded: 0 });
    }
    const gearSpots = GEAR.map((g) => {
      const region = world.regions[g.region - 1];
      const x = rng.int(8, MAP_W - 10);
      return { ...g, x, y: region.trail[x], taken: false };
    });
    world.state = {
      turn: 0,
      region: 1,
      px: 3,
      py: world.regions[0].trail[3],
      hp: HP_MAX,
      stamina: STAMINA_MAX,
      focus: 0,
      rations: RATIONS_START,
      gear: [],
      kills: 0,
      relicTaken: false,
      returned: false,
      stormed: false,
      changedPass: false,
      oldTrail: null,
      newTrail: null,
      encounter: null,
      outcome: null,
      outcomeTitle: '',
      outcomeScore: 0,
      foes,
      gearSpots,
      log: [
        'You stand at the Trailhead. The storm is coming.',
        'Clue: the Sun Relic glints in Region 9, Gale Balcony. Gear opens the road: Rope.',
      ],
    };
    return world.state;
  };
  world.reset();
  return world;
}

// ---- turns, storm and score (appended to world.js) ----

export function stormIn(state) {
  return state.stormed ? 0 : Math.max(0, STORM_TURNS - state.turn);
}

export function computeScore(state, quest) {
  const questPoints = state.relicTaken ? SCORE_QUEST : 0;
  const foePoints = state.kills * SCORE_FOE;
  const gearPoints = state.gear.length * SCORE_GEAR;
  const timeLeft = Math.max(0, TIME_CAP - state.turn);
  const timePoints = timeLeft * SCORE_TIME;
  return {
    quest: questPoints, foes: foePoints, gear: gearPoints, time: timePoints,
    total: questPoints + foePoints + gearPoints + timePoints,
    timeLeft,
  };
}

export function scoreBreakdown(state, quest) {
  const s = computeScore(state, quest);
  return [
    `QUEST  ${s.quest}   (relic ${state.relicTaken ? 'recovered' : 'not yet'})`,
    `FOES   ${s.foes}   (${state.kills} kills x 25)`,
    `GEAR   ${s.gear}   (${state.gear.length}/4 gear x 40)`,
    `TIME   ${s.time}   (${s.timeLeft} turns left x 10)`,
    `TOTAL  ${s.total}`,
  ];
}

function tileAt(world, state, x, y) {
  return world.regions[state.region - 1].grid[y][x];
}

function foeAt(state, x, y) {
  return state.foes.find((f) => f.alive && f.region === state.region && f.x === x && f.y === y) || null;
}

function gearAt(state, x, y) {
  return state.gearSpots.find((g) => !g.taken && g.region === state.region && g.x === x && g.y === y) || null;
}

function hasGear(state, id) {
  return state.gear.some((g) => g.id === id);
}

// The storm hits: every region's pass is redrawn — the old road is sealed with
// rockfall and a new road opens elsewhere. The player sees it on the map.
export function applyStorm(world, state) {
  if (state.stormed) return;
  state.stormed = true;
  state.changedPass = true;
  const current = world.regions[state.region - 1];
  state.oldTrail = [...current.trail];
  for (const region of world.regions) {
    const rebuilt = buildRegion(REGIONS[region.id - 1], world.seed, true);
    region.grid = rebuilt.grid;
    region.trail = rebuilt.trail;
  }
  state.newTrail = [...world.regions[state.region - 1].trail];
  // Rockfall seals a stretch of the old road in the current region.
  const sealY = state.oldTrail[20];
  for (let x = 16; x <= 24; x += 1) {
    world.regions[state.region - 1].grid[sealY][x] = 'o';
  }
  state.log.push('THE STORM HITS — the pass redraws! Old road sealed by rockfall, new road opens.');
}

export function endRun(world, state, title) {
  const score = computeScore(state, world.quest);
  state.outcome = state.relicTaken && state.returned ? 'win' : (state.hp <= 0 ? 'dead' : 'ended');
  state.outcomeTitle = title;
  state.outcomeScore = score.total;
  return EVENT_OVER;
}

// One keyboard turn: move, bump a foe (opens the encounter), wait, or step
// through a gate. Every action costs 1 turn; the storm clock ticks down.
export function stepTurn(world, dx, dy) {
  const state = world.state;
  if (state.outcome) return EVENT_NONE;
  const nx = state.px + dx;
  const ny = state.py + dy;
  if (nx < 0 || nx >= MAP_W || ny < 0 || ny >= MAP_H) return EVENT_NONE;
  const tile = tileAt(world, state, nx, ny);
  if (tile === '#') {
    state.log.push('Rock wall. The mountain says no.');
    return EVENT_NONE;
  }
  if (tile === 'o') {
    state.log.push('Rockfall seals the old road — the storm moved the pass. Find the new road.');
    return EVENT_NONE;
  }
  const foe = foeAt(state, nx, ny);
  if (foe) {
    state.encounter = foe;
    state.log.push(`${foe.name} blocks the trail! It will ${foe.verb} for ${foe.dmg} next turn. Choose: 1-4.`);
    return EVENT_NONE; // choosing is the turn; the bump itself is free
  }
  // Hazard gating: gear decides whether the tile can be crossed at all.
  if (tile === '=' && !hasGear(state, 'crampons')) {
    state.log.push('Sheet ice — you slide back. Crampons (Frozen Tarn) would hold you.');
    return EVENT_NONE;
  }
  if (tile === 'x' && !hasGear(state, 'rope')) {
    state.log.push('A chasm crack — too wide to jump. Rope & Pitons (Pale Hollow) would cross it.');
    return EVENT_NONE;
  }
  if (tile === '~' && !hasGear(state, 'boots')) {
    state.log.push('The river is too cold and fast. River Boots (Scree Steps) would ford it.');
    return EVENT_NONE;
  }
  state.px = nx;
  state.py = ny;
  state.turn += 1;
  let events = EVENT_NONE;
  const gear = gearAt(state, nx, ny);
  if (gear) {
    gear.taken = true;
    state.gear.push(gear);
    state.log.push(`Picked up ${gear.name}! ${gear.gate}. Press ${gear.key.toUpperCase()} to use ${gear.verb}.`);
  }
  if (tile === '*' && state.region === 9 && !state.relicTaken) {
    state.relicTaken = true;
    state.log.push('THE SUN RELIC IS YOURS! +500. Now get home before the mountain changes its mind.');
    events |= EVENT_QUEST;
  }
  if (tile === '>' && state.region < 9 && nx >= MAP_W - 2) {
    state.region += 1;
    state.px = 2;
    state.py = world.regions[state.region - 1].trail[2];
    state.log.push(`Region ${state.region}: ${REGIONS[state.region - 1].name}.`);
  } else if (tile === '>' && nx <= 1) {
    if (state.region === 1) {
      if (state.relicTaken) {
        state.returned = true;
        return endRun(world, state, 'THE MOUNTAIN LETS YOU PASS');
      }
      state.log.push('Home. The trailhead. The relic is still up there.');
    } else {
      state.region -= 1;
      state.px = MAP_W - 3;
      state.py = world.regions[state.region - 1].trail[MAP_W - 3];
      state.log.push(`Back to Region ${state.region}: ${REGIONS[state.region - 1].name}. The pass looks different...`);
    }
  }
  if (!state.stormed && state.turn >= STORM_TURNS) {
    applyStorm(world, state);
    events |= EVENT_STORM;
  }
  if (state.hp <= 0) return endRun(world, state, 'THE MOUNTAIN KEEPS YOU');
  return events;
}

export function waitTurn(world) {
  const state = world.state;
  if (state.outcome) return EVENT_NONE;
  state.turn += 1;
  state.stamina = Math.min(STAMINA_MAX, state.stamina + 1);
  state.log.push('You wait, catch your breath. 1 turn gone. The storm does not wait.');
  if (!state.stormed && state.turn >= STORM_TURNS) {
    applyStorm(world, state);
    return EVENT_STORM;
  }
  return EVENT_NONE;
}
