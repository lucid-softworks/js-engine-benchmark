const asyncBatchSize = 4;
const { Worker } = require("node:worker_threads");
const { once } = require("node:events");
const entry = require("node:url").pathToFileURL(
  process.cwd() + "/fixtures/apps/import.mjs",
);
async function run(seed) {
  const w = new Worker(entry, { workerData: seed });
  try {
    return (await once(w, "message"))[0];
  } finally {
    await w.terminate();
  }
}

const expected = [2, 3, 4, 5];
