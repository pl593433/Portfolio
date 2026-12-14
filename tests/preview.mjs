import { start, origin } from "./server.mjs";
import { chromium } from "playwright";
const server = await start();
try {
  const b = await chromium.launch();
  try {
    const page = await b.newPage();
    page.on("console", (m) => console.log(m.text().slice(0, 200)));
    page.on("pageerror", console.error);
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(origin);
      await page.waitForTimeout(1600);
      await page.screenshot({ path: "reports/home" + width + ".png" });
      console.log(
        width,
        await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.querySelector("h1").getBoundingClientRect(),
        ]),
      );
    }
  } finally {
    await b.close();
  }
} finally {
  server.kill();
}
