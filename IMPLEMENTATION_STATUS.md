# Implementation checkpoint

## Implemented

- The public routes are Home, About, Identity, Projects, Sierra, Skills, Journey, Trading & Research, Library, Learning Dashboard, Vision and Contact. There are two starter articles, a private editor, sitemap, robots file, custom icon, metadata and loading, error and missing-page views.
- Vercel reads bundled public content. Local pages use the published SQLite snapshot when available. Media, session, inbox and audit data share that database. No third-party accounts or API keys are involved. See README for editing and TEST_REPORT for the scope of verification.
- The hero uses the original attached PNG converted to responsive WebPs, with the largest in a native fullscreen dialog. CSS entrance and pointer movement are separate from the asset. GSAP ScrollTrigger handles entry, parallax and timeline progress. The separate beveled Sigma uses Three.js and Paper Shaders. Sierra has a pointer-reactive 3,600-point waveform. These islands mount on demand and stop offscreen. Reduced motion uses static imagery.
- The command palette supports keyboard search and a simulated terminal. Ask the portfolio ranks public excerpts locally by word matches. It has no model, network tools, access to Sierra or private search index.
- Publications use Markdown, code highlighting, KaTeX, table of contents, reading position, copy link and tags. The research lab has a simulated chart, filters and downloadable worksheets. Learning history, completion dates and solved counts only appear if entered.

## Partial and owner-dependent

The owner editor uses section-level JSON and whole-site draft publication. There is no rich text editor, revision merge or cloud sync. An image upload becomes public only when referenced in the published snapshot. Video, resume, social profiles and repository URLs are links. Contact submissions remain in the owner inbox. No mail is sent.

Review the authored introductory copy, learning steps, proposed Sierra plans and two educational examples dated 2026-12-14 before release. The article dates reflect preparation of the local site. No real performance, financial or credential claims are implied. Symbol copy describes visible features. Add personal interpretations when ready.

Sierra is the only confirmed project. The product visuals are conceptual. Add a public-safe stack, screenshots, release history, capability evidence and video link when available. No private project files were inspected. The site performs no trading and cannot access the assistant. Add contact profiles, resume and any further projects only after verifying them.

## Deferred

Remote persistence is deferred. Vercel serves the public site in read-only mode. No production database or owner credentials have been configured by this change. Publishing, inbox and uploads remain local. See [deployment instructions](DEPLOYMENT.md) for the migration plan. Optional GitHub statistics, Hindi translation, analytics, PWA caching and a generative chatbot are deferred. The local search covers the small public corpus. There is no artificial intro delay or horizontal carousel for a single project.

## Edit locally

Use the section tabs in /admin to edit structured JSON. Changes in other tabs stay in the editor until a reload. Save the draft before leaving. Publish replaces all public sections in one transaction. Use a single editing window. Drafts and inbox data stay in DATA_DIR. To update the initial content before any publishing, edit lib/content.ts. Once published, the database takes precedence.

- Add an article by copying an existing record with a unique lowercase slug. Set published to false until ready. Use YYYY-MM-DD for dates. An empty updated date is allowed. Level two headings populate the contents list. Markdown supports fenced Java code, inline dollar math and double-dollar display equations. The moving-average slug owns the interactive chart.
- The downloadable templates are in public. Do not publish private journal entries. Article tags can match filter categories.
- Add learning history as objects with date, entry and completed fields. A null solved value hides the count. Each Sierra changelog entry has date and entry fields. Refer to lib/content.ts for accepted statuses.
- Use an uploaded /media/ path for images. The server re-encodes PNG, JPEG or WebP up to 5 MB and 20 MP. Publishing exposes referenced paths. Remove references and republish before deleting. Use HTTPS links for the resume, demo video, repository and social profiles. Only self-hosted images render under the CSP.
- Inbox messages are stored locally. There is no email forwarding. Review and delete messages as needed. The database audit table records administrative events.
