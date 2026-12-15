function run(seed) {
  let x = -BigInt(seed);
  let sum = 0n;
  for (let i = 0; i < 64; i++) {
    x = (x * -37n - 11n) % 1000000007n;
    sum += x / -13n;
  }
  return Number(sum);
}
const expected = [155176008, -216171711, -202904052, -35790229];
