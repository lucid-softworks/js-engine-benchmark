function run(seed) {
  const { values, shift } = inputs[seed - 1];
  function transform(x) {
    return shift + SCALE * x;
  }
  return values
    .filter((x) => transform(x) % DIVISOR !== 0)
    .map(transform)
    .reduceRight((sum, x) => x + sum, shift);
}
