function offset(x) {
  return x + 1;
}
function sum(x) {
  return x ? x + sum(x - 1) : 0;
}
const ops = [offset, (x) => x * 2];
const obj = {
  factor: 3,
  scale(x) {
    return this.factor * x;
  },
};
function run(seed) {
  let n = 0;
  for (const i of values)
    n += offset(i) + ops[i % 2](seed) + obj.scale(i) + sum(i % 12);
  return n;
}

const expected = [137344, 137728, 138112, 138496];
