function run(seed) {
  const p = { x: seed, y: 3 };
  for (let i = 0; i < 256; i++) {
    p.x += p.y;
    p.y = i;
  }
  return p.x;
}
const expected = [32389, 32390, 32391, 32392];
