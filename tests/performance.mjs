import { start, origin } from "./server.mjs";
import { chromium } from "playwright";
import lighthouse from "lighthouse";
import { writeFileSync } from "node:fs";
const server = await start();
const b = await chromium.launch({ args: ["--remote-debugging-port=9227"] });
try {
  const { lhr, report } = await lighthouse(origin, {
    port: 9227,
    output: "html",
    onlyCategories: ["performance", "accessibility", "seo"],
    logLevel: "error",
  });
  writeFileSync("reports/lighthouse.html", report);
  const summary = Object.fromEntries(
    Object.values(lhr.categories).map((c) => [c.id, c.score]),
  );
  for (const k of [
    "first-contentful-paint",
    "largest-contentful-paint",
    "cumulative-layout-shift",
    "total-blocking-time",
    "speed-index",
  ])
    summary[k] = lhr.audits[k]?.numericValue;
  console.log(summary);
  console.log(
    Object.values(lhr.audits)
      .filter((a) => a.score !== null && a.score < 0.9)
      .map((a) => a.id),
  );
  writeFileSync("reports/perf.json", JSON.stringify(summary, null, 2));
} finally {
  await b.close();
  server.kill();
}
