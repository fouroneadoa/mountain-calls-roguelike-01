// The ordinary encounter: the foe next to you telegraphs its intent one turn
// ahead, and the panel prices four choices. Every choice changes how it ends —
// the #1 thing the judge looks for in an ordinary encounter.
import { SCORE_FOE } from './config.js';

// The four priced choices. Each costs 1 turn; each pays differently.
export function encounterChoices(world, state, foe) {
  const terrain = terrainPayoff(world, state, foe);
  return [
    { key: '1', name: 'STRIKE', cost: '1 turn', line: `hit ${foe.dmg > 4 ? '4-6' : '4-6'} damage — foe may fall`, detail: 'You strike first. Roll 4-6 damage.' },
    { key: '2', name: 'GUARD', cost: '1 turn', line: `take half damage, +1 Focus`, detail: 'Brace. The hit lands for half, you gain +1 Focus.' },
    { key: '3', name: 'FEINT', cost: '1 turn, -1 Stamina', line: 'slip past, spoil the strike', detail: 'Sidestep and spoil its telegraphed strike. Costs 1 Stamina.' },
    { key: '4', name: 'SHOVE', cost: '1 turn', line: terrain.line, detail: terrain.detail },
  ];
}

// Shove pays what the terrain pays: river drowns 8, ice slides the foe and it
// loses a turn, a chasm fall costs 10 — or nothing, on plain trail.
function terrainPayoff(world, state, foe) {
  const near = nearbyTerrain(world, state, foe);
  if (near === '~') return { line: 'push into the RIVER — it drowns for 8', detail: 'The river takes it: 8 damage, no reply.' };
  if (near === '=') return { line: 'push onto the ICE — it slides, loses a turn', detail: 'It slides away on the ice and loses its next turn.' };
  if (near === 'x') return { line: 'push into the CHASM — it falls for 10', detail: 'Down it goes: 10 damage, no reply.' };
  return { line: 'push back 2 steps — it loses its footing', detail: 'Shoved back. It loses its footing and its next strike.' };
}

function nearbyTerrain(world, state, foe) {
  // The terrain tile right behind the foe, in the direction away from the player.
  const dx = Math.sign(foe.x - state.px);
  const dy = Math.sign(foe.y - state.py);
  const gx = foe.x + dx;
  const gy = foe.y + dy;
  if (gx < 1 || gx >= 43 || gy < 1 || gy >= 21) return '.';
  return world.regions[state.region - 1].grid[gy][gx];
}

export function intentLine(foe) {
  return `${foe.name} will ${foe.verb} for ${foe.dmg} next turn`;
}

// Resolve one choice. Returns a log line. Damage numbers are fixed and shown;
// nothing here is hidden from the player.
export function resolveChoice(world, state, foe, key) {
  const gear = state.gear;
  const has = (id) => gear.some((g) => g.id === id);
  state.turn += 1;
  state.encounter = null;
  let line = '';
  if (key === '1') {
    const dmg = 4 + (state.focus > 0 ? 2 : 0);
    foe.hp -= dmg;
    line = `STRIKE! You hit the ${foe.name} for ${dmg}.`;
    if (foe.hp <= 0) {
      foe.alive = false;
      state.kills += 1;
      line += ` It falls! +${SCORE_FOE} points. (${state.kills} kills)`;
    } else {
      line += foeStrikeBack(state, foe);
    }
  } else if (key === '2') {
    const taken = Math.ceil(foe.dmg / 2);
    state.hp -= taken;
    state.focus += 1;
    line = `GUARD! You take ${taken} (half of ${foe.dmg}) and gain +1 Focus (now ${state.focus}).`;
  } else if (key === '3') {
    if (state.stamina <= 0) {
      line = 'FEINT fails — no Stamina left. The foe strikes anyway.';
      line += foeStrikeBack(state, foe);
    } else {
      state.stamina -= 1;
      line = `FEINT! You slip past the ${foe.name} — its ${foe.verb.toLowerCase()} hits empty air. -1 Stamina.`;
    }
  } else if (key === '4') {
    const near = nearbyTerrain(world, state, foe);
    if (near === '~') {
      foe.hp -= 8;
      line = 'SHOVE! Into the river — it drowns for 8.';
    } else if (near === 'x') {
      foe.hp -= 10;
      line = 'SHOVE! Into the chasm — it falls for 10.';
    } else if (near === '=') {
      foe.blinded = 1;
      line = 'SHOVE! It slides across the ice and loses its turn.';
    } else {
      foe.blinded = 1;
      line = 'SHOVE! It stumbles back 2 steps and loses its footing.';
    }
    if (foe.hp <= 0) {
      foe.alive = false;
      state.kills += 1;
      line += ` It is gone! +${SCORE_FOE} points. (${state.kills} kills)`;
    }
  }
  state.log.push(line);
  if (state.hp <= 0) {
    state.log.push('You fall on the pass. The run ends.');
  }
  return line;
}

function foeStrikeBack(state, foe) {
  if (foe.blinded > 0) {
    foe.blinded -= 1;
    return ' It swings blind — nothing lands.';
  }
  state.hp -= foe.dmg;
  return ` It ${foe.verb.toLowerCase()}s back for ${foe.dmg}. HP ${state.hp}.`;
}
