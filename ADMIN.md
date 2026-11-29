# Admin panel — operations notes

The café owner edits the menu, prices, specials, opening hours, events and guest Wi-Fi at `/admin`.
Changes are live immediately: pages are rendered on request (`output: 'server'`, `@astrojs/node`).

## Running

```sh
npm run dev      # local development (http://localhost:4321)
npm test         # validation + database tests (vitest)
npm run build
npm start        # production server: node ./dist/server/entry.mjs (PORT / HOST env vars)
```

## Hosting

- **Vercel** (detected automatically through the `VERCEL` env var at build time): serverless functions plus Vercel's
  image CDN. Needs a hosted database — the Turso integration from the Vercel Marketplace sets `TURSO_DATABASE_URL`
  and `TURSO_AUTH_TOKEN`, which are picked up automatically. Image widths allowed by the CDN are listed in
  `astro.config.ts` (`imagesConfig.sizes`) — add any new `widths` used by `<Photo>` there.
- **Anywhere else**: `npm run build && npm start` runs a Node server; the database can be a local file on a persistent disk.
- `SITE_URL` (optional) sets the public address for canonical links, the sitemap and share images. On Vercel it
  defaults to the project's production URL.
- Login lockout and save rate limits are kept in memory per server instance; on serverless they are best-effort.

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `ADMIN_PASSWORD` | yes | The **first** admin password. Once the owner sets their own (Admin → Password) this one stops working. |
| `ADMIN_PASSWORD_RESET` | no | Recovery for a forgotten password — see below. |
| `SESSION_SECRET` | yes | 32+ random characters; signs the session cookie. Changing it signs everyone out. |
| `DATABASE_URL` | no | Default `file:data/cafe.db`. Use a path on a **persistent disk**, or a Turso URL `libsql://…`. |
| `DATABASE_AUTH_TOKEN` | Turso only | |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | — | Set by the Vercel Turso integration; used when `DATABASE_URL` is empty. |
| `SITE_URL` | no | Public address, e.g. `https://emberandoak.com`. |

Locally these live in `.env` (git-ignored). Never commit them.

## Data and limits

- One row per section in `content`, plus up to 20 earlier versions per section in `content_history` ("Undo last save").
- Every save is validated (`src/lib/content-schema.ts`) and size-checked; all limits are in **`src/lib/limits.ts`** —
  the panel's character counters read the same file, so change limits there only.
- Worst-case database size is about 27 MB (5 sections × 21 versions × 256 KB); a real menu is ~25 KB.
- Saves include the version they started from; a save from an outdated tab is refused (HTTP 409) instead of overwriting.
- If the database is unreachable the site keeps serving the default content from `src/config/*.ts`.

## Admin password

- The owner changes it at **/admin/password** (current password + new one twice, 10+ characters).
  It is stored as a salted scrypt hash in the `admin_settings` table — never in plain text.
- Changing it signs out every other device (sessions carry a version number that the change bumps).
- **Forgotten password:** set `ADMIN_PASSWORD_RESET=true` and restart, sign in with `ADMIN_PASSWORD`
  (this deletes the stored password and signs everyone out), then **remove `ADMIN_PASSWORD_RESET` and restart again**,
  and set a new password in the panel. While reset mode is on, the panel refuses to set a new password.
- Changing `SESSION_SECRET` also signs everyone out.

## Backups

With a local file database, back up `data/cafe.db` (plus `-wal`/`-shm` if present) — e.g. `sqlite3 data/cafe.db ".backup backup.db"`
on a schedule. Turso keeps its own point-in-time backups.

## Security notes

- Session: signed, `HttpOnly`, `SameSite=Strict`, `Secure` over HTTPS, 7 days; invalidated by a password change.
- Changes must come from the site's own origin (checked in `src/middleware.ts`).
- 5 wrong passwords lock that IP out for 10 minutes; saves are limited to 30 per minute.
- Links are restricted to `http(s)`; text is cleaned of control/invisible characters; nothing from the database is rendered as HTML.
- The Wi-Fi password is never rendered on public pages — only in the panel and on the printable card.
- Photo uploads are not supported yet (photos are picked from `src/config/photos.ts`).
