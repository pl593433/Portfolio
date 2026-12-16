import { chromium } from "playwright";
import { start, origin, token } from "./server.mjs";
import { once } from "node:events";
import assert from "node:assert/strict";
let server = await start();
const browser = await chromium.launch(),
  page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
page.setDefaultTimeout(6500);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 240));
});
const button = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const frame = page.frameLocator("iframe");
const api = async (op, body = {}, status = 200) => {
  const csrf = await page.request.get(origin + "/api?op=csrf", {
    headers: { "X-Portfolio": "1" },
  });
  const res = await page.request.post(origin + "/api?op=" + op, {
    headers: {
      origin,
      "X-Portfolio": "1",
      "X-CSRF-Token": (await csrf.json()).csrf,
    },
    data: body,
  });
  assert.equal(res.status(), status, op + " " + res.status());
  return res.json();
};
const confirm = () => page.once("dialog", (d) => d.accept());
const waitFor = async (text) =>
  page.getByText(text, { exact: true }).first().waitFor();
try {
  const guest = await fetch(origin + "/admin/preview");
  assert.match(
    await guest.clone().text(),
    /Page not found|NEXT_HTTP_ERROR_FALLBACK;404/,
  );
  assert.doesNotMatch(
    await guest.text(),
    /Waiting for a private draft|Private visual fixture/,
  );
  await api("validate", {}, 401);
  await page.goto(origin + "/admin");
  await page.locator("[name=token]").fill(token);
  await click("Sign in");
  await frame.locator(".hero").waitFor();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: "reports/editor-desktop.png" });
  for (const [device, w, h] of [
    ["Desktop", 1440, 900],
    ["Laptop", 1280, 800],
    ["Tablet", 768, 1024],
    ["Mobile portrait", 390, 844],
    ["Mobile landscape", 844, 390],
    ["Custom", 412, 880],
  ]) {
    await page.getByLabel("Preview device").selectOption(device);
    if (device === "Custom") {
      await page.getByLabel("Viewport width").fill(String(w));
      await page.getByLabel("Viewport height").fill(String(h));
    }
    assert.deepEqual(
      await frame.locator("body").evaluate(() => [innerWidth, innerHeight]),
      [w, h],
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "reports/editor-phone.png" });
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.getByLabel("Preview device").selectOption("Desktop");
  await frame.locator(".hero .primary").click();
  await frame.locator('[data-page="/projects"]').waitFor();
  await click("Home");
  await frame.locator(".hero").waitFor();
  await page.getByLabel("Professional headline").fill("Private visual fixture");
  await frame.getByText("Private visual fixture").waitFor();
  assert(
    !(await (await fetch(origin)).text()).includes("Private visual fixture"),
  );
  await click("Hide Closing");
  await frame.locator(".closing").waitFor({ state: "detached" });
  await click("Undo");
  await frame.locator(".closing").waitFor();
  await click("Redo");
  await frame.locator(".closing").waitFor({ state: "detached" });
  const layer = (n) =>
    page.locator(".layer").filter({ has: button("Edit section " + n) });
  await layer("Research").dragTo(layer("Flagship"));
  const order = () => page.locator(".layer span").allTextContents();
  assert.equal((await order())[1], "Research");
  await button("Move Research down").press("Enter");
  assert.equal((await order())[2], "Research");
  await page.getByText("Section motion", { exact: true }).click();
  await click("Cinematic");
  await page.getByText("Global design", { exact: true }).click();
  await page.getByLabel(/^accent/i).selectOption("Ruby");
  await frame
    .locator('[data-accent="Ruby"] [data-section=Hero][data-fx=Rise]')
    .waitFor();
  confirm();
  await click("Restore default design");
  await frame.locator(".site:not([data-accent])").waitFor();
  await click("Undo");
  await frame.locator('[data-accent="Ruby"]').waitFor();
  await page.getByText("Global motion", { exact: true }).click();
  await page.getByLabel("animations", { exact: true }).uncheck();
  await frame.locator('[data-still="true"]').waitFor();
  await page.getByLabel("animations", { exact: true }).check();
  await frame.locator('[data-still="false"]').waitFor();
  await page.getByText("Section content", { exact: true }).click();
  await page.getByLabel("Button 1 label").fill("Open experiments");
  await page
    .getByLabel(/^Destination/)
    .first()
    .selectOption("/research");
  await frame.locator('.hero .primary[href="/research"]').waitFor();
  await click("Save draft");
  await waitFor("Draft saved");
  await page.reload();
  await frame.getByText("Private visual fixture").waitFor();
  assert.equal((await order())[2], "Research");
  await button("Show Closing").waitFor();
  await click("Publish");
  await click("Confirm publish");
  await waitFor("Published");
  const html = await (await fetch(origin)).text();
  assert(
    html.includes("Private visual fixture") &&
      !html.includes('data-section="Closing"'),
  );
  const { content, version } = await api("workspace");
  assert.equal(content.visual.panels["/#Hero"].motion.duration, 1100);
  for (const patch of [
    { orders: { "/": ["Hero", "Hero"] } },
    { design: { accent: "invalid" } },
    { panels: { "/#Hero": { motion: { delay: 2000 } } } },
    { footer: { href: "invalid" } },
  ]) {
    await api(
      "draft",
      {
        content: { ...content, visual: { ...content.visual, ...patch } },
        version,
      },
      400,
    );
  }
  confirm();
  await click("Restore original order");
  assert.equal((await order())[1], "Flagship");
  const upload = page.locator('input[accept^="image"]');
  await upload.setInputFiles("public/identity-640.webp");
  await click("Use in Hero");
  await page.getByLabel("Alternative text").fill("Temporary test image");
  await frame.locator(".sectionMedia img").waitFor();
  const poster = await frame.locator(".sectionMedia img").getAttribute("src");
  await upload.setInputFiles("public/identity-928.webp");
  await page.locator(".upload").nth(1).waitFor();
  const mobile = await page.locator(".upload a").first().getAttribute("href");
  await page.getByLabel(/^Mobile override/).selectOption(mobile);
  await page.getByLabel("Preview device").selectOption("Mobile portrait");
  await frame.locator(".sectionMedia source").waitFor({ state: "attached" });
  await frame.locator(".sectionMedia img").scrollIntoViewIfNeeded();
  await frame.locator(".sectionMedia img").evaluate((img) => img.decode());
  assert(
    (
      await frame.locator(".sectionMedia img").evaluate((img) => img.currentSrc)
    ).endsWith(mobile),
  );
  await click("Save draft");
  await waitFor("Draft saved");
  await api("remove", { id: poster.slice(7) }, 409);
  await api("upload", Buffer.from("invalid media"), 400);
  await api("remove", { id: mobile.slice(7) }, 409);
  const record = (mimeType) =>
    page.evaluate(async (mimeType) => {
      if (!MediaRecorder.isTypeSupported(mimeType)) return null;
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 90;
      const ctx = canvas.getContext("2d"),
        stream = canvas.captureStream(10),
        rec = new MediaRecorder(stream, { mimeType });
      const done = new Promise((resolve) => {
        rec.ondataavailable = async (e) =>
          resolve(Array.from(new Uint8Array(await e.data.arrayBuffer())));
      });
      rec.start();
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(0, 0, 20 * i, 32);
        await new Promise((r) => setTimeout(r, 110));
      }
      rec.stop();
      return done;
    }, mimeType);
  const mp4 = await record("video/mp4;codecs=vp9");
  if (mp4) {
    const uploaded = await api("upload", Buffer.from(mp4));
    assert(uploaded.video);
    assert.equal(
      (await page.request.get(origin + uploaded.path)).headers()[
        "content-type"
      ],
      "video/mp4",
    );
    await api("remove", { id: uploaded.path.slice(7) });
    console.log("Passed MP4 detection, private delivery and removal");
  } else console.log("No MP4 recorder available");
  const data = await record("video/webm;codecs=vp8");
  await upload.setInputFiles({
    name: "test.webm",
    mimeType: "video/webm",
    buffer: Buffer.from(data),
  });
  await page.locator(".upload video").waitFor();
  confirm();
  await page
    .locator(".upload")
    .filter({ has: page.locator("video") })
    .getByRole("button", { name: "Use in Hero" })
    .click();
  await page.getByLabel("Alternative text").fill("Temporary video");
  await page.getByLabel(/^Video poster/).selectOption(poster);
  await page.getByLabel("autoplay", { exact: true }).check();
  await frame.locator(".sectionMedia video[poster]").waitFor();
  const video = frame.locator(".sectionMedia video");
  const path = await video.getAttribute("src");
  assert.equal((await fetch(origin + path)).status, 404);
  assert(await video.evaluate((el) => el.paused));
  await click("Publish");
  await click("Confirm publish");
  await waitFor("Published");
  const range = await fetch(origin + path, {
    headers: { Range: "bytes=0-15" },
  });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get("content-type"), "video/webm");
  assert.equal((await range.arrayBuffer()).byteLength, 16);
  assert.equal((await fetch(origin + mobile)).status, 404);
  const live = await api("workspace"),
    backup = await api("backup", { version: live.version });
  const prev = await api("rollback", { version: live.version, id: version });
  assert(!prev.content.visual.panels["/#Hero"].media);
  await api("restore", { version: prev.version, id: backup.backups[0].id });
  await page.goto("about:blank");
  server.kill();
  await once(server, "exit");
  server = await start();
  const restored = await api("workspace");
  assert.equal(restored.content.visual.panels["/#Hero"].media.src, path);
  assert.equal(restored.content.visual.design.accent, "Ruby");
  assert.equal((await fetch(origin + poster)).status, 200);
  restored.content.visual.panels["/#Hero"].hidden = true;
  await api("publish", {
    version: restored.version,
    content: restored.content,
  });
  assert.equal((await fetch(origin + path)).status, 404);
  assert.equal(
    (await api("workspace")).content.visual.panels["/#Hero"].media.src,
    path,
  );
  await api("logout");
  await api("workspace", {}, 401);
  assert.deepEqual(errors, []);
  console.log(
    "Passed visual editor, live preview, devices, controls, order, validation, media, publish, rollback, restore and restart",
  );
} catch (e) {
  console.log(errors);
  await page.screenshot({ path: "reports/visual-failure.png" });
  throw e;
} finally {
  await browser.close();
  server.kill();
}
