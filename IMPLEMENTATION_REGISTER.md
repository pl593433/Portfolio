# Local upgrade register · 16 December 2026

Starting tree 91f8bad, Node 24.16.0. Local checks use throwaway storage. Raw before evidence lives in the ignored directory .review/upgrade/before. No changes to the owner database or archive are needed for this audit.

| Area | Baseline classification | Finding and decision |
| --- | --- | --- |
| App Router, React, TypeScript | Already implemented and working | Retain dynamic catch-all, admin, API, media, error and missing page boundaries. |
| Artwork, motion | Already implemented and working | Keep responsive derivatives, dialog, GSAP, Fiber and Paper visibility gating. Add pause, reduced activity and continuity. |
| Navigation and layout | Implemented but requiring improvement | Keep the compact contact layout. Centralize repeated public information and navigation. Improve focus, chapter order and page hierarchy. |
| Metadata | Broken or requiring verification | Deleted host remains in canonical fallback, test fixture, example and docs. Replace with loopback. |
| Projects, Sierra, learning | Partially implemented | Single featured record, planned capabilities, editable steps and logs exist. Missing engineering evidence, detailed studies and calculated progress. |
| Research and library | Partially implemented | One moving average, Markdown, KaTeX, highlighting, tags, related reading and downloads. Add tested experiments and research fields. |
| Owner workspace | Implemented but requiring improvement | Twelve field editors already exist. Drafts share public validation. Multiple tabs can overwrite each other. |
| Recovery | Missing | Add revisions, private preview, backup, restore and import/export. |
| Storage, inbox and security | Partially implemented | SQLite, hashing, scoped sessions, origin, limits, image re-encoding and CSP exist. Improve media grants, auditing, permissions and unread state. |
| Dependencies and docs | Unnecessary or duplicated | No demonstrated need for additional frameworks. Remove stale deployment guidance, duplicate terminal copy and obsolete JSON editing instructions. |
| Testing | Implemented but requiring improvement | Existing suite covers public routes and login. Add migration, restore, conflict, lab, responsive editor and privacy checks. |

Original PNG SHA-256 `20306128b7a61d56ba08bef0e289244a644e021f9a0e8a1075fea33525b19aec`.

### Phase 1
Type, lint, production build, storage, Chromium, Firefox, WebKit and Lighthouse baseline passed. LCP 1812.913 ms, CLS 0.0024203 and TBT 14 ms. The offline npm audit reported zero known issues in its local cache. No live advisory coverage assumed.

### Storage and validation
Shared typed catalog and separate draft/public parsing compile. Local capability evidence is required at publication. Versioned edits, CSPRNG snapshot names, automatic safety copies, explicit media fields, inbox read status, and private export tools added. Type, lint, build and the disposable recovery test passed. A fixture containing only the legacy inbox initially logged a missing content table on first read. The writer initialized it and retained the record.

### Architecture, public pages and motion · phases 2–13

The existing routes and server boundaries remain. Public descriptions, navigation, case study fields, curriculum suggestions, capability groupings and math functions have separate modules. Editorial layout and motion controls were reviewed in rendered desktop and mobile pages. Calculator fixtures passed. Initial three-engine tests passed. Manual review found a learning status lookup defect. Dedicated filter values and an Upcoming regression check fixed it. Tests now exercise a project slug and sitemap as well as the bundled routes.

### Owner workflow, contact, SEO and privacy · phases 14–17

The authenticated editor covers twelve sections. The final test checked draft preview, a complete edit and publish cycle, draft conflicts and backup recovery. Private unfinished articles stay in the draft when the rest of the portfolio is published. Tests confirmed a private figure remained unavailable and an unlisted article returned 404. The current default origin is loopback. Owner content and device permissions were left alone.

### Measurements and review · phases 18–22

The final type, lint, build, math, storage, migration and three-engine runs passed. Nine viewport widths, selected axe checks, reduced motion, pause and WebGL fallback were exercised. The original artwork checksum matched. Mobile LCP decreased in this sample while transfer size, TBT and rendering work increased. The [report](IMPLEMENTATION_REPORT.md) records results and limits. Updated README and local recovery instructions replace the previous hosting instructions.

### Visual content management · Phase 14A–14K

The starting owner editor had twelve form panels, SQLite history, snapshots, image uploads and a private outline. The outline remains available beside a new live preview. Added shared page rendering, a validated visual document, visibility and ordering, a responsive property editor, device presets, undo and redo, attachment variants, motion settings and design controls. The SQLite change adds a MIME column with an image default. No dependency changes.

Checks passed for type safety, lint, production compilation, fresh and legacy storage, calculator fixtures and the existing three-engine browser suite. The dedicated Chromium visual suite passed, including the default design reset, global motion switch, private MP4 delivery and deletion, WebM replacement, hidden-media revocation, responsive image choice, restart and database recovery. A replacement without alternative text was correctly blocked and the inspector now explains that requirement. Next.js may stream an unauthenticated missing page with HTTP 200. The test checks the missing-page boundary and separate HTTP 401 from the validation endpoint. The original PNG digest still matches the baseline.

### Phase 23 · Local administration and read-only releases

The local editor now issues session-bound request tokens and signed browser identifiers. The old shared login counter and proxy header trust were replaced with browser windows and a separate overall cap. Sessions can be revoked. Access to the owner UI and write routes requires the configured loopback host. Dynamic pages apply nonce-based script protection. The public builder uses a separate temporary tree, a fixed source and asset list, published records and public media only. It excludes the owner application and write endpoints.

Snapshots now include a schema format and digest. Named-column restore, preflight counts, encrypted snapshots, session isolation, reversal of legacy column order and manual retention were exercised using disposable databases. No automatic deletion of owner history was introduced. See [the release guide](DEPLOYMENT.md) for the local export and backup workflow.
