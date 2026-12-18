const asyncBatchSize = 4;
const { WebSocketServer, WebSocket } = require(
  process.cwd() + "/fixtures/apps/index.cjs",
).load("ws");
const { once } = require("node:events");
async function run(seed) {
  const server = new WebSocketServer({ port: 0, host: "127.0.0.1" });
  server.on("connection", (socket) =>
    socket.on("message", (data) => socket.send(data)),
  );
  await once(server, "listening");
  const client = new WebSocket("ws://127.0.0.1:" + server.address().port);
  try {
    await once(client, "open");
    let n = 0;
    for (let i = 0; i < 16; i++) {
      const reply = once(client, "message");
      client.send(JSON.stringify({ id: i + seed }));
      n += JSON.parse((await reply)[0].toString()).id;
    }
    return n;
  } finally {
    client.terminate();
    const closed = once(server, "close");
    server.close();
    await closed;
  }
}

const expected = [136, 152, 168, 184];
