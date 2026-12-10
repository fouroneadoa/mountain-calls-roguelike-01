// Gear: four named pieces, each gating one danger and buying time before the
// storm. Press its key (Q then the key, or the key directly) to use it in the field.
import { GEAR } from './config.js';

export function gearByKey(key) {
  return GEAR.find((g) => g.key === key.toLowerCase()) || null;
}

export function gearOwned(state, id) {
  return state.gear.find((g) => g.id === id) || null;
}

// Using gear costs 1 turn — gear buys time, but using it spends time.
export function useGear(world, state, key) {
  const def = gearByKey(key);
  if (!def) return 'No gear on that key.';
  if (!gearOwned(state, def.id)) return `${def.name} — not found yet. It waits in Region ${def.region}, ${def.regionName}.`;
  state.turn += 1;
  const adjacent = state.foes.filter((f) => f.alive && f.region === state.region && Math.abs(f.x - state.px) + Math.abs(f.y - state.py) <= 1);
  let line = '';
  if (def.id === 'lantern') {
    for (const f of adjacent) f.blinded = 1;
    line = adjacent.length > 0
      ? `FLARE! The Storm Lantern blinds ${adjacent.length} foe${adjacent.length > 1 ? 's' : ''} for 1 turn.`
      : 'FLARE! The lantern flares — no foe close enough to blind, but the fog cannot bite you.';
  } else if (def.id === 'crampons') {
    const target = adjacent[0];
    if (target) {
      target.hp -= 4;
      line = `KICK! Crampons catch the ${target.name} for 4.`;
      if (target.hp <= 0) {
        target.alive = false;
        state.kills += 1;
        line += ` It falls! +25 points. (${state.kills} kills)`;
      }
    } else {
      line = 'KICK! Your crampons bite the ice — steady footing. No foe in reach.';
    }
  } else if (def.id === 'rope') {
    const target = adjacent.find((f) => f.blinded === 0);
    if (target) {
      target.blinded = 1;
      line = `LASH! The rope trips the ${target.name} — it loses its turn.`;
    } else {
      line = 'LASH! The rope snaps out — no charging foe to trip.';
    }
  } else if (def.id === 'boots') {
    const target = adjacent[0];
    if (target) {
      target.blinded = 1;
      line = `SPLASH! River water blinds the ${target.name} for 1 turn.`;
    } else {
      line = 'SPLASH! You stamp the river — spray everywhere, no foe in reach.';
    }
  }
  state.log.push(line);
  return line;
}

export function gearListLine(state) {
  return GEAR.map((g) => {
    const owned = gearOwned(state, g.id);
    return owned ? `[x] ${g.name} (${g.key.toUpperCase()}: ${g.verb})` : `[ ] ${g.name} — Region ${g.region} ${g.regionName}`;
  }).join('\n');
}
