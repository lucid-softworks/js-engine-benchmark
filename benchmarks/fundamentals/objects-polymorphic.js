const rows = values.map((i) =>
  i % 3 === 0
    ? { id: i }
    : i % 3 === 1
      ? { id: i, name: "a" }
      : { active: true, id: i },
);
function run(seed) {
  let n = 0;
  for (const row of rows) n += row.id * seed;
  return n;
}

const expected = [32640, 65280, 97920, 130560];
