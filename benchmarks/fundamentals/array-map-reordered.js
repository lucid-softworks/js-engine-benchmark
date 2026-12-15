function run(seed) {
  function transform(x) {
    return seed + 3 * x;
  }
  return values
    .filter((x) => transform(x) % 5 !== 0)
    .map(transform)
    .reduceRight((sum, x) => x + sum, seed);
}
const expected = [78542, 79054, 78801, 79313];
