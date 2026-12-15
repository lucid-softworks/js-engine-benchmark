function run(seed) {
  const seen = new Set();
  const pending = [seed];
  while (pending.length) {
    const id = pending.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const child of graph[id]) pending.push(child);
  }
  return Array.from(seen).reduce((a, b) => a + b, 0);
}
const expected = [8128, 8128, 8128, 8128];
