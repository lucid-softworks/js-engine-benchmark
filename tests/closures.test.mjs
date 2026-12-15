import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const fixtures = read("../fixtures.js");

// Compute the same checksums without creating the closures under test.
const references = {
  escaping(seed, values) {
    // Each retained function sees four arguments spaced 64 apart.
    let sum = 0;
    for (let i = 0; i < 64; i++) {
      sum += (values[i] + seed) * (4 * (i + 1) + 384);
    }
    return sum;
  },
  mutable(seed, values) {
    // Each update contributes to every subsequent read.
    let sum = 128 * seed;
    for (let i = 0; i < 128; i++) sum += (128 - i) * (values[i] ^ seed);
    return sum;
  },
  polymorphic(seed, values) {
    return values.reduce(
      (sum, v, i) => sum + [i + seed, i - seed, i * seed, i ^ seed][v % 4],
      0,
    );
  },
  dynamic(seed, values) {
    const mask = values[seed % 256];
    const count = 128 + (values[mask] % 128);
    return values
      .slice(0, count)
      .reduce((sum, v) => sum + (v ^ mask), count * seed);
  },
};

for (const [name, reference] of Object.entries(references)) {
  test(`closures-${name} handles changing inputs and repeated calls`, () => {
    const source = read(`../benchmarks/fundamentals/closures-${name}.js`);
    const { run, expected, values } = runInNewContext(
      `${fixtures}\n${source}\n({ run, expected, values })`,
    );
    for (const seed of [1, 2, 3, 4]) {
      assert.equal(expected[seed - 1], reference(seed, values));
      assert.equal(run(seed), expected[seed - 1]);
    }
    values.reverse();
    for (const seed of [4, 0, 255, 17, 1, 4]) {
      assert.equal(run(seed), reference(seed, values));
    }
  });
}
