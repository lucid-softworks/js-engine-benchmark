const { load, checksum, source } = require(
  process.cwd() + "/fixtures/apps/index.cjs",
);
const asyncBatchSize = 4;
const terser = load("terser");
async function run(seed) {
  return checksum(
    (
      await terser.minify(source + "export const factor=" + seed, {
        module: true,
      })
    ).code,
  );
}

const expected = [754651361, 754651392, 754651423, 754651454];
