// Retain every closure beyond the call that creates it.
const retained = [];
function capture(value) {
  return (x) => value * (x + 1);
}
function run(seed) {
  for (let i = 0; i < 64; i++) retained[i] = capture(values[i] + seed);
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += retained[i & 63](i);
  return sum;
}
const expected = [4054784, 4087680, 4120576, 4153472];
