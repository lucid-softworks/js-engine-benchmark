function run(seed) {
  const mask = values[seed & 255];
  const count = 128 + (values[mask] & 127);
  const transform = (x) => (x ^ mask) + seed;
  let sum = 0;
  for (let i = 0; i < count; i++) sum += transform(values[i]);
  return sum;
}
const expected = [25905, 21776, 31576, 25079];
