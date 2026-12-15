function run(seed) {
  const counts = new Map();
  for (const line of logs.split("\n")) {
    const match = /^GET \/(\w+)\/\d+ (\d+)$/.exec(line);
    if (!match || Number(match[2]) < 400) continue;
    const key = match[1];
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts.get(seed % 2 ? "orders" : "users") || 0;
}
const expected = [18, 34, 18, 34];
