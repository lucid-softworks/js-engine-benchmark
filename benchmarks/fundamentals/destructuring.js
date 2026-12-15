function run(seed) {
  let a = seed;
  let b = 2;
  for (const x of values) [a, b] = [b, (x + a + b) % 997];
  return a + b;
}
const expected = [1280, 873, 1463, 1056];
