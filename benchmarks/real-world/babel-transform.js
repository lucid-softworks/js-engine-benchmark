const batchSize = 4;
const { load, checksum, source } = require(
  process.cwd() + "/fixtures/apps/index.cjs",
);
const babel = load("@babel/core");
const arrows = load("@babel/plugin-transform-arrow-functions");
function run(seed) {
  return checksum(
    babel.transformSync(source + "export const factor=" + seed, {
      plugins: [arrows],
      configFile: false,
      babelrc: false,
    }).code,
  );
}

const expected = [2636384719, 2636384750, 2636384781, 2636384812];
