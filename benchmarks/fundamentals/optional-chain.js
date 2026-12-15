function run(seed) {
  let sum = 0;
  for (const x of values) {
    const item = x % 3 ? { data: { x } } : null;
    sum += item?.data?.x ?? seed;
  }
  return sum;
}
const expected = [21761, 21847, 21933, 22019];
