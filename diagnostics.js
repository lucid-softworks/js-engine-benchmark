// Keep optional runtime probes outside the timed loop.
function diagnostics(us, first, batches) {
  batches.sort((a, b) => a - b);
  const percentile = (p) => batches[Math.ceil(p * batches.length) - 1];
  const result = {
    us,
    first_us: first,
    p95_us: percentile(0.95),
    p99_us: percentile(0.99),
    batch_count: batches.length,
  };
  try {
    const rss = process.resourceUsage().maxRSS;
    if (rss > 0) result.peak_kib = rss;
  } catch {}
  try {
    if (typeof globalThis.gc === "function") globalThis.gc();
    else if (typeof Bun !== "undefined") Bun.gc(true);
    else return result;
    const heap = process.memoryUsage().heapUsed;
    if (heap > 0) result.retained_bytes = heap;
  } catch {}
  return result;
}
