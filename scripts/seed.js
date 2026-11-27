// One-time upload of ../words.json into MongoDB (safe to re-run: it upserts by list + word).
// Usage:  npm run seed   (reads MONGODB_URI etc. from .env)
const path = require("path");
const fs = require("fs");
const { getCollection, ensureCategories, ensureIndexes, dbName, collectionName } = require("../lib/db");

(async () => {
  const file = path.join(__dirname, "..", "words.json");
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const words = Array.isArray(data) ? data : data.words;
  const col = await getCollection();
  await ensureIndexes(col);
  const cats = await ensureCategories();
  for (const c of (Array.isArray(data) ? [] : data.categories || [])) {
    await cats.updateOne({ slug: c.slug }, { $setOnInsert: { slug: c.slug, name: c.name, order: c.order || 99, createdAt: new Date() } }, { upsert: true });
  }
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
