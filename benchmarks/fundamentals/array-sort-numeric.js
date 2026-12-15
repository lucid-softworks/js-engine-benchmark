function run(seed) {
  const sorted = values.map((x) => (x * seed) % 97);
  sorted.sort((a, b) => b - a);
  let checksum = seed;
  for (const x of sorted) checksum = (checksum * 31 + x) | 0;
  return checksum;
}
const expected = [1077965442, -1379132623, 1718318211, -433566306];
