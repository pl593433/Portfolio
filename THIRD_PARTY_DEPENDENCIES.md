# Third-party register

## Upstream review

Read specific pinned upstream instructions and repository READMEs as project-local references. No global skills, stop hooks, installers or third-party agent scripts were enabled. Only relevant excerpts informed the implementation. Reference copies under .review are ignored. Upstream install paths include skills add, vendor plugins and manual SKILL.md files. No agent packages are imported into production.

| Repository and commit | License | Last push at inspection | Evaluation |
| --- | --- | --- | --- |
| [Leonxlnx/taste-skill 952435f63a](https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0) | MIT | 2026-12-14 | Taste Skill. Hero art direction, type hierarchy and screenshot review. Omitted automatic gate hooks. |
| [addyosmani/agent-skills 57d90c8b28](https://github.com/addyosmani/agent-skills/tree/57d90c8b288b6d87787e6451f24af6e095ef4488) | MIT | 2026-12-03 | Accessibility engineering. Keyboard and automated accessibility checks. |
| [pbakaus/impeccable f62fb69834](https://github.com/pbakaus/impeccable/tree/f62fb69834780a3794a15656a1121ed51e915c05) | Apache-2.0 | 2026-12-14 | Impeccable. Visual polish and small-screen review. |
| [mengto/skills f83641b8d9](https://github.com/mengto/skills/tree/f83641b8d988b3fb63e20365fd3d47d9cb29dbb7) | MIT | 2026-12-13 | Three.js workspace lighting. Applied bevel and light guidance to the mark. No scene copied. |
| [nextlevelbuilder/ui-ux-pro-max-skill dc79809128](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/dc798091282c826f85948d65968ac75492e62b9d) | MIT | 2026-12-13 | UI UX Pro Max. Contrast and responsive priorities. No Python generator needed. |
| [blader/humanizer a7d8ee075f](https://github.com/blader/humanizer/tree/a7d8ee075f06e624024beac0d4485b179a5e16ab) | MIT | 2026-12-13 | Humanizer. Grounded language and editing for factual claims. |
| [DietrichGebert/ponytail 5cc6136177](https://github.com/DietrichGebert/ponytail/tree/5cc61361772831d090f2f4c37129580d3be692ff) | MIT | 2026-12-14 | Ponytail. Native dialog, SQLite and CSS over extra packages. |
| [cathrynlavery/diagram-design 14d0d937ef](https://github.com/cathrynlavery/diagram-design/tree/14d0d937effcf26e6c167a0234a8f6bbc2303bbf) | MIT | 2026-12-14 | Diagram Design. One idea per node and a single focus in each proposed flow. |
| [microsoft/playwright-cli 9d4d8e9a90](https://github.com/microsoft/playwright-cli/tree/9d4d8e9a9070b2cb3438e64477b2f2674f52bce0) | Apache-2.0 | 2026-12-14 | Development tool. Reviewed browser workflow and used local Playwright API instead of a global CLI. |
| [paper-design/shaders 0b37965274](https://github.com/paper-design/shaders/tree/0b37965274993bdc37217cdb70bbbed6360a3b40) | Apache-2.0 | 2026-12-02 | Runtime. React mesh gradient behind the separate Sigma. Retain license and notice. |
| [pmndrs/react-three-fiber d23a8b4b64](https://github.com/pmndrs/react-three-fiber/tree/d23a8b4b6415ba8df3516a37d379c076c5343e28) | MIT | 2026-12-08 | Runtime. Fiber 9 with React 19 and Three. |
| [dashersw/liquid-glass-js 78cb6ccb0b](https://github.com/dashersw/liquid-glass-js/tree/78cb6ccb0b9987bb60a88b14ccbd13a9e6e8ab2a) | MIT | 2025-06-12 | Skipped page sampling and html2canvas. Native backdrop filter for overlays. |
| [paper-design/liquid-logo 689bb38a1e](https://github.com/paper-design/liquid-logo/tree/689bb38a1e0d5a6a8baf2d34847635eefde19994) | NOASSERTION | 2026-04-20 | PolyForm Shield 1.0.0. Skipped in favour of a separately modeled Sigma. |

Hallmark and Anthropic skills overlapped the design review. ShaderGradient overlapped Paper. HyperFrames lacked product footage. Onyx would require extra services for a small public collection. No optional repositories were installed. Native scrolling and CSS handle layout and basic transitions. No Lenis, Motion, Drei, Tailwind or MDX runtime was needed.

## Locked direct packages

Keep copyright, license and notice files with redistributed packages. Retain the OFL texts for embedded fonts, Lucide and Feather notices, and Paper’s Apache notice. GSAP uses its own [standard license](https://gsap.com/standard-license/). Review before redistributing a toolkit. package-lock.json records transitive dependencies. Install with scripts disabled. Keep KaTeX overridden until math packages resolve a patched version directly.

| Package | Version | License | Scope |
| --- | --- | --- | --- |
| @fontsource-variable/manrope | 5.3.2 | OFL-1.1 | dependencies |
| @fontsource-variable/space-grotesk | 5.3.1 | OFL-1.1 | dependencies |
| @paper-design/shaders-react | 0.0.84 | Apache-2.0 | dependencies |
| @react-three/fiber | 9.8.2 | MIT | dependencies |
| gsap | 3.15.1 | Standard 'no charge' license: https://gsap.com/standard-license. | dependencies |
| highlight.js | 11.12.0 | BSD-3-Clause | dependencies |
| katex | 0.19.1 | MIT | dependencies |
| lucide-react | 1.91.0 | ISC | dependencies |
| next | 16.5.1 | MIT | dependencies |
| react | 19.3.1 | MIT | dependencies |
| react-dom | 19.3.1 | MIT | dependencies |
| react-markdown | 10.1.0 | MIT | dependencies |
| rehype-highlight | 7.0.2 | MIT | dependencies |
| rehype-katex | 7.0.1 | MIT | dependencies |
| remark-math | 6.0.0 | MIT | dependencies |
| server-only | 0.0.1 | MIT | dependencies |
| sharp | 0.35.6 | Apache-2.0 | dependencies |
| three | 0.187.0 | MIT | dependencies |
| zod | 4.6.7 | MIT | dependencies |
| @types/node | 24.19.5 | MIT | devDependencies |
| @types/react | 19.3.3 | MIT | devDependencies |
| @types/react-dom | 19.3.0 | MIT | devDependencies |
| @types/three | 0.187.0 | MIT | devDependencies |
| axe-core | 4.14.1 | MPL-2.0 | devDependencies |
| chrome-launcher | 1.2.3 | Apache-2.0 | devDependencies |
| eslint | 9.39.5 | MIT | devDependencies |
| eslint-config-next | 16.5.1 | MIT | devDependencies |
| lighthouse | 13.8.0 | Apache-2.0 | devDependencies |
| playwright | 1.66.0 | Apache-2.0 | devDependencies |
| prettier | 3.10.3 | MIT | devDependencies |
| typescript | 5.9.3 | Apache-2.0 | devDependencies |
