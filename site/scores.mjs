function geometricMean(values) {
  if (!values.length) return null;
  return Math.exp(
    values.reduce((sum, v) => sum + Math.log(v), 0) / values.length,
  );
}

export function sharedCases(cases) {
  return cases.filter(
    (c) => c.name !== "runtime/startup" && c.times.every((t) => t > 0),
  );
}

export function speeds(cases, base, i) {
  if (base < 0) return { speed: null, flat: null, groups: {} };
  const ratios = new Map();
  for (const c of cases) {
    const group = c.name.split("/")[0];
    if (!ratios.has(group)) ratios.set(group, []);
    ratios.get(group).push(c.times[base] / c.times[i]);
  }
  const groups = Object.fromEntries(
    [...ratios].map(([key, list]) => [key, geometricMean(list)]),
  );
  return {
    speed: geometricMean(Object.values(groups)),
    flat: geometricMean([...ratios.values()].flat()),
    groups,
  };
}

export function fixedSuite(runs) {
  const sets = runs.map(
    (r) => new Set(sharedCases(r.summary.cases).map((c) => c.name)),
  );
  const names = [...sets[0]].filter((name) =>
    sets.every((set) => set.has(name)),
  );
  return {
    count: names.length,
    values: runs.map(({ summary }) => {
      const cases = summary.cases.filter((c) => names.includes(c.name));
      const base = summary.scores.findIndex((s) => s.id === "node");
      return summary.scores.map((_, i) => speeds(cases, base, i).speed);
    }),
  };
}
