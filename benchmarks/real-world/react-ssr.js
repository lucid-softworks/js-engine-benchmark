const batchSize = 4;
const { checksum } = require(process.cwd() + "/fixtures/apps/index.cjs");
const react = require("node:module").createRequire(
  process.cwd() + "/fixtures/vite-react/package.json",
);
const { createElement: h } = react("react");
const { renderToString } = react("react-dom/server");
const rows = JSON.parse(orders);
function Product({ row, seed }) {
  return h(
    "li",
    { className: row.active ? "available" : "sold" },
    h("a", { href: "/products/" + row.price }, row.name),
    h("strong", null, row.qty * row.price + seed),
  );
}
function run(seed) {
  return checksum(
    renderToString(
      h(
        "main",
        null,
        h("h1", null, "Products"),
        h(
          "ul",
          null,
          rows.map((row, i) => h(Product, { key: i, row, seed })),
        ),
      ),
    ),
  );
}

const expected = [2913999435, 2174184927, 2890462909, 190478119];
