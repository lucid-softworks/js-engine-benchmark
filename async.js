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
async function measure(duration, batches) {
  const batch = typeof asyncBatchSize === "undefined" ? 64 : asyncBatchSize;
  let count = 0;
  const start = performance.now();
  let elapsed = 0;
  do {
    for (let i = 0; i < batch; i++) {
      const index = i % 4;
      check(await run(index + 1), index);
    }
    count += batch;
    const next = performance.now() - start;
    if (batches && batches.length < 1024)
      batches.push(((next - elapsed) * 1000) / batch);
    elapsed = next;
  } while (elapsed < duration);
  return (elapsed * 1000) / count;
}
async function main() {
  const start = performance.now();
  check(await run(1), 0);
  const first = (performance.now() - start) * 1000;
  await measure(100);
  const batches = [];
  const us = await measure(200, batches);
  console.log(JSON.stringify(diagnostics(us, first, batches)));
}
main();
