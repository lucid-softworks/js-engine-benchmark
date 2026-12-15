function run(seed) {
  const { values, shift } = inputs[seed - 1];
  const bytes = new Uint8Array(values);
  for (let i = LAG; i < bytes.length; i++) {
    bytes[i] ^= bytes[i - LAG] * SCALE + shift;
  }
  let checksum = shift;
  for (let i = 0; i < bytes.length; i++) checksum = (checksum * 31 + bytes[i]) | 0;
  return checksum;
}
