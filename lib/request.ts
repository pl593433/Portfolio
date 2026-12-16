import "server-only";
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { site, owner, hash, id } from "./server";

const clientCookie = "portfolio-browser";
const ephemeral = randomBytes(32);
function mac(data: string) {
  return createHmac("sha256", owner().length >= 32 ? owner() : ephemeral)
    .update(data)
    .digest("hex");
}
function client(req: NextRequest) {
  const value = req.cookies.get(clientCookie)?.value;
  if (!value || !/^([a-f0-9]{32})\.([a-f0-9]{64})$/.test(value)) return;
  const [key, signature] = value.split(".");
  if (timingSafeEqual(hash(signature), hash(mac("browser:" + key)))) return key;
}
function csrf(req: NextRequest, key: string) {
  return mac(
    "csrf:" + key + ":" + (req.cookies.get("session")?.value || "guest"),
  );
}
export function allowed(req: NextRequest) {
  const source = req.headers.get("sec-fetch-site");
  return (
    req.headers.get("host") === new URL(site).host &&
    req.headers.get("x-portfolio") === "1" &&
    (!source || source === "same-origin")
  );
}
export function bootstrap(req: NextRequest) {
  const key = client(req) || id();
  const res = NextResponse.json(
    { csrf: csrf(req, key) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
  res.cookies.set(clientCookie, key + "." + mac("browser:" + key), {
    httpOnly: true,
    secure: site.startsWith("https:"),
    sameSite: "strict",
    path: "/",
    maxAge: 86400,
  });
  return res;
}
export function verifiedClient(req: NextRequest) {
  const key = client(req);
  if (
    key &&
    timingSafeEqual(
      hash(req.headers.get("x-csrf-token") || ""),
      hash(csrf(req, key)),
    )
  )
    return hash(key).toString("hex");
}
