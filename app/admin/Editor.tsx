"use client";
import { useState, useEffect } from "react";
import { send } from "@/components/Forms";
import { pages } from "@/lib/navigation";
import type { Content } from "@/lib/content";
import { PageFields } from "./Fields";
import "./editor.css";

type Workspace = {
  content: Content;
  inbox: Record<string, string>[];
  media: string[];
};
export function Editor() {
  const [workspace, load] = useState<Workspace>(),
    [error, fail] = useState("");
  useEffect(() => {
    let current = true;
    send("workspace", {})
      .then((data) => {
        if (current) load(data);
      })
      .catch((e) => {
        if (current) fail(String(e));
      });
    return () => {
      current = false;
    };
  }, []);
  return workspace ? (
    <WorkspaceEditor {...workspace} />
  ) : (
    <p role="status">{error || "Loading your draft…"}</p>
  );
}
function WorkspaceEditor({ content, inbox, media }: Workspace) {
  const [draft, change] = useState(content),
    [page, select] = useState("/"),
    [busy, wait] = useState(false),
    [dirty, mark] = useState(false),
    [msg, set] = useState(""),
    [files, update] = useState(media);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function edit(next: Content) {
    change(next);
    mark(true);
    set("");
  }
  async function save(op: "draft" | "publish") {
    if (
      op === "publish" &&
      !confirm("Publish changes across all pages on this local site?")
    )
      return;
    wait(true);
    try {
      await send(op, draft);
      mark(false);
      set(op === "draft" ? "Draft saved" : "Published");
    } catch (e) {
      set(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="workspace">
      <div className="ownerActions">
        <button
          className="btn primary"
          disabled={busy}
          onClick={() => save("draft")}
        >
          Save draft
        </button>
        <button disabled={busy} onClick={() => save("publish")}>
          Publish
        </button>
        <button
          disabled={busy}
          onClick={async () => {
            if (dirty && !confirm("Discard unsaved changes and sign out?"))
              return;
            try {
              await send("logout", {});
              mark(false);
              location.reload();
            } catch (e) {
              set(String(e));
            }
          }}
        >
          Sign out
        </button>
        <span role="status">
          {busy ? "Saving…" : msg || (dirty ? "Unsaved changes" : "")}
        </span>
      </div>
      <div className="ownerLayout">
        <aside aria-label="Edit pages">
          {Object.entries(pages).map(([path, name]) => (
            <button
              key={path}
              aria-pressed={page === path}
              onClick={() => {
                select(path);
                window.scrollTo({ top: 0, behavior: "instant" });
              }}
            >
              {name}
            </button>
          ))}
        </aside>
        <div className="pageEditor">
          <div className="between">
            <h2>{pages[page]}</h2>
            <a href={page} target="_blank" rel="noopener">
              View published ↗
            </a>
          </div>
          <p>
            Save a private draft across all pages. Publish updates the local
            site only.
          </p>
          <fieldset disabled={busy} key={page}>
            <PageFields page={page} draft={draft} edit={edit} />
          </fieldset>
        </div>
      </div>
      <div className="ownerTools">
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
            <a href={f} target="_blank" rel="noopener">
              {f}
            </a>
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
      </div>
    </div>
  );
}
