# Vedant · Engineering and quantitative research

I’m learning Java and data structures independently, building Sierra as a personal AI assistant and studying financial markets. This portfolio collects my engineering decisions, study logs and reproducible mathematical experiments. It runs locally.

[Local portfolio](http://127.0.0.1:3000) · [Owner workspace](http://127.0.0.1:3000/admin) · [Implementation and measurements](IMPLEMENTATION_REPORT.md)

![Vedant’s original Sigma artwork beside the homepage introduction](docs/previews/home-desktop.png)

<table><tr><td width="25%"><img src="docs/previews/home-mobile.png" alt="Mobile homepage with the full artwork"></td><td><img src="docs/previews/sierra-desktop.png" alt="Sierra case study with the static waveform"></td></tr></table>

These Chromium screenshots use the bundled public content and reduced motion.

## Run locally

Use Node.js 24.x. From the repository root on a fresh checkout run

```sh
npm ci --ignore-scripts
npm run dev
```

Open [127.0.0.1 on port 3000](http://127.0.0.1:3000). Keep that exact origin when using forms. Browsing needs no token. If dependencies are already installed, just run `npm run dev`. To review the production build locally, stop the dev server and run `npm run build` followed by `npm start`.

## Owner setup

Keep your existing `.env.local`. On first setup only, copy `.env.example` to `.env.local`, generate a secret with `openssl rand -hex 32` and set `OWNER_TOKEN` privately to its output. Restart the server and use that token at [/admin](http://127.0.0.1:3000/admin). A short or empty token disables access. After eight failed attempts in a one-minute window, the form displays the remaining wait. Successful sign-in clears that browser’s failed attempt count. Sessions last up to four hours.

| Setting | Local use |
| --- | --- |
| SITE_URL | Defaults to http://127.0.0.1:3000. Used for origin checks, canonical URLs, robots and sitemap. |
| STORAGE_MODE | Use `sqlite` for editing. `readonly` shows bundled content with writes disabled. |
| DATA_DIR | Defaults to `.data`. Keep this private and outside all public asset paths. |
| OWNER_TOKEN | At least 32 characters. Never put it in client code. |
| BACKUP_KEY | Optional separate 64-character hexadecimal key for new encrypted snapshots. Store an independent copy securely. |

### Local admin and public redeploy

The owner workspace stays on the Mac. To add a project after sharing your site, open **Projects**, add the entry, review the draft, and **Publish** locally. Then open **Export public portfolio** and choose **Download public ZIP**. If you already have a public HTTPS origin, enter it in this panel for canonical URLs and the sitemap. Keep SITE_URL pointed at loopback.

The download is a static site built on this computer with the installed Node 24 dependencies and macOS ZIP utility. The public version has working project links and research tools. It contains published media and public contact links. Sign-in, write APIs, private drafts, the local inbox and database are excluded. Review the unzipped website through a local web server. Replace the previous static release at the same site when ready. No automatic deployment takes place. See [the release and recovery guide](DEPLOYMENT.md).

### Visual editing

![The local editor with section controls, a live desktop viewport and page properties](docs/previews/visual-editor.png)

1. Select a page and then a section on the left. On smaller screens use the page selector above the section list. Drag a row or use the up and down buttons. The eye button hides the section while keeping its draft fields. Contact keeps its compact column layout. At least one section stays visible on Home.
2. Edit page fields or open the selected section’s content, media and motion settings. Use **Global design** for typography, heading scale, spacing, column width, buttons, radius, background and accent. Restore the design and section order independently.
3. Use **Media & inbox** to upload a file privately. Check its preview, choose **Use in** for the selected section, then add alternative text. Add a caption, mobile override or video poster as needed. The attachment follows the section content. Original Sigma artwork remains fixed. Select a different upload to replace an attachment.
4. The center preview renders the real site. Choose desktop, laptop, tablet, either phone orientation or custom dimensions from 280 to 2560 CSS pixels per side. Expand for more room. Internal links switch views. Contact submission and external navigation are blocked in the preview. Viewport checks use the current browser engine.
5. Undo and redo apply to the current editing session, with up to 50 previous edits. Save a draft to persist it. Review the preview before publishing. A separate outline under **Draft preview, history and backups** shows all fields.

### Editing and recovery

- Select any of the twelve pages. Navigation labels and descriptions live under **Navigation and search metadata**. Home controls site metadata and draws its current focus from the first three learning topics. Skills and Vision can inherit other lists.
- **Save draft** stores all page edits privately. **Preview draft** shows a field outline including incomplete and unpublished records. **View published** opens the public page. **Publish** validates and updates all public sections together. Disable Published for an unfinished article. Other incomplete required fields must be filled before publication.
- Projects require a name, category, status and description. **Publish** opens the first missing required project field and skips completely empty project rows. Confirming **Remove project** saves all current edits to the private draft. Choose **Publish** to apply the removal to the local site. To reverse a removal in the same session, choose **Undo**, then **Save draft**.
- For a project detail route, enter a unique lowercase slug. Sierra keeps its own route. Add actual evidence before assigning Verified. Record solved totals by topic and mark individual log entries complete to update learning progress.
- Library and Research share Markdown articles. Add a slug, date, text and category. Use **Show in Research** for lab entries. Contact manages professional links and the local form. Messages stay in the SQLite inbox. No email is sent.
- Upload PNG, JPEG or WebP up to 5 MB, or MP4 and WebM up to 32 MB. Image uploads are re-encoded. Video codecs must be supported by the viewing browser. Use section media for inline video and HTTPS for external resources. Only published references grant public access. Files referenced by saved revisions are protected from deletion.
- **Export JSON** downloads the current draft, including private fields. Import validates it for review. Save separately. In a stale tab, export before reloading and reconcile with the newest revision.
- **Roll back** restores an earlier draft. **Back up database** snapshots saved records including media and messages. **Restore database** also replaces the public version. Read the [recovery guide](DEPLOYMENT.md) before restoring.

## Architecture

Next.js 16 App Router, React 19, TypeScript, Zod and Node SQLite power the site. The dynamic public route reads published content on the server. The owner workspace requests private data only after authentication. The API enforces origin, size, rate and session checks. The media route checks ownership or publication. SQLite uses WAL and initializes on first writer access.

GSAP, Three.js, React Three Fiber and Paper Shaders provide optional motion with static alternatives. Search, the command palette and the simulated terminal use public data locally. Markdown uses React Markdown, KaTeX and highlight.js. The lab uses deterministic examples for moving averages, distributions, expected value, volatility, drawdowns and European call pricing. It has no connection to Sierra, live markets or a broker.

## Verification

Stop any previous test server. Install Playwright browsers only if missing. Run checks sequentially from the root.

```sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.review/browsers"
# First setup only, if needed
node_modules/.bin/playwright install chromium firefox webkit
npm run check
npm run lint
npm run build
node tests/math.mjs
node tests/storage.mjs
node tests/projects.mjs
node tests/recovery.mjs
node tests/visual.mjs
node tests/security.mjs
node tests/export.mjs
npm test
node tests/performance.mjs
DESKTOP=1 node tests/performance.mjs
npm audit --offline --ignore-scripts
```

The integration suites generate temporary credentials and databases on loopback port 39117. Lighthouse also uses port 9227. Local output goes under ignored `reports/`. Offline auditing has limited advisory coverage.

## Limitations and next steps

Snapshots are sensitive. They are unencrypted unless BACKUP_KEY was set at creation. Keep the data directory, credentials, private exports, messages and temporary browser profiles out of Git. Share only the reviewed public ZIP. Draft JSON contains unpublished data. The previous deployment was removed. Hosting is deferred.

Future work includes owner-approved Sierra demonstrations, more research with sources, physical device and screen reader checks, and video caption tracks. See the [implementation register](IMPLEMENTATION_REGISTER.md).

## Author and rights

**Vedant** · Independent Developer & AI Builder

I created the original artwork in [art/identity.png](art/identity.png). No permission to reuse it or its derivatives is granted here. This repository has no project-wide open-source license. [Third-party dependencies](THIRD_PARTY_DEPENDENCIES.md) retain their own licenses and [notices](public/licenses).
