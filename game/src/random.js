// Seeded random numbers for Ember Duel. One job: deterministic randomness
// (mulberry32) so a seed always replays the same embers, the same AI
// whims and the same staged screenshot scenes.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function rangeRandom(random, low, high) {
  return low + random() * (high - low);
}

export function intRandom(random, low, high) {
  return low + Math.floor(random() * (high - low + 1));
}
