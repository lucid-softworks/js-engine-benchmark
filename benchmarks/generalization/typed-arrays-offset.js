function run(seed) {
  const { values, shift } = inputs[seed - 1];
  const store = new Uint8Array(values.length + 4);
  const bytes = store.subarray(2, store.length - 2);
  bytes.set(values);
  let i = LAG;
  while (i < bytes.length) {
    const previous = bytes[i - LAG];
    bytes[i] = (shift + SCALE * previous) ^ bytes[i];
    ++i;
  }
  let checksum = shift;
  for (let j = 2; j < store.length - 2; j++) checksum = (31 * checksum + store[j]) | 0;
  return checksum;
}
