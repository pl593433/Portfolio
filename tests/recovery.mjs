import { requestHeaders } from "./server.mjs";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { once } from "node:events";
import { start, data, token, origin } from "./server.mjs";

const file = join(data, "site.sqlite");
const old = new DatabaseSync(file);
old.exec(
  "CREATE TABLE inbox(id INTEGER PRIMARY KEY,created TEXT DEFAULT CURRENT_TIMESTAMP,name TEXT,email TEXT,message TEXT); INSERT INTO inbox(name,email,message) VALUES('Migration fixture','demo@example.org','Existing entry')",
);
old.close();
let server = await start(),
  cookie = "";
async function post(op, body, status = 200) {
  const res = await fetch(origin + "/api?op=" + op, {
    method: "POST",
    headers: await requestHeaders(cookie),
    body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  const result = await res.json();
  assert.equal(
    res.status,
    status,
    op + " " + String(result.error || res.status),
  );
  if (op === "login") cookie = res.headers.get("set-cookie").split(";")[0];
  return result;
}
const ws = () => post("workspace", {});
try {
  await post("workspace", {}, 401);
  await post("login", { token });
  const { content, inbox, version } = await ws();
  assert.equal(inbox[0].name, "Migration fixture");
  assert.equal(inbox[0].seen, 0);
  assert.equal(statSync(file).mode & 0o777, 0o600);
  await post("seen", { id: 1, seen: true });
  const saved = await post("draft", {
    version,
    content: { ...content, profile: { ...content.profile, name: "" } },
  });
  assert.equal((await ws()).content.profile.name, "");
  await post(
    "publish",
    { version: saved.version, content: saved.content },
    400,
  );
  await post("draft", { version, content }, 409);
  const { path } = await post(
    "upload",
    readFileSync("public/identity-640.webp"),
  );
  const image = async () => (await fetch(origin + path)).status;
  content.profile.bio = "Public copy with a path in plain text " + path;
  const pub = await post("publish", { version: saved.version, content });
  assert.equal(await image(), 404);
  content.projects[0].image = path;
  const next = await post("publish", { version: pub.version, content });
  assert.equal(await image(), 200);
  await post("remove", { id: path.slice(7) }, 409);
  const backup = await post("backup", { version: next.version });
  const undo = await post("rollback", {
    version: next.version,
    id: saved.version,
  });
  assert.equal(undo.content.profile.name, "");
  assert.equal(await image(), 200);
  await post("delete", { id: 1 });
  assert.equal((await ws()).inbox.length, 0);
  await post("restore", { version: undo.version, id: backup.backups[0].id });
  assert.equal((await ws()).inbox[0].seen, 1);
  assert.equal((await ws()).backups.length, 2);
  assert.equal((await ws()).content.projects[0].image, path);
  const latest = await ws();
  const feature = content.sierra.features[0];
  feature.status = "Verified";
  await post("publish", { version: latest.version, content }, 400);
  feature.evidence = "Test fixture only";
  content.projects[0].image = "";
  content.articles[0].published = false;
  content.articles[0].figure = path;
  content.articles[0].title = "";
  content.articles[0].body = "PRIVATE_TEST_BODY";
  content.projects.push({
    ...content.projects[0],
    name: "Fixture study",
    slug: "fixture",
    flagship: false,
  });
  content.learning[0].log.push({
    date: "2026-01-01",
    entry: "Fixture log",
    completed: true,
  });
  content.labels["/about"] = "Fixture biography";
  const final = await post("publish", { version: latest.version, content });
  assert.equal(await image(), 404);
  assert.equal(
    (await fetch(origin + "/library/" + content.articles[0].slug)).status,
    404,
  );
  assert.equal((await ws()).content.articles[0].body, "PRIVATE_TEST_BODY");
  const study = await fetch(origin + "/projects/fixture");
  assert.equal(study.status, 200);
  const html = await study.text();
  assert.match(html, /Fixture study/);
  assert.match(html, /Fixture biography/);
  assert.doesNotMatch(html, /PRIVATE_TEST_BODY/);
  assert.match(
    await (await fetch(origin + "/sitemap.xml")).text(),
    /projects\/fixture/,
  );
  assert.match(
    await (await fetch(origin + "/learning")).text(),
    /<progress[^>]+value="1"/,
  );
  await post("validate", { content: final.content });
  await post("validate", { content: { profile: 123 } }, 400);
  server.kill();
  await once(server, "exit");
  server = await start();
  assert.equal((await ws()).version, final.version);
  await post("logout", {});
  await post("backup", {}, 401);
  console.log(
    "Passed legacy migration, permissions, incomplete drafts, conflict, publish validation, rollback, backup, restore, seen, media, persistence and authorization",
  );
} finally {
  server.kill();
}
