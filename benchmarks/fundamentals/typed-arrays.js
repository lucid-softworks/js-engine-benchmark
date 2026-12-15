function run(seed) {
  const bytes = new Uint8Array(values);
  for (let i = 1; i < bytes.length; i++) bytes[i] ^= bytes[i - 1] + seed;
  return bytes[255];
}
const expected = [255, 254, 253, 252];
