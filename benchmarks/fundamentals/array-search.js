function run(seed) {
  let n = 0;
  for (let i = seed; i < 256; i += 8) {
    n += values.find((x) => x === i);
    n += values.some((x) => x === i);
    n += values.every((x) => x !== i);
    n += values.includes(i);
  }
  return n;
}

const expected = [4064, 4096, 4128, 4160];
