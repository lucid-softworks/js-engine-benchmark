const { load } = require(process.cwd() + "/fixtures/apps/index.cjs");
const { parse } = load("parse5");
const html = values
  .map((i) => "<li><a href=/p/" + i + ">Item " + i + "</a></li>")
  .join("");
function visit(node, seed) {
  let n =
    node.tagName === "a" && node.attrs[0].value.endsWith(String(seed))
      ? Number(node.attrs[0].value.slice(3))
      : 0;
  for (const child of node.childNodes ?? []) n += visit(child, seed);
  return n;
}
function run(seed) {
  return visit(parse("<ul>" + html + "</ul>"), seed);
}

const expected = [3276, 3302, 3328, 3354];
