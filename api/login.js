// POST /api/login  { "username": "...", "password": "..." }  ->  { "token": "..." }
const { cors, send, readJson, checkPassword, safeEqual, makeToken } = require("../lib/http");

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  try {
    const { username = "", password = "" } = await readJson(req);
    const userOk = safeEqual(username, process.env.ADMIN_USER || "");
    const passOk = checkPassword(password, process.env.ADMIN_PASSWORD_HASH || "");
    if (!process.env.ADMIN_USER || !userOk || !passOk) {
      await new Promise(r => setTimeout(r, 800)); // slow down guessing
      return send(res, 401, { error: "Wrong username or password" });
    }
    send(res, 200, { token: makeToken(username), expiresInHours: 12 });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: "Login failed" });
  }
};
