const batchSize = 4;
const { load, checksum, source } = require(
  process.cwd() + "/fixtures/apps/index.cjs",
);
const hljs = load("highlight.js/lib/core");
hljs.registerLanguage(
  "javascript",
  load("highlight.js/lib/languages/javascript"),
);
function run(seed) {
  return checksum(
    hljs.highlight(source + "export const factor=" + seed, {
      language: "javascript",
    }).value,
  );
}

const expected = [2050862603, 3793672938, 1241515977, 2984326312];
