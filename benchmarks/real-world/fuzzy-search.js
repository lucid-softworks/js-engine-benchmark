const { load } = require(process.cwd() + "/fixtures/apps/index.cjs");
const Fuse = load("fuse.js");
const index = new Fuse(JSON.parse(orders), { keys: ["name"], threshold: 0.35 });
function run(seed) {
  return index
    .search('Item "' + seed, { limit: 20 })
    .reduce((n, r) => n + r.item.price, 0);
}

const expected = [29874, 56069, 17615, 18928];
