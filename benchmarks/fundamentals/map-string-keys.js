function run(seed) {
  const m = new Map();
  for (const i of values) m.set("id-" + i, i + seed);
  let n = 0;
  for (const i of values) {
    const key = "id-" + i;
    n += m.get(key);
    m.delete(key);
  }
  return n + m.size;
}

const expected = [32896, 33152, 33408, 33664];
