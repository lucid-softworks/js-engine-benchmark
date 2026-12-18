exports.load = require;
exports.checksum = function checksum(source) {
  let hash = 0;
  for (let i = 0; i < source.length; i++)
    hash = (Math.imul(31, hash) + source.charCodeAt(i)) >>> 0;
  return hash;
};
exports.source = Array.from(
  { length: 24 },
  (_, i) => "export const item" + i + " = (x) => x * " + (i + 1) + " + 3;",
).join("\n");
