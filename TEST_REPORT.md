> Historical baseline only. See [the current implementation report](IMPLEMENTATION_REPORT.md) for the latest verification.


# Verification · 14 December 2026

## Build and provenance

Local Node 24.16.0, npm 11.13.0. Next.js production build with webpack, tsc --noEmit and ESLint passed. The npm production audit reported zero known vulnerabilities after overriding nested KaTeX copies. The browser suite checks rendered formulas and syntax highlighting.

The project started empty. The current message contained the original 928 × 935 PNG. SHA-256 matched before and after copying to art/identity.png.

```text
20306128b7a61d56ba08bef0e289244a644e021f9a0e8a1075fea33525b19aec
```

Sharp generated separate quality 95 WebPs using Lanczos3 with smart subsampling. No generative reconstruction, recolouring, redrawing, cropping, denoising or extra sharpening. Upscaling adds pixels without recovering lost detail. Mean absolute RGB differences after resizing back to source dimensions are on a 0–255 scale.

| Size | Mean difference |
| --- | ---: |
| 640 × 645 | 1.18 |
| 928 × 935 | 0.45 |
| 1856 × 1870 | 0.69 |
| 3712 × 3740 | 0.38 |

## Browser coverage

Playwright launches a local production build with a fresh temporary SQLite database and random owner token. No actual user account, financial data or personal assistant is connected.

- Chromium 160.0.8195.19 checked 15 paths at widths 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920. Firefox 162.0 and WebKit 27.2 checked the same paths at 390 and 1280. No page exceeded the viewport width. These are browser engines, not physical devices.
- The suite covers artwork dialog and Escape, keyboard search, cross-page navigation, proposed memory flow, mobile menu, learning search, local question matching, terminal, chart interaction, contact submission, authenticated inbox, logout and rejection of unauthenticated edits and requests missing origin protection.
- Chromium adds unpublished image isolation, draft and publish checks, scroll interaction, live WebGL screenshots and forced WebGL fallback. The normal motion run showed one waveform canvas and two canvases for the metallic mark and its shader. The cross-browser route sweep uses reduced motion.
- axe-core scans checked initial Chromium pages for selected WCAG A and AA rules. No violations were reported in the selected checks. Keyboard flows were exercised in the browser. This does not certify every state or substitute for manual screen-reader testing.
- Reviewed desktop, tablet and phone screenshots. Corrected phone overflow, first-frame visibility, headline tracking, an inbox serialization error and a Firefox CSP warning. Screenshots are local under reports. They form a baseline for later comparison. No automated pixel-diff threshold was used.

## Scope and security

Owner login uses a high-entropy environment token. Sessions use opaque random cookies, hashed server records, a four-hour lifetime and Secure on HTTPS. API writes require a matching origin and custom header. Validation, byte limits, prepared SQLite statements, a honeypot and request throttling are implemented. CSP restricts scripts to same-origin and inline framework scripts, with eval enabled only in development. Inline script permission remains a hardening opportunity. Local tests do not verify HTTPS, proxy configuration, retention policy, disaster recovery, rate limits under load or cloud persistence. No external penetration test was performed.

## Final result

All three engines passed the final run. The missing-page check now returns HTTP 404 after moving the streaming boundary. The unpublished media check returned 404 anonymously and 200 as the owner. See reports/results.json for the recorded outcomes.

Lighthouse 13.8.0, local mobile simulation against the production homepage, scored 100/100 performance, 100/100 accessibility and 100/100 SEO. FCP 0.92 s, LCP 1.52 s, CLS 0.0024, total blocking time 26 ms and speed index 0.99 s. These are local lab measurements. Field INP, network latency, hosted scores and sustained frame rates were not measured. Remaining diagnostics concern unused and legacy JS, image delivery, request chains and render-blocking resources. Detailed output is in reports/lighthouse.html and reports/perf.json.

## Deployment fix regression · 14 December 2026

Before the change, the Vercel production URL returned HTTP 500. GitHub reported Pages disabled and the Pages URL returned HTTP 404. There is no static redirect to test. These observations describe the starting state.

- Node 24.16.0 and npm 11.13.0. TypeScript, ESLint and the Next.js production build passed. No package versions were changed.
- `node tests/storage.mjs` passed with an empty local path, simulated Vercel environment, explicit read-only configuration and a blocked path. The simulation used a regular file where a writable directory would be needed, with no owner credentials. All 14 public sitemap entries returned HTTP 200. The contact and owner forms were absent. All eight API operation probes and the media endpoint returned 503. No fresh directory was created during public browsing. A blocked local store emitted diagnostic codes and rejected the contact write.
- `npm test` passed the three browser engines and width matrix above. SQLite login, contact, drafts, publication, protected images, logout, artwork, WebGL and fallback checks passed. The original Lighthouse results above are historical local measurements. No production performance score was measured.
- The original commit and staged tree were checked for sensitive file paths, private key headers, common token patterns and credential assignments. This is a limited pattern scan, not a guarantee that all secrets can be detected.
