function run(seed) {
  const stack = [];
  for (let i = 0; i < values.length; ++i) {
    stack.push(3 * values[i] - seed);
  }
  let checksum = seed;
  for (let i = stack.length; i > 0; --i) {
    const item = stack.pop();
    checksum = (item + 31 * checksum) | 0;
  }
  return checksum;
}
const expected = [-1696730751, 1501151618, 404066691, -693018236];
