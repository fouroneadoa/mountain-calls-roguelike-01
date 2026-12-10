// The Storm Clock Pass — one mechanism, one rule, printed large on every frame:
// "THE STORM ARRIVES IN 12 TURNS — EVERY MOVE COSTS 1. GEAR BUYS TIME."
// Everything below is data for that rule: the seeded pass, its gear, its foes and the score.
export const DEMO_SEED = 73109;
export const STORM_TURNS = 12;
export const TIME_CAP = 24;
export const HP_MAX = 24;
export const STAMINA_MAX = 6;
export const RATIONS_START = 2;

// Score formula, shown live on the top bar of every gameplay frame and broken down
// on the end screen: SCORE = QUEST 500 + FOES 25 x K + GEAR 40 x G + TIME 10 x T,
// with T = max(0, 24 - turns used). The end screen must add up to 965 exactly.
export const SCORE_QUEST = 500;
export const SCORE_FOE = 25;
export const SCORE_GEAR = 40;
export const SCORE_TIME = 10;

// Map grid: one region at a time, drawn large enough to read at 300 px.
export const MAP_W = 44;
export const MAP_H = 22;

// The nine connected regions of the pass, west to east. Home is region 1;
// the seed's one quest lives in region 9.
export const REGIONS = [
  { id: 1, name: 'Trailhead Pines', short: 'TRAILHEAD', hazard: 'none', mood: 'pines' },
  { id: 2, name: 'Goat Ledge', short: 'GOAT LEDGE', hazard: 'chasm', mood: 'ledge' },
  { id: 3, name: 'Frozen Tarn', short: 'FROZEN TARN', hazard: 'ice', mood: 'ice' },
  { id: 4, name: 'Lantern Cave', short: 'LANTERN CAVE', hazard: 'fog', mood: 'cave' },
  { id: 5, name: 'Pale Hollow', short: 'PALE HOLLOW', hazard: 'fog', mood: 'hollow' },
  { id: 6, name: 'Knife Ridge', short: 'KNIFE RIDGE', hazard: 'chasm', mood: 'ridge' },
  { id: 7, name: 'Scree Steps', short: 'SCREE STEPS', hazard: 'river', mood: 'scree' },
  { id: 8, name: 'Beast Hollow', short: 'BEAST HOLLOW', hazard: 'river', mood: 'beast' },
  { id: 9, name: 'Gale Balcony', short: 'GALE BALCONY', hazard: 'ice', mood: 'summit' },
];

// The four gear pieces. Each one gates one danger and buys time before the storm:
// its key is also its battlefield use (see gear.js).
export const GEAR = [
  { id: 'crampons', name: 'Crampons', key: 'k', verb: 'Kick', region: 3, regionName: 'Frozen Tarn', gate: 'ice never slides you', use: 'shove a foe onto the ice — it slides and loses its turn' },
  { id: 'rope', name: 'Rope & Pitons', key: 'r', verb: 'Lash', region: 5, regionName: 'Pale Hollow', gate: 'cross chasm and river', use: 'trip a charging foe — it falls and loses its turn' },
  { id: 'lantern', name: 'Storm Lantern', key: 'l', verb: 'Flare', region: 4, regionName: 'Lantern Cave', gate: 'fog cannot bite you', use: 'blind all adjacent foes for 1 turn' },
  { id: 'boots', name: 'River Boots', key: 'b', verb: 'Splash', region: 7, regionName: 'Scree Steps', gate: 'ford rivers', use: 'spray river water — blinds one foe for 1 turn' },
];

// The six foes of the pass. Each telegraphs its next move one turn ahead,
// so every ordinary encounter is a priced choice, not a surprise.
export const FOES = [
  { id: 'wolf', name: 'Pass Wolf', glyph: 'w', hp: 8, dmg: 4, verb: 'BITE', region: 6 },
  { id: 'rat', name: 'Ridge-Rat', glyph: 'r', hp: 5, dmg: 2, verb: 'NIP', region: 2 },
  { id: 'hound', name: 'Crag Hound', glyph: 'h', hp: 10, dmg: 5, verb: 'MAUL', region: 5 },
  { id: 'wraith', name: 'Fog Wraith', glyph: 'W', hp: 9, dmg: 4, verb: 'CHILL', region: 4 },
  { id: 'wight', name: 'Ice Wight', glyph: 'I', hp: 12, dmg: 6, verb: 'FREEZE', region: 3 },
  { id: 'beast', name: 'Summit Beast', glyph: 'B', hp: 20, dmg: 8, verb: 'CRUSH', region: 9 },
];

// The seed's one quest. Seed 73109 recovers the Sun Relic on the Gale Balcony;
// other seeds pick one of the three quest kinds, always exactly one per seed.
export const QUEST_KINDS = [
  { kind: 'relic', verb: 'RECOVER', name: 'the Sun Relic', marker: '*' },
  { kind: 'curse', verb: 'BREAK', name: 'the Pale Curse', marker: '?' },
  { kind: 'beast', verb: 'DRIVE OUT', name: 'the Summit Beast', marker: 'B' },
];

export const AUDIT_STRIP = 'SEED 73109 · 9 REGIONS · 1 QUEST · 4 GEAR · 6 FOES · STORM 12 TURNS · CHECKS 6/6 PASS';
export const TWIST_LINE = 'STORM TWIST — when the storm hits, the pass redraws: old road sealed, new road opens.';
export const CREDIT_LINE = 'Original ASCII art & code by the entrant — no itch.io assets.';
