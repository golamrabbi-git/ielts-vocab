// One-time upload of ../../words.json into MongoDB (safe to re-run: it upserts by list + word).
// Usage (PowerShell):  $env:MONGODB_URI="mongodb+srv://..."; node scripts/seed.js
// Usage (bash):        MONGODB_URI="mongodb+srv://..." node scripts/seed.js
const path = require("path");
const fs = require("fs");
const { getCollection, ensureIndexes, dbName, collectionName } = require("../lib/db");

(async () => {
  const file = path.join(__dirname, "..", "..", "words.json");
  const words = JSON.parse(fs.readFileSync(file, "utf8"));
  const col = await getCollection();
  await ensureIndexes(col);
  const now = new Date();
  const ops = words.map(w => ({
    updateOne: {
      filter: { list: w.list, word: w.word },
      update: { $set: { ...w, updatedAt: now }, $setOnInsert: { createdAt: now } },
      upsert: true
    }
  }));
  const r = await col.bulkWrite(ops, { ordered: false });
  const total = await col.countDocuments();
  console.log(`${dbName}.${collectionName}: inserted ${r.upsertedCount}, updated ${r.modifiedCount}, total now ${total}`);
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
