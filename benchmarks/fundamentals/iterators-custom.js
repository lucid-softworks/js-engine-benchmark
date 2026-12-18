const iterable = {
  [Symbol.iterator]() {
    let i = 0;
    return {
      next() {
        return i < values.length
          ? { value: values[i++], done: false }
          : { done: true };
      },
    };
  },
};
function run(seed) {
  let n = seed;
  for (const x of iterable) n += x;
  return n;
}

const expected = [32641, 32642, 32643, 32644];
