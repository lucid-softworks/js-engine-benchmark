function run(seed) {
  const set = new Set(values);
  let count = 0;
  for (const x of values) if (set.has(x + seed)) count++;
  return count;
}
const expected = [255, 254, 253, 252];
