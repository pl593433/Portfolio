// Runs only inside an isolated, disposable build directory. Inputs come from
// the authenticated export handler, never from a backup or a browser draft.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  symlinkSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (file) => readFileSync(join(root, file), "utf8");
const content = JSON.parse(readFileSync("publication.json", "utf8"));
const origin = process.argv[2];
const files = [
  "tsconfig.json",
  "package.json",
  "app/layout.tsx",
  "app/not-found.tsx",
  "app/error.tsx",
  "app/style.css",
  "app/editorial.css",
  "app/icon.svg",
  ...[
    "Effects",
    "Explore",
    "Lab",
    "Nav",
    "Note",
    "Scene",
    "SectionMedia",
    "Site",
    "Study",
  ].map((n) => "components/" + n + ".tsx"),
  ...[
    "catalog",
    "content",
    "layout",
    "math",
    "navigation",
    "public",
    "visual-schema",
  ].map((n) => "lib/" + n + ".ts"),
  ...[
    "identity-640.webp",
    "identity-928.webp",
    "identity-1856.webp",
    "identity-3712.webp",
    "wave.svg",
    "article.md",
    "strategy.md",
    "journal.md",
  ].map((n) => "public/" + n),
  ...[
    "fiber.txt",
    "lucide-react.txt",
    "manrope.txt",
    "paper-notice.txt",
    "shaders.txt",
    "space-grotesk.txt",
    "three.txt",
  ].map((n) => "public/licenses/" + n),
];
for (const file of files) {
  mkdirSync(dirname(file), { recursive: true });
  copyFileSync(join(root, file), file);
}
symlinkSync(join(root, "node_modules"), "node_modules", "dir");
writeFileSync(
  "next.config.mjs",
  'export default {output:"export",trailingSlash:true,poweredByHeader:false,devIndicators:false}',
);
writeFileSync(
  "components/Forms.tsx",
  "export function Form(_props:{preview:boolean;button:string;hint:string}){return null}",
);
writeFileSync(
  "lib/server.ts",
  `import raw from "../publication.json";
import type {Content} from "./content";
export const published=():Content=>raw as unknown as Content;
export const site=${JSON.stringify(origin)};
export const pageNonce=async()=>undefined;`,
);
const route = "app/[[...route]]/page.tsx";
mkdirSync(dirname(route), { recursive: true });
const paths = [
  ...process.argv.slice(3),
  ...content.articles.map((a) => "/library/" + a.slug),
  ...content.projects
    .filter((p) => p.slug && !(p.flagship ?? p.name === "Sierra"))
    .map((p) => "/projects/" + p.slug),
];
writeFileSync(
  route,
  read(route).replace(
    'export const dynamic = "force-dynamic";',
    `export function generateStaticParams(){return ${JSON.stringify(paths.map((path) => ({ route: path.split("/").filter(Boolean) })))}}`,
  ),
);
for (const file of ["app/sitemap.ts", "app/robots.ts"])
  writeFileSync(file, read(file).replace("force-dynamic", "force-static"));
execFileSync(
  process.execPath,
  [join(root, "node_modules/next/dist/bin/next"), "build", "--webpack"],
  { stdio: "inherit" },
);
// Hash the actual inline hydration scripts for each static document.
for (const path of readdirSync("out", { recursive: true })) {
  if (!path.endsWith(".html")) continue;
  const file = join("out", path);
  const html = readFileSync(file, "utf8");
  const hashes = new Set();
  for (const [, attrs, body] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (body && !/\bsrc=/.test(attrs))
      hashes.add(
        "'sha256-" +
          createHash("sha256")
            .update(body.replace(/\r\n?/g, "\n"))
            .digest("base64") +
          "'",
      );
  }
  const policy =
    "default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' " +
    [...hashes].join(" ") +
    (origin.startsWith("https:") ? "; upgrade-insecure-requests" : "");
  if (!html.includes("<head>")) throw Error("Missing document head");
  writeFileSync(
    file,
    html.replace(
      "<head>",
      '<head><meta http-equiv="Content-Security-Policy" content="' +
        policy +
        '">',
    ),
  );
}
writeFileSync(
  "out/_headers",
  `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Content-Security-Policy: frame-ancestors 'none'
  Referrer-Policy: no-referrer
  Cross-Origin-Opener-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
${origin.startsWith("https:") ? "  Strict-Transport-Security: max-age=31536000" : ""}
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/media/*
  Cache-Control: public, no-cache, must-revalidate
`,
);
execFileSync("/usr/bin/zip", ["-q", "-r", "../portfolio.zip", "."], {
  cwd: "out",
});
