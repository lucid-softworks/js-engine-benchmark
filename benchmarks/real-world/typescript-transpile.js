const batchSize = 4;
const { load, checksum, source } = require(
  process.cwd() + "/fixtures/apps/index.cjs",
);
const ts = load("typescript");
const files = Array.from(
  { length: 6 },
  (_, i) =>
    "import {factor} from './factor';" +
    source
      .replaceAll("(x)", "(x:number):number")
      .replaceAll(" + 3", " + factor + " + i),
);
function run(seed) {
  let n = 0;
  for (const file of [...files, "export const factor:number=" + seed]) {
    const output = ts.transpileModule(file, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
      },
    });
    n += checksum(output.outputText);
  }
  return n;
}

const expected = [15710401241, 15710402202, 15710403163, 15710404124];
