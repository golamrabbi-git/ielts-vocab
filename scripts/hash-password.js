// Turns your admin password into the value for ADMIN_PASSWORD_HASH.
// Usage:  node scripts/hash-password.js "your-strong-password"
const { hashPassword } = require("../lib/http");
const pw = process.argv[2];
if (!pw || pw.length < 10) {
  console.error("Give a password of at least 10 characters:  node scripts/hash-password.js \"...\"");
  process.exit(1);
}
console.log(hashPassword(pw));
