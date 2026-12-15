function run(seed) {
  const map = new Map();
  for (const x of values) map.set(x, x + seed);
  let sum = 0;
  for (const x of values) sum += map.get(x);
  return sum;
}
const expected = [32896, 33152, 33408, 33664];
