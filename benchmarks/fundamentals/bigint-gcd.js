const pairs = values.slice(0, 32).map((v, i) => [
  BigInt(v + 1) * 1000000007n + BigInt(i),
  BigInt(i + 1) * 982451653n + BigInt(values[i + 32]),
]);

function run(seed) {
  let sum = 0n;
  for (let i = seed - 1; i < pairs.length; i += 4) {
    let [a, b] = pairs[i];
    while (b !== 0n) {
      const r = a % b;
      a = b;
      b = r;
    }
    sum = sum * 31n + a;
  }
  return Number(sum % 1000000007n);
}
const expected = [947937353, 859402108, 947837409, 859405704];
