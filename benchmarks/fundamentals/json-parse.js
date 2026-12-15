function run(seed) {
  const data = JSON.parse(payload);
  return data[seed] + data[200];
}
const expected = [119, 192, 265, 82];
