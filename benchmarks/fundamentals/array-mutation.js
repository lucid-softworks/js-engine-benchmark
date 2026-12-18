function run(seed) {
  const a = values.slice();
  let n = 0;
  for (let i = 0; i < 64; i++) {
    a.unshift(seed + i);
    n += a.pop();
    n += a.splice(20, 1, a.shift())[0];
  }
  return n + a[20];
}

const expected = [10887, 10951, 11015, 11079];
