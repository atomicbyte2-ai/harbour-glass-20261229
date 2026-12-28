// Deterministic seeded random numbers, so a ?seed=N link always deals the
// same ice, the same rival errors and the same harbour dressing.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    // A bell-shaped error in [-1, 1], used for rival aim and weight mistakes.
    bell: () => (next() + next() + next()) / 1.5 - 1,
  };
}

export function seedFromLocation() {
  const params = new URLSearchParams(location.search);
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 20261229;
}
