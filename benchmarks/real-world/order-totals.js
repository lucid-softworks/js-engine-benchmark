function run(seed) {
  const totals = {};
  for (const row of JSON.parse(orders)) {
    if (!row.active) continue;
    totals[row.shop] = (totals[row.shop] ?? 0) + row.price * row.qty;
  }
  return totals[seed];
}
const expected = [129051, 130403, 117845, 111709];
