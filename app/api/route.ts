import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import sharp from "sharp";
import {
  readOnly,
  storageError,
  authorized,
  db,
  hash,
  id,
  retryAfterSeconds,
  owner,
  read,
  sessionKey,
  site,
} from "@/lib/server";
import { schema } from "@/lib/content";
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
export async function POST(req: NextRequest) {
  if (readOnly)
    return fail("This deployment is read-only. Nothing was saved.", 503);
  try {
    return await handleWrite(req);
  } catch (error) {
    if (!(error instanceof Error && "code" in error)) throw error;
    storageError(error);
    return fail("Storage unavailable. Please try again later.", 503);
  }
}
async function handleWrite(req: NextRequest) {
  if (
    req.headers.get("origin") !== new URL(site).origin ||
    req.headers.get("x-portfolio") !== "1"
  )
    return fail("Check site origin.", 403);
  const op = req.nextUrl.searchParams.get("op") || "";
  const guest = ["login", "contact"].includes(op);
  if (!guest && !(await authorized())) return fail("Sign in again.", 401);
  if (op === "workspace") {
    return NextResponse.json(
      {
        content: read("draft"),
        inbox: db()
          .prepare(
            "SELECT id, created, name, email, message FROM inbox ORDER BY id DESC",
          )
          .all(),
        media: db()
          .prepare("SELECT id FROM media")
          .all()
          .map((r) => "/media/" + r.id),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const max = guest ? 32000 : op === "upload" ? 5000000 : 1000000;
  if (!req.body || Number(req.headers.get("content-length")) > max)
    return fail("Invalid size.", 413);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = req.body.getReader();
  while (true) {
    const { done, value: chunk } = await reader.read();
    if (done) break;
    size += chunk.length;
    if (size > max) return fail("Too large.", 413);
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  const sql = db();
  const ok = NextResponse.json({ ok: true });
  try {
    const client =
      process.env.TRUST_PROXY === "true"
        ? req.headers.get("x-real-ip") || "local"
        : "local";
    const key = guest ? op + hash(client).toString("hex") : "";
    if (guest) {
      const seconds = retryAfterSeconds(key, op === "login" ? 8 : 5);
      if (seconds) {
        const response = fail(
          `Too many attempts. Try again in ${seconds} second${seconds === 1 ? "" : "s"}.`,
          429,
        );
        response.headers.set("Retry-After", String(seconds));
        return response;
      }
    }
    const body = op === "upload" ? {} : JSON.parse(bytes.toString());
    const audit = sql.prepare("INSERT INTO audit(event) VALUES (?)");
    if (op === "contact") {
      if (!read("public").settings.contactOpen || body.website)
        return fail("Form unavailable.");
      const m = z
        .object({
          name: z.string().trim().min(1).max(100),
          email: z.email().max(254),
          message: z.string().trim().min(5).max(3000),
        })
        .parse(body);
      sql
        .prepare("INSERT INTO inbox(name,email,message) VALUES (?,?,?)")
        .run(m.name, m.email, m.message);
      return ok;
    }
    if (op === "login") {
      if (
        owner().length < 32 ||
        typeof body.token !== "string" ||
        !timingSafeEqual(hash(owner()), hash(body.token))
      ) {
        audit.run("failed login");
        return fail("Access denied.", 401);
      }
      sql.prepare("DELETE FROM limits WHERE key=?").run(key);
      const token = id() + id();
      sql.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
      sql
        .prepare("INSERT INTO sessions VALUES (?,?)")
        .run(
          hash(owner() + ":" + token).toString("hex"),
          Date.now() + 14400000,
        );
      ok.cookies.set("session", token, {
        httpOnly: true,
        secure: site.startsWith("https:"),
        sameSite: "strict",
        maxAge: 14400,
        path: "/",
      });
    } else if (op === "logout") {
      sql.prepare("DELETE FROM sessions WHERE key=?").run(await sessionKey());
      ok.cookies.delete("session");
    } else if (op === "delete") {
      sql
        .prepare("DELETE FROM inbox WHERE id=?")
        .run(z.number().int().parse(body.id));
    } else if (op === "upload") {
      if (
        !["jpeg", "png", "webp"].includes(
          (await sharp(bytes, { limitInputPixels: 20000000 }).metadata())
            .format || "",
        )
      )
        return fail("Use PNG, JPEG or WebP.");
      const key = id();
      sql
        .prepare("INSERT INTO media(id,bytes) VALUES (?,?)")
        .run(
          key,
          await sharp(bytes)
            .rotate()
            .resize({ width: 2400, withoutEnlargement: true })
            .webp()
            .toBuffer(),
        );
      audit.run("uploaded " + key);
      return NextResponse.json({ path: "/media/" + key });
    } else if (op === "remove") {
      sql
        .prepare("DELETE FROM media WHERE id=? AND published=0")
        .run(z.string().parse(body.id));
    } else if (op === "draft" || op === "publish") {
      const content = schema.parse(body);
      sql.exec("BEGIN IMMEDIATE");
      try {
        const save = sql.prepare("INSERT OR REPLACE INTO content VALUES (?,?)");
        save.run("draft", JSON.stringify(content));
        if (op === "publish") {
          const visible = {
            ...content,
            articles: content.articles.filter((a) => a.published),
          };
          save.run("public", JSON.stringify(visible));
          sql.exec("UPDATE media SET published=0");
          for (const match of JSON.stringify(visible).matchAll(
            /\/media\/([a-f0-9]{32})/g,
          ))
            sql
              .prepare("UPDATE media SET published=1 WHERE id=?")
              .run(match[1]);
        }
        sql.exec("COMMIT");
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    } else return fail("Unknown operation.");
    audit.run(op);
    return ok;
  } catch (e) {
    if (e instanceof Error && "code" in e) throw e;
    return fail(
      e instanceof z.ZodError
        ? e.issues.map((i) => i.path.join(".") + " " + i.message).join(" · ")
        : "Could not save. Check the submitted data.",
    );
  }
}
