import { origin, start, token, data, requestHeaders } from "./server.mjs";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await start();
let cookie = "";
async function post(op, body, status = 200) {
  const r = await fetch(origin + "/api?op=" + op, {
    method: "POST",
    headers: await requestHeaders(cookie),
    body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  if (r.status !== status)
    throw Error(op + " " + r.status + " " + (await r.text()).slice(0, 180));
  if (op === "login") cookie = r.headers.get("set-cookie").split(";")[0];
  return op === "export" && status === 200 ? r : r.json();
}
try {
  await post("export", {}, 401);
  await post("login", { token });
  const { content, version } = await post("workspace", {});
  const upload = () => post("upload", readFileSync("public/identity-640.webp"));
  const pub = await upload(),
    privateImage = await upload();
  content.projects.push({
    ...content.projects[0],
    name: "Public example",
    slug: "example",
    flagship: false,
    image: pub.path,
  });
  content.articles[0].published = false;
  content.articles[0].body = "SECRET_ARTICLE_TEST";
  content.articles[0].figure = privateImage.path;
  content.visual.panels["/#Closing"] = {
    hidden: true,
    title: "SECRET_PANEL_TEST",
  };
  const saved = await post("publish", { content, version });
  content.profile.name = "SECRET_DRAFT_TEST";
  await post("draft", { content, version: saved.version });
  await post("contact", {
    name: "One",
    email: "test@example.org",
    message: "SECRET_MESSAGE_TEST",
  });
  await post("export", { url: "http://example.org" }, 400);
  console.log("Building published archive");

  const zip = join(data, "site.zip"),
    dir = join(data, "public");
  const editor = await chromium.launch();
  try {
    const p = await editor.newPage({ reducedMotion: "reduce" });
    await p.goto(origin + "/admin");
    await p.locator("[name=token]").fill(token);
    await p.getByRole("button", { name: "Sign in" }).click();
    await p.getByText("Export public portfolio", { exact: true }).click();
    await p
      .getByLabel("Public HTTPS origin", { exact: false })
      .fill("https://example.org");
    p.once("dialog", (d) => d.accept());
    const download = p.waitForEvent("download", { timeout: 100000 });
    await p.getByRole("button", { name: "Download public ZIP" }).click();
    await (await download).saveAs(zip);
  } finally {
    await editor.close();
  }

  execFileSync("/usr/bin/unzip", ["-q", zip, "-d", dir]);
  const files = readdirSync(dir, { recursive: true }).filter((f) =>
    statSync(join(dir, f)).isFile(),
  );
  for (const f of files) {
    assert(
      !/(^|\/)(\.env|admin|api|node_modules|\.data|\.git)\b|\.sqlite|\.map$/.test(
        f,
      ),
      f,
    );
    const bytes = readFileSync(join(dir, f));
    for (const marker of [
      token,
      privateImage.path,
      "SECRET_ARTICLE_TEST",
      "SECRET_MESSAGE_TEST",
      "SECRET_DRAFT_TEST",
      "SECRET_PANEL_TEST",
      "OWNER_TOKEN",
      "/api?op=",
    ])
      assert(!bytes.includes(marker), f);
  }
  assert(existsSync(join(dir, pub.path + ".webp")));
  assert(
    readFileSync(join(dir, "projects/example/index.html"), "utf8").includes(
      "Public example",
    ),
  );
  assert(
    !readFileSync(join(dir, "contact/index.html"), "utf8").includes("<form"),
  );
  assert(
    readFileSync(join(dir, "sitemap.xml"), "utf8").includes(
      "https://example.org/projects/example",
    ),
  );
  const http = createServer((req, res) => {
    const file = join(
      dir,
      decodeURIComponent(new URL(req.url, origin).pathname),
    );
    if (!file.startsWith(dir + "/") || !existsSync(file)) {
      res.writeHead(404);
      return res.end();
    }
    const target = statSync(file).isDirectory()
      ? join(file, "index.html")
      : file;
    if (!existsSync(target)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".css": "text/css",
        ".js": "application/javascript",
        ".txt": "text/x-component",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
      }[extname(target)] || "application/octet-stream",
    );
    res.end(readFileSync(target));
  });
  await new Promise((r) => http.listen(0, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const page = await b.newPage({ reducedMotion: "reduce" }),
      errors = [];
    page.on("response", (r) => {
      if (r.status() >= 400) console.log("HTTP", r.status(), r.url());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text().slice(0, 180));
        console.log(errors.at(-1));
      }
    });
    page.setDefaultTimeout(8000);
    const host = "http://127.0.0.1:" + http.address().port;
    await page.goto(host);
    await page.locator(".hero .primary").click();
    await page
      .locator("main .entry a.title")
      .filter({ hasText: "Public example" })
      .waitFor();
    await page.goto(host + "/research/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Options", exact: true }).click();
    await page
      .getByText(/Expiry payoff/)
      .first()
      .waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Passed public ZIP isolation, routes, media, CSP and interactive static browsing",
      files.length,
    );
  } finally {
    await b.close();
    http.close();
  }
} finally {
  server.kill();
}
