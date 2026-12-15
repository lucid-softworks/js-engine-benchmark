const format = (value, unit) =>
  value == null ? "Unavailable" : value.toFixed(3) + unit;

function plot(points, name, unit) {
  const values = points.map((p) => p.value).filter((v) => v != null);
  if (!values.length)
    return `<figure><figcaption>${name}</figcaption><p>No successful samples</p></figure>`;
  const highest = Math.max(...values);
  const lowest = Math.min(...values);
  const pad = Math.max((highest - lowest) * 0.15, highest * 0.01, 0.001);
  const top = highest + pad;
  const bottom = Math.max(0, lowest - pad);
  const start = points[0].time;
  const span = points.at(-1).time - start;
  let previous;
  const marks = points
    .map(({ time, date, value }) => {
      if (value == null) {
        previous = null;
        return "";
      }
      const x = span ? 6 + (288 * (time - start)) / span : 150;
      const y = 8 + (94 * (top - value)) / (top - bottom);
      const line = previous
        ? `<line x1="${previous.x}" y1="${previous.y}" x2="${x}" y2="${y}"/>`
        : "";
      previous = { x, y };
      return `${line}<circle cx="${x}" cy="${y}" r="4"><title>${date} · ${format(value, unit)}</title></circle>`;
    })
    .join("");
  const stamp = (p) => p.date.slice(5, 16);
  const range = span
    ? `<span>${stamp(points[0])}</span><span>${stamp(points.at(-1))}</span>`
    : `<span>${stamp(points[0])}</span>`;
  return `<figure><figcaption>${name}<strong>Latest ${format(points.at(-1).value, unit)}</strong></figcaption>
 <div class="scale">${format(top, unit)}</div>
 <svg viewBox="0 0 300 110" aria-hidden="true">
 <path d="M0 8H300 M0 55H300 M0 102H300" stroke="var(--rule)"/>
 ${marks}</svg><div class="scale">${format(bottom, unit)}</div><div class="axis">${range}</div>
 <small>Low ${format(lowest, unit)} · High ${format(highest, unit)}</small></figure>`;
}

export function trends(history, label, escape) {
  const runs = history.toReversed();
  const engines = [...new Set(runs.flatMap((r) => Object.keys(r.run.engines)))];
  const workloads = [
    ...new Set(runs.flatMap((r) => Object.keys(r.run.cases))),
  ].sort();
  const metrics = [null, ...workloads];
  const panels = metrics
    .map((workload, index) => {
      const unit = workload ? " µs" : "×";
      const rows = runs.map(({ run, date, key, summary }) => {
        const item = summary.cases.find((c) => c.name === workload);
        const values = engines.map((id) => {
          const i = summary.scores.findIndex((s) => s.id === id);
          return workload ? item?.times[i] : summary.scores[i]?.speed;
        });
        return { date, time: run.unix_seconds, key, values };
      });
      const plots = engines
        .map((id, i) =>
          plot(
            rows.map((row) => ({ ...row, value: row.values[i] })),
            label(id),
            unit,
          ),
        )
        .join("");
      const table = rows
        .map(
          (row) =>
            `<tr><th scope="row"><a href="${row.key}.html">${row.date}</a></th>${row.values.map((v) => `<td>${format(v, unit)}</td>`).join("")}</tr>`,
        )
        .join("");
      return `<div class="metric" ${index ? "hidden" : ""}>
 <p>${workload ? "Median time in microseconds. Lower is faster." : "Speed relative to Node.js across each run’s shared passing workloads. Higher is faster."}</p>
 <div class="plots">${plots}</div>
 <details><summary>View values by run</summary><div class="scroll" tabindex="0" role="region" aria-label="Historical results"><table><thead><tr><th>Run</th>${engines.map((id) => `<th scope="col">${label(id)}</th>`).join("")}</tr></thead><tbody>${table}</tbody></table></div></details></div>`;
    })
    .join("");
  return `<section id="trends"><h2>Performance over time</h2>
 <label>Metric <select id="metric">${metrics.map((m) => `<option>${escape(m ?? "Overall speed")}</option>`).join("")}</select></label>
 <p>${runs.length === 1 ? "One run recorded (UTC). Lines appear after the next successful run." : `${runs.length} runs · UTC · Each chart has its own scale. Gaps indicate missing results.`}</p>
 <div aria-live="polite">${panels}</div>
 </section>
 <script>
 const selector=document.getElementById("metric");
 function showMetric(){
 document.querySelectorAll("#trends .metric").forEach((panel,i)=>{panel.hidden=i!==selector.selectedIndex});
 }
 selector.addEventListener("change",showMetric);
 window.addEventListener("pageshow",showMetric);
 </script>`;
}
