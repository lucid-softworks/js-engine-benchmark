function validate(i) {
  if (i % 16 === 0) throw new RangeError("invalid");
  return i;
}
function run(seed) {
  let n = 0;
  for (const i of values) {
    try {
      n += validate(i + seed);
    } catch (e) {
      n -= e.message.length;
    } finally {
      n++;
    }
  }
  return n;
}

const expected = [30864, 31120, 31376, 31632];
