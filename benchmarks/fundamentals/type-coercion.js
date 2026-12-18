function run(seed) {
  let n = 0;
  for (const i of values) {
    const s = String(i + seed);
    n += Number(s) + parseInt(s, 10) + s * 2;
  }
  return n;
}

const expected = [131584, 132608, 133632, 134656];
