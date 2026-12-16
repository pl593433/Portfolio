"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
export async function send(op: string, body: unknown) {
  const r = await fetch("/api?op=" + op, {
    method: "POST",
    headers: { "X-Portfolio": "1" },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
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
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (preview) {
          set("Preview only. No message sent.");
          return;
        }
        const f = e.currentTarget;
        if (busy) return;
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
          set(String(e));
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
      <button className="btn primary" disabled={busy} aria-busy={busy}>
        {busy
          ? login
            ? "Signing in…"
            : "Saving…"
          : login
            ? "Sign in"
            : button}{" "}
        <ArrowUpRight size={17} />
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
