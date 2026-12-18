function run(seed) {
  const result = text.replace(
    /([a-z]+)-(\d+)/g,
    (_, key, id) => key + ":" + Number(id) * seed,
  );
  return result.length + result.charCodeAt(5);
}

const expected = [1073, 1106, 1139, 1140];
