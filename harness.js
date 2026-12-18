function check(value, index) {
  if (value !== expected[index])
    throw new Error(
      "wrong result for seed " +
        (index + 1) +
        ": " +
        value +
        " expected " +
        expected[index],
    );
}
function measure(duration, batches) {
  const batch = typeof batchSize === "undefined" ? 64 : batchSize;
  let count = 0;
  const start = performance.now();
  let elapsed = 0;
  do {
    for (let i = 0; i < batch; i++) {
      const index = i % 4;
      check(run(index + 1), index);
    }
    count += batch;
    const next = performance.now() - start;
    if (batches && batches.length < 1024)
      batches.push(((next - elapsed) * 1000) / batch);
    elapsed = next;
  } while (elapsed < duration);
  return (elapsed * 1000) / count;
}
function main() {
  const start = performance.now();
  check(run(1), 0);
  const first = (performance.now() - start) * 1000;
  measure(100);
  const batches = [];
  const us = measure(200, batches);
  console.log(JSON.stringify(diagnostics(us, first, batches)));
}
main();
