function double(x) {
  return x * 2;
}
function run(seed) {
  let n = 0;
  for (let i = 0; i < 2048; i++) n += double(i < 2000 ? seed : String(seed));
  return n;
}

const expected = [4096, 8192, 12288, 16384];
