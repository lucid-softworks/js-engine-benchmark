function run(seed) {
  const { values, shift } = inputs[seed - 1];
  const sorted = values.map((x) => x * SCALE + shift);
  sorted.sort((a, b) => DIRECTION * (a - b));
  let checksum = shift;
  for (const x of sorted) checksum = (checksum * 31 + x * 4) | 0;
  return checksum;
}
