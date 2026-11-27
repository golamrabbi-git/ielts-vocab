// Local test server: serves the site and runs the /api functions, like Vercel + GitHub Pages together.
// Usage (PowerShell): $env:MONGODB_URI="..."; $env:ADMIN_USER="me"; $env:ADMIN_PASSWORD_HASH="..."; $env:SESSION_SECRET="..."; node scripts/dev-server.js
// Then open http://localhost:3000 and set API_URL in config.js to "http://localhost:3000".
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const PORT = process.env.PORT || 3000;
const handlers = {
  "/api/words": require("../api/words"),
  "/api/login": require("../api/login"),
  "/api/import": require("../api/import")
};
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css" };

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (handlers[url.pathname]) return handlers[url.pathname](req, res);
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  if (!file.startsWith(ROOT) || file.includes(`${path.sep}backend${path.sep}`)) { res.statusCode = 404; return res.end("Not found"); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  fs.readFile(file, (err, buf) => {
    if (err) { res.statusCode = 404; return res.end("Not found"); }
    res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream");
    res.end(buf);
  });
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
