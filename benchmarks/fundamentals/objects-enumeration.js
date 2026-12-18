const row = Object.fromEntries(values.map((i) => ["item" + i, i]));
function run(seed) {
  let n = Object.keys(row).length;
  for (const v of Object.values(row)) n += v;
  for (const [k, v] of Object.entries(row)) n += k.length * v;
  for (const k in row) n += row[k] * seed;
  return n;
}

const expected = [289021, 321661, 354301, 386941];
