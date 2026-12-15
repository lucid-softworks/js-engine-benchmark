// Compute the same scalar independently of either implementation in each pair.
function reference({ values, shift }) {
  let checksum = shift;
  const fold = (n) => { checksum = (31 * checksum + n) | 0; };
  switch ("FAMILY") {
    case "array-map":
      for (let i = 0; i < values.length; ++i) {
        if (!(i in values)) continue;
        const value = shift + SCALE * values[i];
        if (value % DIVISOR !== 0) checksum += value;
      }
      break;
    case "array-push":
      for (let i = values.length - 1; i >= 0; --i) fold(SCALE * values[i] - shift);
      break;
    case "array-sort": {
      // Insertion sort provides an oracle independent of Array.prototype.sort.
      const ordered = [];
      for (const value of values) {
        const x = value * SCALE + shift;
        let i = ordered.length;
        while (i && DIRECTION * (ordered[i - 1] - x) > 0) {
          ordered[i] = ordered[i - 1];
          --i;
        }
        ordered[i] = x;
      }
      for (const x of ordered) fold(4 * x);
      break;
    }
    case "typed-arrays": {
      const result = [];
      for (let i = 0; i < values.length; ++i) {
        const mask = i < LAG ? 0 : result[i - LAG] * SCALE + shift;
        result[i] = (values[i] ^ mask) & 255;
        fold(result[i]);
      }
      break;
    }
  }
  return checksum;
}
console.log(JSON.stringify(inputs.map(reference)));
