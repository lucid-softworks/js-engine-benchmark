function run(seed) {
  let n = 0;
  for (let j = 0; j < 16; j++) {
    const batch = values.map((i) => ({ id: i, meta: { value: i + seed + j } }));
    for (const row of batch) n += row.meta.value;
  }
  return n;
}

const expected = [557056, 561152, 565248, 569344];
