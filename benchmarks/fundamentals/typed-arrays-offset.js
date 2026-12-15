function run(seed) {
  const store = new Uint8Array(values.length + 4);
  const bytes = store.subarray(2, store.length - 2);
  bytes.set(values);
  let i = 2;
  while (i < bytes.length) {
    const previous = bytes[i - 2];
    bytes[i] = (seed + 3 * previous) ^ bytes[i];
    ++i;
  }
  let checksum = seed;
  for (let j = 2; j < store.length - 2; j++) checksum = (31 * checksum + store[j]) | 0;
  return checksum;
}
const expected = [1600348865, -1711750846, -2015955773, -361202620];
