function run(seed) {
  return text
    .repeat(seed + 2)
    .toUpperCase()
    .split("DATA")
    .join("-").length;
}
const expected = [2496, 3328, 4160, 4992];
