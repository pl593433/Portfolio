import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, statSync, chmodSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { schema, draftSchema, seed, Content } from "./content";
// Vercel must never open a local store, even if local settings were copied.
const onVercel =
  process.env.VERCEL === "1" ||
  !!process.env.VERCEL_ENV ||
  !!process.env.VERCEL_URL ||
  !!process.env.AWS_LAMBDA_FUNCTION_NAME;
export const readOnly =
  onVercel || (process.env.STORAGE_MODE ?? "sqlite") !== "sqlite";
export const site = new URL(process.env.SITE_URL || "http://127.0.0.1:3000")
  .origin;
export const dir = process.env.DATA_DIR || ".data";
const file = join(dir, "site.sqlite");
let instance: DatabaseSync;
export function db() {
  if (readOnly) throw new Error("Local persistence disabled");
  if (instance) return instance;
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const sql = new DatabaseSync(file);
  chmodSync(file, 0o600);
  try {
    sql.exec(`PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS content (key TEXT PRIMARY KEY, value TEXT);
 CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, bytes BLOB, published INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS inbox (id INTEGER PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP,name TEXT,email TEXT,message TEXT);
 CREATE TABLE IF NOT EXISTS revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP, value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS snapshots(id TEXT PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS audit (created TEXT DEFAULT CURRENT_TIMESTAMP,event TEXT);
 CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, hits INTEGER, expires INTEGER);
 CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, expires INTEGER);`);
    if (
      !sql
        .prepare("PRAGMA table_info(media)")
        .all()
        .some((c) => c.name === "mime")
    )
      sql.exec(
        "ALTER TABLE media ADD COLUMN mime TEXT NOT NULL DEFAULT 'image/webp'",
      );
    if (
      !sql
        .prepare("PRAGMA table_info(inbox)")
        .all()
        .some((c) => c.name === "seen")
    )
      sql.exec("ALTER TABLE inbox ADD COLUMN seen INTEGER NOT NULL DEFAULT 0");
  } catch (error) {
    sql.close();
    throw error;
  }
  instance = sql;
  return sql;
}
export function storageError(error: unknown) {
  // Never log request bodies, tokens or database values.
  const code =
    error instanceof Error && "code" in error ? error.code : "unknown";
  console.error("Portfolio storage unavailable", code);
}

export function read(key: "draft" | "public", sql = db()): Content {
  const row = sql.prepare("SELECT value FROM content WHERE key=?").get(key);
  if (!row) return key === "draft" ? read("public", sql) : seed;
  const data = draftSchema.parse(JSON.parse(String(row.value)));
  if (key === "draft") return data;
  for (const feature of data.sierra.features) {
    if (feature.status === "Verified" && !feature.evidence)
      feature.status = "Implemented but not independently verified";
  }
  return schema.parse(data);
}
export const published = cache(() => {
  let c = seed;
  let writable = !readOnly;
  if (!readOnly) {
    try {
      // A first visit must not create the directory, schema or a writer.
      statSync(file);
      const reader = new DatabaseSync(file, { readOnly: true });
      try {
        c = read("public", reader);
      } finally {
        reader.close();
      }
    } catch (error) {
      if (!(error instanceof Error && "code" in error)) throw error;
      if (error.code !== "ENOENT") {
        storageError(error);
        writable = false;
      }
    }
  }
  return {
    ...c,
    settings: {
      ...c.settings,
      contactOpen: writable && c.settings.contactOpen,
    },
    articles: c.articles.filter((a) => a.published),
  };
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
    !readOnly &&
    owner().length >= 32 &&
    !!db()
      .prepare("SELECT 1 FROM sessions WHERE key=? AND expires>?")
      .get(await sessionKey(), Date.now())
  );
}
export function retryAfterSeconds(key: string, max: number) {
  const now = Date.now();
  db().prepare("DELETE FROM limits WHERE expires<=?").run(now);
  const row = db()
    .prepare(
      "INSERT INTO limits VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits, expires",
    )
    .get(key, now + 600000);
  return Number(row?.hits) > max
    ? Math.ceil((Number(row?.expires) - now) / 1000)
    : 0;
}
