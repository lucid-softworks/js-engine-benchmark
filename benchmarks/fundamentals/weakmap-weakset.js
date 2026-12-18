const keys = values.map((id) => ({ id }));
function run(seed) {
  const m = new WeakMap(),
    seen = new WeakSet();
  for (const key of keys) {
    m.set(key, key.id + seed);
    seen.add(key);
  }
  let n = 0;
  for (const key of keys) if (seen.has(key)) n += m.get(key);
  return n;
}

const expected = [32896, 33152, 33408, 33664];
