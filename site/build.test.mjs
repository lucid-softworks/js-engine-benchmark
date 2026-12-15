import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { build, summarize } from "./build.mjs";

const run = {
  platform: "linux",
  cpu: "<cpu>",
  samples: 2,
  engines: { node: { version: "1" }, bun: { version: "2" } },
  cases: {
    "fundamentals/a": {
      node: { samples_us: [3, 5] },
      bun: { samples_us: [1, 3] },
    },
    "fundamentals/b": {
      node: { samples_us: [1] },
      bun: { samples_us: [3], error: "timeout" },
    },
    "runtime/startup": { node: { samples_us: [2] }, bun: { samples_us: [8] } },
  },
};
test("only shared successful workloads contribute to speed", () => {
  const summary = summarize(run);
  assert.equal(summary.shared, 1);
  assert.equal(summary.scores[1].speed, 2);
  assert.equal(summary.scores[1].passed, 2);
});
test("latest run links to older snapshots and unmodified raw data", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "jsbench-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const inputs = [1, 3, 2].map((unix_seconds) => {
    const path = join(dir, unix_seconds + ".json");
    writeFileSync(path, JSON.stringify({ ...run, unix_seconds }));
    return path;
  });
  build(inputs, dir);
  const read = (file) => readFileSync(join(dir, file), "utf8");
  assert.equal(read("index.html"), read("run-3.html"));
  assert.match(read("index.html"), /href="run-1.html"/);
  assert.match(read("index.html"), /Failed/);
  assert.match(read("index.html"), /&lt;cpu&gt;/);
  assert.equal(read("run-1.json"), read("1.json"));
});
