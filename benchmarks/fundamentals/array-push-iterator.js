function run(seed) {
  const stack = [];
  for (const value of values) stack.push(value * 3 - seed);
  let checksum = seed;
  while (stack.length) checksum = (checksum * 31 + stack.pop()) | 0;
  return checksum;
}
const expected = [-1696730751, 1501151618, 404066691, -693018236];
