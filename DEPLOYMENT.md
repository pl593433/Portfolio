# Deployment and storage

## Existing Vercel project

The original build succeeded but the first server render called `published() → read("public") → db() → mkdirSync(".data")`. Vercel returned HTTP 500 with the reported ENOENT failure. [Vercel Functions](https://vercel.com/docs/functions/runtimes#file-system-support) have a read-only application filesystem. Temporary storage belongs to a function instance and cannot keep a shared database.

Use the existing Git integration. Check these values in **Project → Settings** when reconciling dashboard overrides. They are the intended settings, not a dashboard export.

| Setting | Value |
| --- | --- |
| Repository and production branch | `pl593433/Portfolio`, `main` |
| Root and framework | Repository root, Next.js |
| Runtime | [Node.js 24.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), selected in package.json |
| Install | `npm ci --ignore-scripts` for a reproducible install |
| Build | `npm run build` |
| Output directory | Next.js default |
| Site | https://project-flax-one-77.vercel.app |
| Required custom variables | None for this production URL and read-only content |

Keep Vercel system environment variables enabled. The server detects VERCEL=1, VERCEL_ENV, VERCEL_URL or a Lambda function name. Set STORAGE_MODE=readonly explicitly if system variables are hidden. The deployment guard takes precedence over a copied sqlite preference. Set SITE_URL only to an absolute public origin, particularly if adding a custom domain. Remove any local loopback override. Do not set OWNER_TOKEN, TRUST_PROXY or DATA_DIR on Vercel.

Push a verified commit to main. Under **Deployments**, match the commit, check the production alias and inspect runtime logs for storage errors. Request the homepage, sitemap, each listed URL, the contact and owner pages, and verify the artwork and navigation. Ready alone proves only that the deployment finished. Roll back to a known working read-only deployment if needed.

## How content reaches each environment

- Vercel and explicit read-only mode use the bundled public content from lib/content.ts. Neither needs a database file. Contact and owner forms are unavailable. POST /api and database media requests return HTTP 503. Public assets still come from public/. Never put confidential drafts in the Git repository, even if marked unpublished.
- On a local Node host, browsing checks for an existing SQLite file and reads the published snapshot through a read-only connection. The first write initializes the schema. Storage failures during public reads log a diagnostic code and serve the bundled version. Content validation or programming errors still surface. Investigate any logged failures before editing.
- For a persistent single-host installation, use one Node process, a private DATA_DIR outside public and an HTTPS reverse proxy. Set SITE_URL and a fresh high-entropy OWNER_TOKEN. Only trust a proxy that strips incoming X-Real-IP and writes its own. Throttle abuse, set request size limits and avoid caching admin, API and media responses. Use SQLite online backup or stop writes and snapshot the entire directory with WAL files. Encrypt and test restores. Rotate the token and restart to invalidate sessions.

## Durable writes on Vercel

No managed database is provisioned or connected. All three providers below advertise free plans. Recheck limits, account terms, retention and regions before choosing one.

| Candidate | Change required |
| --- | --- |
| [Turso / libSQL](https://turso.tech/pricing) | Closest fit to the SQLite schema. Replace synchronous local calls with an asynchronous remote client and test transaction and BLOB limits. |
| [Neon PostgreSQL](https://neon.com/pricing) | Use a serverless or pooled Postgres driver. Port placeholders, identity columns, BLOBs and SQLite-specific SQL. |
| [Supabase PostgreSQL](https://supabase.com/pricing) | Similar Postgres migration. Its separate object storage could support private uploads with explicit access policies. |

Start with libSQL if the existing schema and request sizes fit. Adding a database URL alone does not enable writes.

1. Provision a separate staging database after owner approval. Keep its connection URL and restricted credential in server-only environment variables scoped to staging.
2. Implement an asynchronous storage adapter for public snapshots, drafts, media, sessions, rate limits, audit events and inbox messages. Remove file pragmas from remote operations. Preserve parameter binding, atomic publish transactions, expiry and server-side authorization.
3. Migrate only approved content after a backup. Check provider upload limits and move large media to private object storage if needed. Never copy raw contact or session tables into Git.
4. Test across concurrent instances and cold starts. Check failed writes, draft visibility, contact delivery, session expiry, media permissions, restore and rollback. Keep read-only fallback until the adapter and credentials pass health checks.
5. Enable an explicit remote mode only after staging passes. Configure production credentials and a separate owner token, redeploy and repeat verification.

## GitHub Pages

The repository root has README.md and no index.html or index.md. [GitHub Pages can select README.md](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) for a static site. It cannot run the Next.js server, SQLite, authentication or route handlers. At inspection GitHub reported Pages disabled, the Pages URL returned 404 and there was no Pages workflow to remove.

Keep Pages disabled. If re-enabled for a branch, open **Repository → Settings → Pages → Build and deployment → Deploy from a branch**, select **None** in the branch menu and save. If publishing from Actions, disable the publishing workflow and use **Pages → Unpublish site**. The repository and README stay intact. Under the repository **About** gear, set **Website** to the verified production URL and save. No redirect or static export is needed.
