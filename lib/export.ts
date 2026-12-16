import "server-only";
import {
  mkdtempSync,
  rmSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { db, read, site } from "./server";
import { referenced } from "./workspace";
import { pages } from "./navigation";
import { z } from "zod";
let building = false;
export async function publicArchive(url: unknown) {
  const base = url
    ? new URL(z.url({ protocol: /^https$/ }).parse(url))
    : new URL(site);
  if (
    base.username ||
    base.password ||
    base.pathname !== "/" ||
    base.search ||
    base.hash
  )
    throw new RangeError("Use only the HTTPS site origin.");
  if (building) throw new RangeError("Another public export is in progress.");
  const work = mkdtempSync(join(tmpdir(), "portfolio-static-"));
  building = true;
  try {
    const sql = db();
    mkdirSync(join(work, "public", "media"), { recursive: true });
    sql.exec("BEGIN");
    try {
      const live = read("public");
      live.settings.contactOpen = false;
      live.articles = live.articles.filter((a) => a.published);
      for (const [key, panel] of Object.entries(live.visual.panels)) {
        if (panel.hidden) live.visual.panels[key] = { hidden: true };
      }
      if (live.visual.footer.hidden) live.visual.footer = { hidden: true };
      const files = new Map<string, string>();
      for (const path of referenced(live)) {
        const id = z
          .string()
          .regex(/^[a-f0-9]{32}$/)
          .parse(path.slice(7));
        const media = sql
          .prepare("SELECT bytes,mime FROM media WHERE id=? AND published=1")
          .get(id);
        if (!media)
          throw new RangeError(
            "Missing published media. Review and publish again.",
          );
        const ext =
          media.mime === "image/webp"
            ? "webp"
            : media.mime === "video/mp4"
              ? "mp4"
              : media.mime === "video/webm"
                ? "webm"
                : null;
        if (!ext) throw new RangeError("Unsupported published media.");
        const asset = path + "." + ext;
        files.set(path, asset);
        writeFileSync(join(work, "public", asset), media.bytes as Uint8Array);
      }
      writeFileSync(
        join(work, "publication.json"),
        JSON.stringify(live, (_, v) =>
          typeof v === "string" ? (files.get(v) ?? v) : v,
        ),
      );
    } finally {
      sql.exec("COMMIT");
    }
    await promisify(execFile)(
      process.execPath,
      [
        join(process.cwd(), "scripts", "public-build.mjs"),
        base.origin,
        ...Object.keys(pages),
      ],
      {
        cwd: work,
        timeout: 240000,
        env: {
          PATH: process.env.PATH,
          HOME: work,
          TMPDIR: work,
          NODE_ENV: "production",
          NEXT_TELEMETRY_DISABLED: "1",
        },
      },
    ).catch(() => {
      throw new RangeError(
        "Static build failed. Verify the Node 24 project installation and local ZIP utility.",
      );
    });
    const bytes = readFileSync(join(work, "portfolio.zip"));
    sql.prepare("INSERT INTO audit(event) VALUES('public export')").run();
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="portfolio-public.zip"',
        "Cache-Control": "private, no-store",
      },
    });
  } finally {
    building = false;
    rmSync(work, { recursive: true, force: true });
  }
}
