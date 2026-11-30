// Emberfall Vale — crafting and building. Gathering leads here: wood and stone
// become a campfire (light that keeps the wolves out), a wall (a place to stand
// behind) and spikes (teeth for the dark). Every build spends wood you could
// have burned instead — light now, or walls for later.
import { SCORE } from './config.js';
import { spendResources } from './inventory.js';

export const RECIPES = {
  campfire: {
    name: 'Campfire', key: 'campfire', cost: { wood: 3, stone: 2 },
    desc: 'Light + warmth. Wolves will not cross its glow. Burns fuel over time.',
  },
  wall: {
    name: 'Wooden Wall', key: 'wall', cost: { wood: 2 },
    desc: 'Blocks wolves. Stand behind it and swing.',
  },
  spikes: {
    name: 'Spike Trap', key: 'spikes', cost: { wood: 2, stone: 1 },
    desc: 'Hurts any wolf that steps on it. Place it in the dark.',
  },
};

export const RECIPE_ORDER = ['campfire', 'wall', 'spikes'];

/** True when the player can afford the recipe right now. */
export function canAfford(state, key) {
  const recipe = RECIPES[key];
  return Object.entries(recipe.cost).every(([res, n]) => (state.inv[res] ?? 0) >= n);
}

/** Human cost line, e.g. "3 wood + 2 stone". */
export function costLabel(key) {
  const recipe = RECIPES[key];
  return Object.entries(recipe.cost).map(([res, n]) => `${n} ${res}`).join(' + ');
}

/** Place a structure at (x, y) if the player can afford it. Returns the structure or null. */
export function buildStructure(state, key, x, y) {
  const recipe = RECIPES[key];
  if (!recipe) return null;
  if (!spendResources(state, recipe.cost)) {
    state.message = `Not enough for a ${recipe.name} — need ${costLabel(key)}.`;
    state.messageTimer = 2.5;
    return null;
  }
  const structure = { kind: key, x, y, fuel: key === 'campfire' ? 60 : 0, lit: key === 'campfire' };
  state.structures.push(structure);
  state.built += 1;
  state.score += SCORE.perBuild;
  state.message = `Built a ${recipe.name}!`;
  state.messageTimer = 2.5;
  return structure;
}

/** Craft a torch from 1 wood + 1 glowcap: carried light for the night. */
export function craftTorch(state) {
  if (!spendResources(state, { wood: 1, glowcap: 1 })) {
    state.message = 'A torch needs 1 wood + 1 glowcap (glowcaps shine at night).';
    state.messageTimer = 2.5;
    return false;
  }
  state.inv.torch += 1;
  state.score += 10;
  state.message = 'Crafted a torch — its light follows you now.';
  state.messageTimer = 2.5;
  return true;
}

/** Is (x, y) a legal build spot: near the player, clear of nodes and structures? */
export function buildSpotOk(state, x, y) {
  const p = state.player;
  if (Math.hypot(x - p.x, y - p.y) > 170) return false;
  for (const node of state.nodes) {
    if (node.hp > 0 && Math.hypot(x - node.x, y - node.y) < 52) return false;
  }
  for (const s of state.structures) {
    if (Math.hypot(x - s.x, y - s.y) < 56) return false;
  }
  return true;
}
