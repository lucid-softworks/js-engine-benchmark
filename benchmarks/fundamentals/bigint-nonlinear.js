function run(seed) {
  let x = BigInt(seed);
  for (let i = 0; i < 64; i++) x = (x * x + 17n) % 1000000007n;
  return Number(x);
}
const expected = [375507692, 58739501, 946110204, 61809915];
