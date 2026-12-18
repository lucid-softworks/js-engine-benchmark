function run(seed) {
  let n = 0;
  for (const c of (text + "😀東京é").repeat(seed).normalize("NFC"))
    n += c.codePointAt(0);
  return n;
}

const expected = [260774, 521548, 782322, 1043096];
