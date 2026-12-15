# Vedant — Personal Portfolio

**Independent Developer & AI Builder** · Aspiring Quantitative Trader

*Think independently. Build intelligently.*

I built this site to keep my projects, learning notes and research in one place. My main project is Sierra, a personal AI assistant in development. Alongside it, I’m studying Java, data structures and algorithms, financial markets and quantitative finance.

**[Visit Live Portfolio](https://project-flax-one-77.vercel.app)** · [Deployment guide](DEPLOYMENT.md) · [Test report](TEST_REPORT.md)

The link targets the existing Vercel project. Its public configuration serves bundled content in read-only mode.

## Preview

![Desktop homepage with Vedant’s original Sigma artwork](docs/previews/desktop.webp)

<table>
<tr><th width="26%">Mobile</th><th>Sierra and the interactive Sigma</th></tr>
<tr>
<td><img src="docs/previews/mobile.webp" alt="Mobile homepage"></td>
<td><img src="docs/previews/sierra.webp" alt="Sierra particle waveform"><br><img src="docs/previews/sigma.webp" alt="Three-dimensional metallic Sigma study"></td>
</tr>
</table>

These screenshots come from the local production build. The Sierra waveform is an interactive visual study. It has no connection to my personal assistant.

## Explore the portfolio

- **Projects and identity** — View the original artwork at full size, explore Sierra’s proposed architecture and interact with a separate metallic Sigma. Reduced motion and devices without WebGL get static alternatives.
- **Learning and research** — Search the learning dashboard, read Markdown notes with highlighted code and equations, or change the averaging window on a simulated data series.
- **Navigation** — Press `Cmd+K` or `Ctrl+K` to search. The palette also offers local question matching and a simulated terminal with predefined commands.
- **Publishing** — With local SQLite, the owner can edit structured content, save drafts, publish, manage images and read contact messages. Vercel disables these operations until durable storage is integrated.

## Architecture

```mermaid
flowchart TD
  Repo[GitHub main] -->|Git deployment| Host[Vercel]
  Host --> App[Next.js App Router]
  Dev[Local Node.js] --> App
  App --> UI[Public frontend]
  UI --> FX[GSAP, Three.js and Paper Shaders]
  App --> Content[Public content layer]
  Content -->|Vercel or fallback| Bundle[Bundled public content]
  Content -->|Local published snapshot| DB[(SQLite)]
  App -->|Local only| Admin[Private administration and inbox]
  Admin --> DB
  Content -. Future adapter .-> Remote[(Optional production database)]
  Admin -. Future adapter .-> Remote
```

| Layer | Implementation |
| --- | --- |
| Application | Next.js 16 App Router, React 19, TypeScript, CSS |
| Motion and rendering | GSAP ScrollTrigger, Three.js, React Three Fiber, Paper Shaders |
| Notes and media | React Markdown, KaTeX, Highlight.js, Sharp |
| Server | Node.js 24, built-in SQLite, Zod |
| Verification | Playwright, axe-core, Lighthouse, ESLint |

## Run locally

Tested with **Node.js 24.16.0 and npm 11.13.0**. The project selects Node 24.x.

```sh
git clone https://github.com/pl593433/Portfolio.git
cd Portfolio
npm ci --ignore-scripts
npm run dev
```

Open http://127.0.0.1:3000. No credentials are needed to browse. For the local owner workspace, copy `.env.example` to `.env.local`, generate a token with `openssl rand -hex 32`, set `OWNER_TOKEN` privately and restart. Sign in at `/admin`. Keep the token and database out of Git.

### Editing the portfolio

In `/admin`, select a page and edit its fields. Expand a list entry to change its details or move it. Changes stay in the editor when switching pages. **Save draft** stores all page edits privately. **View published** opens the current public version. **Publish** applies all pages together to the local SQLite site. The hosted Vercel deployment remains read-only.

- Home shows the first three topics from Learning Dashboard. The biography comes from About.
- Projects and Sierra share the featured project details. The Sierra editor also manages the roadmap, proposed flows, screenshots and changelog.
- Library and Research share articles. Set a unique slug and publication date, then enable **Published**. Enable **Show in Research** to include the article on both pages.
- Skills follows Learning Dashboard and Vision uses the last two Journey milestones by default. Uncheck **Use entries from** to edit a separate list.
- The Identity editor changes descriptions and symbols. The original artwork stays unchanged. Contact controls the public links, introduction and local inbox availability.

### Configuration

| Variable | Local | Vercel |
| --- | --- | --- |
| `SITE_URL` | Defaults to the loopback origin above | Defaults to the linked production origin. Override for a custom domain. |
| `STORAGE_MODE` | `sqlite` by default, or `readonly` to preview public mode | Read-only enforced automatically |
| `DATA_DIR` | Private storage directory, default `.data` | Unused |
| `OWNER_TOKEN` | Required for owner login | Leave unset |
| `TRUST_PROXY` | Keep false unless a trusted proxy overwrites the client IP header | Unused |

### Production build and tests

```sh
npm run build
npm run check
npm run lint
npm start
```

Stop the server before running the following checks. Run them sequentially against the production build.

```sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.review/browsers"
node_modules/.bin/playwright install chromium firefox webkit
node tests/storage.mjs
npm test
node tests/performance.mjs
```

## Deployment and status

Vercel builds the repository root with the Next.js preset and `npm run build`. The site needs no database credentials for public browsing. To update that version, edit the public entries in [lib/content.ts](lib/content.ts) and deploy through `main`. Local database changes stay on the local machine.

GitHub Pages serves static files and can pick this README as its entry point. Keep Pages disabled for this project. See [deployment and storage options](DEPLOYMENT.md) for the Vercel settings and a migration plan for remote writes.

Sierra is under active development. Its diagrams are conceptual. The [implementation notes](IMPLEMENTATION_STATUS.md) cover remaining work and local editing.

## Verification

The local production build passed TypeScript, lint and Playwright checks in Chromium, Firefox and WebKit. Chromium covered nine widths from 320 to 1920 pixels. Selected automated accessibility checks found no violations.

The original local mobile Lighthouse run scored **100** in performance, accessibility and SEO, with a 1.52 s LCP. These measurements predate the hosting fix. No production Lighthouse score is claimed. See the [test scope and limitations](TEST_REPORT.md).

## Author and rights

**Vedant** · Independent Developer & AI Builder

I created the original artwork in [art/identity.png](art/identity.png). No permission to reuse it or its derivatives is granted here. This repository has no project-wide open-source license. [Third-party dependencies](THIRD_PARTY_DEPENDENCIES.md) retain their own licenses and [notices](public/licenses).
