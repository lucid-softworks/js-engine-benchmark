const batchSize = 4;
const {
  createHash,
  sign,
  verify,
  generateKeyPairSync,
} = require("node:crypto");
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
function run(seed) {
  const digest = createHash("sha256")
    .update(orders)
    .update(String(seed))
    .digest();
  const signature = sign(null, digest, privateKey);
  if (!verify(null, digest, publicKey, signature))
    throw Error("signature mismatch");
  return digest.readUInt32BE(0);
}

const expected = [2357130718, 2727831557, 1864766076, 3846994123];
