// Boot and the turn loop: the game is turn-based, so the loop only redraws and
// answers keys. ?shot=cover|return|quest|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
//
// ?seed=N fixes the pass. Without it the seed is random; N starts a new seed.
import { DEMO_SEED, HP_MAX, STORM_TURNS } from './config.js';
import { createWorld, stepTurn, waitTurn, endRun, applyStorm, EVENT_OVER } from './world.js';
import { createInput, MOVE_KEYS } from './input.js';
import { resolveChoice } from './encounter.js';
import { useGear, gearByKey } from './gear.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEMO_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(window);
  let screen = SCREEN_TITLE;
  let gearArmed = false;

  function checkStorm() {
    const state = world.state;
    if (!state.stormed && state.turn >= STORM_TURNS) applyStorm(world, state);
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    gearArmed = false;
    announce(`Playing. Seed ${world.seed}. The storm arrives in 12 turns.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    announce(`Run over. ${world.state.outcomeTitle} Score ${world.state.outcomeScore}.`);
  }

  function handleKey(key) {
    if (screen === SCREEN_TITLE) {
      if (key === 'Enter') startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (key === 'n' || key === 'N') window.location.search = `?seed=${Math.floor(Math.random() * 100000)}`;
      return;
    }
    const state = world.state;
    if (state.outcome) {
      endGame();
      return;
    }
    // Gear: Q arms it, the next letter is the gear key (K/R/L/B).
    if (gearArmed) {
      gearArmed = false;
      const def = gearByKey(key);
      if (def) {
        useGear(world, state, def.key);
        checkStorm();
        if (state.hp <= 0) endRun(world, state, 'THE MOUNTAIN KEEPS YOU');
      }
      return;
    }
    if (key === 'q' || key === 'Q') {
      gearArmed = true;
      announce('Gear — press K crampons, R rope, L lantern, B boots.');
      return;
    }
    if (key === 'n' || key === 'N') {
      window.location.search = `?seed=${Math.floor(Math.random() * 100000)}`;
      return;
    }
    if (key === 'r' || key === 'R') {
      if (state.rations > 0 && state.hp < HP_MAX) {
        state.rations -= 1;
        state.hp = Math.min(HP_MAX, state.hp + 6);
        state.turn += 1;
        checkStorm();
        state.log.push('You eat a ration. +6 HP. 1 turn gone.');
      } else {
        state.log.push(state.rations <= 0 ? 'No rations left.' : 'Already at full health.');
      }
      return;
    }
    if (state.encounter) {
      if (key >= '1' && key <= '4') {
        resolveChoice(world, state, state.encounter, key);
        checkStorm();
        if (state.hp <= 0) endRun(world, state, 'THE MOUNTAIN KEEPS YOU');
      }
      return;
    }
    if (MOVE_KEYS[key]) {
      const [dx, dy] = MOVE_KEYS[key];
      const events = stepTurn(world, dx, dy);
      if (events & EVENT_OVER) endGame();
      return;
    }
    if (key === '.' || key === ' ') {
      const events = waitTurn(world);
      if (events & EVENT_OVER) endGame();
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    for (const key of input.takeKeys()) handleKey(key);
    renderer.draw(world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) announce('Paused — the mountain waits.');
  });

  announce('When the Mountain Calls. Press Enter to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
