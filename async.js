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
async function measure(duration) {
  const batch = typeof asyncBatchSize === "undefined" ? 64 : asyncBatchSize;
  let count = 0;
  const start = performance.now();
  let elapsed;
  do {
    for (let i = 0; i < batch; i++) {
      const index = i % 4;
      check(await run(index + 1), index);
    }
    count += batch;
    elapsed = performance.now() - start;
  } while (elapsed < duration);
  return (elapsed * 1000) / count;
}
async function main() {
  await measure(100);
  console.log(await measure(200));
}
main();
