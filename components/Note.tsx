import Markdown from "react-markdown";
import math from "remark-math";
import katex from "rehype-katex";
import highlight from "rehype-highlight";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github-dark.css";
import Link from "next/link";
import { Chart, Share } from "./Explore";
import { researchFields } from "@/lib/catalog";
import { EvidenceImage } from "./Study";
import type { Article } from "@/lib/content";
export function Note({ note: a, all }: { note: Article; all: Article[] }) {
  const headings = [...a.body.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const related = all.filter(
    (b) =>
      b.slug !== a.slug &&
      (a.category === b.category || a.tags.some((t) => b.tags.includes(t))),
  );
  let index = 0;
  return (
    <article>
      <p className="mono">
        {a.kind && a.kind + " · "}
        {a.category} · {a.date}
        {a.updated && " · Updated " + a.updated}
      </p>
      <h1>{a.title}</h1>
      <p>{a.tags.join(" / ")}</p>
      {headings.length > 0 && (
        <aside>
          {headings.map((h, i) => (
            <a href={"#part" + i} key={i}>
              {h}
            </a>
          ))}
        </aside>
      )}
      {a.data !== "None" && <p>Data · {a.data}</p>}
      {Object.entries(researchFields).map(([key, label]) => {
        const value = a[key as keyof typeof researchFields];
        return value ? (
          <section key={key}>
            <h2>{label}</h2>
            <p>{value}</p>
          </section>
        ) : null;
      })}
      {a.figure && <EvidenceImage src={a.figure} alt={a.title + " figure"} />}
      <Markdown
        skipHtml
        remarkPlugins={[math]}
        rehypePlugins={[[katex, { trust: false, strict: "error" }], highlight]}
        components={{
          h1: ({ children }) => <h2>{children}</h2>,
          h2: ({ children }) => {
            const id = "part" + index++;
            return <h2 id={id}>{children}</h2>;
          },
        }}
      >
        {a.body}
      </Markdown>
      {a.slug === "moving-average" && <Chart />}
      {a.limitations && <p>Limitations · {a.limitations}</p>}
      {a.sources.map((s) => (
        <p key={s}>
          <a href={s}>{s}</a>
        </p>
      ))}
      {a.research && <p>Educational research only. No investment advice.</p>}
      <Share />
      {related.length > 0 && <h2>Related notes</h2>}
      {related.map((b) => (
        <p key={b.slug}>
          <Link href={"/library/" + b.slug}>{b.title}</Link>
        </p>
      ))}
    </article>
  );
}
