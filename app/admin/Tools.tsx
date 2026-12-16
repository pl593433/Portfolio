import { useState } from "react";
import { send } from "@/components/Forms";
export type Message = {
  id: number;
  name: string;
  email: string;
  message: string;
  created: string;
  seen: number;
};
export function Tools({
  media: files,
  videos,
  update,
  video,
  apply,
  target,
  draft,
  busy,
  inbox,
  report,
}: {
  media: string[];
  videos: string[];
  target: string;
  busy: boolean;
  draft: unknown;
  update: React.Dispatch<React.SetStateAction<string[]>>;
  video: React.Dispatch<React.SetStateAction<string[]>>;
  apply: (src: string, isVideo: boolean) => void;
  inbox: Message[];
  report: (s: string) => void;
}) {
  const [uploading, upload] = useState(false),
    [messages, set] = useState(inbox),
    [search, query] = useState(""),
    [unread, filter] = useState(false);
  const visible = messages.filter(
    (m) =>
      (!unread || !m.seen) &&
      [m.name, m.email, m.message]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <div className="ownerTools">
      <h2 id="assets">Media library</h2>
      <p>
        Images up to 5 MB · JPEG, PNG, WebP. Video up to 32 MB · WebM or MP4.
        Upload privately, preview here and apply to {target}. Add alternative
        text before publishing.
      </p>
      <input
        aria-label="Upload image or video"
        disabled={busy || uploading}
        type="file"
        accept="image/jpeg,image/webp,image/png,video/webm,video/mp4"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > (file.type.startsWith("video/") ? 32000000 : 5000000))
            return report("This file is too large.");
          upload(true);
          try {
            const result = await send("upload", file);
            update((prev) => [result.path, ...prev]);
            if (result.video) video((prev) => [result.path, ...prev]);
            report("Private upload ready");
          } catch (error) {
            report(String(error));
          } finally {
            upload(false);
          }
        }}
      />
      {uploading && <p role="status">Processing file…</p>}
      {files.map((f) => (
        <div key={f} className="upload">
          {videos.includes(f) ? (
            <video
              controls
              playsInline
              preload="metadata"
              width="260"
              src={f}
            />
          ) : (
            <img width="160" loading="lazy" src={f} alt="Uploaded preview" />
          )}
          <a href={f} target="_blank" rel="noopener">
            {f}
          </a>
          <button disabled={busy} onClick={() => apply(f, videos.includes(f))}>
            Use in {target}
          </button>
          <button
            disabled={busy || JSON.stringify(draft).includes(f)}
            onClick={async () => {
              if (!confirm("Delete this unused private upload permanently?"))
                return;
              try {
                await send("remove", { id: f.slice(7) });
                update((prev) => prev.filter((path) => path !== f));
                video((prev) => prev.filter((path) => path !== f));
              } catch (error) {
                report(String(error));
              }
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <h2>Inbox</h2>
      <label>
        Search messages
        <input
          type="search"
          value={search}
          onChange={(e) => query(e.target.value)}
        />
      </label>
      <label>
        Unread only
        <input
          type="checkbox"
          checked={unread}
          onChange={(e) => filter(e.target.checked)}
        />
      </label>
      {!visible.length && <p>No messages to show.</p>}
      {visible.map((m) => (
        <details key={m.id}>
          <summary>
            {m.seen ? "Read" : "Unread"} · {m.created} · {m.name}
          </summary>
          <p>{m.email}</p>
          <p>{m.message}</p>
          <button
            onClick={async () => {
              try {
                await send("seen", { id: m.id, seen: !m.seen });
                set((prev) =>
                  prev.map((a) =>
                    a.id === m.id ? { ...a, seen: Number(!m.seen) } : a,
                  ),
                );
              } catch (error) {
                report(String(error));
              }
            }}
          >
            Mark {m.seen ? "unread" : "read"}
          </button>
          <button
            onClick={async () => {
              if (!confirm("Delete this message?")) return;
              try {
                await send("delete", { id: m.id });
                set((prev) => prev.filter((a) => a.id !== m.id));
              } catch (error) {
                report(String(error));
              }
            }}
          >
            Delete
          </button>
        </details>
      ))}
    </div>
  );
}
