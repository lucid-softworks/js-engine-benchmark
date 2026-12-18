function run(seed) {
  let n = 0;
  for (const i of values)
    n += Math.sqrt(i + seed) * Math.cos(i) + Math.sin(i * seed);
  return Math.round(n * 1000);
}

const expected = [-12840, -13415, -14297, -13614];
