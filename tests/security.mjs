import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { data, origin, requestHeaders, start, token } from "./server.mjs";
const random = () => randomBytes(32).toString("hex");
const secret = random();
const oldId = random().slice(0, 32);
let server = await start({ BACKUP_KEY: secret }),
  cookie = "";
const stop = async () => {
  server.kill();
  await once(server, "exit");
};
async function raw(op, body, headers) {
  return fetch(origin + "/api?op=" + op, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}
async function post(op, body = {}, status = 200) {
  const res = await raw(op, body, await requestHeaders(cookie));
  const value = await res.json();
  assert.equal(res.status, status, op + " " + (value.error || res.status));
  if (op === "login") cookie = res.headers.get("set-cookie").split(";")[0];
  return value;
}
try {
  const page = await fetch(origin),
    csp = page.headers.get("content-security-policy");
  assert.match(csp, /script-src 'self' 'nonce-/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe-/);
  assert.notEqual(
    csp,
    (await fetch(origin)).headers.get("content-security-policy"),
  );
  assert.equal(page.headers.get("cross-origin-opener-policy"), "same-origin");
  assert.equal(page.headers.get("strict-transport-security"), null);
  assert.equal(
    (await raw("login", { token }, { origin, "x-portfolio": "1" })).status,
    403,
  );
  await post("login", { token });
  const old = cookie;
  const auth = await requestHeaders(cookie);
  assert.equal(
    (await raw("backup", {}, { ...auth, "X-CSRF-Token": "invalid" })).status,
    403,
  );
  assert.equal(
    (await raw("backup", {}, { ...auth, origin: "https://example.org" }))
      .status,
    403,
  );
  await post("login", { token });
  assert.equal(
    (
      await raw(
        "workspace",
        {},
        { ...auth, cookie: auth.cookie.replace(old, cookie) },
      )
    ).status,
    403,
  );
  await post("revoke");
  assert.equal((await raw("workspace", {}, auth)).status, 401);
  await post("contact", {
    email: "test@example.org",
    name: "Sample",
    message: "Recovery check",
  });
  const { version, storage } = await post("workspace");
  assert.equal(storage.sessions, 1);
  const save = await post("backup", { version });
  const { id } = save.backups[0],
    dir = join(data, "backups"),
    path = join(dir, id + ".sqlite.enc");
  assert.equal(readFileSync(path).includes("SQLite format"), false);
  assert.equal((await post("inspect", { id })).counts.inbox, 1);
  await post("delete", { id: 1 });
  await post("restore", { version, id });
  assert.equal((await post("workspace")).inbox.length, 1);
  assert(readdirSync(dir).every((f) => f.endsWith(".enc")));
  await stop();
  server = await start({ BACKUP_KEY: random() });
  await post("inspect", { id }, 400);
  appendFileSync(path, "corrupt");
  assert.match((await post("inspect", { id }, 400)).error, /checksum/);
  await stop();
  const legacy = new DatabaseSync(join(dir, oldId + ".sqlite"));
  legacy.exec(
    "CREATE TABLE content(value TEXT,key TEXT PRIMARY KEY);CREATE TABLE inbox(message TEXT,email TEXT,created TEXT,name TEXT,id INTEGER PRIMARY KEY);CREATE TABLE media(published INTEGER,bytes BLOB,id TEXT PRIMARY KEY);INSERT INTO inbox VALUES('Legacy message','test@example.org','2020','Sample',1);",
  );
  legacy.close();
  const db = new DatabaseSync(join(data, "site.sqlite"));
  db.prepare("INSERT INTO snapshots(id) VALUES(?)").run(oldId);
  db.exec(
    "WITH RECURSIVE ids(x) AS (VALUES (1) UNION ALL SELECT x+1 FROM ids WHERE x<50) INSERT INTO revisions(kind,value) SELECT 'old','{}' FROM ids",
  );
  db.close();
  server = await start({ BACKUP_KEY: secret });
  const current = await post("workspace");
  const restored = await post("restore", {
    id: oldId,
    version: current.version,
  });
  const state = await post("workspace");
  assert.equal(state.inbox[0].message, "Legacy message");
  assert.equal(state.inbox[0].seen, 0);
  await post("trim", { version: restored.version }, 400);
  const trimmed = await post("trim", {
    version: restored.version,
    confirm: "keep-recent",
  });
  assert.equal(trimmed.storage.revisions, 40);
  assert.equal(trimmed.storage.messages, 1);
  await stop();
  server = await start({ SITE_URL: "https://example.org" });
  assert.equal((await raw("login", { token }, { origin })).status, 503);
  assert.equal(
    (await fetch(origin)).headers.get("strict-transport-security"),
    "max-age=31536000",
  );
  console.log(
    "Passed session binding, revocation, nonce, origin, encrypted snapshot, wrong key, corruption, legacy order, retention and read-only tests",
  );
} finally {
  server.kill();
}
