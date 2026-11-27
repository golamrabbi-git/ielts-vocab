// GET /api/words            -> { categories, words } for everything
// GET /api/words?list=nb    -> only one category's words
const { getCollection, ensureCategories } = require("../lib/db");
const { cors, send } = require("../lib/http");

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
  try {
    const url = new URL(req.url, "http://x");
    const list = url.searchParams.get("list");
    const filter = list ? { list: String(list) } : {};
    const col = await getCollection();
    const cats = await ensureCategories();
    const [words, categories] = await Promise.all([
      col.find(filter, { projection: { _id: 0, createdAt: 0, updatedAt: 0 } }).sort({ id: 1 }).toArray(),
      cats.find({}, { projection: { _id: 0, slug: 1, name: 1, order: 1 } }).sort({ order: 1 }).toArray()
    ]);
    res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
    send(res, 200, { count: words.length, categories, words });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: "Could not load words" });
  }
};
