function run(seed) {
  return values
    .map((x) => x * 3 + seed)
    .filter((x) => x % 5 !== 0)
    .reduce((sum, x) => sum + x, seed);
}
const expected = [78542, 79054, 78801, 79313];
