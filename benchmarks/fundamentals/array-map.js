function run(seed) {
  return values
    .map((x) => x + seed)
    .filter((x) => x % 3 === 0)
    .reduce((a, b) => a + b, 0);
}
const expected = [10965, 10965, 11223, 11220];
