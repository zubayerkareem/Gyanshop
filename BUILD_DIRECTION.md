# Build Direction — Hosting & Deploy Reference

This file exists so any future agent or developer working in this repo can pick up
the deployment picture immediately, without re-discovering it from scratch. Keep it
updated whenever the hosting setup, domains, or deploy workflow change.

## Architecture

- `frontend/` — React 18 + Vite + shadcn/ui + Tailwind, React Router v6. Builds to a
  static SPA (`npm run build` → `dist/`).
- `backend/` — Plain PHP + PDO/MySQL, no framework. Single `index.php` front
  controller doing string-match routing (see `index.php` for the full route list).

## Local development

- Runs under **Laragon** on Windows. MySQL + Apache managed by Laragon, started
  automatically alongside it.
- Local MySQL database: `shop` (root user, no password, `localhost:3306`).
- Local backend is served via a Laragon virtual host at **`http://api.test`**,
  pointed at `C:/laragon/www/api/` — note this is a **separate directory from this
  repo's `backend/`**, not a symlink. If the two ever drift again, `C:/laragon/www/api`
  is the one actually running locally; treat it as a second source of truth to check
  against when something in `backend/` looks stale.
- Frontend local dev: `frontend/.env.local` sets `VITE_API_BASE_URL=http://api.test`.
  This file is gitignored and **also gets picked up during `npm run build`** if no
  `.env.production` exists to override it (Vite env precedence: `.env.[mode].local`
  \> `.env.[mode]` > `.env.local` > `.env`) — this caused a real production incident
  once (see "Known gotchas" below). Always confirm `frontend/.env.production` is
  correct before building for deploy.

## Live hosting (cPanel, two separate domains)

- **Frontend:** `https://test56.livesite.me` — static build only, nothing else lives
  here. Needs a root `.htaccess` for SPA fallback routing (React Router):
  ```apache
  RewriteEngine On
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
  ```
  Without this, every route except the bare `/` 404s at the server level on direct
  navigation/refresh (client-side nav from `/` still works fine without it, which is
  why this can look "mostly working" while actually broken).
- **Backend:** `https://api.livesite.me` — its own domain (not a subfolder of the
  frontend domain), PHP files live at its **web root** so `https://api.livesite.me/api/products`
  resolves directly via the app's own route matching on `/api/products`.
- **Live database:** `amaraca1_ganapi` (cPanel MySQL). Credentials live only in
  `backend/config.php` on the live server (and locally, gitignored) — see that file,
  never re-typed here.
- `backend/config.php` on the live server needs: real `DB_*` values, a real random
  `APP_SECRET` (generate: `php -r "echo bin2hex(random_bytes(32));"`), and
  `ALLOWED_ORIGINS = ['https://test56.livesite.me']` (CORS is about the **frontend's**
  origin — the backend's own domain doesn't need to list itself).

## Deploy workflow — what needs re-uploading for each kind of change

| Change | Action |
|---|---|
| Database data (products, orders, settings, content) | Nothing to upload — use the **admin panel** (writes straight to the live DB) or phpMyAdmin directly. |
| `backend/config.php` (creds, secret, CORS list) | Edit that one file directly on the server via cPanel File Manager. |
| Backend PHP logic (one endpoint) | Upload just that one changed `.php` file — no need to re-zip everything. |
| Frontend code (any `.jsx`/`.css` change) | **Always** needs `npm run build` + re-uploading the full `dist/` output. Vite content-hashes filenames every build, so there's no way to hand-patch a single file on the server. Set `frontend/.env.production` correctly first. |

There is no CI/CD yet — every deploy is manual (build locally, zip, upload via cPanel
File Manager). If this becomes tedious, the natural next step is a GitHub Action that
builds the frontend and rsync/FTP-deploys on push, plus something similar for backend
PHP files.

## Known gotchas already hit once (fixed, but the class of bug can recur)

1. **`backend/` in this git repo was stale for months** while `C:/laragon/www/api/`
   (local, not committed) had the real, current backend — six feature commits'
   frontend code (blog, pages, moderators, categories, sliders, customers) shipped
   with no matching backend ever committed. Fixed by syncing `C:/laragon/www/api/`
   into `backend/` — but re-check this didn't happen again if backend features seem
   to work locally but 404 after a fresh clone/deploy.
2. **Frontend built with the wrong API base URL.** `frontend/.env.local` (dev-only,
   gitignored) silently gets used during production builds if `.env.production`
   doesn't exist or isn't created first — shipped a build pointing at `http://api.test`
   (unreachable + mixed-content-blocked) to the live site. Always verify post-build:
   `grep -o "https\?://[a-zA-Z0-9.-]*" dist/assets/index-*.js | sort -u`.
3. **`backend/config.sample.php` held real-looking credentials** (`bengalse_*`, from
   an apparently different/older hosting account) since the initial commit — a
   committed "sample" file with live-shaped secrets. Sanitized to generic
   placeholders; if those `bengalse_*` credentials are real and still active
   somewhere, they should be rotated.
4. **The seeded default-admin password hash in `schema.sql` does not actually match
   `Admin1234!`.** `password_verify('Admin1234!', <seeded hash>)` returns `false` —
   this has been wrong since the initial commit, not something that broke later.
   Anyone importing `schema.sql` fresh will hit "invalid credentials" with the
   documented default password. Needs a corrected hash (or the docs need to stop
   claiming `Admin1234!` works) — not yet fixed as of this writing.
5. **Missing SPA `.htaccess`** on the frontend domain (see above) — a raw Vite
   `dist/` upload doesn't include one; it has to be added by hand every time a fresh
   frontend deploy target is set up.

## Quick verification commands

```bash
# Backend reachable + CORS correct for the live frontend origin
curl -s https://api.livesite.me/api/products | head -c 200
curl -sI -X OPTIONS https://api.livesite.me/api/admin/login \
  -H "Origin: https://test56.livesite.me" \
  -H "Access-Control-Request-Method: POST"

# SPA routing works on every path, not just /
for p in / /shop /blog /admin /product/1; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "https://test56.livesite.me$p"
done

# Confirm a fresh frontend build has the right API base baked in
grep -o "api\.livesite\.me\|api\.test" frontend/dist/assets/index-*.js | sort -u
```
