function run(seed) {
  const view = new DataView(new ArrayBuffer(1024));
  for (const i of values) view.setUint32(i * 4, i + seed, true);
  let n = 0;
  for (const i of values) n += view.getUint32(i * 4, true);
  return n;
}

const expected = [32896, 33152, 33408, 33664];
