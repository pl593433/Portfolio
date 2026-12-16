import "server-only";
import {
  chmodSync,
  closeSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  writeFileSync,
  unlinkSync,
  existsSync,
  statSync,
} from "node:fs";
import { join } from "node:path";
import {
  createHash,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { db, dir, id } from "./server";
import { z } from "zod";

const folder = join(dir, "backups");
function filename(key: string, encrypted: boolean) {
  return join(
    folder,
    z
      .string()
      .regex(/^[0-9a-f]{32}$/)
      .parse(key) +
      ".sqlite" +
      (encrypted ? ".enc" : ""),
  );
}
function secret() {
  const value = process.env.BACKUP_KEY;
  if (!value) return;
  if (!/^[0-9a-f]{64}$/i.test(value))
    throw new RangeError("BACKUP_KEY must be 64 hexadecimal characters.");
  return Buffer.from(value, "hex");
}
function chunks(file: string, consume: (piece: Buffer) => void) {
  const handle = openSync(file, "r");
  try {
    const block = Buffer.alloc(1024 * 1024);
    for (let n; (n = readSync(handle, block, 0, block.length, null));)
      consume(block.subarray(0, n));
  } finally {
    closeSync(handle);
  }
}
function checksum(file: string) {
  const h = createHash("sha256");
  chunks(file, (piece) => h.update(piece));
  return h.digest("hex");
}
function temporary(file: string) {
  if (existsSync(file)) unlinkSync(file);
}
export function backup() {
  const key = id(),
    plain = filename(key, false),
    password = secret(),
    target = filename(key, !!password);
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  if (!lstatSync(folder).isDirectory())
    throw new RangeError("Choose a real backup directory.");
  chmodSync(folder, 0o700);
  const sql = db();
  let nonce = "",
    tag = "";
  try {
    sql.prepare("VACUUM INTO ?").run(plain);
    chmodSync(plain, 0o600);
    if (password) {
      nonce = randomBytes(12).toString("hex");
      const cipher = createCipheriv(
        "aes-256-gcm",
        password,
        Buffer.from(nonce, "hex"),
      );
      const fd = openSync(target, "wx", 0o600);
      try {
        chunks(plain, (b) => writeFileSync(fd, cipher.update(b)));
        writeFileSync(fd, cipher.final());
        tag = cipher.getAuthTag().toString("hex");
      } finally {
        closeSync(fd);
      }
    }
    sql
      .prepare(
        "INSERT INTO snapshots(id,digest,nonce,tag,format) VALUES(?,?,?,?,1)",
      )
      .run(key, checksum(target), nonce, tag);
    sql.prepare("INSERT INTO audit(event) VALUES('backup')").run();
  } finally {
    if (password) temporary(plain);
  }
}
const fields = {
  content: ["key", "value"],
  media: ["id", "bytes", "published", "mime"],
  inbox: ["id", "created", "name", "email", "message", "seen"],
};
function plan() {
  const sql = db();
  if (sql.prepare("PRAGMA recovery.quick_check").get()?.quick_check !== "ok")
    throw new RangeError("Snapshot failed its integrity check.");
  return Object.entries(fields).map(([table, columns]) => {
    const actual = sql
      .prepare("PRAGMA recovery.table_info(" + table + ")")
      .all()
      .map((c) => String(c.name));
    if (
      !sql
        .prepare(
          "SELECT 1 FROM recovery.sqlite_schema WHERE type='table' AND name=?",
        )
        .get(table) ||
      actual.some((name) => !columns.includes(name))
    )
      throw new RangeError("Incompatible snapshot table.");
    const projection = columns.map((name) => {
      if (actual.includes(name)) return name;
      if (name === "seen") return "0";
      if (name === "mime") return "'image/webp'";
      throw new RangeError("Required snapshot column missing.");
    });
    return {
      table,
      columns: columns.join(","),
      projection: projection.join(","),
      count: sql.prepare("SELECT COUNT(*) AS n FROM recovery." + table).get()
        ?.n,
    };
  });
}
export function attach(key: string) {
  const sql = db();
  const row = sql.prepare("SELECT * FROM snapshots WHERE id=?").get(key);
  if (!row || Number(row.format) > 1)
    throw new RangeError("Snapshot is unknown or newer than this editor.");
  const file = filename(key, !!row.nonce);
  if (!lstatSync(file, { throwIfNoEntry: false })?.isFile())
    throw new RangeError("Snapshot file unavailable.");
  if (row.digest && checksum(file) !== row.digest)
    throw new RangeError("Snapshot checksum mismatch. No changes made.");
  const plain = row.nonce ? filename(id(), false) : file;
  let attached = false;
  function close() {
    try {
      if (attached) sql.exec("DETACH DATABASE recovery");
    } finally {
      if (row?.nonce) temporary(plain);
    }
  }
  try {
    if (row.nonce) {
      const password = secret();
      if (!password)
        throw new RangeError("Configure the original BACKUP_KEY first.");
      const cipher = createDecipheriv(
        "aes-256-gcm",
        password,
        Buffer.from(String(row.nonce), "hex"),
      );
      cipher.setAuthTag(Buffer.from(String(row.tag), "hex"));
      const fd = openSync(plain, "wx", 0o600);
      try {
        chunks(file, (b) => writeFileSync(fd, cipher.update(b)));
        writeFileSync(fd, cipher.final());
      } catch {
        throw new RangeError(
          "Cannot authenticate the snapshot. Check BACKUP_KEY.",
        );
      } finally {
        closeSync(fd);
      }
    }
    sql.prepare("ATTACH DATABASE ? AS recovery").run(plain);
    attached = true;
    const tables = plan();
    return { tables, close, checked: !!row.digest };
  } catch (error) {
    close();
    throw error;
  }
}
export function usage() {
  const sql = db();
  const totals = sql
    .prepare(
      "SELECT (SELECT count(*) FROM revisions) AS revisions,(SELECT count(*) FROM inbox) AS messages,(SELECT count(*) FROM audit) AS audit,(SELECT coalesce(sum(length(bytes)),0) FROM media) AS mediaBytes,(SELECT count(*) FROM sessions WHERE expires>?) AS sessions",
    )
    .get(Date.now());
  let backupBytes = 0;
  for (const item of sql.prepare("SELECT id,nonce FROM snapshots").all())
    backupBytes +=
      statSync(filename(String(item.id), !!item.nonce), {
        throwIfNoEntry: false,
      })?.size || 0;
  return {
    ...totals,
    backupBytes,
    encrypted: !!process.env.BACKUP_KEY,
    dbBytes: sql
      .prepare(
        "SELECT page_count*page_size AS size FROM pragma_page_count,pragma_page_size",
      )
      .get()?.size,
  };
}
