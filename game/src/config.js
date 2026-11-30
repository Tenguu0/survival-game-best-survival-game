// Emberfall Vale — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, and the camera scrolls a 2400x1800 world, so no rule depends on screen size.
export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1800 };
export const STEP = 1 / 60;

/** One full day lasts 90 seconds: dawn, day, dusk, then a dangerous night. */
export const DAY_LENGTH = 90;
/** Survive this many days to win the Vale. */
export const WIN_DAY = 5;

export const PLAYER = {
  radius: 16,
  speed: 230,
  maxHp: 100,
  maxHunger: 100,
  /** Hunger drained per second while playing. */
  hungerDrain: 0.45,
  /** HP lost per second while starving. */
  starveDamage: 2.5,
  /** HP regained per second while warm beside a lit campfire. */
  fireWarmth: 3,
  attackRange: 78,
  attackArc: 1.9,
  attackDamage: 34,
  attackCooldown: 0.42,
  invulnerable: 0.8,
};

export const GATHER = {
  /** Seconds of holding E (or clicking) to finish one gather. */
  channelSeconds: 0.55,
  range: 92,
  treeWood: 3,
  rockStone: 2,
  bushBerries: 2,
  glowcapYield: 1,
  /** A node regrows this many seconds after it is spent. */
  regrowSeconds: 45,
};

export const WOLF = {
  radius: 15,
  speedDay: 0,
  speedNight: 165,
  speedAlpha: 195,
  hp: 60,
  hpAlpha: 150,
  damage: 9,
  damageAlpha: 16,
  attackCooldown: 1.1,
  /** Wolves will not step inside a lit campfire's light. */
  fireKeepOut: 150,
  /** Wolves melt away at dawn. */
  dawnFleeSpeed: 260,
};

export const SCORE = {
  perWood: 5,
  perStone: 5,
  perBerry: 5,
  perGlowcap: 10,
  perDay: 60,
  perWolf: 25,
  perBuild: 20,
};

export const PALETTE = {
  skyDay: '#8ec9e8',
  skyDusk: '#e8975a',
  skyNight: '#0b1026',
  grassLight: '#7fb069',
  grassDark: '#5d9150',
  grassDry: '#a8b06a',
  groundPath: '#b99a6b',
  water: '#4f8fb5',
  treeTrunk: '#6b4a2f',
  treeCanopy: '#3f7a3a',
  treeCanopy2: '#57a047',
  rock: '#8d9299',
  rockDark: '#6e737a',
  berry: '#d64570',
  glowcap: '#7ef0c1',
  playerCloak: '#2e7d4f',
  playerHood: '#1f5c39',
  playerSkin: '#e8b98a',
  wolf: '#3a3f4d',
  wolfAlpha: '#5b2d3a',
  wolfEye: '#ff5340',
  fireCore: '#ffcf5c',
  fireMid: '#ff8c2e',
  fireOuter: '#e5492e',
  hudPanel: 'rgba(20, 26, 20, 0.82)',
  hudText: '#f4ecd8',
  hudMuted: '#c9bd9a',
  barHp: '#e5492e',
  barHunger: '#f2a93b',
  barBack: '#2c2f26',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const BEST_KEY = 'emberfall-vale.best';
