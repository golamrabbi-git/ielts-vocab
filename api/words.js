// GET /api/words            -> all words
// GET /api/words?list=nb    -> one list ("awl" or "nb")
const { getCollection } = require("../lib/db");
const { LISTS, cors, send } = require("../lib/http");

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
  try {
    const url = new URL(req.url, "http://x");
    const list = url.searchParams.get("list");
    const filter = LISTS.includes(list) ? { list } : {};
    const col = await getCollection();
    const words = await col.find(filter, { projection: { _id: 0, createdAt: 0, updatedAt: 0 } }).sort({ id: 1 }).toArray();
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    send(res, 200, { count: words.length, words });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: "Could not load words" });
  }
};
