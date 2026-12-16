import "server-only";
import { chmodSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { db, dir, read, id } from "./server";
import { schema, draftSchema, type Content } from "./content";

function revision() {
  return Number(
    db().prepare("SELECT coalesce(max(id),0) AS version FROM revisions").get()
      ?.version,
  );
}
function history() {
  const sql = db();
  return {
    version: revision(),
    revisions: sql
      .prepare(
        "SELECT id,kind,created FROM revisions ORDER BY id DESC LIMIT 40",
      )
      .all(),
    backups: sql
      .prepare("SELECT id,created FROM snapshots ORDER BY rowid DESC")
      .all(),
  };
}
export function workspace() {
  const sql = db();
  sql.exec("BEGIN");
  try {
    return {
      content: read("draft"),
      ...history(),
      inbox: sql
        .prepare(
          "SELECT id,created,name,email,message,seen FROM inbox ORDER BY id DESC",
        )
        .all(),
      videos: sql
        .prepare("SELECT id FROM media WHERE mime LIKE 'video/%'")
        .all()
        .map((r) => "/media/" + r.id),
      media: sql
        .prepare("SELECT id FROM media")
        .all()
        .map((r) => "/media/" + r.id),
    };
  } finally {
    sql.exec("COMMIT");
  }
}
function snapshotPath(key: string) {
  return join(
    dir,
    "backups",
    z
      .string()
      .regex(/^[a-f0-9]{32}$/)
      .parse(key) + ".sqlite",
  );
}
function backup() {
  const key = id(),
    file = snapshotPath(key);
  mkdirSync(join(dir, "backups"), { recursive: true, mode: 0o700 });
  const sql = db();
  sql.prepare("VACUUM INTO ?").run(file);
  chmodSync(file, 0o600);
  sql.prepare("INSERT INTO snapshots(id) VALUES(?)").run(key);
  sql.prepare("INSERT INTO audit(event) VALUES('backup')").run();
}
function referenced(content: Content) {
  const { profile, sierra, projects, articles } = content;
  return new Set(
    [
      ...Object.values(content.visual.panels).flatMap((p) =>
        p.hidden || !p.media
          ? []
          : [p.media.src, p.media.mobile, p.media.poster],
      ),
      profile.resume,
      profile.github,
      profile.linkedin,
      sierra.screenshot,
      sierra.video,
      ...projects.flatMap((p) => [
        p.image,
        p.demo,
        p.repo,
        ...(p.gallery || []),
      ]),
      ...articles.flatMap((a) => [a.figure, ...a.sources]),
    ].filter((v): v is string => !!v?.startsWith("/media/")),
  );
}
function publish(content: Content) {
  const sql = db();
  const visible = schema.parse({
    ...content,
    articles: content.articles.filter((a) => a.published),
  });
  const kind = sql.prepare("SELECT mime FROM media WHERE id=?");
  for (const panel of Object.values(visible.visual.panels)) {
    if (panel.hidden) {
      delete panel.media;
      continue;
    }
    const clip = panel.media;
    if (!clip) continue;
    if (!clip.alt.trim())
      throw new RangeError("Describe the section media before publishing.");
    for (const [index, path] of [
      clip.src,
      clip.mobile,
      clip.poster,
    ].entries()) {
      if (!path) continue;
      const mime = kind.get(path.slice(7))?.mime;
      if (
        !mime ||
        String(mime).startsWith("video/") !== (index !== 2 && clip.video)
      )
        throw new RangeError("Check media types and poster image.");
    }
    if (clip.video && clip.poster === clip.src)
      throw new RangeError("Use an image poster.");
  }
  sql
    .prepare("INSERT OR REPLACE INTO content VALUES ('public',?)")
    .run(JSON.stringify(visible));
  sql.exec("UPDATE media SET published=0");
  const expose = sql.prepare("UPDATE media SET published=1 WHERE id=?");
  for (const path of referenced(visible)) {
    if (!expose.run(path.slice(7)).changes)
      throw new RangeError(
        "A referenced upload is missing. Replace it before publishing.",
      );
  }
}
export function manage(op: string, body: Record<string, unknown>) {
  const sql = db();
  if (body.version !== revision()) return null;
  if (op === "backup") {
    backup();
    return history();
  }
  const restoring = op === "restore";
  if (restoring) {
    const key = z.string().parse(body.id);
    const file = snapshotPath(key);
    if (
      !sql.prepare("SELECT 1 FROM snapshots WHERE id=?").get(key) ||
      !statSync(file).isFile()
    )
      throw new RangeError("Backup unavailable.");
    backup();
    sql.prepare("ATTACH DATABASE ? AS recovery").run(file);
  }
  try {
    sql.exec("BEGIN IMMEDIATE");
    try {
      if (body.version !== revision()) {
        sql.exec("ROLLBACK");
        return null;
      }
      const record = sql.prepare(
        "INSERT INTO revisions(kind,value) VALUES(?,?)",
      );
      if (!revision()) {
        const current = JSON.stringify(read("draft")),
          live = JSON.stringify(read("public"));
        if (live !== current) record.run("Initial publication", live);
        record.run("Initial draft", current);
      }
      let content: Content;
      if (restoring) {
        if (
          sql.prepare("PRAGMA recovery.quick_check").get()?.quick_check !== "ok"
        )
          throw new RangeError("Backup check failed.");
        for (const table of ["content", "media", "inbox"]) {
          if (
            table === "media" &&
            !sql
              .prepare("PRAGMA recovery.table_info(media)")
              .all()
              .some((c) => c.name === "mime")
          ) {
            sql.exec(
              "DELETE FROM main.media; INSERT INTO main.media(id,bytes,published) SELECT id,bytes,published FROM recovery.media",
            );
            continue;
          }
          sql.exec(
            "DELETE FROM main." +
              table +
              "; INSERT INTO main." +
              table +
              " SELECT * FROM recovery." +
              table,
          );
        }
        content = read("draft");
        publish(read("public"));
      } else {
        let input = body.content;
        if (op === "rollback") {
          const row = sql
            .prepare("SELECT value FROM revisions WHERE id=?")
            .get(z.number().int().parse(body.id));
          if (!row) throw new RangeError("Revision unavailable.");
          input = JSON.parse(String(row.value));
        }
        content = draftSchema.parse(input);
        sql
          .prepare("INSERT OR REPLACE INTO content VALUES('draft',?)")
          .run(JSON.stringify(content));
        if (op === "publish") publish(content);
      }
      record.run(op, JSON.stringify(content));
      sql.prepare("INSERT INTO audit(event) VALUES (?)").run(op);
      const result = { ...history(), content };
      sql.exec("COMMIT");
      return result;
    } catch (error) {
      sql.exec("ROLLBACK");
      throw error;
    }
  } finally {
    if (restoring) sql.exec("DETACH DATABASE recovery");
  }
}
