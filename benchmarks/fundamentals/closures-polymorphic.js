function run(seed) {
  const operations = [
    (x) => x + seed,
    (x) => x - seed,
    (x) => x * seed,
    (x) => x ^ seed,
  ];
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    const apply = operations[values[i] & 3];
    sum += apply(i);
  }
  return sum;
}
const expected = [32704, 41024, 49344, 57408];
