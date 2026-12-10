// The look: one storm-dusk mountain world, drawn in ASCII on a 1280x720 canvas.
// Slate-blue night, gold lightning accent, @ big and bright at the centre, the
// quest star gold, three depth layers (far peaks ^, near pines T, warm trail .),
// hand-drawn ground texture (., `) and one directed light: gold from the storm.
import {
  MAP_W, MAP_H, REGIONS, GEAR, HP_MAX, STAMINA_MAX,
  AUDIT_STRIP, TWIST_LINE, CREDIT_LINE,
} from './config.js';
import { stormIn, computeScore, scoreBreakdown } from './world.js';
import { encounterChoices, intentLine } from './encounter.js';
import { gearListLine } from './gear.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const W = 1280;
const H = 720;
const CELL_W = 16;
const CELL_H = 20;
const MAP_X = 16;
const MAP_Y = 128;
const PANEL_X = 748;
const PANEL_W = 520;
const MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';

const COLORS = {
  bg: '#141e2c', bg2: '#0d1520', panel: '#1c2836', panelEdge: '#33465e',
  gold: '#ffd75e', goldDim: '#c9a86a', red: '#ff6a4d', orange: '#ff9a3d',
  text: '#dfe8f2', muted: '#8fa3b8', trail: '#c9a86a', grass: '#5f7d5a',
  pine: '#4d8a5f', peak: '#93a5bb', river: '#4a90c0', ice: '#a8d8e8',
  chasm: '#e05a4d', wall: '#42566b', rockfall: '#d07030', foe: '#ff7a5e',
  relic: '#ffe98a', hp: '#7dd87d', danger: '#ff5a3c',
};

const GLYPH_COLOR = {
  '.': COLORS.trail, ',': COLORS.grass, '`': '#6b7d6b', 'T': COLORS.pine,
  '^': COLORS.peak, '~': COLORS.river, '=': COLORS.ice, 'x': COLORS.chasm,
  '#': COLORS.wall, 'o': COLORS.rockfall, '>': COLORS.goldDim, '*': COLORS.relic,
  '"': '#9fb8c8',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { font = '15px ' + MONO, color = COLORS.text, align = 'left', bold = false } = {}) {
  ctx.font = (bold ? 'bold ' : '') + font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawTopBar(ctx, world, screen) {
  const state = world.state;
  const score = computeScore(state, world.quest);
  ctx.fillStyle = '#0a1220';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(0, 46, W, 2);
  text(ctx, 'THE STORM CLOCK PASS', 16, 31, { font: '20px ' + MONO, color: COLORS.gold, bold: true });
  const region = REGIONS[state.region - 1];
  text(ctx, `SEED ${world.seed}  ·  REGION ${state.region}/9 ${region.name.toUpperCase()}`, 640, 30, { font: '15px ' + MONO, color: COLORS.text, align: 'center' });
  text(ctx, `SCORE ${score.total}`, 1264, 31, { font: '20px ' + MONO, color: COLORS.gold, bold: true, align: 'right' });
}

// The storm clock is the LARGEST text on every gameplay frame.
function drawStormBanner(ctx, world) {
  const state = world.state;
  ctx.fillStyle = state.stormed ? '#2a1a12' : '#241a08';
  ctx.fillRect(0, 48, W, 46);
  ctx.strokeStyle = state.stormed ? COLORS.rockfall : COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 49, W - 2, 44);
  const line = state.stormed
    ? '⛈  STORM HAS HIT — THE PASS HAS CHANGED  ·  EVERY MOVE COSTS 1'
    : `⛈  STORM IN ${stormIn(state)} ${stormIn(state) === 1 ? 'TURN' : 'TURNS'}  —  EVERY MOVE COSTS 1  ·  GEAR BUYS TIME`;
  text(ctx, line, 640, 80, { font: 'bold 30px ' + MONO, color: state.stormed ? COLORS.orange : COLORS.gold, align: 'center' });
}

function drawAuditStrip(ctx, world) {
  text(ctx, AUDIT_STRIP, 640, 112, { font: '13px ' + MONO, color: COLORS.muted, align: 'center' });
}

function drawMap(ctx, world) {
  const state = world.state;
  const region = world.regions[state.region - 1];
  ctx.fillStyle = '#0e1826';
  ctx.fillRect(MAP_X - 4, MAP_Y - 4, MAP_W * CELL_W + 8, MAP_H * CELL_H + 8);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.strokeRect(MAP_X - 4.5, MAP_Y - 4.5, MAP_W * CELL_W + 9, MAP_H * CELL_H + 9);
  text(ctx, `REGION ${state.region} — ${region.name.toUpperCase()}`, MAP_X, MAP_Y - 12, { font: 'bold 15px ' + MONO, color: COLORS.text });
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const g = region.grid[y][x];
      ctx.font = '16px ' + MONO;
      ctx.fillStyle = GLYPH_COLOR[g] || COLORS.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(g, MAP_X + x * CELL_W + 2, MAP_Y + y * CELL_H + 16);
    }
  }
  // Gear spots waiting on the trail.
  for (const g of state.gearSpots) {
    if (g.taken || g.region !== state.region) continue;
    text(ctx, 'g', MAP_X + g.x * CELL_W + 2, MAP_Y + g.y * CELL_H + 16, { font: 'bold 16px ' + MONO, color: COLORS.gold });
  }
  // Foes: red glyph + a red telegraph X on the tile they will strike.
  for (const f of state.foes) {
    if (!f.alive || f.region !== state.region) continue;
    const fx = MAP_X + f.x * CELL_W;
    const fy = MAP_Y + f.y * CELL_H;
    ctx.fillStyle = 'rgba(255, 60, 40, 0.25)';
    ctx.fillRect(fx, fy + 2, CELL_W, CELL_H - 2);
    text(ctx, f.glyph, fx + 2, fy + 16, { font: 'bold 16px ' + MONO, color: COLORS.foe });
    text(ctx, 'X', fx + 2, fy + 16, { font: 'bold 10px ' + MONO, color: COLORS.danger });
  }
  // The adventurer: big, bright, at the centre of the world.
  const px = MAP_X + state.px * CELL_W;
  const py = MAP_Y + state.py * CELL_H;
  ctx.fillStyle = 'rgba(255, 215, 94, 0.30)';
  ctx.fillRect(px - 2, py, CELL_W + 4, CELL_H);
  text(ctx, '@', px + 1, py + 17, { font: 'bold 19px ' + MONO, color: '#fff3c0' });
}

// The 9-region mini-map under the main map: current region gold, quest star,
// home marked, and the changed pass drawn in after the storm.
function drawMiniMap(ctx, world) {
  const state = world.state;
  const y = MAP_Y + MAP_H * CELL_H + 22;
  text(ctx, 'THE PASS — 9 REGIONS', MAP_X, y - 4, { font: 'bold 13px ' + MONO, color: COLORS.muted });
  const bw = 74;
  const bh = 26;
  for (let i = 0; i < 9; i += 1) {
    const x = MAP_X + i * (bw + 4);
    const isCurrent = state.region === i + 1;
    const isQuest = world.quest.target === i + 1;
    ctx.fillStyle = isCurrent ? '#3a2f10' : '#16202e';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = isCurrent ? COLORS.gold : COLORS.panelEdge;
    ctx.lineWidth = isCurrent ? 2 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
    let label = `${i + 1}`;
    if (i === 0) label += ' HOME';
    if (isQuest) label += ' ★';
    text(ctx, label, x + bw / 2, y + 18, { font: 'bold 12px ' + MONO, color: isCurrent ? COLORS.gold : COLORS.text, align: 'center' });
  }
  if (state.changedPass) {
    text(ctx, 'PASS CHANGED: old road sealed (o), new road open — see BEFORE → AFTER →', MAP_X, y + 44, { font: 'bold 13px ' + MONO, color: COLORS.orange });
  }
}

// ---- panel, log, end screen (appended to render.js) ----

function panelSection(ctx, x, y, title, color) {
  text(ctx, title, x, y, { font: 'bold 14px ' + MONO, color: color || COLORS.gold });
  return y + 20;
}

function drawPanel(ctx, world) {
  const state = world.state;
  const score = computeScore(state, world.quest);
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, PANEL_X, MAP_Y - 4, PANEL_W, 508, 6);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, PANEL_X + 0.5, MAP_Y - 4.5, PANEL_W, 508, 6);
  ctx.stroke();
  let y = MAP_Y + 16;
  const px = PANEL_X + 16;
  const pw = PANEL_W - 32;

  // Quest + true clue, always visible.
  y = panelSection(ctx, px, y, 'QUEST — ONE PER SEED');
  text(ctx, `${world.quest.verb} ${world.quest.name.toUpperCase()} ★`, px, y, { font: 'bold 16px ' + MONO, color: COLORS.relic });
  y += 20;
  text(ctx, 'Clue: the Sun Relic glints in Region 9,', px, y, { font: '14px ' + MONO, color: COLORS.text });
  y += 17;
  text(ctx, 'Gale Balcony. Gear opens the road: Rope.', px, y, { font: '14px ' + MONO, color: COLORS.text });
  y += 24;

  // Twist panel: badge + one line — on the return frame it becomes the
  // BEFORE → AFTER drawing of the changed pass.
  if (state.changedPass && state.oldTrail && state.newTrail) {
    ctx.fillStyle = '#2a1a08';
    ctx.fillRect(px - 6, y - 16, pw + 12, 80);
    ctx.strokeStyle = COLORS.gold;
    ctx.strokeRect(px - 5.5, y - 15.5, pw + 11, 79);
    text(ctx, '⛈ STORM TWIST — THE PASS CHANGED', px, y, { font: 'bold 14px ' + MONO, color: COLORS.gold });
    y += 20;
    drawTrailStrip(ctx, px, y, pw, state.oldTrail, 'BEFORE — old road', COLORS.rockfall, true, state);
    y += 24;
    drawTrailStrip(ctx, px, y, pw, state.newTrail, 'AFTER — new road', COLORS.hp, false, state);
    y += 36;
  } else {
    ctx.fillStyle = '#2a1a08';
    ctx.fillRect(px - 6, y - 16, pw + 12, 44);
    ctx.strokeStyle = COLORS.gold;
    ctx.strokeRect(px - 5.5, y - 15.5, pw + 11, 43);
    text(ctx, '⛈ STORM TWIST', px, y, { font: 'bold 14px ' + MONO, color: COLORS.gold });
    y += 18;
    text(ctx, 'Storm redraws the pass: old road sealed,', px, y, { font: '13px ' + MONO, color: COLORS.text });
    y += 18;
    text(ctx, 'new road opens. Watch the map change.', px, y, { font: '13px ' + MONO, color: COLORS.text });
    y += 30;
  }

  // The ordinary encounter: intent + four priced choices.
  const foe = state.encounter;
  y = panelSection(ctx, px, y, 'ENCOUNTER — TACTICAL CHOICE', COLORS.red);
  if (foe) {
    text(ctx, intentLine(foe), px, y, { font: 'bold 15px ' + MONO, color: COLORS.red });
    y += 20;
    const choices = encounterChoices(world, state, foe);
    for (const c of choices) {
      text(ctx, `[${c.key}] ${c.name} — ${c.line}`, px, y, { font: '13px ' + MONO, color: COLORS.text });
      y += 18;
    }
    text(ctx, 'Each choice costs 1 turn. The storm does not wait.', px, y, { font: '12px ' + MONO, color: COLORS.muted });
    y += 20;
  } else {
    text(ctx, 'No foe beside you. Move (arrows/WASD)', px, y, { font: '14px ' + MONO, color: COLORS.text });
    y += 18;
    text(ctx, '— bump a foe to open its choices.', px, y, { font: '14px ' + MONO, color: COLORS.text });
    y += 20;
  }

  // Gear: what you carry gates what you can do.
  y = panelSection(ctx, px, y, `GEAR ${state.gear.length}/4 — GATES DANGER`);
  const lines = gearListLine(state).split('\n');
  for (const line of lines) {
    const owned = line.startsWith('[x]');
    text(ctx, line, px, y, { font: '12px ' + MONO, color: owned ? COLORS.hp : COLORS.muted });
    y += 16;
  }
  y += 4;
  text(ctx, '[Q] gear key: K kick · R lash · L flare · B splash', px, y, { font: '12px ' + MONO, color: COLORS.muted });
  y += 22;

  // Vitals + live score formula.
  y = panelSection(ctx, px, y, 'ADVENTURER');
  text(ctx, `HP ${state.hp}/${HP_MAX}   STAMINA ${state.stamina}/${STAMINA_MAX}   FOCUS ${state.focus}   RATIONS ${state.rations} (R: eat +6)`, px, y, { font: '13px ' + MONO, color: state.hp <= 8 ? COLORS.red : COLORS.text });
  y += 19;
  text(ctx, `TURN ${state.turn}   KILLS ${state.kills}   QUEST ${score.quest} · FOES ${score.foes} · GEAR ${score.gear} · TIME ${score.time} = ${score.total}`, px, y, { font: '12px ' + MONO, color: COLORS.gold });
}

// One mini trail strip for the BEFORE → AFTER panel: the trail as a dotted line,
// with rockfall 'o' marks where the storm sealed the old road.
function drawTrailStrip(ctx, x, y, w, trail, label, color, sealed, state) {
  text(ctx, label, x, y, { font: 'bold 12px ' + MONO, color });
  const x0 = x + 150;
  const span = 170;
  for (let i = 0; i < MAP_W; i += 1) {
    const sx = x0 + (i / MAP_W) * span;
    const sy = y - 4 + ((trail[i] - 3) / (MAP_H - 6)) * 10;
    ctx.fillStyle = color;
    ctx.fillRect(sx, sy, 3, 3);
  }
  if (sealed) {
    text(ctx, 'rockfall seals it', x + 340, y, { font: '12px ' + MONO, color: COLORS.rockfall });
  } else {
    text(ctx, 'new road open', x + 340, y, { font: '12px ' + MONO, color: COLORS.hp });
  }
}

function drawLog(ctx, world) {
  const state = world.state;
  const y0 = 648;
  ctx.fillStyle = '#0a1220';
  ctx.fillRect(0, 636, W, 84);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(0, 636, W, 1);
  const lines = state.log.slice(-2);
  lines.forEach((line, i) => {
    text(ctx, line.length > 150 ? line.slice(0, 147) + '...' : line, 16, y0 + i * 20, { font: '14px ' + MONO, color: i === lines.length - 1 ? COLORS.text : COLORS.muted });
  });
  text(ctx, 'LEGEND: @ you · ★ relic · w wolf · ~ river · = ice · x chasm · o rockfall · > gate', 16, 700, { font: '12px ' + MONO, color: COLORS.muted });
  text(ctx, CREDIT_LINE, 1264, 700, { font: '12px ' + MONO, color: COLORS.muted, align: 'right' });
}

function drawEnd(ctx, world) {
  const state = world.state;
  const score = computeScore(state, world.quest);
  ctx.fillStyle = COLORS.bg2;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(0, 0, W, 3);
  // A peak ridge above and below, so the trophy frame is a mountain, not a void.
  text(ctx, '^  ^^^  ^  ^^^^  ^  ^^  ^^^  ^  ^^^^  ^  ^^  ^^^  ^  ^^^^  ^  ^^  ^^^', 640, 66, { font: '20px ' + MONO, color: '#2c3e55', align: 'center' });
  text(ctx, '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .', 640, 648, { font: '16px ' + MONO, color: COLORS.goldDim, align: 'center' });
  text(ctx, state.outcomeTitle || 'THE MOUNTAIN LETS YOU PASS', 640, 120, { font: 'bold 44px ' + MONO, color: COLORS.gold, align: 'center' });
  text(ctx, state.outcome === 'win' ? 'QUEST COMPLETE — the Sun Relic is home.' : 'The run ends on the pass.', 640, 158, { font: '18px ' + MONO, color: COLORS.text, align: 'center' });
  text(ctx, `SCORE ${score.total}`, 640, 260, { font: 'bold 84px ' + MONO, color: COLORS.gold, align: 'center' });
  const lines = scoreBreakdown(state, world.quest);
  let y = 320;
  for (const line of lines) {
    const isTotal = line.startsWith('TOTAL');
    text(ctx, line, 640, y, { font: (isTotal ? 'bold 24px ' : '20px ') + MONO, color: isTotal ? COLORS.gold : COLORS.text, align: 'center' });
    y += 34;
  }
  text(ctx, `TURNS ${state.turn}   KILLS ${state.kills}   GEAR ${state.gear.length}/4   SEED ${world.seed}   9 REGIONS   1 QUEST`, 640, 540, { font: '16px ' + MONO, color: COLORS.muted, align: 'center' });
  text(ctx, 'THE STORM CLOCK PASS — every move cost 1, gear bought the time.', 640, 576, { font: '16px ' + MONO, color: COLORS.text, align: 'center' });
  text(ctx, 'Press N for a new seed.  ·  ' + CREDIT_LINE, 640, 690, { font: '13px ' + MONO, color: COLORS.muted, align: 'center' });
}

function drawTitle(ctx, world) {
  const state = world.state;
  ctx.fillStyle = 'rgba(10, 18, 32, 0.95)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'WHEN THE MOUNTAIN CALLS', 640, 220, { font: 'bold 52px ' + MONO, color: COLORS.gold, align: 'center' });
  text(ctx, 'THE STORM CLOCK PASS', 640, 272, { font: 'bold 28px ' + MONO, color: COLORS.text, align: 'center' });
  text(ctx, 'THE STORM ARRIVES IN 12 TURNS — EVERY MOVE COSTS 1. GEAR BUYS TIME.', 640, 330, { font: 'bold 20px ' + MONO, color: COLORS.orange, align: 'center' });
  text(ctx, 'Arrows / WASD / HJKL move · . wait · 1-4 encounter choices · Q gear · R eat · N new seed', 640, 400, { font: '16px ' + MONO, color: COLORS.text, align: 'center' });
  text(ctx, `Seed ${world.seed} · 9 regions · 1 quest: ${world.quest.verb} ${world.quest.name} · Press Enter to climb`, 640, 440, { font: '16px ' + MONO, color: COLORS.muted, align: 'center' });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(world, screen) {
      // Storm-dusk backdrop: slate-blue gradient + faint hand-drawn texture.
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#1b2839');
      grad.addColorStop(1, '#0d1520');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      if (screen === SCREEN_OVER) {
        drawEnd(ctx, world);
        return;
      }
      drawTopBar(ctx, world, screen);
      drawStormBanner(ctx, world);
      drawAuditStrip(ctx, world);
      drawMap(ctx, world);
      drawMiniMap(ctx, world);
      drawPanel(ctx, world);
      drawLog(ctx, world);
      if (screen === SCREEN_TITLE) drawTitle(ctx, world);
    },
  };
}
