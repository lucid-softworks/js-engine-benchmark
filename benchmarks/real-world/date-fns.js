const { load, checksum } = require(process.cwd() + "/fixtures/apps/index.cjs");
const { parseISO, addDays, format } = load("date-fns");
function run(seed) {
  let n = 0;
  for (const i of values)
    n += checksum(
      format(addDays(parseISO("2024-02-28"), i + seed), "yyyy-MM-dd"),
    );
  return n;
}

const expected = [942564996819, 942565890510, 942566754481, 942567618452];
