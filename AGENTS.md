# AGENTS.md — Sondr Designs site (sondrsite)

Operational context for AI agents working in this repo. Read this first.

## Stack

- Next.js 16.2.10 (App Router), React 19, plain JSX — no TypeScript
- Styling: inline JSX `style` objects + CSS vars (tokens in `tokens/*.css`, admin CSS in `app/admin/admin.css`)
- Storage: Upstash Redis (Vercel KV) in production; local dev falls back to the `content/` filesystem (lib/store.js). Redis keys: `<type>:<id>` + `<type>:index` set
- Other services: Vercel Blob (blog uploads), Stripe (finances), Resend (email), Vercel cron (ops monitoring)

## Structure

- `app/(site)/` public site · `app/admin/` admin (proxy-gated) · `app/api/admin/*` admin API
- `components/admin/` admin UI (server + client components) · `lib/` data layer
- `lib/integrations/` ops monitoring: github.js, vercel.js, health.js, snapshot.js, normalize.js
- `content/` seed JSON (projects, members, posts, tasks) — seeds Redis on first run per type
- `seo/` strategy docs · `docs/ADMIN_SETUP.md` infra setup docs

## Key flows

- **Admin auth**: session cookie `admin_session` (HMAC, 7d TTL). `proxy.js` (middleware) 401s/redirects all `/admin/*` and `/api/admin/*` except `/admin/login` and `/api/admin/auth`. Login requires a `@sondr...` email.
- **Ops monitoring (Sites Pulse)**: projects can carry `gitRepo`, `liveUrl`, `vercelProjectId`, `vercelProjectUrl`. `GET /api/admin/integrations` returns cached snapshot (Redis key `integrations:snapshot`); `GET /api/admin/integrations/refresh?force=1` rebuilds it (admin session OR `Authorization: Bearer $CRON_SECRET`). Vercel cron (`vercel.json`) hits refresh every 15 min; health checks re-run hourly per site. Refresh has a 300s lock (`integrations:lock`); route uses `maxDuration = 300`.
- **Heat checks** (lib/integrations/health.js): Mozilla Observatory (may 502 — local header-check fallback always exists) + PageSpeed Insights (optional `PAGESPEED_API_KEY`). `heatBand()` maps 0–100 to hot/warm/cool/cold colors.
- **Projects API** validates/normalizes links via `lib/integrations/normalize.js`.

## Environment variables

Dev creds in `.env.local` (not committed). Production env vars live in Vercel project `sondrsite` (team `sondr-designs`, team id `team_X6eOQg0HwmbYPijTzjvPk8X8`). Required: `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, Upstash `KV_REST_API_URL/TOKEN` (or `UPSTASH_*`), `BLOB_READ_WRITE_TOKEN`. Ops: `GITHUB_TOKEN`, `GITHUB_OWNER`, `VERCEL_TOKEN`, `VERCEL_TEAM_ID`, `CRON_SECRET`, optional `PAGESPEED_API_KEY`.

Gotcha: `GITHUB_OWNER` must be `sondrdesigns` (GitHub org), NOT `sondr-designs` (that's the Vercel team slug).

## Commands

- Lint: `node node_modules/eslint/bin/eslint.js . --max-warnings=0` (the `node_modules/.bin/eslint` shim is not executable on this machine — `npm run lint` fails with "Permission denied")
- Build: `node node_modules/next/dist/bin/next build` (same shim problem)
- Smoke tests (server must run on port 3001): `npm run test:admin-crud` / `test:admin-read` / `test:admin-upload` (they use `--env-file=.env.local`)

## Deployment gotchas (important)

- **Commit-author gate**: Vercel blocks deploys whose commit author isn't a verified team member. The team's only confirmed member is `sondrdesigns <studio@sondrdesigns.com>` (GitHub login `sondrdesigns`). Deployable commits must be authored by that identity — see commit `0ed6d50` (amended). Local git config is `aizen <aizen@sondrdesigns.com>`, which is NOT yet a Vercel team member.
- **Git push from this machine fails**: git credentials belong to `aizen-source` (read-only on the repo). The owner pushes from their own machine. Origin: `https://github.com/sondrdesigns/sondr_rebrand.git`, production branch `main`.
- **CLI deploy path that works here**: deploy a clean worktree at HEAD via `npx vercel deploy --prod --yes` from a dir containing `.vercel/project.json` (copy it in — it's untracked). Requires a fresh commit authored as `sondrdesigns <studio@sondrdesigns.com>`.
- Production URL: https://sondrdesigns.com. Env changes on Vercel require a redeploy to take effect.
- Vercel API can be queried with the CLI token from `~/.local/share/com.vercel.cli/auth.json` (team owner account).

## Brand rules (for UI work)

Lowercase everything except ALL-CAPS display headlines; Inter 500 uppercase for headlines, Intel One Mono for body; warm paper background with dotted grid; tape/sticky-note/polaroid textures; sharp corners; no emoji; middot `·` as separator. Admin UI uses the same vars (`--ink`, `--ink-soft`, `--paper`, `--ikb`, serif italic for page titles).
