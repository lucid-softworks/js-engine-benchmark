function run(seed) {
  const base = { a: seed, b: 1, c: 2 };
  let sum = 0;
  for (let i = 0; i < 64; i++) {
    const { a, b } = { ...base, b: i };
    sum += a + b;
  }
  return sum;
}
const expected = [2080, 2144, 2208, 2272];
