import { start, origin } from "./server.mjs";
import { chromium } from "playwright";
import lighthouse from "lighthouse";
import { writeFileSync } from "node:fs";
const desktop = process.env.DESKTOP === "1";
const suffix = desktop ? "-desktop" : "";
const server = await start();
const b = await chromium.launch({ args: ["--remote-debugging-port=9227"] });
try {
  const { lhr, report } = await lighthouse(origin, {
    port: 9227,
    ...(desktop
      ? {
          formFactor: "desktop",
          screenEmulation: {
            mobile: false,
            width: 1440,
            height: 900,
            deviceScaleFactor: 1,
            disabled: false,
          },
          emulatedUserAgent: false,
          throttlingMethod: "provided",
        }
      : {}),
    output: "html",
    onlyCategories: ["performance", "accessibility", "seo"],
    logLevel: "error",
  });
  writeFileSync("reports/lighthouse" + suffix + ".html", report);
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
  summary.scriptBytes = lhr.audits["resource-summary"].details.items.find(
    (i) => i.resourceType === "script",
  ).transferSize;
  for (const i of lhr.audits["mainthread-work-breakdown"].details.items) {
    if (["styleLayout", "paintCompositeRender"].includes(i.group))
      summary[i.group] = i.duration;
  }
  const page = await b.newPage({
    viewport: desktop
      ? { width: 1440, height: 900 }
      : { width: 390, height: 844 },
  });
  await page.goto(origin + "/research", { waitUntil: "networkidle" });
  await page.locator(".lab .tabs").scrollIntoViewIfNeeded();
  summary.labClickTwoFramesMs = await page.evaluate(async () => {
    const buttons = document.querySelectorAll(".lab .tabs button"),
      samples = [];
    const frame = () =>
      new Promise((resolve) => requestAnimationFrame(resolve));
    for (let i = 1; i <= 12; i++) {
      const button = buttons[i % buttons.length];
      await frame();
      const start = performance.now();
      button.click();
      await frame();
      await frame();
      if (button.getAttribute("aria-pressed") !== "true")
        throw Error("Lab did not update");
      samples.push(performance.now() - start);
    }
    samples.sort((a, b) => a - b);
    return { median: (samples[5] + samples[6]) / 2, max: samples[11] };
  });
  console.log(summary);
  console.log(
    Object.values(lhr.audits)
      .filter((a) => a.score !== null && a.score < 0.9)
      .map((a) => a.id),
  );
  writeFileSync(
    "reports/perf" + suffix + ".json",
    JSON.stringify(summary, null, 2),
  );
} finally {
  await b.close();
  server.kill();
}
