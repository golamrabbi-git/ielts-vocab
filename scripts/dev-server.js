// Local test server: serves the site and runs the /api functions, like Vercel + GitHub Pages together.
// Usage:  npm run dev   (reads .env), then open http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PRIVATE = /^[\/](\.env|\.git|node_modules|lib|scripts|api|package(-lock)?\.json)/;
const PORT = process.env.PORT || 3000;
const handlers = {
  "/api/words": require("../api/words"),
  "/api/login": require("../api/login"),
  "/api/import": require("../api/import"),
  "/api/categories": require("../api/categories")
};
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (handlers[url.pathname]) return handlers[url.pathname](req, res);
  const rel = decodeURIComponent(url.pathname);
  let file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT) || PRIVATE.test(rel)) { res.statusCode = 404; return res.end("Not found"); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  fs.readFile(file, (err, buf) => {
    if (err) { res.statusCode = 404; return res.end("Not found"); }
    res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream");
    res.end(buf);
  });
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
