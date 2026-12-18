import { sharedCases, speeds } from "./scores.mjs";
import { diagnostics } from "./diagnostics.mjs";
import { formatDuration } from "./duration.mjs";
import { trends } from "./trends.mjs";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const repo = "https://github.com/lucid-softworks/js-engine-benchmark";
const escape = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const labels = { node: "Node.js", bun: "Bun", lumen: "Lumen" };
const label = (id) => escape(Object.hasOwn(labels, id) ? labels[id] : id);

function median(measurement) {
  if (!measurement || measurement.error || !measurement.samples_us.length)
    return null;
  const sorted = measurement.samples_us.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2;
}

export function summarize(run) {
  const engines = Object.keys(run.engines);
  const cases = Object.entries(run.cases).map(([name, row]) => ({
    name,
    times: engines.map((id) => median(row[id])),
  }));
  const shared = sharedCases(cases);
  const base = engines.indexOf("node");
  const scores = engines.map((id, i) => ({
    id,
    version: run.engines[id].version,
    passed: cases.filter((c) => c.times[i] !== null).length,
    ...speeds(shared, base, i),
  }));
  return { scores, cases, shared: shared.length };
}

function timingCell(time, best, measurement) {
  if (time === null) {
    const error = measurement?.error;
    return error
      ? `<td><details><summary>Failed</summary><div class="failure">${escape(error)}</div></details></td>`
      : "<td>Failed</td>";
  }
  const duration = formatDuration(time);
  return time === best
    ? `<td><strong>${duration}</strong></td>`
    : `<td>${duration}</td>`;
}

function page(entry, history, charts) {
  const { run, date, key } = entry;
  const { scores, cases, shared } = entry.summary;
  const max = Math.max(1, ...scores.map((s) => s.speed));
  const ranking = scores
    .toSorted((a, b) => b.speed - a.speed)
    .map(
      (s) => `
    <li><div><strong>${label(s.id)}</strong> <small>${escape(s.version.replace(/^lumen /, ""))}</small></div>
    <div class="track" aria-hidden="true"><div style="width:${(100 * s.speed) / max}%"></div></div>
    <b>${s.speed === null ? "N/A" : s.speed.toFixed(3) + "×"}</b><span>${s.passed}/${cases.length} passed (${((100 * s.passed) / cases.length).toFixed(1)}%)</span></li>`,
    )
    .join("");
  const groups = [...new Set(cases.map((c) => c.name.split("/")[0]))];
  const tables = groups
    .map((group) => {
      const rows = cases
        .filter((c) => c.name.startsWith(group + "/"))
        .map(({ name, times }) => {
          const best = Math.min(...times.filter((t) => t !== null));
          return `<tr><th scope="row">${escape(name.slice(group.length + 1))}</th>${times.map((t, i) => timingCell(t, best, run.cases[name][scores[i].id])).join("")}</tr>`;
        })
        .join("");
      return `<div class="scroll" tabindex="0" role="region" aria-label="${escape(group)} timings"><table><caption>${escape(group.replaceAll("-", " "))}</caption><thead><tr><th>Workload</th>${scores.map((s) => `<th scope="col">${label(s.id)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
    })
    .join("");
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>JavaScript benchmarks · ${date}</title><link rel="stylesheet" href="style.css">
<header><a href="./index.html"><i aria-hidden="true">▥</i> JS Engine Benchmark</a><a href="${repo}">GitHub ↗</a></header>
<main><div class="eyebrow">Run · ${date}</div>
<h1>Runtime performance</h1>
<p>${escape(run.platform)} · ${escape(run.cpu)} · ${run.samples} samples per case</p>
<nav aria-label="Results"><a href="#trends">Trends</a><details><summary>Run history</summary>
${history.map((h) => `<a href="${h.key}.html" ${h === entry ? 'aria-current="page"' : ""}>${h.date}</a>`).join("")}
<a href="${repo}/releases">Full archive ↗</a></details>
<a href="${key}.json" download>Download JSON ↓</a><a href="${repo}#reading-the-results">Methodology ↗</a></nav>
<section><h2>Speed relative to Node.js</h2>
<p>Higher is faster. Equal weight per category across ${shared} shared passing workloads, excluding startup.</p>
<ol>${ranking}</ol></section>
${charts}
${diagnostics(run, label, escape)}
<h2>Workload timings</h2><p>Median time per call. Lower is faster. The fastest time in each row is bold. Startup includes process exit.</p>
${tables}
<footer>Hardware can vary between runs. Compare runtimes within the same run.</footer></main></html>`;
}

export function build(files, output) {
  if (!files.length) throw Error("Supply at least one run.json");
  const history = files
    .map((file) => {
      const run = JSON.parse(readFileSync(file, "utf8"));
      const date = new Date(run.unix_seconds * 1000)
        .toISOString()
        .replace("T", " ")
        .replace(".000Z", " UTC");
      return { file, run, date, summary: summarize(run) };
    })
    .sort((a, b) => b.run.unix_seconds - a.run.unix_seconds);
  history.forEach((entry, i) => {
    entry.key =
      "run-" +
      entry.run.unix_seconds +
      (i && history[i - 1].run.unix_seconds === entry.run.unix_seconds
        ? "-" + i
        : "");
  });
  mkdirSync(output, { recursive: true });
  copyFileSync(
    new URL("./style.css", import.meta.url),
    join(output, "style.css"),
  );
  const charts = trends(history, label, escape);
  for (const entry of history) {
    copyFileSync(entry.file, join(output, entry.key + ".json"));
    const html = page(entry, history, charts);
    writeFileSync(join(output, entry.key + ".html"), html);
    if (entry === history[0]) writeFileSync(join(output, "index.html"), html);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  build(process.argv.slice(2), "public");
