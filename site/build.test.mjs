import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { build, summarize } from "./build.mjs";

function metricPanel(html, name) {
  return html
    .split('data-metric="' + name + '"')[1]
    .split('<div class="metric"')[0];
}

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
test("one shared chart spaces runs evenly and breaks lines at missing measurements", (t) => {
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
  const panel = metricPanel(html, "fundamentals/a");
  assert.equal(panel.match(/<figure>/g).length, 1);
  assert.match(panel, /role="slider".*aria-valuemax="3"/);
  const [node, bun] = panel
    .split(/<g class="series s\d+">/)
    .slice(1)
    .map((g) => g.split("</g>")[0]);
  assert.match(node, /x1="0%".*x2="50%"/);
  assert.match(node, /x1="50%".*x2="100%"/);
  assert.doesNotMatch(bun, /<line /);
  assert.match(panel, /4\.000 µs<\/td><td>Unavailable/);
});

test("runs at the same second stay distinct and missing metrics have no empty slider", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "jsbench-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const data = structuredClone(run);
  data.unix_seconds = 1;
  data.cases["fundamentals/b"].node.error = "timeout";
  const file = join(dir, "input.json");
  writeFileSync(file, JSON.stringify(data));
  build([file, file], dir);
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const panels = html.split('<div class="metric"');
  assert.match(panels[1], /x1="0%".*x2="100%"/);
  assert.match(panels[1], /run-1-1.html">#1 · /);
  assert.match(panels[1], /run-1.html">#2 · /);
  assert.match(metricPanel(html, "fundamentals/b"), /No successful samples/);
  assert.doesNotMatch(metricPanel(html, "fundamentals/b"), /role="slider"|NaN/);
});

test("timings show units per reading and one scale per chart", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "jsbench-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "input.json");
  const data = structuredClone(run);
  data.unix_seconds = 1;
  data.cases["fundamentals/a"].node.samples_us = [59_036.442];
  data.cases["runtime/startup"].node.samples_us = [1_000];
  data.cases["runtime/startup"].bun.samples_us = [1_000_000];
  writeFileSync(file, JSON.stringify(data));
  build([file], dir);
  const [charts, timings] = readFileSync(join(dir, "index.html"), "utf8").split(
    "<h2>Workload timings</h2>",
  );
  const panel = metricPanel(charts, "fundamentals/a");
  assert.match(panel, /<strong>59\.036 ms<\/strong>/);
  assert.match(panel, /<td>59\.036 ms<\/td><td>2\.000 µs<\/td>/);
  assert.match(panel, />0 ms<\/span>/);
  assert.match(panel, />60 ms<\/span>/);
  assert.match(timings, /<td>59\.036 ms<\/td><td><strong>2\.000 µs/);
  assert.match(timings, /<strong>1\.000 ms<\/strong><\/td><td>1\.000 s/);
  assert.match(charts, /1\.000×/);
});

test("categories get equal weight and startup stays separate", () => {
  const data = structuredClone(run);
  data.cases["fundamentals/b"] = data.cases["fundamentals/a"];
  data.cases["runtime/io"] = {
    node: { samples_us: [1] },
    bun: { samples_us: [2] },
  };
  const bun = summarize(data).scores[1];
  assert.equal(bun.speed, 1);
  assert.deepEqual(bun.groups, { fundamentals: 2, runtime: 0.5 });
  assert.ok(Math.abs(bun.flat - Math.cbrt(2)) < 1e-10);
});

test("fixed suite intersects successful cases and reports diagnostics only when available", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "jsbench-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = [1, 2].map((unix_seconds) => {
    const data = structuredClone(run);
    if (unix_seconds === 2) {
      data.cases["real-world/new"] = {
        node: { samples_us: [1] },
        bun: { samples_us: [2] },
      };
      data.cases["fundamentals/a"].node.diagnostics = [
        {
          first_us: 25,
          p95_us: 6,
          p99_us: 7,
          peak_kib: 2048,
          retained_bytes: 1048576,
        },
      ];
    }
    const path = join(dir, unix_seconds + ".json");
    writeFileSync(path, JSON.stringify({ ...data, unix_seconds }));
    return path;
  });
  build(files, dir);
  const html = readFileSync(join(dir, "index.html"), "utf8");
  assert.match(html, /Fixed suite \(1 shared workloads\)/);
  assert.match(html, /2\.00 MiB<\/td><td>1\.00 MiB/);
  assert.match(html, /75\.0%/);
  assert.doesNotMatch(
    readFileSync(join(dir, "run-1.html"), "utf8"),
    /Retained heap/,
  );
  assert.doesNotMatch(html, /NaN|Infinity/);
});

test("failed workloads expose escaped errors without partial timings", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "jsbench-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "input.json");
  const data = structuredClone(run);
  data.unix_seconds = 1;
  data.cases["fundamentals/b"].bun.error = "<script>broken</script>";
  writeFileSync(file, JSON.stringify(data));
  build([file], dir);
  const html = readFileSync(join(dir, "index.html"), "utf8");
  assert.match(html, /Failed<\/summary>.*&lt;script&gt;broken/);
  assert.doesNotMatch(html, /<script>broken/);
});
