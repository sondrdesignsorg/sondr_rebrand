# Admin setup

The admin area is available at `/admin` and is protected by a signed, HTTP-only session cookie.

## Required production services

Provision these resources on the linked Vercel project before deploying:

1. Add an **Upstash Redis** integration from the Vercel Marketplace.
2. Add a **Vercel Blob** store for blog image uploads.
3. Add the required secrets listed below to Production and Preview.
4. Redeploy, sign in, and call `POST /api/admin/seed-kv` once if committed content needs to be imported. The operation is idempotent.

## Environment variables

Required:

- `ADMIN_PASSWORD`: shared admin sign-in password.
- `ADMIN_SESSION_SECRET`: at least 32 random bytes, used to sign sessions.
- `UPSTASH_REDIS_REST_URL` or `KV_REST_API_URL`: provisioned by Upstash.
- `UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_TOKEN`: provisioned by Upstash.
- `BLOB_READ_WRITE_TOKEN`: provisioned by Vercel Blob.

Optional:

- `STRIPE_SECRET_KEY`: enables the finances dashboard and write actions.
- `STRIPE_GE_TAX_PERCENT`: Hawaii GE tax percentage; defaults to `4.712`.
- `STRIPE_GE_TAX_RATE_ID`: existing Stripe tax rate ID; otherwise one is found or created.
- `RESEND_API_KEY`: enables project-status and task-assignment email.

Operations monitoring (Sites Pulse) — optional, enables live PR / deployment / health tracking on the admin dashboard:

- `GITHUB_TOKEN`: fine-grained personal access token with read-only access to the repos being monitored (Contents + Pull requests read).
- `GITHUB_OWNER`: default owner for bare repo names entered on projects (e.g. `sondr-designs`).
- `VERCEL_TOKEN`: Vercel access token with project read scope.
- `VERCEL_TEAM_ID`: Vercel team slug or ID (the `orgId` in `.vercel/project.json`).
- `CRON_SECRET`: random string; Vercel cron sends it as a Bearer token to the refresh endpoint. Required for the scheduled refresh (see `vercel.json`).
- `PAGESPEED_API_KEY`: optional PageSpeed Insights key to raise the API quota.

Without these, the admin still shows per-project git/Vercel links and graceful "not configured" states. The refresh cron requires the Pro plan; it runs every 15 minutes, re-checks SEO/security hourly per site.

The Upstash integration may expose the credentials using either naming pair. The application supports both.

## Local development

Without Redis credentials the app intentionally uses `content/` as a writable local datastore. Production never writes to the deployment filesystem. Without Blob credentials, local image uploads are written under `public/uploads/blog/`.

## Verification

Run a production build, start the app on port 3001, then run the authenticated CRUD smoke test:

```powershell
npm run build
npm run dev -- --port 3001
npm run test:admin-crud
npm run test:admin-read
npm run test:admin-upload
```

The smoke test covers create/read/update/delete for members, projects, tasks, posts, cascade cleanup, slug collisions, and image upload cleanup.
Set `ADMIN_READ_BASE_URL=https://your-domain.example` to run the read-only smoke test against a deployment.
Set `ADMIN_UPLOAD_BASE_URL=https://your-domain.example` to verify a deployed Blob upload; the generated test object is deleted automatically.
