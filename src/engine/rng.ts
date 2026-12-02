export function nextRandom(rngState: number): { value: number; nextState: number } {
  let t = (rngState + 0x6d2b79f5) | 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function randInt(
  rngState: number,
  min: number,
  max: number,
): { value: number; nextState: number } {
  const { value, nextState } = nextRandom(rngState);
  const span = max - min + 1;
  return { value: min + Math.floor(value * span), nextState };
}

export function pickOne<T>(
  rngState: number,
  items: readonly T[],
): { value: T; nextState: number } {
  const { value, nextState } = randInt(rngState, 0, items.length - 1);
  return { value: items[value], nextState };
}
