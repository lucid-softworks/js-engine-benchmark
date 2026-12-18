function run(seed) {
  const p = new Proxy({ x: seed }, { get: Reflect.get, set: Reflect.set });
  for (const i of values) p.x += i;
  return p.x;
}

const expected = [32641, 32642, 32643, 32644];
