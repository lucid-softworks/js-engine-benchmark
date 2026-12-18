function run(seed) {
  let n = 0;
  for (const i of values) {
    const d = new Date(
      Date.parse("2024-02-28T12:00:00Z") + (i + seed) * 3600000,
    );
    n += Number(d.toISOString().slice(8, 10));
  }
  return n;
}

const expected = [2134, 2116, 2098, 2080];
