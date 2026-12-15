function run(seed) {
  let x = seed;
  for (let i = 0; i < 1024; i++) x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
  return x;
}
const expected = [805413889, 4257264642, 3414148099, 2571031556];
