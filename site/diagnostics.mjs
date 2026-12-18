import { formatDuration } from "./duration.mjs";

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[(sorted.length - 1) >> 1]) / 2;
}

export function diagnostics(run, label, escape) {
  const rows = [];
  for (const [name, engines] of Object.entries(run.cases)) {
    for (const [engine, m] of Object.entries(engines)) {
      if (m.error || !m.diagnostics?.length) continue;
      const metric = (key) => median(m.diagnostics.map((d) => d[key]));
      const time = (value) => (value == null ? "—" : formatDuration(value));
      const memory = (v, divisor) =>
        v == null ? "—" : (v / divisor).toFixed(2) + " MiB";
      const cells = [
        label(engine),
        time(metric("first_us")),
        time(median(m.samples_us)),
        time(metric("p95_us")),
        time(metric("p99_us")),
        memory(metric("peak_kib"), 1024),
        memory(metric("retained_bytes"), 1048576),
      ];
      rows.push(
        `<tr><th scope="row">${escape(name)}</th>${cells.map((v) => `<td>${v}</td>`).join("")}</tr>`,
      );
    }
  }
  if (!rows.length) return "";
  return `<details><summary>First call, warm latency and memory</summary>
 <p>Medians across processes. Percentiles use warm batch averages per call. Heap is measured after explicit collection where supported. A dash means unavailable.</p>
 <div class="scroll" tabindex="0" role="region" aria-label="Workload diagnostics"><table><thead><tr>${["Workload", "Engine", "First", "Warm", "p95", "p99", "Peak RSS", "Retained heap"].map((title) => `<th scope="col">${title}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div></details>`;
}
