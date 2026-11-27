// POST /api/import   (Authorization: Bearer <token>)
// Body: { "list": "<category slug>", "words": [ { "word": "...", "bangla": "...", "en": "...", "example": "..." } ] }
// New words are inserted; words that already exist in that list are updated.
const { getCollection, ensureCategories, ensureIndexes } = require("../lib/db");
const { cors, send, readJson, verifyToken, cleanWord } = require("../lib/http");

const MAX_WORDS = 2000;

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  if (!verifyToken(req)) return send(res, 401, { error: "Please log in again" });

  let body;
  try { body = await readJson(req); } catch { return send(res, 400, { error: "Body is not valid JSON" }); }

  const list = typeof body.list === "string" ? body.list.trim() : "";
  if (!list) return send(res, 400, { error: "Choose a category" });
  const input = Array.isArray(body) ? body : body.words;
  if (!Array.isArray(input) || !input.length) return send(res, 400, { error: "Send a non-empty \"words\" array" });
  if (input.length > MAX_WORDS) return send(res, 400, { error: `At most ${MAX_WORDS} words per import` });

  const docs = [], errors = [], seen = new Set();
  input.forEach((raw, i) => {
    const { doc, error } = cleanWord(raw, list);
    if (error) return errors.push(`#${i + 1}: ${error}`);
    const key = doc.word.toLowerCase();
    if (seen.has(key)) return errors.push(`#${i + 1}: "${doc.word}" appears twice in this import`);
    seen.add(key);
    docs.push(doc);
  });
  if (errors.length) return send(res, 400, { error: "Some words are invalid", details: errors.slice(0, 50) });

  try {
    const col = await getCollection();
    await ensureIndexes(col);
    const cats = await ensureCategories();
    if (!(await cats.findOne({ slug: list }))) return send(res, 400, { error: `Category "${list}" doesn't exist. Create it first.` });

    // Find which words already exist (case-insensitive) so we keep their ids.
    const existing = await col.find(
      { list, word: { $in: docs.map(d => d.word) } },
      { projection: { word: 1, id: 1 }, collation: { locale: "en", strength: 2 } }
    ).toArray();
    const existingByKey = new Map(existing.map(e => [e.word.toLowerCase(), e]));

    // ids are unique across all categories (used to remember learned/saved words)
    const last = await col.find({}).sort({ id: -1 }).limit(1).toArray();
    let nextId = (last[0]?.id || 0) + 1;
    const now = new Date();

    const ops = docs.map(d => {
      const found = existingByKey.get(d.word.toLowerCase());
      if (found) {
        return { updateOne: { filter: { _id: found._id }, update: { $set: { ...d, word: found.word, updatedAt: now } } } };
      }
      return { insertOne: { document: { ...d, id: nextId++, createdAt: now, updatedAt: now } } };
    });

    const r = await col.bulkWrite(ops, { ordered: false });
    send(res, 200, { list, inserted: r.insertedCount, updated: r.matchedCount });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: "Import failed" });
  }
};
