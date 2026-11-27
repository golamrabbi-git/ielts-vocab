// GET  /api/categories                      -> [{ slug, name, order, count }]
// POST /api/categories  (admin token needed)
//   { "action": "create", "name": "Cambridge 18" }
//   { "action": "rename", "slug": "cambridge-18", "name": "Cambridge IELTS 18" }
//   { "action": "delete", "slug": "cambridge-18" }        (only when it has no words)
const { getCollection, ensureCategories } = require("../lib/db");
const { cors, send, readJson, verifyToken, slugify } = require("../lib/http");

async function listWithCounts(cats, words) {
  const [list, counts] = await Promise.all([
    cats.find({}, { projection: { _id: 0, slug: 1, name: 1, order: 1 } }).sort({ order: 1 }).toArray(),
    words.aggregate([{ $group: { _id: "$list", n: { $sum: 1 } } }]).toArray()
  ]);
  const byList = new Map(counts.map(c => [c._id, c.n]));
  return list.map(c => ({ ...c, count: byList.get(c.slug) || 0 }));
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    const words = await getCollection();
    const cats = await ensureCategories();

    if (req.method === "GET") return send(res, 200, { categories: await listWithCounts(cats, words) });
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
    if (!verifyToken(req)) return send(res, 401, { error: "Please log in again" });

    let body;
    try { body = await readJson(req); } catch { return send(res, 400, { error: "Body is not valid JSON" }); }
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";

    if (body.action === "create") {
      if (!name) return send(res, 400, { error: "Give the category a name" });
      if (await cats.findOne({ name }, { collation: { locale: "en", strength: 2 } })) return send(res, 400, { error: `"${name}" already exists` });
      const base = slugify(name);
      let s = base, n = 2;
      while (await cats.findOne({ slug: s })) s = `${base}-${n++}`;
      const last = await cats.find({}).sort({ order: -1 }).limit(1).toArray();
      await cats.insertOne({ slug: s, name, order: (last[0]?.order || 0) + 1, createdAt: new Date() });
    } else if (body.action === "rename") {
      if (!slug || !name) return send(res, 400, { error: "Need the category and a new name" });
      const r = await cats.updateOne({ slug }, { $set: { name } });
      if (!r.matchedCount) return send(res, 404, { error: "Category not found" });
    } else if (body.action === "delete") {
      const count = await words.countDocuments({ list: slug });
      if (count) return send(res, 400, { error: `This category still has ${count} word${count === 1 ? "" : "s"}, so it can't be deleted` });
      const r = await cats.deleteOne({ slug });
      if (!r.deletedCount) return send(res, 404, { error: "Category not found" });
    } else {
      return send(res, 400, { error: "Unknown action" });
    }
    send(res, 200, { categories: await listWithCounts(cats, words) });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: "Something went wrong" });
  }
};
