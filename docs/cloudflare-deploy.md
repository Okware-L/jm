# Deploying to Cloudflare Workers

The site runs on Cloudflare Workers through `@opennextjs/cloudflare`.

## One-time setup
1. `yarn install`
2. `yarn wrangler login` (opens a browser), or export `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. Put runtime secrets in `.dev.vars` (gitignored). Same names as `.env.example`, but only the non-`NEXT_PUBLIC_` ones:
   `CLERK_SECRET_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON` (single line), `FIREBASE_STORAGE_BUCKET`, `ADMIN_EMAILS`, `ADMIN_IP_ALLOWLIST`.
4. Upload them once: `yarn wrangler secret bulk .dev.vars`
   (needs the Worker to exist; run `yarn cf:deploy` once first, then upload, or use `wrangler secret bulk` after the first deploy).

## Deploy
`yarn cf:deploy` builds with OpenNext and uploads the Worker and static assets.
`NEXT_PUBLIC_*` values are read from `.env` at **build** time, so build on a machine that has them.

## Local check in the Workers runtime
`yarn cf:preview` (serves on http://localhost:8787 using `.dev.vars`).

## Notes
- The database and file storage use REST adapters (`src/lib/server/repo/firestore.ts`, `src/lib/server/storage/firebase.ts`), because the Firebase Admin SDK cannot run on Workers (it needs `eval`).
- `public/.assetsignore` keeps files over Cloudflare's 25 MiB asset limit (`serenity1.mp4`) out of the deploy.
- The compressed worker is just under the free plan's 3 MiB limit. If it grows past it, move to Workers Paid.
- Clerk: use a **production** instance (`pk_live_`/`sk_live_`) and add the site's domain in the Clerk dashboard.
- Rotate any secret that has ever been printed or shared.
