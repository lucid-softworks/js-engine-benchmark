function run(seed) {
  function* items() {
    for (const x of values) yield x + seed;
  }
  let sum = 0;
  for (const x of items()) sum += x;
  return sum;
}
const expected = [32896, 33152, 33408, 33664];
