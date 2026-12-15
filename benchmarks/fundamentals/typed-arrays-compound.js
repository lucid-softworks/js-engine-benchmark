function run(seed) {
  const bytes = new Uint8Array(values);
  for (let i = 2; i < bytes.length; i++) {
    bytes[i] ^= bytes[i - 2] * 3 + seed;
  }
  let checksum = seed;
  for (let i = 0; i < bytes.length; i++) checksum = (checksum * 31 + bytes[i]) | 0;
  return checksum;
}
const expected = [1600348865, -1711750846, -2015955773, -361202620];
