function run(seed) {
  const obj = {
    value: seed,
    get x() {
      return this.value + 1;
    },
    set x(v) {
      this.value = v;
    },
  };
  for (const i of values) obj.x += i;
  return obj.x;
}

const expected = [32898, 32899, 32900, 32901];
