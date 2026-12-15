const values = Array.from({ length: 256 }, (_, i) => (i * 73 + 19) % 256);
const text = "data-123 café data-42 example-7 ".repeat(32);
const payload = JSON.stringify(values);
const logs = values
  .map(
    (i) =>
      "GET /" +
      (i % 3 ? "users" : "orders") +
      "/" +
      i +
      " " +
      (i % 5 ? 200 : 404),
  )
  .join("\n");
const orders = JSON.stringify(
  values.map((i) => ({
    shop: i % 7,
    active: i % 3 !== 0,
    price: i * 13,
    qty: (i % 5) + 1,
    name: 'Item "' + i + '"',
  })),
);
const graph = values.map((i) => [i % 64, (i + 11) % 128]);
