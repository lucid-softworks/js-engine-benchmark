function run(seed) {
  return JSON.parse(orders)
    .map((row) =>
      [
        row.shop,
        row.price + seed,
        row.qty,
        '"' + row.name.replace(/"/g, '""') + '"',
      ].join(","),
    )
    .join("\r\n").length;
}
const expected = [6202, 6202, 6202, 6202];
