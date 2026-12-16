import assert from "node:assert/strict";
import { chromium } from "playwright";
import { start, origin, token } from "./server.mjs";

const server = await start();
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.addInitScript(() => {
    window.confirm = () => false;
  });
  page.setDefaultTimeout(8000);
  const editor = page.locator(".pageEditor");
  const field = (name) => editor.getByLabel(name, { exact: true });
  const click = (name, root = page) =>
    root.getByRole("button", { name, exact: true }).click();
  const projects = () => click("Projects", page.locator(".ownerLayout aside"));
  const published = async () =>
    (await (await fetch(origin + "/projects")).text()).includes(
      "Local Project Test",
    );
  const publish = async () => {
    await click("Publish");
    await click("Confirm publish");
    await page.getByText("Published", { exact: true }).waitFor();
  };
  await page.goto(origin + "/admin");
  await page.locator("[name=token]").fill(token);
  await click("Sign in");
  await projects();
  const count = await editor.locator(".recordTitle").count();
  await click("+ Add project");
  await field("Project name").fill("Local Project Test");
  await field("Category").fill("Software");
  await field("Project status").fill("Testing");
  await click("+ Add project");
  await click("Save draft");
  await page.getByText("Draft saved", { exact: true }).waitFor();
  await click("Publish");
  await page.getByText(/Fill in Description/).waitFor();
  await page.waitForSelector('[data-field="description"]:focus');
  await field("Description").fill("Project lifecycle test");
  await click("Publish");
  await page.keyboard.press("Escape");
  assert.equal(await published(), false);
  await publish();
  assert.equal(await published(), true);
  await page.reload();
  await projects();
  assert.equal(await editor.locator(".recordTitle").count(), count + 1);
  await editor
    .locator(".recordTitle")
    .filter({ hasText: "Local Project Test" })
    .click();
  const remove = editor.getByRole("button", { name: "Remove project" });
  const color = (button) => button.evaluate((el) => getComputedStyle(el).color);
  assert.equal(await color(remove), await color(editor.locator(".addRecord")));
  assert.ok(
    (await remove.boundingBox()).y >
      (await editor.getByRole("button", { name: "Move down" }).boundingBox()).y,
  );
  await click("Remove project");
  await click("Cancel", page.getByRole("dialog"));
  assert.equal(await field("Project name").inputValue(), "Local Project Test");
  await click("Remove project");
  await click("Confirm removal");
  await page.getByText(/Project removed from draft/).waitFor();
  await page.reload();
  await projects();
  assert.equal(await editor.locator(".recordTitle").count(), count);
  assert.equal(await published(), true);
  await publish();
  assert.equal(await published(), false);
  console.log("Passed project lifecycle");
} finally {
  await browser?.close();
  server.kill();
}
