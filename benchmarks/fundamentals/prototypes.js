function run(seed) {
  const parent = { x: seed };
  let sum = 0;
  for (let i = 0; i < 64; i++) {
    const obj = Object.create(parent);
    obj.y = i;
    sum += obj.x + obj.y;
  }
  return sum;
}
const expected = [2080, 2144, 2208, 2272];
