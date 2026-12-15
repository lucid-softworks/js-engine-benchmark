function run(seed) {
  const { values, shift } = inputs[seed - 1];
  const stack = [];
  for (let i = 0; i < values.length; ++i) {
    stack.push(SCALE * values[i] - shift);
  }
  let checksum = shift;
  for (let i = stack.length; i > 0; --i) {
    const item = stack.pop();
    checksum = (item + 31 * checksum) | 0;
  }
  return checksum;
}
