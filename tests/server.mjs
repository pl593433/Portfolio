import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
export const token = randomBytes(32).toString("hex");
export const origin = "http://127.0.0.1:39117";
export const data = mkdtempSync(join(tmpdir(), "vedant-test-"));
export async function start(overrides = {}) {
  mkdirSync("reports", { recursive: true });
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "39117",
    ],
    {
      env: {
        ...process.env,
        DATA_DIR: data,
        BACKUP_KEY: "",
        STORAGE_MODE: "sqlite",
        OWNER_TOKEN: token,
        SITE_URL: origin,
        ...overrides,
      },
      stdio: "inherit",
    },
  );
  process.on("exit", () => server.kill());
  for (let i = 0; i < 70; i++) {
    await new Promise((r) => setTimeout(r, 200));
    if (server.exitCode !== null) throw Error("Server unavailable");
    try {
      if ((await fetch(origin)).ok) return server;
    } catch {}
  }
  server.kill();
  throw Error("No response");
}
export async function requestHeaders(cookie = "") {
  const res = await fetch(origin + "/api?op=csrf", {
    headers: { cookie, "X-Portfolio": "1" },
  });
  if (!res.ok) throw Error("Could not initialize request");
  const client = res.headers.get("set-cookie").split(";")[0];
  return {
    origin,
    "X-Portfolio": "1",
    "X-CSRF-Token": (await res.json()).csrf,
    cookie: [cookie, client].filter(Boolean).join("; "),
  };
}
