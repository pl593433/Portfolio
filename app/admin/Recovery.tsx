import { useRef } from "react";
import { send } from "@/components/Forms";
import type { Content } from "@/lib/content";
export type History = {
  version: number;
  revisions: { id: number; kind: string; created: string }[];
  storage: {
    dbBytes: number;
    backupBytes: number;
    mediaBytes: number;
    revisions: number;
    audit: number;
    messages: number;
    sessions: number;
    encrypted: boolean;
  };
  backups: {
    id: string;
    created: string;
    encrypted: number;
    checked: number;
  }[];
};
function Outline({ value }: { value: unknown }) {
  if (value == null || value === "") return <em>Unset</em>;
  if (typeof value !== "object") return <span>{String(value)}</span>;
  return (
    <dl>
      {Object.entries(value).map(([key, item]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>
            <Outline value={item} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function Recovery({
  draft,
  history,
  save,
  edit,
  report,
  busy,
  dirty,
}: {
  draft: Content;
  history: History;
  save: (
    op: "backup" | "restore" | "rollback" | "trim",
    id?: string | number,
  ) => void;
  edit: (draft: Content) => void;
  report: (s: string) => void;
  busy: boolean;
  dirty: boolean;
}) {
  const { storage } = history;
  const size = (bytes: number) => (bytes / 1048576).toFixed(2) + " MiB";
  const preview = useRef<HTMLDialogElement>(null);
  return (
    <details className="recovery">
      <summary>Draft preview, history and backups</summary>
      <p>
        Preview includes unpublished fields. JSON contains private content and
        media paths. Keep it local. Database snapshots include saved content,
        images and inbox.
      </p>
      <div className="recordActions">
        <button onClick={() => preview.current?.showModal()}>
          Preview draft
        </button>
        <button
          onClick={() => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(draft, null, 2)], {
                type: "application/json",
              }),
            );
            a.download = "vedant-private-draft.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }}
        >
          Export JSON
        </button>
        <button disabled={busy} onClick={() => save("backup")}>
          Back up database
        </button>
      </div>
      <dialog ref={preview} aria-label="Private content preview">
        <button onClick={() => preview.current?.close()}>Close preview</button>
        <h2>{draft.profile.name}</h2>
        <p>
          {draft.copy.role} · {draft.copy.aspiration}
        </p>
        <p>{draft.profile.intro}</p>
        {Object.entries(draft).map(([key, value]) => (
          <details key={key}>
            <summary>{key}</summary>
            <Outline value={value} />
          </details>
        ))}
      </dialog>
      <label>
        Import draft JSON
        <input
          disabled={busy || dirty}
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file || !confirm("Load this file into the editor for review?"))
              return;
            try {
              if (file.size > 1000000) throw Error("File exceeds 1 MB.");
              const result = await send("validate", {
                content: JSON.parse(await file.text()),
              });
              edit(result.content);
              report("Imported for review. Save to keep these changes.");
            } catch (error) {
              report(String(error));
            }
          }}
        />
      </label>
      {dirty && (
        <p>Save your current edits before importing or restoring content.</p>
      )}
      <h3>Local storage and sessions</h3>
      <p>
        Database {size(storage.dbBytes)} including {size(storage.mediaBytes)} of
        media · Snapshots {size(storage.backupBytes)} · {storage.messages}{" "}
        messages · {storage.revisions} revisions · {storage.audit} audit events
        · {storage.sessions} active sessions. Counts refresh when the workspace
        loads or saves.
      </p>
      <p>
        {storage.encrypted
          ? "Snapshot encryption configured. Keep your original key safe."
          : "New snapshots are unencrypted. Set a separate BACKUP_KEY to encrypt future snapshots."}
      </p>
      <div className="recordActions">
        <button
          disabled={busy}
          onClick={async () => {
            if (!confirm("Sign out every other owner session?")) return;
            try {
              await send("revoke", {});
              report("Other sessions signed out");
            } catch (error) {
              report(String(error));
            }
          }}
        >
          Sign out other sessions
        </button>
        <button
          disabled={
            busy || dirty || (storage.revisions <= 40 && storage.audit <= 1000)
          }
          onClick={() => {
            if (
              confirm(
                "Save a snapshot, then permanently remove older history from the active database? Keep the latest 40 revisions and 1,000 audit events. In-app restore does not reimport history. Messages and media stay untouched.",
              )
            )
              save("trim");
          }}
        >
          Trim older history
        </button>
      </div>
      <h3>Revision history</h3>
      <p>
        Rolling back loads an earlier version into the private draft. Publish
        separately.
      </p>
      {history.revisions.map((r) => (
        <div className="between" key={r.id}>
          <span>
            #{r.id} · {r.kind} · {r.created} UTC
          </span>
          <button
            disabled={busy || dirty}
            onClick={() => {
              if (confirm("Restore revision " + r.id + " as a new draft?"))
                save("rollback", r.id);
            }}
          >
            Roll back
          </button>
        </div>
      ))}
      <h3>Saved database snapshots</h3>
      {history.backups.map((b) => (
        <div className="between" key={b.id}>
          <span>
            {b.created} UTC · {b.id.slice(0, 6)} ·{" "}
            {b.encrypted ? "Encrypted" : "Unencrypted"} ·{" "}
            {b.checked ? "Checksum recorded" : "Legacy"}
          </span>
          <button
            disabled={busy || dirty}
            onClick={async () => {
              try {
                const { counts, checked } = await send("inspect", { id: b.id });
                if (
                  confirm(
                    `${checked ? "Checksum and integrity verified" : "Legacy snapshot without a checksum. Integrity check passed"}. Replace local content with ${counts.content} content records, ${counts.media} uploads and ${counts.inbox} messages? A safety backup will be made first.`,
                  )
                )
                  save("restore", b.id);
              } catch (error) {
                report(String(error));
              }
            }}
          >
            Restore database
          </button>
        </div>
      ))}
    </details>
  );
}
