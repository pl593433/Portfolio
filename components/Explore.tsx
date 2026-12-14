"use client";
import { Visual } from "./Effects";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { subjects, markets } from "@/lib/navigation";
import type { Content } from "@/lib/content";
type Item = {
  title: string;
  category: string;
  keywords?: string;
  detail: React.ReactNode;
  href?: string;
  meta: string;
};
function Filter({
  items,
  options = [],
}: {
  items: Item[];
  options?: string[];
}) {
  const [q, set] = useState(""),
    [category, filter] = useState("");
  const list = items.filter(
    (i) =>
      (!category ||
        i.category === category ||
        i.keywords?.split("|").includes(category)) &&
      [i.title, i.category, i.keywords, i.meta]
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
      {!list.length && <p role="status">No entries match these filters.</p>}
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
      options={research ? markets : subjects}
      items={articles
        .filter((a) => !research || a.research)
        .map((a) => ({
          title: a.title,
          category: a.category,
          keywords: a.tags.join("|") + "|" + a.body,
          href: "/library/" + a.slug,
          meta: a.date,
          detail: <p>{a.tags.join(" · ")}</p>,
        }))}
    />
  );
}
export function Learning({ entries }: { entries: Content["learning"] }) {
  return (
    <Filter
      items={entries.map((a) => ({
        title: a.topic,
        category: a.category,
        meta: a.status,
        keywords: [a.notes, a.next, ...a.log.map((l) => l.entry)].join(" "),
        detail: (
          <>
            {a.next && <p>Next · {a.next}</p>}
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
        href: a.name === "Sierra" ? "/sierra" : undefined,
        detail: (
          <>
            <p>{a.description}</p>
            {a.name === "Sierra" && <Visual />}
            {a.image && <img alt={a.name + " screenshot"} src={a.image} />}
            <details>
              <summary>Development notes</summary>
              {a.stack && <p>Stack · {a.stack}</p>}
              <p>{a.challenge}</p>
              <p>{a.history}</p>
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
  const points = data.map(
    (_, i) =>
      data.slice(Math.max(0, i - n + 1), i + 1).reduce((a, b) => a + b, 0) /
      Math.min(n, i + 1),
  );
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
export function Diagram() {
  const flows = [
    ["System", "Request", "Context check", "Response"],
    ["Memory", "Candidate fact", "User review", "Editable record"],
    ["Automation", "Proposed action", "Permission check", "Approved task"],
    ["Research", "Read-only data", "Analysis", "Research note"],
  ];
  const [i, set] = useState(0);
  return (
    <>
      <div className="tabs">
        {flows.map(([label], j) => (
          <button aria-pressed={i === j} key={label} onClick={() => set(j)}>
            {label}
          </button>
        ))}
      </div>
      <ol className="diagram">
        {flows[i].slice(1).map((s) => (
          <li key={s}>{s}</li>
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
