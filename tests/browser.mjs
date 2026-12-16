import { chromium, firefox, webkit } from "playwright";
import { start, origin, token, data } from "./server.mjs";
import assert from "node:assert/strict";
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { once } from "node:events";
const errors = [],
  results = [];
const widths = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920];
const paths = [
  "/",
  "/about",
  "/projects",
  "/research",
  "/library",
  "/sierra",
  "/skills",
  "/identity",
  "/journey",
  "/learning",
  "/vision",
  "/contact",
  "/library/binary-search",
  "/library/moving-average",
  "/admin",
];
async function inspect(engine) {
  const name = engine.name();
  const browser = await engine.launch();
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => errors.push([name, page.url(), e.message]));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("401"))
      errors.push([name, page.url(), m.text().slice(0, 540)]);
  });
  const go = async (path) => {
    const res = await page.goto(origin + path);
    assert.equal(res.status(), 200);
    await page.waitForSelector("h1");
    await page.evaluate(() => document.fonts.ready);
  };
  const click = async (text) =>
    page.getByText(text, { exact: true }).first().click();
  try {
    for (const path of paths) {
      await go(path);
      for (const width of widths) {
        await page.setViewportSize({ width, height: width < 760 ? 844 : 900 });
        const diff = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (diff > 0) errors.push([name, path, width, diff]);
        if (
          name === "chromium" &&
          (width === 1440 || width === 390 || path === "/")
        )
          await page.screenshot({
            path:
              "reports/" +
              (path === "/" ? "home" : path.slice(1).replace("/", "-")) +
              width +
              ".png",
          });
      }
      if (path === "/" && name === "chromium") {
        await page.screenshot({
          path: "reports/narrative.png",
          fullPage: true,
        });
        const img = await page
          .locator(".depth img")
          .evaluate((el) => [
            el.naturalWidth / el.naturalHeight,
            getComputedStyle(el).objectFit,
          ]);
        assert(Math.abs(img[0] - 928 / 935) < 0.002 && img[1] === "contain");
      }
      if (path === "/library/moving-average")
        assert((await page.locator(".katex").count()) > 0);
      if (path === "/library/binary-search")
        assert((await page.locator(".hljs").count()) > 0);
      if (name === "chromium") {
        await page.evaluate(
          readFileSync("node_modules/axe-core/axe.min.js", "utf8"),
        );
        const violations = await page.evaluate(async () =>
          (
            await axe.run({
              runOnly: {
                type: "tag",
                values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
              },
            })
          ).violations.map((a) => [a.id, a.nodes[0].target]),
        );
        if (violations.length) errors.push([path, violations]);
      }
    }
    console.log(name, "routes inspected", errors.slice(0, 4));
    await go("/");
    await page.getByLabel("View full artwork").click();
    await page.waitForSelector(".viewer[open]");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Control+k");
    await page.locator("dialog input").fill("Sierra");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/sierra");
    await click("Memory");
    await page.getByText("User review").waitFor();
    await page.setViewportSize({ width: 375, height: 820 });
    await page.getByLabel("Menu", { exact: true }).click();
    await page.locator("dialog").getByText("Learning Dashboard").click();
    await page.waitForURL("**/learning");
    await page
      .getByLabel("Category", { exact: true })
      .selectOption({ label: "Upcoming" });
    assert.equal(await page.locator(".entry").count(), 1);
    await page.getByLabel("Category", { exact: true }).selectOption("");
    await page.getByPlaceholder("Search entries").fill("java");
    assert.equal(await page.locator(".entry").count(), 1);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await click("Ask the portfolio");
    await page.locator("dialog input").fill("What is Sierra?");
    await page
      .locator("dialog .results")
      .getByText(/assistant/)
      .first()
      .waitFor();
    await click("Terminal");
    await page.locator("dialog input").fill("whoami");
    await page.keyboard.press("Enter");
    await page
      .locator("dialog pre")
      .getByText(/Vedant/)
      .waitFor();
    await page.keyboard.press("Escape");
    await go("/research");
    await page.getByRole("slider").press("ArrowRight");
    await page
      .getByText(/6 observations$/)
      .last()
      .waitFor();
    for (const [tab, result] of [
      ["Probability", "Monte Carlo"],
      ["Volatility", "Peak-to-trough"],
      ["Options", "Expiry payoff"],
    ]) {
      await page.getByRole("button", { name: tab, exact: true }).click();
      await page
        .locator(".labGrid strong")
        .filter({ hasText: result })
        .waitFor();
      await page.locator(".labGrid input").first().press("ArrowRight");
      assert.equal(
        await page
          .locator(".labGrid")
          .getByText(/NaN|Infinity/)
          .count(),
        0,
      );
      if (name === "chromium")
        await page
          .locator(".lab")
          .screenshot({ path: "reports/lab-" + tab + ".png" });
    }
    await go("/contact");
    const submit = page.getByRole("button", { name: "Send message" });
    for (const [width, height] of [
      [1280, 720],
      [320, 568],
      [360, 640],
      [390, 844],
      [375, 820],
    ]) {
      await page.setViewportSize({ width, height });
      const box = await submit.boundingBox();
      assert(
        box && box.y >= 0 && box.y + box.height <= height,
        `${name} ${width}×${height} should show Send message without scrolling`,
      );
    }
    await page.locator("[name=name]").fill("Browser test");
    await page.locator("[name=email]").fill("test@example.org");
    await page.locator("[name=message]").fill("Disposable message");
    await click("Send message");
    await page.getByText(/Message saved/).waitFor();
    await go("/admin");
    await page.locator("input").fill(token);
    await click("Sign in");
    await page
      .getByText(/Browser test/)
      .first()
      .waitFor();
    await click("Draft preview, history and backups");
    await click("Preview draft");
    await page
      .getByRole("dialog", { name: "Private content preview" })
      .waitFor();
    await page.keyboard.press("Escape");
    await click("Draft preview, history and backups");
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        errors.push([name, "workspace", width]);
    }
    await page.setViewportSize({ width: 375, height: 820 });
    if (name === "chromium") {
      await page.evaluate(
        readFileSync("node_modules/axe-core/axe.min.js", "utf8"),
      );
      const violations = await page.evaluate(async () =>
        (
          await axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((r) => [r.id, r.nodes[0].target]),
      );
      if (violations.length) errors.push(["workspace", violations]);
      await page
        .locator("input[type=file][accept^='image']")
        .setInputFiles("public/identity-640.webp");
      const media = page.locator('a[href^="/media/"]').first();
      await media.waitFor();
      const path = await media.getAttribute("href");
      assert.equal((await fetch(origin + path)).status, 404);
      assert.equal((await page.request.get(origin + path)).status(), 200);
      const choose = (title) =>
        page
          .locator(".ownerLayout aside")
          .getByRole("button", { name: title, exact: true })
          .click();
      const field = (label) =>
        page.getByRole("textbox", { name: label, exact: true });
      const firstEntry = () => page.locator(".recordTitle").first().click();
      await page.screenshot({ path: "reports/workspace-mobile.png" });
      await page.setViewportSize({ width: 1280, height: 840 });
      await page.screenshot({ path: "reports/workspace.png" });
      const edits = [
        ["Home", "/", "Professional headline"],
        ["About", "/about", "Biography"],
        ["Projects", "/projects", "Description"],
        ["Research", "/research", "Research introduction"],
        ["Library", "/library", "Article title"],
        ["The Identity", "/identity", "Artwork introduction"],
        ["Sierra", "/sierra", "Privacy goals"],
        ["Skills", "/skills", "Title"],
        ["Journey", "/journey", "Title"],
        ["Learning Dashboard", "/learning", "Notes"],
        ["Vision", "/vision", "Vision introduction"],
        ["Contact", "/contact", "Contact introduction"],
      ];
      for (const [title, route, label] of edits) {
        await choose(title);
        await click("Draft preview, history and backups");
        await click("Preview draft");
        await page
          .getByRole("dialog", { name: "Private content preview" })
          .waitFor();
        await page.keyboard.press("Escape");
        await click("Draft preview, history and backups");
        for (const width of widths) {
          await page.setViewportSize({ width, height: 844 });
          if (
            await page.evaluate(
              () => document.documentElement.scrollWidth > innerWidth,
            )
          )
            errors.push([name, title, "editor", width]);
        }
        await page.setViewportSize({ width: 1280, height: 840 });
        if (route === "/skills")
          await page.locator(".pageEditor").getByRole("checkbox").uncheck();
        if (
          [
            "/projects",
            "/library",
            "/skills",
            "/journey",
            "/learning",
          ].includes(route)
        )
          await firstEntry();
        await field(label).fill("Draft " + title);
      }
      await choose("Journey");
      await click("+ Add milestone");
      await field("Title").fill("New milestone");
      await field("Description").fill("Timeline test");
      await click("Save draft");
      await page.getByText("Draft saved").waitFor();
      await page.reload();
      await choose("About");
      assert.equal(await field("Biography").inputValue(), "Draft About");
      const html = async (route) =>
        (await page.request.get(origin + route)).text();
      for (const [title, route] of edits)
        assert(!(await html(route)).includes("Draft " + title), route);
      await click("Publish");
      await click("Confirm publish");
      await page.getByText("Published", { exact: true }).waitFor();
      for (const [title, route] of edits)
        assert((await html(route)).includes("Draft " + title), route);
      assert((await html("/journey")).includes("New milestone"));
      await page.setViewportSize({ width: 375, height: 820 });
    }
    await click("Sign out");
    await page.waitForSelector("[name=token]");
    assert.equal(
      (
        await page.request.post(origin + "/api?op=workspace", {
          headers: { origin, "X-Portfolio": "1" },
          data: {},
        })
      ).status(),
      401,
    );
    assert.equal(
      (
        await page.request.post(origin + "/api?op=draft", {
          headers: { origin, "X-Portfolio": "1" },
          data: {},
        })
      ).status(),
      401,
    );
    assert.equal(
      (
        await page.request.post(origin + "/api?op=login", { data: {} })
      ).status(),
      403,
    );
    if (name === "chromium") {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await go("/");
      await page.waitForTimeout(1800);
      await page.screenshot({ path: "reports/motion.png" });
      await click("Scroll to explore");
      await page.waitForTimeout(1100);
      await go("/sierra");
      await page.waitForTimeout(1500);
      console.log("WebGL canvas", await page.locator("canvas").count());
      await page.screenshot({ path: "reports/wave.png" });
      await click("Pause motion");
      await page.locator("canvas").waitFor({ state: "detached" });
      await click("Resume motion");
      await page.locator("canvas").first().waitFor();
      await go("/identity");
      await page.locator(".visual").scrollIntoViewIfNeeded();
      await page.waitForTimeout(1300);
      console.log("Sigma canvases", await page.locator("canvas").count());
      await page.screenshot({ path: "reports/sigma.png" });
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          return kind === "webgl2" ? null : get.call(this, kind, ...args);
        };
      });
      await go("/sierra");
      await page.waitForTimeout(700);
      assert.equal(await page.locator("canvas").count(), 0);
      await page.locator('img[src="/wave.svg"]').waitFor();
      assert.equal(
        (await page.request.get(origin + "/not-a-page")).status(),
        404,
      );
    }
    results.push(name + " " + browser.version());
    console.log("Passed", name);
  } finally {
    await browser.close();
  }
}
try {
  for (const b of [chromium, firefox, webkit]) {
    // Keep published fixtures from changing the next browser's starting content.
    const server = await start({ DATA_DIR: join(data, b.name()) });
    try {
      await inspect(b);
    } catch (e) {
      console.error(e);
      errors.push([b.name(), String(e).slice(0, 320)]);
    } finally {
      server.kill();
      await once(server, "exit");
    }
  }
} finally {
  writeFileSync(
    "reports/results.json",
    JSON.stringify({ results, errors }, null, 2),
  );
}
console.log(results, errors.slice(0, 8));
if (errors.length) process.exitCode = 1;
