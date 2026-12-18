import { fixedSuite } from "./scores.mjs";
import { durationScale, formatDuration } from "./duration.mjs";

function format(value, isDuration, percent) {
  if (value == null) return "Unavailable";
  if (percent) return (value * 100).toFixed(1) + "%";
  return isDuration ? formatDuration(value) : value.toFixed(3) + "×";
}

const x = (i, count) => (count === 1 ? 50 : (100 * i) / (count - 1));

function plot(rows, names, isDuration, percent) {
  const values = rows.flatMap((row) => row.values).filter((v) => v != null);
  if (!values.length) return "<p>No successful samples</p>";
  const high = percent ? 1 : Math.max(...values);
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(high, 0.001) / 5));
  const step =
    [1, 2, 2.5, 5, 10, 20].find((n) => n * magnitude * 5 >= high) * magnitude;
  const ticks = Math.max(1, Math.ceil(high / step));
  const top = ticks * step;
  const { divisor, unit } = isDuration
    ? durationScale(top)
    : percent
      ? { divisor: 0.01, unit: "%" }
      : { divisor: 1, unit: "×" };
  const grid = Array.from(
    { length: ticks + 1 },
    (_, i) =>
      `<span class="tick" style="bottom:${(100 * i) / ticks}%">${Number(((i * step) / divisor).toPrecision(4))}${unit}</span>`,
  ).join("");
  const interval = Math.ceil(rows.length / 10);
  const axis = rows
    .map((_, i) => {
      if (
        i &&
        i !== rows.length - 1 &&
        (i % interval || rows.length - 1 - i < interval)
      )
        return "";
      return `<span style="left:${x(i, rows.length)}%">${i + 1}</span>`;
    })
    .join("");
  const series = names
    .map((_, j) => {
      let previous;
      const marks = rows
        .map(({ values }, i) => {
          const value = values[j];
          if (value == null) {
            previous = null;
            return "";
          }
          const cx = x(i, rows.length) + "%";
          const cy = 100 * Math.max(0, 1 - value / top) + "%";
          const line = previous
            ? `<line x1="${previous.cx}" y1="${previous.cy}" x2="${cx}" y2="${cy}"/>`
            : "";
          previous = { cx, cy };
          return line + `<circle cx="${cx}" cy="${cy}" r="3.5"/>`;
        })
        .join("");
      return `<g class="series s${j}">${marks}</g>`;
    })
    .join("");
  const legend = names
    .map(
      (name, j) =>
        `<span class="series s${j}">${name} <strong>${format(rows.at(-1).values[j], isDuration, percent)}</strong></span>`,
    )
    .join("");
  return `<figure>
    <figcaption><span>Latest</span> ${legend}</figcaption>
    <div class="chart" role="slider" tabindex="0" aria-label="Benchmark run" aria-valuemin="1" aria-valuemax="${rows.length}" aria-valuenow="${rows.length}">
      <div class="grid" aria-hidden="true">${grid}<svg>${Array.from({ length: ticks + 1 }, (_, i) => `<rect width="100%" height="1" y="${(100 * i) / ticks}%" fill="var(--rule)"/> `).join("")}${series}</svg>
      <div class="axis">${axis}</div><div class="cursor" hidden></div></div>
      <div class="tooltip" aria-hidden="true" hidden></div>
    </div>
    <small>Run number · Hover, tap or use ← → to compare</small>
  </figure>`;
}

// Sent inline so archived reports also work offline.
function setupTrends() {
  const selector = document.getElementById("metric");
  const panels = document.querySelectorAll("#trends .metric");
  function showMetric() {
    document
      .querySelectorAll("#trends .tooltip, #trends .cursor")
      .forEach((el) => {
        el.hidden = true;
      });
    panels.forEach((panel, i) => {
      panel.hidden = i !== selector.selectedIndex;
    });
  }
  selector.addEventListener("change", showMetric);
  window.addEventListener("pageshow", showMetric);
  for (const panel of panels) {
    const chart = panel.querySelector(".chart");
    if (!chart) continue;
    const grid = chart.querySelector(".grid");
    const cursor = chart.querySelector(".cursor");
    const tip = chart.querySelector(".tooltip");
    const rows = panel.querySelectorAll("tbody tr");
    const names = [...panel.querySelectorAll("th[scope=col]")].map(
      (th) => th.textContent,
    );
    const last = rows.length - 1;
    function inspect(index, visible = true) {
      const row = rows[index];
      const heading = "Run " + row.cells[0].textContent;
      const values = names.map(
        (name, j) => name + " " + row.cells[j + 1].textContent,
      );
      chart.setAttribute("aria-valuenow", index + 1);
      chart.setAttribute("aria-valuetext", [heading, ...values].join(", "));
      cursor.hidden = tip.hidden = !visible;
      if (!visible) return;
      const position = last ? index / last : 0.5;
      cursor.style.left = 100 * position + "%";
      tip.replaceChildren(heading);
      names.forEach((name, j) => {
        const entry = document.createElement("div");
        entry.className = "series s" + j;
        const value = document.createElement("strong");
        value.textContent = row.cells[j + 1].textContent;
        entry.append(name, value);
        tip.append(entry);
      });
      const anchor = grid.offsetLeft + position * grid.clientWidth;
      const width = tip.offsetWidth;
      const left =
        anchor + width + 12 <= chart.clientWidth
          ? anchor + 12
          : anchor - width - 12;
      tip.style.left = Math.max(0, left) + "px";
    }
    function point(event) {
      const bounds = grid.getBoundingClientRect();
      const fraction = (event.clientX - bounds.left) / bounds.width;
      const next = Math.round(Math.max(0, Math.min(1, fraction)) * last);
      if (tip.hidden || next !== current()) inspect(next);
    }
    const hide = () => {
      cursor.hidden = tip.hidden = true;
    };
    const current = () => Number(chart.getAttribute("aria-valuenow")) - 1;
    inspect(last, false);
    chart.addEventListener("pointermove", point);
    chart.addEventListener("pointerdown", (event) => {
      chart.focus({ preventScroll: true });
      point(event);
    });
    chart.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch") hide();
    });
    chart.addEventListener("focus", () => inspect(current()));
    chart.addEventListener("blur", hide);
    chart.addEventListener("keydown", (event) => {
      if (event.key === "Escape") return hide();
      const i = current();
      const keys = {
        ArrowLeft: i - 1,
        ArrowDown: i - 1,
        ArrowRight: i + 1,
        ArrowUp: i + 1,
        Home: 0,
        End: last,
      };
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        inspect(Math.max(0, Math.min(last, keys[event.key])));
      }
    });
  }
}

export function trends(history, label, escape) {
  const runs = history.toReversed();
  const engines = [...new Set(runs.flatMap((r) => Object.keys(r.run.engines)))];
  const names = engines.map(label);
  const workloads = [
    ...new Set(runs.flatMap((r) => Object.keys(r.run.cases))),
  ].sort();
  const fixed = fixedSuite(runs);
  const metrics = [
    { title: "Overall speed", read: (s) => s.speed },

    ...["fundamentals", "real-world", "runtime"].map((group) => ({
      title: group + " speed",
      read: (s) => s.groups[group],
    })),
    {
      title: "Fixed suite (" + fixed.count + " shared workloads)",
      read: (_, r, i) => fixed.values[r][i],
    },
    { title: "Equal weight per workload", read: (s) => s.flat },
    {
      title: "Compatibility",
      read: (s, r) => s.passed / runs[r].summary.cases.length,
      percent: true,
    },
    ...workloads.map((workload) => ({ title: workload, workload })),
  ];
  const panels = metrics
    .map(({ title, workload, read, percent }, index) => {
      const isDuration = Boolean(workload);
      const rows = runs.map(({ date, key, summary }, r) => {
        const item = summary.cases.find((c) => c.name === workload);
        const values = engines.map((id) => {
          const i = summary.scores.findIndex((s) => s.id === id);
          if (i < 0) return null;
          return workload ? item?.times[i] : read(summary.scores[i], r, i);
        });
        return { date, key, values };
      });
      const table = rows
        .map(
          (row, i) =>
            `<tr><th scope="row"><a href="${row.key}.html">#${i + 1} · ${row.date}</a></th>${row.values.map((v) => `<td>${format(v, isDuration, percent)}</td>`).join("")}</tr>`,
        )
        .join("");
      return `<div class="metric" data-metric="${escape(title)}" ${index ? "hidden" : ""}>
 <p>${percent ? "Share of workloads passed, including startup." : workload ? "Median time per call. Lower is faster." : "Speed relative to Node.js across the selected shared workloads. Higher is faster."}</p>
 ${plot(rows, names, isDuration, percent)}
 <details><summary>View values by run</summary><div class="scroll" tabindex="0" role="region" aria-label="Historical results"><table><thead><tr><th>Run</th>${engines.map((id) => `<th scope="col">${label(id)}</th>`).join("")}</tr></thead><tbody>${table}</tbody></table></div></details></div>`;
    })
    .join("");
  return `<section id="trends"><h2>Performance over time</h2>
 <label>Metric <select id="metric">${metrics.map((m) => `<option>${escape(m.title)}</option>`).join("")}</select></label>
 <p>${runs.length === 1 ? "One run recorded (UTC). Lines appear after the next successful run." : `${runs.length} runs · Oldest to newest · Gaps indicate missing results.`}</p>
 ${panels}
 </section>
 <script>(${setupTrends})();</script>`;
}
