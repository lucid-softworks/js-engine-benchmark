function run(seed) {
  const a = [];
  for (const i of values) a[i * 17] = i + seed;
  let n = 0;
  for (let i = 0; i < a.length + 32; i++) n += a[i] ?? 0;
  return n;
}

const expected = [32896, 33152, 33408, 33664];
