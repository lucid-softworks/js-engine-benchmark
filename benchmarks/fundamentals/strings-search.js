function run(seed) {
  let n = 0;
  for (const line of logs.split("\n")) {
    const path = line.slice(4, line.indexOf(" ", 4));
    if (path.startsWith("/users") && path.includes(String(seed)))
      n += path.length;
  }
  return n;
}

const expected = [876, 596, 338, 346];
