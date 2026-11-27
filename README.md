# IELTS Vocabulary

English → Bangla vocabulary trainer with two lists:

- **AWL 570**: the Academic Word List, with example sentences
- **My Notebook**: words from my handwritten notebook and reading lists, with English meanings and examples

It has search, A–Z jumps, 20 words per page, saved and learned marks (kept in your browser), flashcards with swipe and text-to-speech, and it works on phones.

```
ielts-vocab/
├─ index.html        the site (GitHub Pages)
├─ admin.html        admin page: log in and import words as JSON (not linked from the site)
├─ config.js         API_URL of the backend
├─ words.json        offline copy of all words (used if the API is down)
└─ backend/          tiny API for Vercel + MongoDB Atlas
   ├─ api/words.js       GET  /api/words          public list of words
   ├─ api/login.js       POST /api/login          admin login, returns a 12-hour token
   ├─ api/import.js      POST /api/import         add or update words (needs the token)
   ├─ lib/               database connection and shared helpers
   └─ scripts/           seed.js, hash-password.js, dev-server.js
```

## How it fits together

```
GitHub Pages (index.html, admin.html)  ──fetch──▶  Vercel (backend/api/*)  ──▶  MongoDB Atlas
```

GitHub Pages can only serve files, so the database password lives on Vercel and never in this repo.

## 1. Deploy the backend on Vercel (free)

1. Push this repo to GitHub.
2. Go to vercel.com → **Add New → Project** → import the repo.
3. Set **Root Directory** to `backend`. Leave the framework as "Other".
4. Under **Environment Variables**, add the values from `backend/.env.example`:
   - `MONGODB_URI` is your Atlas connection string. Use a database user made only for this app.
   - `MONGODB_DB` is `ielts-vocab`, and `MONGODB_COLLECTION` is `words`. This is a database separate from your other apps.
   - `ADMIN_USER` is any username you like.
   - For `ADMIN_PASSWORD_HASH`, run `cd backend && node scripts/hash-password.js "your-strong-password"` and paste the output.
   - `SESSION_SECRET` is a long random string. You can make one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   - `ALLOWED_ORIGINS` is your Pages address, e.g. `https://your-username.github.io`.
5. Deploy. Check that `https://<your-project>.vercel.app/api/words` returns JSON.
6. In MongoDB Atlas → **Network Access**, allow `0.0.0.0/0`. Vercel's IP addresses change, so a fixed list won't work.

## 2. Publish the site on GitHub Pages

1. In `config.js`, set `API_URL` to your Vercel address, e.g. `"https://ielts-vocab-api.vercel.app"`.
2. Commit and push.
3. Go to repo **Settings → Pages → Deploy from a branch** → `main` / root.

The site is at `https://your-username.github.io/<repo>/` and the admin page at `.../admin.html`. The admin page isn't linked anywhere, but the login is what protects it.

## Adding words

Open `admin.html`, log in, choose the list, paste a JSON array, press **Preview**, then **Import**:

```json
[
  { "word": "abate", "bangla": "কমে যাওয়া", "en": "to become less strong", "example": "The storm began to abate." }
]
```

`word` and `bangla` (or `bn`) are required. `en`, `example`, `note` and `page` are optional. If a word already exists in that list (in any letter case), it is updated instead of added twice. The site shows new words within about a minute.

Afterwards, press **Download words.json** on the admin page and commit it, so the offline copy stays current.

## Run locally

```powershell
cd backend
npm install
$env:MONGODB_URI="..."; $env:ADMIN_USER="me"; $env:ADMIN_PASSWORD_HASH="..."; $env:SESSION_SECRET="..."
node scripts/dev-server.js        # http://localhost:3000
```

Set `API_URL` in `config.js` to `http://localhost:3000` while testing, and set it back before you commit.

To re-upload `words.json` to the database (safe to repeat), run `npm run seed` with `MONGODB_URI` set.

## Security notes

- Never commit `.env` or real credentials. `.gitignore` already excludes them.
- Login attempts are slowed down, but there is no lockout. Use a long password.
- Saved and learned marks stay in each visitor's browser. They aren't stored in the database.
