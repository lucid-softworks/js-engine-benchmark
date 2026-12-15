// The Rust runner substitutes the parameters before starting any engine.
// Never draw random values in a timed function.
let state = RANDOM_SEED;
function draw() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state;
}
const inputs = [13, 69, 173, 389].map((base, index) => {
  const length = base + (draw() >>> 16) % base;
  const values = [];
  for (let i = 0; i < length; ++i) {
    const n = (draw() >>> 16) % 4096 - 2048;
    values.push(FRACTIONS && i % 3 === 1 ? n + 0.25 : n);
  }
  if (SPARSE && index % 2 === 1) {
    for (let i = draw() % 7; i < length; i += 7) delete values[i];
  }
  return { values, shift: (draw() >>> 16) % 257 - 128 };
});
