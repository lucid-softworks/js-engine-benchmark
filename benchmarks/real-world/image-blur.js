function run(seed) {
  const out = new Uint8Array(256);
  for (let y = 1; y < 15; y++)
    for (let x = 1; x < 15; x++) {
      const i = y * 16 + x;
      out[i] =
        (values[i - 16] +
          values[i + 16] +
          values[i - 1] +
          values[i + 1] +
          seed) >>
        2;
    }
  return out.reduce((a, b) => a + b, 0);
}
const expected = [24986, 24986, 24986, 25182];
