function run(seed) {
  let result = "";
  for (const i of values)
    result += `item-${i}:${seed}
`;
  return result.length + result.charCodeAt(result.length - 2);
}

const expected = [2755, 2756, 2757, 2758];
