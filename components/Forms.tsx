"use client";
import { useState, useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
let pending: Promise<string> | undefined;
async function issue() {
  const response = await fetch("/api?op=csrf", {
    cache: "no-store",
    headers: { "X-Portfolio": "1" },
  });
  if (!response.ok) throw Error("Check the local site address and refresh.");
  return (await response.json()).csrf as string;
}
export async function request(op: string, body: unknown) {
  pending ??= issue().finally(() => {
    pending = undefined;
  });
  const csrf = await pending;
  const response = await fetch("/api?op=" + op, {
    method: "POST",
    headers: { "X-Portfolio": "1", "X-CSRF-Token": csrf },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  if (!response.ok)
    throw Object.assign(new Error((await response.json()).error), {
      retry: Number(response.headers.get("retry-after")),
    });
  return response;
}
export async function send(op: string, body: unknown) {
  return (await request(op, body)).json();
}
export function Form({
  login = false,
  preview = false,
  button = "Send message",
  hint = "Your details go to a private inbox so I can reply.",
}: {
  login?: boolean;
  preview?: boolean;
  button?: string;
  hint?: string;
}) {
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  const [seconds, count] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => count(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (preview) {
          set("Preview only. No message sent.");
          return;
        }
        const f = e.currentTarget;
        if (busy || seconds) return;
        set("");
        wait(true);
        try {
          await send(
            login ? "login" : "contact",
            Object.fromEntries(new FormData(f)),
          );
          if (login) location.reload();
          else {
            f.reset();
            set("Message saved in Vedant’s inbox.");
          }
        } catch (e) {
          if (e instanceof Error && "retry" in e && Number(e.retry)) {
            count(Number(e.retry));
            set("");
          } else set(String(e));
        } finally {
          wait(false);
        }
      }}
    >
      {login ? (
        <label>
          Owner token
          <input
            name="token"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
      ) : (
        <>
          <label>
            Name
            <input name="name" autoComplete="name" maxLength={100} required />
          </label>
          <label>
            Email
            <input
              name="email"
              autoComplete="email"
              type="email"
              maxLength={254}
              required
            />
          </label>
          <input hidden name="website" tabIndex={-1} autoComplete="off" />
          <label>
            Message
            <textarea name="message" minLength={5} maxLength={3000} required />
          </label>
          <p>{hint}</p>
        </>
      )}
      <button
        className="btn primary"
        disabled={busy || seconds > 0}
        aria-busy={busy}
      >
        {busy
          ? login
            ? "Signing in…"
            : "Saving…"
          : login
            ? "Sign in"
            : button}{" "}
        <ArrowUpRight size={17} />
      </button>
      <p role="status">
        {seconds ? `Too many attempts. Retry in ${seconds}s.` : msg}
      </p>
    </form>
  );
}
