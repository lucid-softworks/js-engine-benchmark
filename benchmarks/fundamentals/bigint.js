function run(seed) {
  let n = BigInt(seed);
  for (let i = 0; i < 64; i++) n = (n * 31n + 7n) % 1000000007n;
  return Number(n);
}
const expected = [814969059, 637916939, 460864819, 283812699];
