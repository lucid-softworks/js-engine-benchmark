const { load } = require(process.cwd() + "/fixtures/apps/index.cjs");
const { produce } = load("immer");
const state = { cart: { items: JSON.parse(orders) } };
function run(seed) {
  const next = produce(state, (draft) => {
    for (const item of draft.cart.items) if (item.active) item.qty += seed;
  });
  return next.cart.items.reduce((n, row) => n + row.qty, 0);
}

const expected = [936, 1106, 1276, 1446];
