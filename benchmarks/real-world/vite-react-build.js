// One full seed cycle per batch keeps production builds within the sample deadline.
const asyncBatchSize = 4;
const root = require("node:path").resolve("fixtures/vite-react");
const { build } = require("node:module").createRequire(root + "/package.json")("vite");

async function run(seed) {
  const { output } = await build({
    root,
    configFile: false,
    logLevel: "silent",
    define: { __BUILD_ID__: JSON.stringify("hello-build-" + seed) },
    build: { write: false },
  });
  const html = output.find((file) => file.fileName === "index.html");
  const entry = output.find((file) => file.type === "chunk" && file.isEntry);
  if (!html.source.includes("/" + entry.fileName) || !entry.code.includes("Hello World!"))
    throw new Error("Missing React greeting or entry script");
  return Number(entry.code.match(/hello-build-(\d+)/)[1]);
}

const expected = [1, 2, 3, 4];
