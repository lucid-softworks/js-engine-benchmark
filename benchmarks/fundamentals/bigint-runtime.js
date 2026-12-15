const inputs = values.slice(0, 4).map((v, i) => ({
  multiplier: BigInt(2 * v + 1),
  increment: BigInt(values[i + 4]),
  modulus: 1000000007n + BigInt(values[i + 8]),
  rounds: 32 + (v % 64),
}));

function run(seed) {
  const { multiplier, increment, modulus, rounds } = inputs[seed - 1];
  let x = BigInt(seed);
  for (let i = 0; i < rounds; i++) x = (x * multiplier + increment) % modulus;
  return Number(x);
}
const expected = [248932228, 559056895, 166986854, 723659091];
