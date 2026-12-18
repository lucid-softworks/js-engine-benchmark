const asyncBatchSize = 4;
const { Worker } = require("node:worker_threads");
const { once } = require("node:events");
const code =
  'const {parentPort,workerData}=require("node:worker_threads");parentPort.postMessage(workerData.rows.map(r=>r.price*workerData.seed))';
const rows = JSON.parse(orders);
async function run(seed) {
  const w = new Worker(code, { eval: true, workerData: { rows, seed } });
  try {
    return (await once(w, "message"))[0].reduce((a, b) => a + b, 0);
  } finally {
    await w.terminate();
  }
}

const expected = [424320, 848640, 1272960, 1697280];
