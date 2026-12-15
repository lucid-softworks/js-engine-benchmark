function run(seed) {
  class Counter {
    #x = seed;
    next() {
      return ++this.#x;
    }
  }
  const c = new Counter();
  for (let i = 0; i < 128; i++) c.next();
  return c.next();
}
const expected = [130, 131, 132, 133];
