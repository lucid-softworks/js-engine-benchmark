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
test("one result draws points without implying a trend", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "jsbench-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "input.json");
  writeFileSync(file, JSON.stringify({ ...run, unix_seconds: 1 }));
  build([file], dir);
  const html = readFileSync(join(dir, "index.html"), "utf8");
  assert.match(html, /One run recorded/);
  assert.match(html, /runtime\/startup<\/option>/);
  assert.match(html, /<circle /);
  assert.doesNotMatch(html, /<line |NaN/);
});
test("graphs follow timestamps and runtime IDs and break at missing measurements", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "jsbench-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const inputs = [4, 1, 2].map((time) => {
    const file = join(dir, time + ".json");
    const data = structuredClone(run);
    data.unix_seconds = time;
    if (time === 2) {
      data.engines = { bun: { version: "2" }, node: { version: "1" } };
      data.cases["fundamentals/a"].bun.error = "timeout";
    }
    writeFileSync(file, JSON.stringify(data));
    return file;
  });
  build(inputs, dir);
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const panel = html.split('<div class="metric"')[2];
  const [node, bun] = panel.split("<figure>").slice(1);
  assert.match(node, /x1="6".*x2="102"/);
  assert.match(node, /x1="102".*x2="294"/);
  assert.doesNotMatch(bun, /<line /);
  assert.match(bun, /4.000 µs<\/td><td>Unavailable/);
});
