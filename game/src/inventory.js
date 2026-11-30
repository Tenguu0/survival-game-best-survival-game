// Emberfall Vale — the small inventory: five slots, visible counts, nothing
// hidden. Wood builds and burns, stone builds, berries feed, glowcaps light
// the dark, and a torch is the light you carry with you.
export const SLOT_DEFS = [
  { key: 'wood', name: 'Wood', icon: 'W', color: '#b98a4e', hint: 'Build & burn' },
  { key: 'stone', name: 'Stone', icon: 'S', color: '#9aa0a8', hint: 'Build' },
  { key: 'berry', name: 'Berry', icon: 'B', color: '#d64570', hint: 'F: eat (+28 food)' },
  { key: 'glowcap', name: 'Glowcap', icon: 'G', color: '#7ef0c1', hint: 'T: craft torch' },
  { key: 'torch', name: 'Torch', icon: 'T', color: '#ffcf5c', hint: 'Carried light' },
];

/** How many of each resource the player carries. */
export function inventoryCounts(state) {
  return SLOT_DEFS.map((slot) => ({ ...slot, count: state.inv[slot.key] ?? 0 }));
}

/** True when the player carries at least `amount` of `key`. */
export function hasResource(state, key, amount) {
  return (state.inv[key] ?? 0) >= amount;
}

/** Spend resources; returns false when the pouch is short. */
export function spendResources(state, cost) {
  for (const [key, amount] of Object.entries(cost)) {
    if (!hasResource(state, key, amount)) return false;
  }
  for (const [key, amount] of Object.entries(cost)) {
    state.inv[key] -= amount;
  }
  return true;
}
