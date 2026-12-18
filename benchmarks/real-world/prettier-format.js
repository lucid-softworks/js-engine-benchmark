const { load, checksum, source } = require(
  process.cwd() + "/fixtures/apps/index.cjs",
);
const asyncBatchSize = 4;
const prettier = load("prettier");
async function run(seed) {
  return checksum(
    await prettier.format(source + "export const factor:number=" + seed, {
      parser: "typescript",
    }),
  );
}

const expected = [2085206414, 2085207375, 2085208336, 2085209297];
