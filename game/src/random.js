// Emberfall Vale — a tiny seeded random generator (mulberry32) so a seed always
// grows the same vale: the same trees, rocks, berry bushes and weather pattern.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a seeded generator. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element from an array with a seeded generator. */
export function randomPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
