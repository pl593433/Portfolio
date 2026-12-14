# Vedant

A Next.js App Router portfolio with a local SQLite publishing system. Use Node 24 and npm 11. The submitted PNG is preserved in art. Generate its separate derivatives with `node art/prepare.mjs` only when needed.

## Start

```sh
npm ci --ignore-scripts
npm run dev
```

Open http://127.0.0.1:3000. The public site and inbox work without credentials. To enable /admin, copy .env.example to .env.local, set OWNER_TOKEN to the output of `openssl rand -hex 32` and restart. Use the same host as SITE_URL for all forms. Use a password manager to store the token. Leave TRUST_PROXY disabled locally.

## Edit

Use the section tabs in /admin to edit structured JSON. Changes in other tabs stay in the editor until a reload. Save the draft before leaving. Publish replaces all public sections in one transaction. Use a single editing window. Drafts and inbox data stay in DATA_DIR. To update the initial content before any publishing, edit lib/content.ts. Once published, the database takes precedence.

- Add an article by copying an existing record with a unique lowercase slug. Set published to false until ready. Use YYYY-MM-DD for dates. An empty updated date is allowed. Level two headings populate the contents list. Markdown supports fenced Java code, inline dollar math and double-dollar display equations. The moving-average slug owns the interactive chart.
- The downloadable templates are in public. Do not publish private journal entries. Article tags can match filter categories.
- Add learning history as objects with date, entry and completed fields. A null solved value hides the count. Each Sierra changelog entry has date and entry fields. Refer to lib/content.ts for accepted statuses.
- Use an uploaded /media/ path for images. The server re-encodes PNG, JPEG or WebP up to 5 MB and 20 MP. Publishing exposes referenced paths. Remove references and republish before deleting. Use HTTPS links for the resume, demo video, repository and social profiles. Only self-hosted images render under the CSP.
- Inbox messages are stored locally. There is no email forwarding. Review and delete messages as needed. The database audit table records administrative events.

## Verify

```sh
npm run build
npm run check
npm run lint
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.review/browsers"
node_modules/.bin/playwright install chromium firefox webkit
npm test
node tests/performance.mjs
```

Tests bind 127.0.0.1 on port 39117, use temporary storage and random credentials and create local reports. Run sequentially. Lighthouse also uses port 9227. See TEST_REPORT.md, IMPLEMENTATION_STATUS.md and DEPLOYMENT.md.
