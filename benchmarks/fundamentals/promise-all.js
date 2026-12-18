async function run(seed) {
  const results = await Promise.all(values.map(async (i) => i + seed));
  return results.reduce((a, b) => a + b, 0);
}

const expected = [32896, 33152, 33408, 33664];
