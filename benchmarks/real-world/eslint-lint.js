const batchSize = 4;
const { load, source } = require(process.cwd() + "/fixtures/apps/index.cjs");
const linter = new (load("eslint").Linter)();
const config = {
  rules: { "no-undef": "error", "no-unused-vars": "error", eqeqeq: "error" },
};
function run(seed) {
  const messages = linter.verify(
    source + "\n" + "missing();".repeat(seed),
    config,
  );
  if (messages.some((m) => m.ruleId !== "no-undef"))
    throw Error("unexpected lint");
  return messages.length;
}

const expected = [1, 2, 3, 4];
