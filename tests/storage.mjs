import { requestHeaders } from "./server.mjs";
import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, origin, data, token } from "./server.mjs";

const blocked = join(data, "file");
writeFileSync(blocked, "not a directory");
const unused = join(data, "must-not-exist");
for (const [mode, overrides] of [
  ["fresh", { DATA_DIR: unused }],
  ["login-limit", {}],
  [
    "vercel",
    {
      VERCEL: "1",
      STORAGE_MODE: "sqlite",
      DATA_DIR: blocked,
      OWNER_TOKEN: "",
      SITE_URL: "",
    },
  ],
  ["readonly", { STORAGE_MODE: "readonly", DATA_DIR: unused }],
  ["failed-local", { DATA_DIR: blocked }],
]) {
  const server = await start(overrides);
  try {
    const get = async (path) => {
      const res = await fetch(origin + path);
      assert.equal(res.status, 200, path);
      return res.text();
    };
    assert.match(await get("/"), /Explore My Work/);
    const contact = await get("/contact");
    if (mode === "login-limit") {
      const headers = await requestHeaders();
      const login = (value) =>
        fetch(origin + "/api?op=login", {
          method: "POST",
          headers,
          body: JSON.stringify({ token: value }),
        });
      assert.equal((await login("invalid")).status, 401);
      assert.equal((await login(token)).status, 200);
      for (let i = 0; i < 8; i++)
        assert.equal((await login("invalid")).status, 401);
      const blocked = await login(token);
      const other = await fetch(origin + "/api?op=login", {
        method: "POST",
        headers: await requestHeaders(),
        body: JSON.stringify({ token }),
      });
      assert.equal(other.status, 200);
      assert.equal(blocked.status, 429);
      const seconds = Number(blocked.headers.get("retry-after"));
      assert(seconds > 0 && seconds <= 60);
      assert((await blocked.json()).error.includes(`${seconds} second`));
    } else if (mode === "fresh") {
      assert.match(contact, /Send message/);
    } else {
      assert.match(contact, /contact form is currently unavailable/);
      assert.doesNotMatch(contact, /<form/);
      if (mode === "failed-local") {
        const res = await fetch(origin + "/api?op=contact", {
          method: "POST",
          headers: await requestHeaders(),
          body: "{}",
        });
        assert.equal(res.status, 503);
      } else {
        assert.match(await get("/admin"), /Administration is unavailable/);
        for (const op of [
          "contact",
          "login",
          "upload",
          "draft",
          "publish",
          "delete",
          "remove",
          "logout",
          "workspace",
          "validate",
          "seen",
          "backup",
          "restore",
          "rollback",
        ]) {
          const res = await fetch(origin + "/api?op=" + op, {
            method: "POST",
            headers: { origin, "x-portfolio": "1" },
            body: "{}",
          });
          assert.equal(res.status, 503, op);
          assert.match((await res.json()).error, /Nothing was saved/);
        }
        assert.equal((await fetch(origin + "/media/example")).status, 503);
      }
    }
    if (mode === "vercel") {
      const sitemap = await get("/sitemap.xml");
      const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)];
      assert.ok(pages.length >= 14);
      for (const [, url] of pages) {
        const u = new URL(url);
        assert.equal(u.origin, "http://127.0.0.1:3000");
        await get(u.pathname);
      }
      await get("/robots.txt");
    }
    assert.equal(existsSync(unused), false);
    console.log("Passed", mode);
  } finally {
    server.kill();
    await once(server, "exit");
  }
}
