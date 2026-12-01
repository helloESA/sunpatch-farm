// Sunpatch Farm — mulberry32, a tiny seeded random generator. The world and
// the staged screenshots both draw from it, so a fixed seed replays the
// same weather and the same garden every time.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one key of a { key: weight } table with a seeded roll.
export function weightedPick(rng, weights) {
  let total = 0;
  for (const key of Object.keys(weights)) total += weights[key];
  let roll = rng() * total;
  for (const key of Object.keys(weights)) {
    roll -= weights[key];
    if (roll <= 0) return key;
  }
  return Object.keys(weights)[0];
}
