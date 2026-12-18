const batchSize = 4;
const { load, checksum } = require(process.cwd() + "/fixtures/apps/index.cjs");
const render = load("handlebars").compile(
  "<h1>{{seed}}</h1>{{#each rows}}<p>{{name}} {{price}}</p>{{/each}}",
);
const rows = JSON.parse(orders);
function run(seed) {
  return checksum(render({ rows, seed }));
}

const expected = [2564846864, 1620434223, 676021582, 4026576237];
