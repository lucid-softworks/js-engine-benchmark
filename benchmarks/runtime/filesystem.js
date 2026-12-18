const asyncBatchSize = 4;
const fs = require("node:fs/promises");
const root = "fixtures/apps/tree";
async function walk(path, seed) {
  let n = 0;
  for (const entry of await fs.readdir(path, { withFileTypes: true })) {
    const file = path + "/" + entry.name;
    if (entry.isDirectory()) n += await walk(file, seed);
    else n += JSON.parse(await fs.readFile(file, "utf8")).items[seed];
  }
  return n;
}
async function run(seed) {
  return await walk(root, seed);
}

const expected = [78, 90, 102, 114];
