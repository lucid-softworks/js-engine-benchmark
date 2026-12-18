const batchSize = 4;
const { load, checksum } = require(process.cwd() + "/fixtures/apps/index.cjs");
const { marked } = load("marked");
const doc = values
  .map((i) => "## Item " + i + "\n\n**Details** [link](/item/" + i + ")\n")
  .join("\n");
function run(seed) {
  return checksum(marked.parse("# Catalogue " + seed + "\n" + doc));
}

const expected = [3395314479, 3173782000, 2952249521, 2730717042];
