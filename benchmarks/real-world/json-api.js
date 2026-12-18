function run(seed) {
  const rows = JSON.parse(orders);
  const items = [];
  for (const row of rows) {
    if (!Number.isInteger(row.qty) || typeof row.name !== "string")
      throw Error("invalid order");
    if (row.active && row.qty >= seed)
      items.push({ name: row.name, total: row.price * row.qty });
  }
  return JSON.stringify({ items, count: items.length }).length;
}

const expected = [6238, 5005, 3767, 2529];
