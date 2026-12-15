async function run(seed) {
  let total = seed;
  for (let i = 0; i < 32; i++) total += await Promise.resolve(i);
  return total;
}
const expected = [497, 498, 499, 500];
