const { load } = require(process.cwd() + "/fixtures/apps/index.cjs");
const { buildSchema, graphqlSync } = load("graphql");
const schema = buildSchema(
  "type Item { name:String! price:Int! } type Shop { items:[Item!]! } type Query { shop(id:Int!):Shop! }",
);
const rows = JSON.parse(orders);
const rootValue = {
  shop: ({ id }) => ({ items: rows.filter((r) => r.shop === id) }),
};
function run(seed) {
  const result = graphqlSync({
    schema,
    rootValue,
    source: "{shop(id:" + seed + "){items{name price}}}",
  });
  return result.data.shop.items.reduce((n, row) => n + row.price, 0);
}

const expected = [61087, 61568, 62049, 59202];
