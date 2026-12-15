import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUpRight, Route } from "lucide-react";
import { published, site } from "@/lib/server";

import { isSierra, pages } from "@/lib/navigation";
import { Nav, Mark } from "@/components/Nav";
import { Effects, Artwork, Visual } from "@/components/Effects";
import {
  Articles,
  Projects,
  Learning,
  Chart,
  Diagram,
} from "@/components/Explore";
import { Note } from "@/components/Note";
import { Form } from "@/components/Forms";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ route?: string[] }> };
async function load({ params }: Props) {
  const path = "/" + ((await params).route || []).join("/");
  const c = published(),
    note = c.articles.find((a) => "/library/" + a.slug === path);
  if (!pages[path] && !note) notFound();
  return { path, c, note };
}
export async function generateMetadata(props: Props) {
  const { path, c, note } = await load(props);
  const title =
    path === "/"
      ? c.settings.title
      : (note?.title || c.headings[path] || pages[path]) +
        " — " +
        c.profile.name;
  return {
    metadataBase: new URL(site),
    title,
    description: c.settings.description,
    alternates: { canonical: path },
    openGraph: { title, url: path, images: ["/identity-928.webp"] },
  };
}
function Go({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="go" href={href}>
      {children}
      <ArrowUpRight size={19} />
    </Link>
  );
}
function Rows({ list }: { list: string[][] }) {
  return list.map(([title, body], i) => (
    <div className="entry reveal" key={i}>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  ));
}
export default async function Page(props: Props) {
  const { path, c, note } = await load(props),
    { profile: p, sierra: s, learning, articles, copy } = c;
  const socials = Object.entries({
    GitHub: p.github,
    LinkedIn: p.linkedin,
    Resume: p.resume,
    Email: p.email && "mailto:" + p.email,
  })
    .filter(([, u]) => u)
    .map(([k, u]) => [u, k]);
  const extra = [
    ...articles.map((a) => ["/library/" + a.slug, a.title]),
    ...socials,
    ...c.projects.filter((a) => !isSierra(a)).map((a) => ["/projects", a.name]),
  ];
  const featured = c.projects.find(isSierra);
  const others = c.projects.filter((a) => !isSierra(a));
  const home = path === "/";
  const heading = !home && !note && (
    <>
      <div className="eyebrow mono">
        {p.name} / {path === "/sierra" ? "Flagship project" : "Portfolio"}
      </div>
      <h1>
        {c.headings[path] ||
          (path === "/research" ? "Trading & research" : pages[path])}
      </h1>
    </>
  );
  const timeline = (
    <div className="timeline">
      <i className="track" />
      <Rows list={c.journey.map((a) => [a.title, a.description])} />
    </div>
  );
  const content = () => {
    switch (path) {
      case "/":
        return (
          <>
            <section className="hero">
              <div className="spread">
                <div className="intro">
                  <div className="eyebrow mono">{p.philosophy}</div>
                  <h1 aria-label={p.name}>
                    {p.name
                      .toUpperCase()
                      .split("")
                      .map((letter, i) => (
                        <span key={i} style={{ animationDelay: i * 42 + "ms" }}>
                          {letter}
                        </span>
                      ))}
                    <b>.</b>
                  </h1>
                  <h2>{copy.role}</h2>
                  <div className="second">{copy.aspiration}</div>
                  <p>{p.intro}</p>
                  <div className="cta">
                    <Link className="btn primary" href="/projects">
                      {copy.workLink} <ArrowUpRight size={19} />
                    </Link>
                    <Link className="btn" href="/journey">
                      <Route size={18} /> {copy.journeyLink}
                    </Link>
                  </div>
                </div>
                <Artwork />
              </div>
              <div className="rail">
                <a href="#focus" className="mono">
                  <ArrowDown size={17} /> Scroll to explore
                </a>
                <Link href="/identity" className="mono">
                  <span>Fig. 01</span> The Identity <ArrowUpRight size={15} />
                </Link>
              </div>
            </section>
            <section className="block" id="focus">
              <div className="between">
                <h2>{copy.focusTitle}</h2>
                <Go href="/learning">Learning log</Go>
              </div>
              <div className="focus">
                {learning.slice(0, 3).map((a) => (
                  <div key={a.topic}>
                    <div className="mono">{a.status}</div>
                    <h3>{a.topic}</h3>
                    <p>{a.next}</p>
                  </div>
                ))}
              </div>
            </section>
            {featured && (
              <section className="block split reveal">
                <div>
                  <div className="eyebrow mono">
                    Featured project · {featured.status}
                  </div>
                  <h2>{featured.name}</h2>
                  <p>{featured.description}</p>
                  <Go href="/sierra">Inside {featured?.name || "Sierra"}</Go>
                </div>
                <Visual />
              </section>
            )}
            {others.length > 0 && <Projects entries={others} />}
            <section className="block split reveal">
              <div>
                <div className="mono">Learning journey</div>
                <h2>{copy.curriculumTitle}</h2>
                <p>{p.bio}</p>
                <Go href="/journey">Follow my journey</Go>
              </div>
              <div>
                <div className="mono">Research</div>
                <h2>{copy.researchTitle}</h2>
                <p>{copy.researchSummary}</p>
                <Go href="/research">Visit the lab</Go>
              </div>
            </section>
            <section className="block reveal">
              <div className="mono">Personal philosophy</div>
              <h2>{p.philosophy}</h2>
              <Go href="/vision">Long-term vision</Go>
            </section>
          </>
        );
      case "/about":
        return (
          <>
            <p className="lead">{p.bio}</p>
            <Rows
              list={[
                ["How I learn", copy.approach],
                ["What I value", copy.values],
                ["Looking ahead", p.vision],
              ]}
            />
            <Go href="/identity">The story of the artwork</Go>
          </>
        );
      case "/identity":
        return (
          <>
            <div className="split">
              <div>
                <p className="lead">{copy.identityIntro}</p>
                <p>{copy.identityDetail}</p>
              </div>
              <Artwork />
            </div>
            <Rows list={Object.entries(p.symbols)} />
            <div className="mono">Separate study · Metallic Sigma</div>
            <Visual sigma />
          </>
        );
      case "/projects":
        return <Projects entries={c.projects} />;
      case "/skills":
        return (
          <>
            <Rows
              list={
                c.skills?.map((a) => [a.title, a.description]) ??
                learning.map((a) => [a.topic, a.status + " · " + a.next])
              }
            />
            <Go href="/learning">Open learning dashboard</Go>
          </>
        );
      case "/journey":
        return timeline;
      case "/vision":
        return (
          <>
            <p className="lead">{copy.visionIntro}</p>
            <p>{p.vision}</p>
            <Rows
              list={(c.goals ?? c.journey.slice(-2)).map((a) => [
                a.title,
                a.description,
              ])}
            />
            <Visual sigma />
          </>
        );
      case "/learning":
        return <Learning entries={learning} />;
      case "/library":
        return <Articles articles={articles} />;
      case "/research":
        return (
          <>
            <p className="lead">{copy.researchIntro}</p>
            <p>
              Educational research only. No investment advice or live trading.
            </p>
            <Chart />
            <Articles articles={articles} research />
            <details>
              <summary>Research templates</summary>
              <p>
                Download a blank Markdown worksheet. Keep journal entries
                private and remove identifying account details.
              </p>
              <div className="tabs">
                {["article", "strategy", "journal"].map((t) => (
                  <a key={t} download href={"/" + t + ".md"}>
                    Download {t} ↓
                  </a>
                ))}
              </div>
            </details>
          </>
        );
      case "/contact":
        return (
          <div className="split contact">
            <div>
              {heading}
              <p className="lead">{copy.contactIntro}</p>
              {socials.map(([url, label]) => (
                <p key={url}>
                  <a href={url}>{label === "Email" ? p.email : label} ↗</a>
                </p>
              ))}
            </div>
            {c.settings.contactOpen ? (
              <Form />
            ) : (
              <p>The contact form is currently unavailable.</p>
            )}
          </div>
        );
      case "/sierra":
        return (
          <>
            <div className="split">
              <div>
                <div className="eyebrow mono">
                  {copy.sierraTagline}
                  {featured && " · " + featured.status}
                </div>
                <p className="lead">{featured?.description}</p>
                <p>
                  The interactive wave is a visual study. It has no connection
                  to the assistant, a microphone or personal data.
                </p>
              </div>
              <Visual />
            </div>
            {s.screenshot && (
              <img alt="Sierra application" src={s.screenshot} />
            )}
            {s.video && <a href={s.video}>Watch the demo ↗</a>}
            {s.stack && <p>Technology · {s.stack}</p>}
            <section className="block">
              <h2>Capability roadmap</h2>
              {s.features.map((f) => (
                <details key={f.name}>
                  <summary>
                    {f.name} · {f.status}
                  </summary>
                  <p>{f.detail}</p>
                </details>
              ))}
            </section>
            <section className="block">
              <div className="mono">
                Conceptual architecture · Proposed flows
              </div>
              <h2>Inside {featured?.name || "Sierra"}</h2>
              <Diagram flows={c.flows} />
            </section>
            <Rows
              list={[
                [
                  "Challenge",
                  featured?.challenge ||
                    "Maintaining context across independent tasks.",
                ],
                ["Privacy goals", copy.privacy],
                ["Development timeline", featured?.history || "In development"],
                ["Limitations", copy.limitations],
                ...s.changelog.map((l) => [l.date, l.entry]),
              ]}
            />
          </>
        );
      default:
        return note && <Note note={note} all={articles} />;
    }
  };
  return (
    <>
      <Effects key={path} />
      <Nav
        key={"nav" + path}
        extra={extra}
        answers={[
          ["/about", "About Vedant", p.bio],
          [
            "/sierra",
            "Sierra",
            featured?.description || "Personal AI assistant in development.",
          ],
          [
            "/learning",
            "Current learning",
            learning.map((a) => a.topic + " · " + a.status).join(". "),
          ],
          ["/vision", "Vision", p.vision],
          [
            "/contact",
            "Contact",
            p.email || "Visit the contact page for current availability.",
          ],
          ...articles.map((a) => [
            "/library/" + a.slug,
            a.title,
            a.body
              .split("\n")
              .filter((t) => t && !t.startsWith("#"))
              .join(" ")
              .slice(0, 180),
          ]),
        ]}
      />
      <main
        className={"wrap " + (home ? "" : "inner")}
        id="main"
        key={"main" + path}
      >
        {path !== "/contact" && heading}
        {content()}
      </main>
      <footer className="wrap">
        {path !== "/contact" && (
          <Link className="footerCall" href="/contact">
            Get in touch <ArrowUpRight />
          </Link>
        )}
        <div className="foot">
          <Link href="/" className="brand">
            <Mark />
            {p.name}
          </Link>
          {Object.entries(pages)
            .slice(1)
            .map(([u, n]) => (
              <Link key={u} href={u}>
                {n}
              </Link>
            ))}
        </div>
      </footer>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: p.name,
            url: site,
            image: site + "/identity-928.webp",
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
