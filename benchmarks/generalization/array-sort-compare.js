function run(seed) {
  const { values, shift } = inputs[seed - 1];
  const sorted = [];
  for (const x of values) sorted.push(shift + SCALE * x);
  function compare(a, b) {
    if (a === b) return 0;
    return a < b ? -(DIRECTION) : DIRECTION;
  }
  sorted.sort(compare);
  return sorted.reduce((acc, x) => (acc * 31 + 4 * x) | 0, shift);
}
