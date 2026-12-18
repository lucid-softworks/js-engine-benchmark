const asyncBatchSize = 4;
const http = require("node:http");
const { once } = require("node:events");
async function run(seed) {
  const server = http.createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Connection", "close");
    res.end(JSON.stringify({ value: Number(req.url.slice(1)) * seed }));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const rows = await Promise.all(
      values.slice(0, 16).map(async (i) => (await fetch(url + i)).json()),
    );
    return rows.reduce((n, r) => n + r.value, 0);
  } finally {
    const closed = once(server, "close");
    server.close();
    await closed;
  }
}

const expected = [1896, 3792, 5688, 7584];
