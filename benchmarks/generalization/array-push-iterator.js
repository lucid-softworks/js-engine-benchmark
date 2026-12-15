function run(seed) {
  const { values, shift } = inputs[seed - 1];
  const stack = [];
  for (const value of values) stack.push(value * SCALE - shift);
  let checksum = shift;
  while (stack.length) checksum = (checksum * 31 + stack.pop()) | 0;
  return checksum;
}
