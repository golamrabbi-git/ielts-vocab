# IELTS Vocabulary

English → Bangla vocabulary trainer organised in **categories**. It starts with two:

- **AWL 570**: the Academic Word List, with example sentences
- **My Notebook**: words from my handwritten notebook and reading lists, with English meanings and examples

The admin can create more categories, for example one per book.

It has search, A–Z jumps, 20 words per page, light and dark themes, saved and learned marks (kept in your browser), flashcards with swipe and text-to-speech, and it works on phones.

Live: https://vocabrabbi.vercel.app

```
ielts-vocab/
├─ index.html          the site
├─ admin.html          admin page: log in and import words as JSON (not linked from the site)
├─ config.js           API_URL (leave "" when site and API are on the same Vercel project)
├─ words.json          offline copy of all words (used if the API is down)
├─ api/
│  ├─ words.js         GET  /api/words     public list of words
│  ├─ categories.js    GET/POST /api/categories   list, create, rename, delete categories
│  ├─ login.js         POST /api/login     admin login, returns a 12-hour token
│  └─ import.js        POST /api/import    add or update words (needs the token)
├─ lib/                database connection and shared helpers
├─ scripts/            dev-server.js, seed.js, hash-password.js
├─ .env.example        the settings you need (copy to .env locally, or into Vercel)
└─ package.json
```

One Vercel project serves the pages and the `api/` functions together. The database is MongoDB Atlas, database `ielts-vocab`, with collections `words` and `categories`.

## Deploy on Vercel

1. Push this repo to GitHub and import it in Vercel. Leave **Root Directory** as the repo root and the framework as "Other".
2. In **Settings → Environment Variables**, add the values from your local `.env`:
   `MONGODB_URI`, `MONGODB_DB=ielts-vocab`, `MONGODB_COLLECTION=words`, `ADMIN_USER`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `ALLOWED_ORIGINS`.
3. In MongoDB Atlas → **Network Access**, allow `0.0.0.0/0`, because Vercel has no fixed IP address.
4. Deploy. Check that `https://vocabrabbi.vercel.app/api/words` returns JSON.

The admin page is at `https://vocabrabbi.vercel.app/admin.html`.

**Using GitHub Pages too (optional):** Pages can host the HTML files but not the `api/` folder. Set `API_URL` in `config.js` to `"https://vocabrabbi.vercel.app"`, and add your Pages address to `ALLOWED_ORIGINS` in Vercel.

## Categories

In `admin.html`, the **Categories** panel lets you create a category, rename it, or delete it once it has no words. New categories appear on the site as buttons under the title.

## Adding words

Open `admin.html`, log in, choose the category under **Add to**, paste a JSON array, press **Preview**, then **Import**:

```json
[
  { "word": "abate", "bangla": "কমে যাওয়া", "en": "to become less strong", "example": "The storm began to abate." }
]
```

`word` and `bangla` (or `bn`) are required. `en`, `example`, `note` and `page` are optional. If a word already exists in that category (in any letter case), it is updated instead of added twice. New words show on the site within about a minute.

Afterwards, press **Download words.json** on the admin page and commit it, so the offline copy stays current.

## Run locally

```powershell
npm install          # first time only
npm run dev          # reads .env → http://localhost:3000
```

Other commands:
- `npm run seed` re-uploads `words.json` to the database. It's safe to repeat.
- `node scripts/hash-password.js "new-password"` makes a new `ADMIN_PASSWORD_HASH`.

## Security notes

- Never commit `.env`. `.gitignore` already excludes it.
- Login attempts are slowed down, but there is no lockout. Use a long password.
- Saved and learned marks stay in each visitor's browser. They aren't stored in the database.
