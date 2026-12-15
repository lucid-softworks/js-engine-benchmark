const width = 128n;
const mask = (1n << width) - 1n;
const factor = (mask / 7n) | (1n << (width - 1n));

function run(seed) {
  let x = mask - BigInt(seed);
  for (let i = 0; i < 32; i++) {
    const product = x * factor;
    x = (product & mask) ^ (product >> width);
  }
  return Number(x % 1000000007n);
}
const expected = [880827878, 248712588, 714949858, 833908087];
