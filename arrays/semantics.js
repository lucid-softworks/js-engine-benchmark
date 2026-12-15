// Warm the same call sites before introducing observable operations.
function project(a) {
  return a.map((x) => x + 1).filter((x) => x > 0).reduce((a, b) => a + b, 0);
}
function stack(a, out) {
  for (const v of a) out.push(v + 1);
  let sum = 0;
  while (out.length) sum += out.pop();
  return sum;
}
function scan(a) {
  const bytes = new Uint8Array(a);
  for (let i = 1; i < bytes.length; i++) bytes[i] ^= bytes[i - 1] + 1;
  return bytes[2];
}
function sort(a, cmp) {
  return a.sort(cmp).join();
}
const ascending = (a, b) => a - b;
for (let i = 0; i < 128; i++) {
  const a = [i, 1, 2, 3];
  project(a);
  stack(a, []);
  scan(a);
  sort(a, ascending);
}
const log = [];
const sparse = [1, , 7];
Object.defineProperty(sparse, 1, {
  get() { log.push("get"); delete sparse[2]; return 4; },
});
sparse.constructor = { get [Symbol.species]() { log.push("species"); return Array; } };
log.push(project(sparse));
const custom = [1, 2, 3];
custom[Symbol.iterator] = function* () { log.push("iter"); yield* [5, 7, 11]; };
const out = [];
out.push = function (x) { log.push(x); return Array.prototype.push.call(this, x * 2); };
log.push(stack(custom, out), scan(custom));
const a = [3, 1, 2];
let changed = false;
log.push(sort(a, (x, y) => {
  if (!changed) { changed = true; a[0] = 42; log.push("compare"); }
  return y - x;
}));
const backing = new Uint8Array([91, 2, 3, 4, 92]);
const view = backing.subarray(1, 4);
view.set(view.subarray(0, 2), 1);
log.push(backing.join());
console.log(JSON.stringify(log));
