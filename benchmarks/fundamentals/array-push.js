function run(seed) {
  const queue = [];
  for (const x of values) queue.push(x + seed);
  let sum = 0;
  while (queue.length) sum += queue.pop();
  return sum;
}
const expected = [32896, 33152, 33408, 33664];
