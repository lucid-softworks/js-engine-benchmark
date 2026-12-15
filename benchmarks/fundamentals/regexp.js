function run(seed) {
  return (text.repeat(seed + 1).match(/[a-z]+-[0-9]+/g) || []).length;
}
const expected = [192, 288, 384, 480];
