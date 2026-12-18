function run(seed) {
  const o = {};
  const keys = values.map((i) => Symbol(String(i)));
  for (const i of values) o[keys[i]] = i + seed;
  let n = 0;
  for (const k of keys) n += o[k];
  return n;
}

const expected = [32896, 33152, 33408, 33664];
