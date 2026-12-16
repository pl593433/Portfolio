import { useState, useEffect, useRef, useMemo } from "react";
import { hasProjectData } from "@/lib/project-edit";
import type { Content } from "@/lib/content";
import { send } from "@/components/Forms";
import { pages } from "@/lib/navigation";
import { projectPath } from "@/lib/public";
const sizes: Record<string, number[]> = {
  Desktop: [1440, 900],
  Laptop: [1280, 800],
  Tablet: [768, 1024],
  "Mobile portrait": [390, 844],
  "Mobile landscape": [844, 390],
  Custom: [1024, 768],
};
export function Preview({
  draft,
  page,
  section,
  choose,
}: {
  draft: Content;
  page: string;
  section: string;
  choose: (p: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [port, connect] = useState<MessagePort>(),
    [status, report] = useState("Connecting…"),
    [device, set] = useState("Desktop"),
    [custom, resize] = useState([1024, 768]),
    [space, measure] = useState([480, 600]),
    [detail, open] = useState(""),
    [expanded, expand] = useState(false);
  const [width, height] =
    device === "Custom"
      ? custom.map((n) => Math.max(280, Math.min(2560, n)))
      : sizes[device];
  const scale = Math.min(1, space[0] / width, space[1] / height);
  useEffect(() => {
    const io = new ResizeObserver(([e]) =>
      measure([e.contentRect.width, e.contentRect.height]),
    );
    io.observe(stage.current!);
    function ready(e: MessageEvent) {
      if (
        e.origin === location.origin &&
        e.source === frame.current?.contentWindow &&
        e.data === "preview-ready" &&
        e.ports[0]
      )
        connect(e.ports[0]);
    }
    window.addEventListener("message", ready);
    return () => {
      io.disconnect();
      window.removeEventListener("message", ready);
    };
  }, []);
  useEffect(() => {
    if (!expanded) return;
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") expand(false);
    }
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [expanded]);
  const routes = useMemo(
    () => [
      ...draft.articles.filter((a) => a.slug).map((a) => "/library/" + a.slug),
      ...draft.projects
        .map(projectPath)
        .filter((v): v is string => !!v?.startsWith("/projects/")),
    ],
    [draft],
  );
  const path =
    routes.includes(detail) && detail.startsWith(page + "/") ? detail : page;
  useEffect(() => {
    if (!port) return;
    function navigate(e: MessageEvent) {
      if (Object.hasOwn(pages, e.data)) {
        open("");
        choose(e.data);
      } else if (routes.includes(e.data)) {
        choose(e.data.startsWith("/library/") ? "/library" : "/projects");
        open(e.data);
      }
    }
    port.addEventListener("message", navigate);
    port.start();
    return () => {
      port.removeEventListener("message", navigate);
    };
  }, [port, routes, choose]);
  useEffect(() => {
    if (!port) return;
    let current = true;
    async function sync() {
      try {
        const { content } = await send("validate", {
          content: {
            ...draft,
            projects: draft.projects.filter(hasProjectData),
          },
        });
        if (!current) return;
        port?.postMessage({ draft: content, page: path, section });
        report("Live · private");
      } catch (error) {
        if (current) {
          port?.postMessage(null);
          report(String(error));
        }
      }
    }
    const timer = setTimeout(sync, 160),
      refresh = setInterval(sync, 60000);
    return () => {
      current = false;
      clearTimeout(timer);
      clearInterval(refresh);
    };
  }, [draft, path, section, port]);
  return (
    <div className={"previewPane" + (expanded ? " expanded" : "")}>
      <div className="deviceBar">
        <select
          aria-label="Preview device"
          value={device}
          onChange={(e) => set(e.target.value)}
        >
          {Object.keys(sizes).map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <button onClick={() => expand(!expanded)}>
          {expanded ? "Exit full preview" : "Expand preview"}
        </button>
        {device === "Custom" &&
          custom.map((v, i) => (
            <input
              key={i}
              type="number"
              min="280"
              max="2560"
              aria-label={i ? "Viewport height" : "Viewport width"}
              value={v || ""}
              onChange={(e) =>
                resize(
                  custom.map((n, j) => (i === j ? Number(e.target.value) : n)),
                )
              }
            />
          ))}
        {detail && <button onClick={() => open("")}>Back to page</button>}
      </div>
      <div className="stage" ref={stage}>
        <iframe
          title="Interactive draft"
          sandbox="allow-scripts allow-same-origin"
          ref={frame}
          src="/admin/preview"
          style={{ width, height, transform: "scale(" + scale + ")" }}
        />
      </div>
      <div className="meter">
        <span role="status">{status}</span>
        <span>
          {width} × {height} · {Math.round(scale * 100)}%
        </span>
      </div>
    </div>
  );
}
