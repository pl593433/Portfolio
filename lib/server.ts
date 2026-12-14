import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { schema, seed, Content } from "./content";
export const site = process.env.SITE_URL || "http://127.0.0.1:3000";
let instance: DatabaseSync;
export function db() {
  if (instance) return instance;
  const dir = process.env.DATA_DIR || ".data";
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const sql = new DatabaseSync(join(dir, "site.sqlite"));
  sql.exec(`PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS content (key TEXT PRIMARY KEY, value TEXT);
 CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, bytes BLOB, published INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS inbox (id INTEGER PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP,name TEXT,email TEXT,message TEXT);
 CREATE TABLE IF NOT EXISTS audit (created TEXT DEFAULT CURRENT_TIMESTAMP,event TEXT);
 CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, hits INTEGER, expires INTEGER);
 CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, expires INTEGER);`);
  instance = sql;
  return sql;
}
export function read(key: string): Content {
  const row = db().prepare("SELECT value FROM content WHERE key=?").get(key);
  return row
    ? schema.parse(JSON.parse(String(row.value)))
    : key === "draft"
      ? read("public")
      : seed;
}
export const published = cache(() => {
  const c = read("public");
  return { ...c, articles: c.articles.filter((a) => a.published) };
});
export const hash = (s: string) => createHash("sha256").update(s).digest();
export const id = () => randomBytes(16).toString("hex");
export const owner = () => process.env.OWNER_TOKEN || "";
export const sessionKey = async () =>
  hash(
    owner() + ":" + ((await cookies()).get("session")?.value || ""),
  ).toString("hex");
export async function authorized() {
  return (
    owner().length >= 32 &&
    !!db()
      .prepare("SELECT 1 FROM sessions WHERE key=? AND expires>?")
      .get(await sessionKey(), Date.now())
  );
}
export function limit(key: string, max: number) {
  const now = Date.now();
  db().prepare("DELETE FROM limits WHERE expires<=?").run(now);
  const row = db()
    .prepare(
      "INSERT INTO limits VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits",
    )
    .get(key, now + 600000);
  return Number(row?.hits) > max;
}
