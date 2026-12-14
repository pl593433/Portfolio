"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Content } from "@/lib/content";
async function send(op: string, body: unknown) {
  const r = await fetch("/api?op=" + op, {
    method: "POST",
    headers: { "X-Portfolio": "1" },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
export function Form({ login = false }: { login?: boolean }) {
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget;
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
          <p>Your details go to a private inbox so I can reply.</p>
        </>
      )}
      <button className="btn primary" disabled={busy}>
        {login ? "Sign in" : "Send message"} <ArrowUpRight size={17} />
      </button>
      <p role="status">{msg}</p>
    </form>
  );
}
export function Editor({
  content,
  inbox,
  media,
}: {
  content: Content;
  inbox: Record<string, string>[];
  media: string[];
}) {
  const keys = Object.keys(content) as (keyof Content)[];
  const [section, select] = useState(keys[0]),
    [msg, set] = useState(""),
    [files, update] = useState(media);
  const [draft, edit] = useState(() =>
    Object.fromEntries(
      keys.map((k) => [k, JSON.stringify(content[k], null, 2)]),
    ),
  );
  async function save(op: string) {
    try {
      const data = Object.fromEntries(
        keys.map((k) => [k, JSON.parse(draft[k])]),
      );
      await send(op, data);
      set(op === "draft" ? "Draft saved" : "Published");
    } catch (e) {
      set(String(e));
    }
  }
  return (
    <>
      <div className="tabs">
        {keys.map((k) => (
          <button
            key={k}
            aria-pressed={section === k}
            onClick={() => select(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <p>
        Edit each section as JSON. Save drafts privately. Publish commits all
        sections together, excluding articles marked unpublished.
      </p>
      <textarea
        className="editor"
        spellCheck={false}
        aria-label="Section JSON"
        value={draft[section]}
        onChange={(e) => edit({ ...draft, [section]: e.target.value })}
      />
      <div className="tabs">
        <button onClick={() => save("draft")}>Save draft</button>
        <button
          onClick={() => {
            if (confirm("Publish all sections?")) save("publish");
          }}
        >
          Publish
        </button>
        <button
          onClick={async () => {
            await send("logout", {});
            location.reload();
          }}
        >
          Sign out
        </button>
      </div>
      <p role="status">{msg}</p>
      <h2>Images</h2>
      <p>
        Upload a public-safe image, then paste its path into an image field.
        Only referenced images become public on publish.
      </p>
      <input
        aria-label="Upload image"
        type="file"
        accept="image/jpeg,image/webp,image/png"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (file)
            try {
              const { path } = await send("upload", file);
              update([...files, path]);
            } catch (e) {
              set(String(e));
            }
        }}
      />
      {files.map((f) => (
        <div key={f}>
          <a href={f}>{f}</a>
          <button
            onClick={async () => {
              if (confirm("Remove if unpublished? Save draft first.")) {
                await send("remove", { id: f.split("/").pop() });
                location.reload();
              }
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <h2>Inbox</h2>
      {!inbox.length && <p>No messages.</p>}
      {inbox.map((m) => (
        <details key={m.id}>
          <summary>
            {m.created} · {m.name}
          </summary>
          <p>{m.email}</p>
          <p>{m.message}</p>
          <button
            onClick={async () => {
              if (
                confirm("Delete this message and reload? Save edits first.")
              ) {
                await send("delete", { id: m.id });
                location.reload();
              }
            }}
          >
            Delete
          </button>
        </details>
      ))}
    </>
  );
}
