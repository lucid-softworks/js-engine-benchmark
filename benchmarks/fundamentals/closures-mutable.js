function run(seed) {
  let state = seed;
  const update = (delta) => {
    state += delta;
  };
  const read = () => state;
  let sum = 0;
  for (let i = 0; i < 128; i++) {
    update(values[i] ^ seed);
    sum += read();
  }
  return sum;
}
const expected = [1003328, 1003520, 1003584, 1003264];
