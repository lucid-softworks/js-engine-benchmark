function run(seed) {
  let x = BigInt(seed);
  for (let i = 0; i < 64; i++) {
    x ^= x >> 17n;
    x = (x * 2654435761n + (x << 7n)) & 0xffffffffffffffffn;
  }
  return Number(x % 1000000007n);
}
const expected = [989095720, 759433997, 392701663, 386598582];
