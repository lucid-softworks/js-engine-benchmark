class Base {
  #value;
  constructor(v) {
    this.#value = v;
  }
  add(i) {
    this.#value += i;
  }
  read() {
    return this.#value;
  }
}
class Child extends Base {
  add(i) {
    super.add(i + 1);
  }
}
function run(seed) {
  const counter = new Child(seed);
  for (const i of values) counter.add(i);
  return counter.read();
}

const expected = [32897, 32898, 32899, 32900];
