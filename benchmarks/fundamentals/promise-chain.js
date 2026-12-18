async function run(seed) {
  let chain = Promise.resolve(seed);
  for (const i of values) chain = chain.then((n) => n + i);
  return await chain;
}

const expected = [32641, 32642, 32643, 32644];
