function run(seed) {
  const sorted = values.map((x) => x ^ seed).sort((a, b) => a - b);
  return sorted[100] + sorted[200];
}
const expected = [300, 300, 300, 300];
