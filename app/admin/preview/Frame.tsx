"use client";
import { useEffect, useState } from "react";
import type { Content } from "@/lib/content";
import { Site } from "@/components/Site";
import { Note } from "@/components/Note";
import { projectPath } from "@/lib/public";
import { pages } from "@/lib/navigation";

type View = { draft: Content; page: string; section: string };
export function Frame() {
  const [view, show] = useState<View>();
  useEffect(() => {
    if (parent === window) return;
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => show(e.data);
    parent.postMessage("preview-ready", location.origin, [port2]);
    function follow(e: MouseEvent) {
      const a = (e.target as Element)?.closest("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (href?.startsWith("#")) return;
      e.preventDefault();
      e.stopPropagation();
      if (href?.startsWith("/")) port1.postMessage(href);
    }
    document.addEventListener("click", follow, true);
    return () => {
      port1.close();
      document.removeEventListener("click", follow, true);
    };
  }, []);
  const page = view?.page,
    section = view?.section;
  useEffect(() => {
    if (!page) return;
    const target = Array.from(
      document.querySelectorAll<HTMLElement>("[data-section]"),
    ).find((n) => n.dataset.section === section);
    if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
    else scrollTo({ top: 0, behavior: "instant" });
  }, [page, section]);
  if (!view || !page) return <p>Waiting for a private draft…</p>;
  const c = view.draft,
    note = c.articles.find((a) => "/library/" + a.slug === page),
    project = c.projects.find((p) => projectPath(p) === page);
  if (!Object.hasOwn(pages, page) && !note && !project)
    return <p>Choose a page to preview.</p>;
  return (
    <Site
      preview
      c={c}
      path={page}
      note={note}
      project={project}
      article={note && <Note note={note} all={c.articles} />}
    />
  );
}
