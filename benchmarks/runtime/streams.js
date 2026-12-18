const asyncBatchSize = 4;
const { Writable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { createReadStream, writeFileSync } = require("node:fs");
// The runner removes the temporary script directory even on a timeout.
const file = __filename + ".ndjson";
const line = orders + "\n";
writeFileSync(file, line.repeat(128));

async function run(seed) {
  let size = 0,
    records = 0;
  await pipeline(
    createReadStream(file, { highWaterMark: 32768 }),
    new Writable({
      highWaterMark: 4096,
      write(chunk, encoding, done) {
        size += chunk.length;
        for (let i = chunk.indexOf(10); i !== -1; i = chunk.indexOf(10, i + 1))
          records++;
        setImmediate(done);
      },
    }),
  );
  return size + records * seed;
}
const expected = [1, 2, 3, 4].map((seed) => 128 * (line.length + seed));
