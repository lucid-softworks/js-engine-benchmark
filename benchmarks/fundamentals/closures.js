function run(seed) {
  const add = (n) => (x) => n + x;
  const f = add(seed);
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += f(i);
  return sum;
}
const expected = [32896, 33152, 33408, 33664];
