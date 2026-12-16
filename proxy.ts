import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";

export function proxy(req: NextRequest) {
  const nonce = randomBytes(24).toString("base64");
  const path = req.nextUrl.pathname;
  const preview = path === "/admin/preview";
  const https = process.env.SITE_URL?.startsWith("https://");
  const csp = [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors " + (preview ? "'self'" : "'none'"),
    "img-src 'self' data: blob:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'nonce-" +
      nonce +
      "'" +
      (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  const headers = new Headers(req.headers);
  headers.set("Content-Security-Policy", csp);
  headers.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Frame-Options", preview ? "SAMEORIGIN" : "DENY");
  if (https)
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
  if (/^\/(admin|api)(\/|$)/.test(path))
    response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = { matcher: ["/((?!api|_next/static|_next/image).*)"] };
