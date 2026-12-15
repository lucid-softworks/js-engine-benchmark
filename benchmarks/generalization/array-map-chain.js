function run(seed) {
  const { values, shift } = inputs[seed - 1];
  return values
    .map((x) => x * SCALE + shift)
    .filter((x) => x % DIVISOR !== 0)
    .reduce((sum, x) => sum + x, shift);
}
