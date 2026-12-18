const { load } = require(process.cwd() + "/fixtures/apps/index.cjs");
const z = load("zod");
const schema = z.object({
  shop: z.number().int(),
  items: z.array(
    z.object({
      name: z.string(),
      price: z.number().nonnegative(),
      qty: z.number().positive(),
    }),
  ),
});
const rows = JSON.parse(orders);
function run(seed) {
  let n = 0;
  for (const row of rows) {
    const result = schema.safeParse({
      shop: row.shop,
      items: [row, { ...row, qty: row.qty - seed }],
    });
    n += result.success
      ? result.data.items[1].qty
      : -result.error.issues.length;
  }
  return n;
}

const expected = [458, 203, -1, -154];
