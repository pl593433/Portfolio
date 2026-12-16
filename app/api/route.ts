import { attach } from "@/lib/backups";
import { publicArchive } from "@/lib/export";
import { allowed, bootstrap, verifiedClient } from "@/lib/request";
import { videoType } from "@/lib/video";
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
import { draftSchema } from "@/lib/content";
import { workspace, manage } from "@/lib/workspace";
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
export function GET(req: NextRequest) {
  if (
    readOnly ||
    !allowed(req) ||
    req.nextUrl.searchParams.get("op") !== "csrf"
  )
    return fail("Unavailable.", 403);
  return bootstrap(req);
}
export async function POST(req: NextRequest) {
  if (readOnly)
    return fail("This deployment is read-only. Nothing was saved.", 503);
  try {
    return await handleWrite(req);
  } catch (error) {
    if (error instanceof z.ZodError)
      return fail("Check the saved content format.", 422);
    storageError(error);
    return fail("Storage unavailable. Please try again later.", 503);
  }
}
async function handleWrite(req: NextRequest) {
  if (req.headers.get("origin") !== new URL(site).origin || !allowed(req))
    return fail("Check site origin.", 403);
  const op = req.nextUrl.searchParams.get("op") || "";
  const guest = ["login", "contact"].includes(op);
  if (!guest && !(await authorized())) return fail("Sign in again.", 401);
  const client = verifiedClient(req);
  if (!client) return fail("Refresh the page to renew this request.", 403);
  if (op === "workspace") {
    return NextResponse.json(workspace(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  const max = guest ? 32000 : op === "upload" ? 32000000 : 1000000;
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
    const key = op + ":" + client;
    if (guest) {
      const login = op === "login";
      const globalWait = retryAfterSeconds(
        "total:" + op,
        login ? 60 : 30,
        60000,
      );
      const seconds =
        globalWait ||
        retryAfterSeconds(key, login ? 8 : 5, login ? 60000 : 600000);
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
    if (!body || typeof body !== "object" || Array.isArray(body))
      return fail("Invalid request.");
    const audit = sql.prepare("INSERT INTO audit(event) VALUES (?)");
    if (op === "inspect") {
      const recovery = attach(z.string().parse(body.id));
      try {
        return NextResponse.json(
          {
            checked: recovery.checked,
            counts: Object.fromEntries(
              recovery.tables.map((t) => [t.table, t.count]),
            ),
          },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      } finally {
        recovery.close();
      }
    }
    if (op === "export") return await publicArchive(body.url);
    if (op === "validate")
      return NextResponse.json(
        { content: draftSchema.parse(body.content) },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    if (op === "contact") {
      const live = read("public");
      if (
        !live.settings.contactOpen ||
        live.visual.panels["/contact#Form"]?.hidden ||
        body.website
      )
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
      audit.run("login");
      ok.cookies.set("session", token, {
        httpOnly: true,
        secure: site.startsWith("https:"),
        sameSite: "strict",
        maxAge: 14400,
        path: "/",
      });
    } else if (op === "revoke") {
      sql.prepare("DELETE FROM sessions WHERE key<>?").run(await sessionKey());
    } else if (op === "logout") {
      sql.prepare("DELETE FROM sessions WHERE key=?").run(await sessionKey());
      ok.cookies.delete("session");
    } else if (op === "seen") {
      sql
        .prepare("UPDATE inbox SET seen=? WHERE id=?")
        .run(
          Number(z.boolean().parse(body.seen)),
          z.number().int().parse(body.id),
        );
    } else if (op === "delete") {
      sql
        .prepare("DELETE FROM inbox WHERE id=?")
        .run(z.number().int().parse(body.id));
    } else if (op === "upload") {
      const video = videoType(bytes);
      let output = bytes;
      if (!video) {
        if (bytes.length > 5000000) return fail("Image limit is 5 MB.", 413);
        try {
          const image = sharp(bytes, { limitInputPixels: 20000000 });
          if (
            !["jpeg", "png", "webp"].includes(
              (await image.metadata()).format || "",
            )
          )
            return fail("Use PNG, JPEG, WebP, WebM or MP4.");
          output = await image
            .rotate()
            .resize({ width: 2400, withoutEnlargement: true })
            .webp()
            .toBuffer();
        } catch {
          return fail("Invalid image or unsupported video.");
        }
      }
      const key = id();
      sql
        .prepare("INSERT INTO media(id,bytes,mime) VALUES (?,?,?)")
        .run(key, output, video || "image/webp");
      audit.run("uploaded " + key);
      return NextResponse.json({ path: "/media/" + key, video: !!video });
    } else if (op === "remove") {
      if (
        !sql
          .prepare(
            "DELETE FROM media WHERE id=? AND published=0 AND NOT EXISTS (SELECT 1 FROM content WHERE instr(value,'/media/'||?)>0) AND NOT EXISTS (SELECT 1 FROM revisions WHERE instr(value,'/media/'||?)>0)",
          )
          .run(
            ...Array(3).fill(
              z
                .string()
                .regex(/^[a-f0-9]{32}$/)
                .parse(body.id),
            ),
          ).changes
      )
        return fail(
          "Only unreferenced private uploads can be removed. Check saved drafts and revisions.",
          409,
        );
    } else if (
      ["draft", "publish", "backup", "restore", "rollback", "trim"].includes(op)
    ) {
      const result = manage(op, body);
      if (!result)
        return fail(
          "Another tab saved changes. Export your edits before reloading.",
          409,
        );
      return NextResponse.json(result, {
        headers: { "Cache-Control": "private, no-store" },
      });
    } else return fail("Unknown operation.");
    audit.run(op);
    return ok;
  } catch (e) {
    if (e instanceof RangeError) return fail(e.message);
    if (e instanceof Error && "code" in e) throw e;
    return fail(
      e instanceof z.ZodError
        ? e.issues.map((i) => i.path.join(".") + " " + i.message).join(" · ")
        : "Could not save. Check the submitted data.",
    );
  }
}
