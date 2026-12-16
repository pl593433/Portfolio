import type { Content } from "@/lib/content";
import { engineering, areas } from "@/lib/catalog";
import { Diagram } from "./Explore";
type Entry = Content["projects"][number];
export function EvidenceImage({ src, alt }: { src: string; alt: string }) {
  return src.startsWith("/media/") ? (
    <img className="evidenceImage" loading="lazy" src={src} alt={alt} />
  ) : (
    <p>
      <a href={src}>{alt} ↗</a>
    </p>
  );
}
export function Study({
  item,
  flagship = false,
}: {
  item: Entry;
  flagship?: boolean;
}) {
  const rows = {
    ...engineering,
    ...(!flagship
      ? { challenge: "Technical challenges", history: "Development timeline" }
      : {}),
  };
  return (
    <>
      {!flagship && (
        <>
          <div className="mono">
            {item.category} · {item.status}
          </div>
          <p className="lead">{item.description}</p>
        </>
      )}
      {item.stack && <p>Technology · {item.stack}</p>}
      {[item.image, ...(item.gallery || [])].map(
        (path, i) =>
          path && (
            <EvidenceImage
              key={i}
              src={path}
              alt={item.name + " screenshot " + (i + 1)}
            />
          ),
      )}
      <div className="studyLinks">
        {item.repo && <a href={item.repo}>Repository ↗</a>}
        {item.demo && <a href={item.demo}>Demonstration ↗</a>}
      </div>
      {Object.entries(rows).map(([k, label]) => {
        const value = item[k as keyof Entry];
        return typeof value === "string" && value ? (
          <div className="entry" key={k}>
            <h2>{label}</h2>
            <p>{value}</p>
          </div>
        ) : null;
      })}
    </>
  );
}
export function Roadmap({
  s,
  flows,
  name,
}: {
  s: Content["sierra"];
  flows: Content["flows"];
  name: string;
}) {
  const grouped = Object.groupBy(
    s.features,
    (f) => f.area || "Current roadmap",
  );
  return (
    <>
      {s.screenshot && (
        <EvidenceImage src={s.screenshot} alt="Sierra application" />
      )}
      {s.video && <a href={s.video}>Watch the demo ↗</a>}
      {s.stack && <p>Technology · {s.stack}</p>}
      <section className="block roadmap">
        <div className="mono">Engineering notebook</div>
        <h2>Capability roadmap</h2>
        {Object.entries(grouped).map(([label, features]) => (
          <section key={label}>
            <h3>{label}</h3>
            {features?.map((f, i) => (
              <details key={i}>
                <summary>
                  {f.name} · {f.status}
                </summary>
                <p>{f.detail}</p>
                {f.evidence && (
                  <p>Evidence supplied by the owner · {f.evidence}</p>
                )}
              </details>
            ))}
          </section>
        ))}
        <h3>Areas to investigate</h3>
        <p>
          These are questions for future evaluation. They carry no
          implementation status.
        </p>
        {Object.entries(areas).map(([name, items]) => (
          <details key={name}>
            <summary>{name}</summary>
            <p>{items.split("|").join(" · ")}</p>
          </details>
        ))}
      </section>
      <section className="block">
        <div className="mono">Conceptual architecture · Proposed flows</div>
        <h2>Inside {name}</h2>
        <Diagram flows={flows} />
      </section>
    </>
  );
}
