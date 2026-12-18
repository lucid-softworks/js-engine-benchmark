function read(row) {
  return row.x + 1;
}
function run(seed) {
  let n = 0;
  const row = { x: seed };
  for (let i = 0; i < 2048; i++) {
    if (i === 2000) {
      row.extra = true;
      row.x += 0.5;
    }
    n += read(row);
  }
  return n;
}

const expected = [4120, 6168, 8216, 10264];
