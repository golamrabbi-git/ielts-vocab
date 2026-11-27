// Shared helpers: CORS, JSON responses, admin tokens, word validation.
const crypto = require("crypto");

// Turn a category name into a URL-safe id, e.g. "Cambridge 18 Reading" -> "cambridge-18-reading"
function slugify(name) {
  return String(name).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 40) || "category";
}

function cors(req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS || "*").split(",").map(s => s.trim()).filter(Boolean);
  const origin = req.headers.origin || "";
  if (allowed.includes("*")) res.setHeader("Access-Control-Allow-Origin", "*");
  else if (allowed.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return true; }
  return false;
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  if (req.body !== undefined) return typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

// ---- Admin password: stored as "salt:hash" (scrypt) in ADMIN_PASSWORD_HASH ----
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function checkPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const test = crypto.scryptSync(String(password), salt, 64);
  const real = Buffer.from(hash, "hex");
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// ---- Signed admin token (HMAC), valid for 12 hours ----
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return s;
}

function makeToken(user) {
  const payload = Buffer.from(JSON.stringify({ u: user, exp: Date.now() + TOKEN_TTL_MS })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

// ---- Word validation ----
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function cleanWord(raw, list) {
  if (!raw || typeof raw !== "object") return { error: "not an object" };
  const word = str(raw.word, 120);
  const bangla = str(raw.bangla ?? raw.bn, 300);
  if (!word) return { error: "missing \"word\"" };
  if (!bangla) return { error: `"${word}": missing "bangla" (or "bn")` };
  const doc = { list, word, bangla };
  const en = str(raw.en ?? raw.english ?? raw.meaning, 500);
  const example = str(raw.example, 500);
  const note = str(raw.note, 300);
  const page = raw.page ?? raw.source;
  if (en) doc.en = en;
  if (example) doc.example = example;
  if (note) doc.note = note;
  if (typeof page === "number" || (typeof page === "string" && page.trim())) doc.page = typeof page === "number" ? page : page.trim().slice(0, 30);
  return { doc };
}

module.exports = { slugify, cors, send, readJson, hashPassword, checkPassword, safeEqual, makeToken, verifyToken, cleanWord };
