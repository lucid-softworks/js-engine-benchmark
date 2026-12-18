const { DatabaseSync } = require("node:sqlite");
function run(seed) {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE items (id INTEGER PRIMARY KEY, price INTEGER)");
    const insert = db.prepare("INSERT INTO items VALUES (?, ?)");
    for (const i of values) insert.run(i, i + seed);
    return db
      .prepare("SELECT SUM(price) AS total FROM items WHERE id >= ?")
      .get(32).total;
  } finally {
    db.close();
  }
}

const expected = [32368, 32592, 32816, 33040];
