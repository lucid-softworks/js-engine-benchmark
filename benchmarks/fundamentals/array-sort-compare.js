function run(seed) {
  const sorted = [];
  for (const x of values) sorted.push((x * seed) % 97);
  function compare(a, b) {
    if (a === b) return 0;
    return a < b ? 1 : -1;
  }
  sorted.sort(compare);
  return sorted.reduce((acc, x) => (acc * 31 + x) | 0, seed);
}
const expected = [1077965442, -1379132623, 1718318211, -433566306];
