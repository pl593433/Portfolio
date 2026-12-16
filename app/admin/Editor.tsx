"use client";
import { useState, useEffect } from "react";
import { send } from "@/components/Forms";
import { pages } from "@/lib/navigation";
import type { Content } from "@/lib/content";
import { missingField, projectRequired } from "@/lib/project-edit";
import { ConfirmAction } from "./ConfirmAction";
import { PageFields } from "./Fields";
import "./editor.css";

import { sections, keyFor, type VisualConfig } from "@/lib/layout";
import { Preview } from "./Preview";
import { Inspector, Layers } from "./Inspector";
import { Release } from "./Release";
import { Recovery, type History } from "./Recovery";
import { Tools, type Message } from "./Tools";
type Workspace = History & {
  content: Content;
  inbox: Message[];
  media: string[];
  videos: string[];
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
function WorkspaceEditor({
  content,
  inbox,
  media,
  videos,
  ...initial
}: Workspace) {
  const [draft, change] = useState(content),
    [page, select] = useState("/"),
    [busy, wait] = useState(false),
    [dirty, mark] = useState(false),
    [msg, set] = useState(""),
    [history, record] = useState<History>(initial);
  const [name, pick] = useState("Hero"),
    [files, update] = useState(media),
    [movies, video] = useState(videos);
  const [past, remember] = useState<Content[]>([]),
    [future, later] = useState<Content[]>([]);
  const [saved, baseline] = useState(content);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  const [issue, focusIssue] = useState<{
    index: number;
    field: string;
    attempt: number;
  }>();
  useEffect(() => {
    if (!issue) return;
    const field = document.querySelector<HTMLElement>(
      `.pageEditor [data-field="${issue.field}"]`,
    );
    field?.focus();
    field?.scrollIntoView({ block: "center" });
  }, [issue]);
  function choose(path: string) {
    focusIssue(undefined);
    select(path);
    pick(sections[path][0]);
  }
  const controls = {
    page,
    name,
    v: draft.visual,
    set: (patch: Partial<VisualConfig>) =>
      edit({ ...draft, visual: { ...draft.visual, ...patch } }),
  };
  function travel(undo: boolean) {
    const stack = undo ? past : future,
      next = stack.at(-1);
    if (!next) return;
    remember(undo ? past.slice(0, -1) : [...past, draft]);
    later(undo ? [...future, draft] : future.slice(0, -1));
    change(next);
    mark(JSON.stringify(next) !== JSON.stringify(saved));
    set("");
  }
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
    remember([...past.slice(-49), draft]);
    later([]);
    change(next);
    mark(true);
    set("");
  }
  function validateProjects() {
    const index = draft.projects.findIndex((p) => missingField(p));
    if (index >= 0) {
      const project = draft.projects[index];
      const field = missingField(project)!;
      choose("/projects");
      focusIssue({ index, field, attempt: (issue?.attempt ?? 0) + 1 });
      set(
        `Project ${index + 1} — Fill in ${projectRequired[field]} before publishing.`,
      );
      return false;
    }
    return true;
  }
  async function save(
    op: "draft" | "publish" | "rollback" | "restore" | "backup" | "trim",
    id?: string | number,
    removal?: Content,
  ) {
    wait(true);
    try {
      const result = await send(op, {
        id,
        version: history.version,
        confirm: op === "trim" ? "keep-recent" : undefined,
        content:
          op === "draft" || op === "publish" ? (removal ?? draft) : undefined,
      });
      record(result);
      if (op === "trim") {
        set("Safety snapshot saved and history trimmed");
        return;
      }
      if (op === "backup") {
        set("Database backed up");
        return;
      }
      if (op === "restore") {
        location.reload();
        return;
      }
      if (op === "rollback") {
        remember([]);
        later([]);
      }
      if (removal) {
        remember([...past.slice(-49), draft]);
        later([]);
      }
      focusIssue(undefined);
      baseline(result.content);
      change(result.content);
      mark(false);
      set(
        op === "publish"
          ? "Published"
          : op === "rollback"
            ? "Revision restored to draft"
            : removal
              ? "Project removed from draft. Publish to update the local site."
              : "Draft saved",
      );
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
        <ConfirmAction
          label="Publish"
          confirmation="Confirm publish"
          disabled={busy}
          validate={validateProjects}
          onConfirm={() => save("publish")}
        >
          Publish changes across all pages on this local site?
        </ConfirmAction>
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
        <button disabled={!past.length || busy} onClick={() => travel(true)}>
          Undo
        </button>
        <button disabled={!future.length || busy} onClick={() => travel(false)}>
          Redo
        </button>
        <select
          className="quickPage"
          value={page}
          aria-label="Choose page"
          onChange={(e) => choose(e.target.value)}
        >
          {Object.entries(pages).map(([path, title]) => (
            <option value={path} key={path}>
              {title}
            </option>
          ))}
        </select>
        <a href="#assets">Media & inbox</a>
        <span role="status">
          {busy ? "Saving…" : msg || (dirty ? "Unsaved changes" : "")}
        </span>
      </div>
      <Release busy={busy} />
      <Recovery
        draft={draft}
        history={history}
        save={save}
        edit={edit}
        report={set}
        busy={busy}
        dirty={dirty}
      />
      <div className="ownerLayout">
        <aside aria-label="Edit pages">
          <fieldset disabled={busy}>
            <Layers
              {...controls}
              pick={(n) => {
                pick(n);
                document
                  .querySelector(".properties")
                  ?.scrollTo({ top: 0, behavior: "instant" });
              }}
            />
          </fieldset>
          <div className="mono">Pages</div>
          {Object.entries(pages).map(([path, name]) => (
            <button
              key={path}
              aria-pressed={page === path}
              onClick={() => {
                choose(path);
                window.scrollTo({ top: 0, behavior: "instant" });
              }}
            >
              {name}
            </button>
          ))}
        </aside>
        <Preview draft={draft} page={page} section={name} choose={choose} />
        <div className="properties" key={page}>
          <fieldset disabled={busy}>
            <Inspector {...controls} files={files} videos={movies} />
          </fieldset>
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
              <PageFields
                page={page}
                draft={draft}
                edit={edit}
                issue={issue}
                removeProject={(projects) =>
                  save("draft", undefined, { ...draft, projects })
                }
              />
            </fieldset>
          </div>
        </div>
      </div>
      <Tools
        media={files}
        videos={movies}
        update={update}
        video={video}
        inbox={inbox}
        report={set}
        draft={draft}
        apply={(src, isVideo) => {
          const k = keyFor(page, name),
            panel = draft.visual.panels[k] || {},
            previous = panel.media;
          if (previous && !confirm("Replace the section media in this draft?"))
            return;
          controls.set({
            panels: {
              ...draft.visual.panels,
              [k]: {
                ...panel,
                media:
                  previous?.video === isVideo
                    ? { ...previous, src }
                    : {
                        src,
                        video: isVideo,
                        alt: "",
                        caption: "",
                        muted: true,
                        autoplay: false,
                        loop: false,
                      },
              },
            },
          });
          document
            .querySelector(".inspector details:nth-of-type(2)")
            ?.setAttribute("open", "");
          document
            .querySelector(".inspector")
            ?.scrollIntoView({ block: "center" });
        }}
        target={name}
        busy={busy}
      />
    </div>
  );
}
