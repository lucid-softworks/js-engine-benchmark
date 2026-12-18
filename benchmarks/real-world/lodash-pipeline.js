const { load } = require(process.cwd() + "/fixtures/apps/index.cjs");
const _ = load("lodash");
const rows = JSON.parse(orders);
function run(seed) {
  const groups = _.chain(rows)
    .filter((r) => r.qty >= seed)
    .sortBy("price")
    .uniqBy((r) => r.price % 31)
    .groupBy("shop")
    .value();
  return _.sumBy(Object.values(groups), (group) => group[0].price);
}

const expected = [273, 455, 637, 910];
