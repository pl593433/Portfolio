# Vedant portfolio · Local implementation report

16 December 2026 · Starting revision `91f8bad` · Node 24.16.0 · Next.js 16.5.1

## 1. Assessment

The starting project already had a functioning App Router site, SQLite persistence, twelve field editors, a compact contact page, Markdown, interactive artwork and browser coverage. Strict publication rules also applied to drafts. There was no owner-facing revision recovery, and a deleted host remained in metadata. The [register](IMPLEMENTATION_REGISTER.md) records the audit and original checks. Baseline logs, screenshots, checksum and Lighthouse output are preserved locally under `.review/upgrade/before/`.

## 2. Preserved features

All twelve primary and secondary page paths, both seeded library articles, the fullscreen artwork viewer, local inbox, sign-in, read-only mode, interactive waveform, 3D Sigma, keyboard search and simulated terminal remain. The original PNG matched the same SHA-256 before and after the work.

`20306128b7a61d56ba08bef0e289244a644e021f9a0e8a1075fea33525b19aec`

## 3. Improvements

The home page leads from the original identity into Sierra, selected projects, study, research, personal direction and contact. Missing work has an empty state. Typography, image containment, mobile spacing, active navigation, motion controls and timeline presentation changed. The compact contact form kept its visible submit button. Owner labels and descriptions feed navigation and metadata. The article view supports structured research fields, references, safe Markdown, equations and highlighted code.

## 4. New capabilities

- Optional project detail URLs, screenshot galleries, engineering decisions, limitations, evidence and release notes. Seven Sierra capability groups distinguish ideas from documented work. A Verified selection needs owner-supplied evidence.
- Learning filters, study associations, completed concepts and calculated log totals. Blank counts stay unknown.
- A lab with a moving average, seeded probability distribution, expectation, risk and reward, synthetic trend test, volatility, drawdown, European call payoff and Greeks. Model assumptions are simplified. No orders, market connection or performance claims.
- Private field preview, draft JSON import and export, stale-version detection, revision rollback, snapshots, restore, thumbnails and a searchable inbox with read status.

## 5. Files

See the exact modified and new file inventory below. Generated build files, logs and test profiles are excluded.

## 6. Architecture

The catch-all route selects published pages, notes and project slugs. Server-only modules own SQLite, authentication and revision operations. Content validation, public navigation, editorial suggestions and numerical models are separate. The editor delegates field rendering, recovery and inbox operations. Search uses public content. Dynamic metadata, robots and sitemap use SITE_URL with a loopback default. The dependency manifest and lockfile are unchanged.

## 7. Database migration

Writer initialization creates missing tables, adds revisions and snapshots, and adds inbox.seen with a default of zero only when absent. Optional content fields have compatibility defaults. A draft can be incomplete. Publication validates the visible records and updates media access in the same transaction. Version checks reject stale updates. The initial draft and a distinct initial publication are archived on first edit. A rollback creates a new private revision.

Snapshots use SQLite VACUUM INTO. Restore validates the registered snapshot, makes a safety copy, replaces content, media and inbox transactionally and recomputes publication grants. Current sessions, limits, audit and version history stay in place. See [recovery instructions](DEPLOYMENT.md).

## 8. Security and privacy

The API checks the exact origin, custom header, request sizes and owner session for private actions. Hashed four-hour sessions use HttpOnly and strict same-site cookies with Secure on HTTPS. Existing rate limits, parameterized queries, image format checks, WebP conversion and permission restrictions remain. The editor receives private data through authenticated requests. Media access requires an explicit published reference or an authenticated owner. Raw Markdown HTML is skipped and KaTeX trust is disabled. New private directories request mode 0700 and database and snapshot files use 0600. Camera, microphone and geolocation remain disabled.

No real owner credential, private message or assistant data was needed for tests. Local snapshots support optional encryption. The updated app uses script nonces and the static export uses hashes. Inline styles remain enabled. The security review and offline dependency check cannot establish absence of vulnerabilities.

## 9. Measured performance before the local security extension

Single local production homepage runs with Lighthouse 13.8.0 in headless Chromium on loopback. Mobile uses Lighthouse simulated throttling. Desktop uses a 1440 × 900 viewport and provided conditions without added throttling. Scores are out of 100. Desktop and mobile conditions differ.

| Metric | Mobile before | Mobile after | Desktop after |
| --- | ---: | ---: | ---: |
| Performance / accessibility / SEO | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 |
| First contentful paint, ms | 913 | 909 | 89 |
| Largest contentful paint, ms | 1813 | 1809 | 89 |
| Cumulative layout shift | 0.00242 | 0.00228 | 0.00279 |
| Total blocking time, ms | 14 | 22.5 | 0 |
| Speed index, ms | 927 | 1032 | 160 |
| Script transfer, bytes | 202046 | 208185 | 208185 |
| Style and layout work, ms | 138.47 | 173.54 | 41.14 |
| Paint and compositing work, ms | 40.40 | 42.73 | 15.61 |

Mobile LCP was within 4 ms of the baseline. Scripts grew 6,139 bytes, TBT rose 8.5 ms and layout and paint cost rose. Run-to-run variation limits interpretation. Further profiling should prioritize shared scripts, image delivery, blocking resources and layout work.

A separate unthrottled Chromium probe switched research tabs twelve times and checked the selected state after two animation frames. Median times were 33.35 ms at 390 × 844 and 33.40 ms at 1440 × 900. Maxima were 33.7 and 33.6 ms respectively. This measures a scripted interaction with a two-frame floor. Field INP and real-device battery usage remain unknown.

## 10. Desktop and mobile review

Chromium 160.0.8195.19, Firefox 162.0 and WebKit 27.2 checked the twelve public routes, two articles and owner login at widths 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920. Authenticated workspace widths were also checked. Chromium exercised each of twelve editor panels across those widths. No horizontal document overflow was reported. The extra project detail route was tested by HTTP with disposable content. The contact submit button fit at 320 × 568, 360 × 640, 375 × 820, 390 × 844 and 1280 × 720.

Rendered screenshots reviewed included desktop and mobile home, contact, Sierra, lab and workspace. [Desktop](docs/previews/home-desktop.png) · [Mobile](docs/previews/home-mobile.png) · [Sierra](docs/previews/sierra-desktop.png). Automated checks cannot rule out every clipping or overlap case with future content.

## 11. Test results

| Check | Result and scope |
| --- | --- |
| TypeScript, ESLint, production build, diff whitespace | Passed |
| Storage | Fresh read, failed storage, read-only modes and login retry window passed |
| Migration and recovery | Legacy inbox retained, read state, permissions, incomplete draft, invalid publish, stale edit, private article, media access, snapshot restore, rollback, import validation, project route, learning progress and restart passed |
| Browser interactions | Sign-in, sign-out, rejected unauthenticated writes, origin check, draft preview, edits, publication, inbox submission, menu, search, palette, simulated terminal and filters passed |
| Calculations | Deterministic distribution, average, expected value, drawdown, volatility, strategy, payoff, call price and Greeks passed |
| Accessibility and motion | Selected Chromium axe scans reported no violations. Reduced motion, motion pause and resume, WebGL canvas and static fallback checks passed |
| Dependency check | Offline npm audit returned zero findings for the local dependency inventory. Current online advisories were unavailable under the local-only scope |

The deliberately unusable directory and incomplete legacy fixture produced expected storage diagnostics. Node emitted a module detection warning for direct TypeScript math tests. Local evidence is in `.review/upgrade/` and `reports/`. Integration suites used temporary databases. No migration was trialed on owner data.

## 12. Remaining limitations

The live preview uses an authenticated frame with a supplementary field outline. Video uploads are stored without transcoding. Container checks cannot guarantee codec compatibility. Saved revisions retain references to uploads and block their deletion. Backup files grow with saved media and require local protection. Verified requires evidence text and still needs human review. Browser tests cover WebKit, with physical Safari, assistive technology, every possible content length and real hardware performance still unverified.

## 13. Awaiting owner material

Actual Sierra UI, public-safe demo links, verification records, architecture evidence, release dates, further project studies, original research, personal learning counts, professional links and résumé are owner inputs. No additional transition frames were supplied.

## 14. Deferred work

Hosting, remote storage and a production domain remain deferred. No GitHub push, cloud configuration, backup ZIP changes, external email, live Sierra connection or trading execution occurred.

## 15. Recommended follow-up

Review the workspace with real public-safe content. Test long articles and image galleries with a screen reader and a physical phone. Profile shared JavaScript and rendering over repeated runs. Consider video caption tracks and independent encrypted device backups.

## 16. Start locally

Use Node 24 from the project root. For a fresh checkout run `npm ci --ignore-scripts`. Keep the existing `.env.local`. For a new installation only, copy `.env.example` to `.env.local`, set OWNER_TOKEN privately using `openssl rand -hex 32`, then run `npm run dev`. Open [the portfolio](http://127.0.0.1:3000) and [owner workspace](http://127.0.0.1:3000/admin). The [README](README.md) lists the full verification sequence.

## Phase 14A–14K · Visual management

The public site and the owner preview share the Site component. An authenticated preview document accepts data through a dedicated MessageChannel with its parent. The editor checks the sending origin and window. Validated content travels through the channel after a short editing pause. The API rechecks the session during edits and every minute while idle. No preview draft is stored in a public URL. The preview route alone permits same-origin framing. External links and contact submissions are suppressed inside the frame.

The editor has a page and section sidebar, a scaled interactive viewport and a property panel. Narrow widths stack controls. Section visibility and ordering are separate for each page. The hero rail targets the next visible section. Contact preserves its compact columns. Single-section pages keep their existing item editors. The footer can be hidden globally. Hiding a section affects presentation. Shared fields may also appear in other published pages, metadata and search. Keep confidential data out of published content.

The visual configuration is part of the existing draft, publication, export and revision documents. Legacy content defaults to the previous design. Section IDs, unique complete orders, built-in design settings, motion ranges and action destinations are validated on the server. No freeform CSS or JavaScript is accepted. The Off, Subtle, Balanced and Cinematic presets work alongside global toggles and reduced-motion safeguards.

A backward-compatible media.mime column identifies existing image rows as WebP. Older snapshots without that column have an explicit restore path. Images retain their aspect ratio. Section attachments support a mobile override, alternative text, visible caption, poster, muted autoplay and looping. Clips are served with byte-range support. The owner’s JSON export includes paths only. Snapshots include bytes. New attachments on hidden panels do not receive a public grant through that panel.

Chromium exercised actual drag movement, keyboard reordering, visibility, undo and redo, editable destinations, live content, all five named viewport presets, a custom 412 × 880 viewport, draft isolation, publication, mobile image selection, MP4 detection and private delivery, unused file removal, WebM replacement, poster delivery, reduced-motion playback, byte ranges, rollback, snapshot restoration and restart. Global design reset, the global motion toggle and revoking hidden section media also passed. Invalid layouts, unsupported design values and excessive delays were rejected. The wider regression suite passed on all three engines. [Editor screenshot](docs/previews/visual-editor.png) uses a temporary empty owner workspace with bundled public content.

The visual editor controls predefined sections. Page identity, security messages, lab formulas, system warnings and functional controls retain their application logic. Preview does not emulate device hardware. No real owner records were used. Local evidence for this extension lives in `.review/visual/`.

## File inventory

### Modified

- `.env.example`
- `DEPLOYMENT.md`
- `DEVELOPMENT_PLAN.md`
- `IMPLEMENTATION_STATUS.md`
- `README.md`
- `TEST_REPORT.md`
- `app/[[...route]]/page.tsx`
- `app/admin/Editor.tsx`
- `app/admin/Fields.tsx`
- `app/admin/editor.css`
- `app/api/route.ts`
- `app/layout.tsx`
- `app/media/[id]/route.ts`
- `app/sitemap.ts`
- `components/Effects.tsx`
- `components/Explore.tsx`
- `components/Forms.tsx`
- `components/Nav.tsx`
- `components/Note.tsx`
- `components/Scene.tsx`
- `lib/content.ts`
- `lib/navigation.ts`
- `lib/server.ts`
- `next.config.mjs`
- `tests/browser.mjs`
- `tests/performance.mjs`
- `tests/storage.mjs`

### Added

- `IMPLEMENTATION_REGISTER.md`
- `IMPLEMENTATION_REPORT.md`
- `app/admin/Inspector.tsx`
- `app/admin/Preview.tsx`
- `app/admin/Recovery.tsx`
- `app/admin/Tools.tsx`
- `app/admin/preview/Frame.tsx`
- `app/admin/preview/page.tsx`
- `app/editorial.css`
- `components/Lab.tsx`
- `components/SectionMedia.tsx`
- `components/Site.tsx`
- `components/Study.tsx`
- `docs/previews/home-desktop.png`
- `docs/previews/home-mobile.png`
- `docs/previews/sierra-desktop.png`
- `docs/previews/visual-editor.png`
- `lib/catalog.ts`
- `lib/layout.ts`
- `lib/math.ts`
- `lib/public.ts`
- `lib/video.ts`
- `lib/visual-schema.ts`
- `lib/workspace.ts`
- `tests/math.mjs`
- `tests/recovery.mjs`
- `tests/visual.mjs`

## Phase 23 · Local administration and read-only releases

The security update builds on the visual editor. Public hosting remains deferred. No production credentials, DNS settings, real inbox entries or project deployment were needed.

### Boundaries and review

- The editor is for loopback use. Keep the server bound to 127.0.0.1. Never tunnel or forward it to the internet. Non-loopback SITE_URL configurations disable persistence. The static distribution contains no admin application or write service.
- The write API checks the host, Origin, custom header, Fetch Metadata when present, signed browser cookie and a request token bound to the current session. Forwarded client IP headers are ignored. An eight-attempt browser login window lasts one minute. An independent overall limit allows 60 login requests per minute. Local contact limits are five per ten minutes per browser and 30 per minute overall. Shared caps can still temporarily block requests. The owner can revoke other sessions.
- Reviewed navigation, terminal, search, page rendering, Markdown, the live frame, form submissions and property editors. The simulated commands use a fixed lookup. Displayed text goes through React. Markdown skips raw HTML and JSON-LD escapes less-than characters. The preview frame checks parent communication and the editor rechecks authorization. This was a code and regression review, with no claim of exhaustive security certification.
- Dynamic script nonces and per-document hashes for static pages support hydration. Inline style permissions remain for layout and animation. COOP and device restrictions apply locally. HTTPS metadata enables transport protections. Verify actual header support at hosting time. Private media stays no-store and local published media requires revalidation. Git path checks found only the sample environment file among the checked environment and data paths in available history. No comprehensive historical secret scan was performed.
- New snapshot records store format, checksum and optional encryption metadata. AES-256-GCM is opt-in through an independent key. The database, temporary snapshot files and private JSON exports require local disk protection. Existing backups remain unchanged. Retention is owner-confirmed and preserves messages and media.
- The previous assessment of a full table scan for MAX(id) was unsupported. Revision IDs use an integer primary key. Existing limit cleanup is retained. New storage counts help identify growth without deleting personal records.

### Verification

Node 24 checks, lint, webpack production build, deterministic math, fresh and legacy storage, visual editing, browser sessions, CSRF rejection, wrong-key rejection, snapshot tamper checks, column compatibility, revocation, restore and retention passed locally. Chromium, Firefox and WebKit regression runs reported no browser errors. An offline npm audit returned zero cached findings for 609 dependencies. Latest advisory coverage and live hosting behavior remain unverified.

A single local production run measured mobile LCP 1,809 ms, CLS 0.00228 and TBT 28.5 ms with simulated throttling. Desktop under provided conditions measured 128 ms, 0.00280 and 0 ms. Script transfer was 206,033 bytes. These numbers describe the local Next.js homepage. They cannot predict a future host’s speed.

The main additions are proxy.ts, lib/request.ts, lib/backups.ts, lib/export.ts, scripts/public-build.mjs, app/admin/Release.tsx and the security and export test suites. Updated integration points include the API, SQLite layer, workspace, media, administration, forms, site, page metadata, environment example, ignore rules, browser helpers and documentation.

The final Chromium export test used the owner download button and a disposable publication. The extracted 184-file archive included a published project, its detail route and a published image. Checks found no owner token, draft marker, private image path, unpublished article marker, hidden panel marker, inbox marker, admin or write API. The static site loaded on a separate loopback server and passed project navigation and an interactive research exercise without browser errors. The test server decodes URL-encoded asset paths. Host the files at the domain root with ordinary URL decoding and directory indexes.
