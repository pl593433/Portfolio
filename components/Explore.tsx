"use client";
import { Visual } from "./Effects";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { movingAverage } from "@/lib/math";
import { engineering } from "@/lib/catalog";
import { projectPath } from "@/lib/public";
import { isSierra } from "@/lib/navigation";
import type { Content } from "@/lib/content";
type Item = {
  title: string;
  category: string;
  keywords?: string;
  facets?: string[];
  detail: React.ReactNode;
  href?: string;
  meta: string;
};
function Filter({
  items,
  options = [],
  empty = "No entries published yet.",
}: {
  items: Item[];
  options?: string[];
  empty?: string;
}) {
  const [q, set] = useState(""),
    [category, filter] = useState("");
  const list = items.filter(
    (i) =>
      (!category || i.category === category || i.facets?.includes(category)) &&
      [i.title, i.category, i.keywords, i.meta, ...(i.facets || [])]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <div className="filters">
        <label>
          <Search size={18} />
          <input
            aria-label="Search entries"
            placeholder="Search entries"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <select aria-label="Category" onChange={(e) => filter(e.target.value)}>
          <option value="">All categories</option>
          {[...new Set([...options, ...items.map((i) => i.category)])].map(
            (o) => (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
      </div>
      {!list.length && (
        <p role="status">
          {items.length ? "No entries match these filters." : empty}
        </p>
      )}
      {list.map((i, j) => (
        <div className="entry" key={j}>
          <div className="mono">
            {i.category}
            <br />
            {i.meta}
          </div>
          <div>
            {i.href ? (
              <Link className="title" href={i.href}>
                {i.title} <ArrowUpRight />
              </Link>
            ) : (
              <h3>{i.title}</h3>
            )}
            {i.detail}
          </div>
        </div>
      ))}
    </>
  );
}
export function Articles({
  articles,
  research = false,
}: {
  articles: Content["articles"];
  research?: boolean;
}) {
  return (
    <Filter
      options={[
        ...new Set(
          articles
            .filter((a) => !research || a.research)
            .flatMap((a) => a.tags),
        ),
      ]}
      items={articles
        .filter((a) => !research || a.research)
        .map((a) => ({
          title: a.title,
          category: a.category,
          facets: a.tags,
          keywords: a.body,
          href: "/library/" + a.slug,
          meta: [a.kind, a.date, a.data !== "None" ? a.data : ""]
            .filter(Boolean)
            .join(" · "),
          detail: <p>{a.tags.join(" · ")}</p>,
        }))}
    />
  );
}
export function Learning({ entries }: { entries: Content["learning"] }) {
  const logs = entries.flatMap((e) => e.log);
  const completed = logs.filter((l) => l.completed).length;
  const solved = entries.flatMap((e) => (e.solved === null ? [] : [e.solved]));
  return (
    <>
      <section className="logSummary">
        <div className="mono">Study record</div>
        {logs.length ? (
          <>
            <p>
              {completed} of {logs.length} log entries marked complete
            </p>
            <progress
              aria-label="Completed log entries"
              max={logs.length}
              value={completed}
            />
          </>
        ) : (
          <p>
            Topics and next steps are listed below. Completion counts appear
            when study logs are recorded.
          </p>
        )}
        {solved.length > 0 && (
          <p>
            Problems recorded across topics ·{" "}
            {solved.reduce((a, b) => a + b, 0)}
          </p>
        )}
      </section>
      <Filter
        options={[...new Set(entries.map((a) => a.status))]}
        items={entries.map((a) => ({
          title: a.topic,
          category: a.category,
          meta: a.status,
          facets: [a.status],
          keywords: [
            a.concepts,
            a.exercises,
            a.association,
            a.notes,
            a.next,
            ...a.log.map((l) => l.entry),
          ].join(" "),
          detail: (
            <>
              {a.next && <p>Next · {a.next}</p>}
              {a.concepts && <p>Completed concepts · {a.concepts}</p>}
              {a.exercises && <p>Practice · {a.exercises}</p>}
              {a.association && <p>Project · {a.association}</p>}
              {a.notes && <p>{a.notes}</p>}
              {a.solved !== null && <p>Problems solved · {a.solved}</p>}
              {a.log.map((l, i) => (
                <p key={i}>
                  {l.date} {l.completed ? "Completed" : "Log"} · {l.entry}
                </p>
              ))}
            </>
          ),
        }))}
      />
    </>
  );
}
export function Projects({ entries }: { entries: Content["projects"] }) {
  return (
    <Filter
      items={entries.map((a) => ({
        title: a.name,
        category: a.category,
        meta: a.status,
        keywords: a.description,
        href: projectPath(a),
        detail: (
          <>
            <p>{a.description}</p>
            {isSierra(a) && <Visual />}
            {a.image &&
              (a.image.startsWith("/media/") ? (
                <img
                  loading="lazy"
                  alt={a.name + " screenshot"}
                  src={a.image}
                />
              ) : (
                <a href={a.image}>Screenshot ↗</a>
              ))}
            <details>
              <summary>Development notes</summary>
              {a.stack && <p>Stack · {a.stack}</p>}
              <p>{a.challenge}</p>
              <p>{a.history}</p>
              {!projectPath(a) && (
                <>
                  {Object.entries(engineering).map(([key, label]) => {
                    const value = a[key as keyof typeof a];
                    return typeof value === "string" && value ? (
                      <p key={key}>
                        {label} · {value}
                      </p>
                    ) : null;
                  })}
                  {a.gallery?.map(
                    (path, i) =>
                      path && (
                        <a key={i} href={path}>
                          Screenshot {i + 1} ↗{" "}
                        </a>
                      ),
                  )}
                </>
              )}
              {a.repo && <a href={a.repo}>Repository ↗ </a>}
              {a.demo && <a href={a.demo}>Demo ↗</a>}
            </details>
          </>
        ),
      }))}
    />
  );
}
export function Chart() {
  const [n, set] = useState(5);
  const data = Array.from({ length: 36 }, (_, i) => (i === 16 ? 20 : 10));
  const points = movingAverage(data, n);
  return (
    <figure>
      <figcaption className="mono">Simulated · 36 observations</figcaption>
      <svg
        role="img"
        aria-label={
          "The value jumps from 10 to 20 once. The mean peaks at " +
          Math.max(...points).toFixed(2) +
          " for " +
          n +
          " observations."
        }
        viewBox="0 0 600 190"
      >
        {[10, 15, 20].map((y) => (
          <g key={y}>
            <text x="0" y={305 - y * 14} fill="#bbb" fontSize={13}>
              {y}
            </text>
            <path stroke="#333" d={"M30 " + (300 - y * 14) + "h565"} />
          </g>
        ))}
        {[data, points].map((d, k) => (
          <polyline
            key={k}
            fill="none"
            strokeWidth="2.5"
            stroke={k ? "#ff4040" : "#eee"}
            points={d
              .map((v, i) => 30 + i * 16 + "," + (300 - v * 14))
              .join(" ")}
          />
        ))}
      </svg>
      <label>
        Trailing mean (red) · {n} observations
        <input
          type="range"
          min={2}
          max={15}
          value={n}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    </figure>
  );
}
export function Diagram({ flows }: { flows: Content["flows"] }) {
  const [i, set] = useState(0);
  return (
    <>
      <div className="tabs">
        {flows.map(({ name: label }, j) => (
          <button aria-pressed={i === j} key={label} onClick={() => set(j)}>
            {label}
          </button>
        ))}
      </div>
      <ol key={i} className="diagram" aria-live="polite">
        {[flows[i].input, flows[i].review, flows[i].result].map((s, j) => (
          <li key={j}>{s}</li>
        ))}
      </ol>
    </>
  );
}
export function Share() {
  const [msg, set] = useState("Copy article link");
  return (
    <button
      className="btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          set("Link copied");
        } catch {
          set(location.href);
        }
      }}
    >
      {msg}
    </button>
  );
}
