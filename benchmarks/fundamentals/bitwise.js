function run(seed) {
  let x = seed;
  for (const i of values) {
    x ^= i;
    x = (x << 7) | (x >>> 25);
    x = Math.imul(x, 31);
  }
  return x >>> 0;
}

const expected = [4155203700, 1744913317, 4140523806, 3165187929];
