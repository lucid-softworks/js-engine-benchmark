function run(seed) {
  const o = {};
  for (const i of values) o["key" + i] = seed + i;
  let n = 0;
  for (const i of values) {
    if (i % 3 === 0) delete o["key" + i];
    n += o["key" + i] ?? 0;
  }
  return n;
}

const expected = [21845, 22015, 22185, 22355];
