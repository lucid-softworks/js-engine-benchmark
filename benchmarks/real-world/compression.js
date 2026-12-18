const { load } = require(process.cwd() + "/fixtures/apps/index.cjs");
const { deflate, inflate } = load("pako");
const input = new TextEncoder().encode(orders);
function run(seed) {
  const compressed = deflate(input, { level: seed });
  const result = inflate(compressed);
  return result.reduce((n, b) => n + b, 0) + compressed.length;
}

const expected = [1313915, 1313720, 1313692, 1313639];
