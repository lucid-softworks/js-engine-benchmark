function run(seed) {
  const a = values.slice();
  a[0] = seed + 0.5;
  a[1] = { id: seed };
  let n = 0;
  for (const x of a) n += typeof x === "number" ? x : x.id;
  return n;
}

const expected = [32531.5, 32533.5, 32535.5, 32537.5];
