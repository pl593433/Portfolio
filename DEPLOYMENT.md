# Deployment

Use one Node 24 process on a host with a persistent writable volume. A local machine or existing single VM works. Check any hosting plan for persistent storage before selecting it. Ephemeral serverless instances and static exports cannot persist this SQLite inbox. The [Next.js self-hosting guide](https://nextjs.org/docs/app/guides/self-hosting) covers reverse proxy configuration.

1. Copy the source and lockfile without .review, reports, .env files, .data, .next and node_modules. Preserve the source artwork privately. Only public derivatives need serving.
2. Configure SITE_URL as the exact HTTPS origin without a trailing slash. Set a fresh OWNER_TOKEN using 32 random bytes encoded as hex. Set DATA_DIR to an absolute persistent private directory outside public. Restrict file permissions to the service account.
3. Run `npm ci --ignore-scripts`, `npm run build`, `npm run check` and `npm run lint`. Start with `npm start`. Supervise and restart on failures. Startup binds loopback on port 3000 by default.
4. Terminate HTTPS at a reverse proxy, forward the correct Host and Origin and overwrite X-Real-IP with the actual client address before enabling TRUST_PROXY. Otherwise rate limits apply across all visitors. Enforce body size and request time limits, throttle abusive traffic and prevent direct access to the app port. Exclude admin, API, media and personalized responses from shared caches. Restrict /admin to a private network where available.
5. Verify the artwork, canonical domain, sitemap, login, draft isolation, publication, contact delivery and logout in staging. Confirm the Secure cookie over HTTPS. Review content, privacy terms, data retention and licensing before launch.
6. Use SQLite online backup or stop writes and snapshot the entire data directory, including WAL files. Encrypt backups and test restore. Back up before upgrades, keep the previous build and restore matching data if a schema change must roll back. Rotate the token and restart to invalidate existing sessions. Review npm advisories and rerun tests after updates.

No hosting account, external service, analytics or public deployment was configured.
