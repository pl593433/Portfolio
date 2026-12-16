import "server-only";
import { backup, attach, usage } from "./backups";
import { db, read } from "./server";
import { z } from "zod";

import { hasProjectData } from "./project-edit";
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
    storage: usage(),
    revisions: sql
      .prepare(
        "SELECT id,kind,created FROM revisions ORDER BY id DESC LIMIT 40",
      )
      .all(),
    backups: sql
      .prepare(
        "SELECT id,created,nonce IS NOT NULL AND nonce<>'' AS encrypted,digest IS NOT NULL AS checked FROM snapshots ORDER BY rowid DESC",
      )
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
export function referenced(content: Content) {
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
  if (op === "trim") {
    if (body.confirm !== "keep-recent")
      throw new RangeError("Confirm history cleanup first.");
    backup();
    sql.exec("BEGIN IMMEDIATE");
    try {
      if (body.version !== revision()) {
        sql.exec("ROLLBACK");
        return null;
      }
      sql.exec(
        "DELETE FROM revisions WHERE id NOT IN (SELECT id FROM revisions ORDER BY id DESC LIMIT 40); DELETE FROM audit WHERE rowid NOT IN (SELECT rowid FROM audit ORDER BY rowid DESC LIMIT 999); DELETE FROM sessions WHERE expires<=unixepoch()*1000; DELETE FROM limits WHERE expires<=unixepoch()*1000; INSERT INTO audit(event) VALUES('history cleanup'); COMMIT",
      );
    } catch (error) {
      sql.exec("ROLLBACK");
      throw error;
    }
    return history();
  }
  if (op === "backup") {
    backup();
    return history();
  }
  const restoring = op === "restore";
  const recovery = restoring ? attach(z.string().parse(body.id)) : undefined;
  try {
    if (recovery) backup();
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
      if (recovery) {
        for (const { table, columns, projection } of recovery.tables) {
          sql.exec(
            `DELETE FROM main.${table}; INSERT INTO main.${table}(${columns}) SELECT ${projection} FROM recovery.${table}`,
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
        if (op === "publish")
          content.projects = content.projects.filter(hasProjectData);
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
    recovery?.close();
  }
}
