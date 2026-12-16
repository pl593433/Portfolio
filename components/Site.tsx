import Link from "next/link";
import { ArrowDown, ArrowUpRight, Route } from "lucide-react";
import { projectPath, navigation } from "@/lib/public";
import { Lab } from "@/components/Lab";
import { Roadmap, Study } from "@/components/Study";
import { isSierra, pages } from "@/lib/navigation";
import { Nav, Mark } from "@/components/Nav";
import { Effects, Artwork, Visual } from "@/components/Effects";
import { Articles, Projects, Learning } from "@/components/Explore";
import { Form } from "@/components/Forms";
import type { Content, Article } from "@/lib/content";
import { sections, actions, keyFor, captions } from "@/lib/layout";
import { SectionMedia } from "./SectionMedia";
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
export function Site({
  path,
  c,
  note,
  project,
  article,
  preview = false,
}: {
  path: string;
  c: Content;
  note?: Article;
  project?: Content["projects"][number];
  article?: React.ReactNode;
  preview?: boolean;
}) {
  const { profile: p, sierra: s, learning, articles, copy } = c;
  const socials = Object.entries({
    GitHub: p.github,
    LinkedIn: p.linkedin,
    Resume: p.resume,
    Email: p.email && "mailto:" + p.email,
  })
    .filter(([, u]) => u)
    .map(([k, u]) => [u, k]);
  socials.push(...c.connections.map((link) => [link.href, link.title]));
  const nav = navigation(c);
  const extra = [
    ...articles.map((a) => ["/library/" + a.slug, a.title]),
    ...socials,
    ...c.projects
      .filter((a) => !isSierra(a))
      .map((a) => [projectPath(a) || "/projects", a.name]),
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
        {project?.name ||
          c.headings[path] ||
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
  const { design, motion, panels, orders, footer } = c.visual;
  const panel = (name: string) => panels[keyFor(path, name)];
  const cap = (name: string, i = 0) =>
    panel(name)?.captions?.[i] || captions[name]?.[i];
  const action = (name: string, i = 0) => panel(name)?.links?.[i];
  const href = (name: string, i = 0) =>
    action(name, i)?.href || actions[name][i][1];
  const label = (name: string, i = 0) =>
    action(name, i)?.label || actions[name][i][0];
  const order = (orders[path] || sections[path] || []).filter(
    (n) => !panel(n)?.hidden && (n !== "Flagship" || featured),
  );
  const next = order.includes("Hero")
    ? order[order.indexOf("Hero") + 1]
    : undefined;
  function arrange(nodes: Record<string, React.ReactNode>) {
    return order.map((name) => {
      const config = panel(name);
      const fx = config?.motion;
      return (
        <div
          data-section={name}
          id={name === next && home ? "work" : undefined}
          key={name}
          data-fx={fx?.type}
          style={
            fx?.speed
              ? ({ "--speed": fx.speed + "ms" } as React.CSSProperties)
              : undefined
          }
        >
          {config?.title && <h2>{config.title}</h2>}
          {config?.text && <p>{config.text}</p>}
          {nodes[name]}
          {config?.media && (
            <SectionMedia
              media={config.media}
              motion={motion.animations !== false && fx?.type !== "Off"}
            />
          )}
        </div>
      );
    });
  }
  const content = () => {
    switch (path) {
      case "/":
        return arrange({
          Hero: (
            <>
              {" "}
              <section className="hero">
                <div className="spread">
                  <div className="intro">
                    <div className="eyebrow mono">{p.philosophy}</div>
                    <h1 aria-label={p.name}>
                      {p.name
                        .toUpperCase()
                        .split("")
                        .map((letter, i) => (
                          <span
                            key={i}
                            style={{
                              animationDelay: Math.min(i, 10) * 42 + "ms",
                            }}
                          >
                            {letter}
                          </span>
                        ))}
                      <b>.</b>
                    </h1>
                    <h2>{copy.role}</h2>
                    <div className="second">{copy.aspiration}</div>
                    <p>{p.intro}</p>
                    <div className="cta">
                      <Link className="btn primary" href={href("Hero")}>
                        {label("Hero") || copy.workLink}{" "}
                        <ArrowUpRight size={19} />
                      </Link>
                      <Link className="btn" href={href("Hero", 1)}>
                        <Route size={18} />{" "}
                        {label("Hero", 1) || copy.journeyLink}
                      </Link>
                    </div>
                  </div>
                  <Artwork />
                </div>
                <div className="rail">
                  {next && (
                    <a href="#work" className="mono">
                      <ArrowDown size={17} /> {cap("Hero")}
                    </a>
                  )}
                  <Link href="/identity" className="mono">
                    <span>Fig. 01</span> {cap("Hero", 1)}{" "}
                    <ArrowUpRight size={15} />
                  </Link>
                </div>
              </section>
            </>
          ),
          Flagship: (
            <>
              {featured && (
                <section className="block split reveal flagship">
                  <div>
                    <div className="eyebrow mono">
                      {cap("Flagship")} · {featured.status}
                    </div>
                    <h2>{featured.name}</h2>
                    <p>{featured.description}</p>
                    <Go href={href("Flagship", 0)}>
                      {label("Flagship", 0) || "Inside " + featured.name}
                    </Go>
                  </div>
                  <Visual />
                </section>
              )}
            </>
          ),
          Projects: (
            <>
              {others.length > 0 ? (
                <section className="block">
                  <h2>{cap("Projects")}</h2>
                  <Projects entries={others} />
                </section>
              ) : (
                <div className="projectIndex">
                  <p>
                    {featured
                      ? cap("Projects", 1)
                      : "No project studies published yet."}
                  </p>
                  <Go href={href("Projects", 0)}>{label("Projects", 0)}</Go>
                </div>
              )}
            </>
          ),
          "Current focus": (
            <>
              {" "}
              <section className="block reveal" id="focus">
                <div className="between">
                  <h2>{copy.focusTitle}</h2>
                  <Go href={href("Current focus", 0)}>
                    {label("Current focus", 0)}
                  </Go>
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
            </>
          ),
          Research: (
            <>
              <section className="block split reveal labLead">
                <div>
                  <div className="eyebrow mono">{cap("Research")}</div>
                  <h2>{copy.researchTitle}</h2>
                  <p>{copy.researchSummary}</p>
                  <Go href={href("Research", 0)}>{label("Research", 0)}</Go>
                </div>
                <div className="signal">
                  <svg
                    viewBox="0 0 500 200"
                    aria-label="Illustrative impulse and five-point trailing mean"
                    role="img"
                  >
                    {[40, 80, 120, 160].map((y) => (
                      <path key={y} stroke="#242424" d={"M0 " + y + "h500"} />
                    ))}
                    <path
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      d="M0 160H196L210 10L224 160H500"
                    />
                    <path
                      fill="none"
                      stroke="var(--red)"
                      strokeWidth="3"
                      d="M0 160H196L210 130H266L280 160H500"
                    />
                  </svg>
                  <div className="mono">{cap("Research", 1)}</div>
                </div>
              </section>
            </>
          ),
          "Journey and vision": (
            <>
              <section className="block split reveal">
                <div>
                  <div className="eyebrow mono">
                    {cap("Journey and vision")}
                  </div>
                  <h2>{copy.curriculumTitle}</h2>
                  <p>{p.bio}</p>
                  <Go href={href("Journey and vision", 0)}>
                    {label("Journey and vision", 0)}
                  </Go>
                </div>
                <div>
                  <div className="eyebrow mono">
                    {cap("Journey and vision", 1)}
                  </div>
                  <p className="lead">{p.vision}</p>
                  <Go href={href("Journey and vision", 1)}>
                    {label("Journey and vision", 1)}
                  </Go>
                </div>
              </section>
            </>
          ),
          Closing: (
            <>
              <section className="closing reveal">
                <Mark />
                <h2>{p.philosophy}</h2>
                <div className="studyLinks">
                  {socials.map(([u, n]) => (
                    <a key={n} href={u}>
                      {n} ↗
                    </a>
                  ))}
                </div>
              </section>
            </>
          ),
        });
      case "/about":
        return arrange({
          Biography: <p className="lead">{p.bio}</p>,
          Approach: <Rows list={[[cap("Approach"), copy.approach]]} />,
          Values: <Rows list={[[cap("Values"), copy.values]]} />,
          Outlook: <Rows list={[[cap("Outlook"), p.vision]]} />,
          "Identity link": (
            <Go href={href("Identity link")}>{label("Identity link")}</Go>
          ),
        });
      case "/identity":
        return arrange({
          Artwork: (
            <div className="split">
              <div>
                <p className="lead">{copy.identityIntro}</p>
                <p>{copy.identityDetail}</p>
              </div>
              <Artwork />
            </div>
          ),
          Symbolism: <Rows list={Object.entries(p.symbols)} />,
          "Metallic Sigma": (
            <>
              <div className="mono">{cap("Metallic Sigma")}</div>
              <Visual sigma />
            </>
          ),
        });
      case "/projects":
        return arrange({
          "Project index": (
            <Projects entries={featured ? [featured, ...others] : others} />
          ),
        });
      case "/skills":
        return arrange({
          Skills: (
            <Rows
              list={
                c.skills?.map((a) => [a.title, a.description]) ??
                learning.map((a) => [a.topic, a.status + " · " + a.next])
              }
            />
          ),
          "Learning link": (
            <Go href={href("Learning link")}>{label("Learning link")}</Go>
          ),
        });
      case "/journey":
        return arrange({ Timeline: timeline });
      case "/vision":
        return arrange({
          Introduction: (
            <>
              <p className="lead">{copy.visionIntro}</p>
              <p>{p.vision}</p>
            </>
          ),
          Goals: (
            <Rows
              list={(c.goals ?? c.journey.slice(-2)).map((a) => [
                a.title,
                a.description,
              ])}
            />
          ),
          Sigma: <Visual sigma />,
        });
      case "/learning":
        return arrange({
          "Learning dashboard": <Learning entries={learning} />,
        });
      case "/library":
        return arrange({ "Article index": <Articles articles={articles} /> });
      case "/research":
        return arrange({
          Introduction: (
            <>
              {" "}
              <p className="lead">{copy.researchIntro}</p>
              <p>
                Educational research only. No investment advice or live trading.
              </p>
            </>
          ),
          Lab: <Lab />,
          Notes: (
            <>
              <h2>{cap("Notes")}</h2>
              <Articles articles={articles} research />
            </>
          ),
          Templates: (
            <details>
              <summary>{cap("Templates")}</summary>
              <p>{cap("Templates", 1)}</p>
              <div className="tabs">
                {["article", "strategy", "journal"].map((t) => (
                  <a key={t} download href={"/" + t + ".md"}>
                    Download {t} ↓
                  </a>
                ))}
              </div>
            </details>
          ),
        });
      case "/contact": {
        const rows = arrange({
          Introduction: <p className="lead">{copy.contactIntro}</p>,
          Connections: socials.map(([url, label]) => (
            <p key={url}>
              <a href={url}>{label === "Email" ? p.email : label} ↗</a>
            </p>
          )),
          Form: c.settings.contactOpen ? (
            <Form
              preview={preview}
              button={cap("Form")}
              hint={cap("Form", 1)}
            />
          ) : (
            <p>
              {socials.length
                ? "Use the published links to get in touch."
                : "The contact form is currently unavailable."}
            </p>
          ),
        });
        return (
          <div className="split contact">
            <div>
              {heading}
              {rows.filter((r) => r.key !== "Form")}
            </div>
            {rows.find((r) => r.key === "Form")}
          </div>
        );
      }
      case "/sierra":
        return arrange({
          Overview: (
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
          ),
          "Case study": featured && <Study item={featured} flagship />,
          Roadmap: (
            <Roadmap name={featured?.name || "Sierra"} flows={c.flows} s={s} />
          ),
          "Engineering log": (
            <Rows
              list={[
                [
                  cap("Engineering log", 0),
                  featured?.challenge ||
                    "Maintaining context across independent tasks.",
                ],
                [cap("Engineering log", 1), copy.privacy],
                [
                  cap("Engineering log", 2),
                  featured?.history || "In development",
                ],
                [cap("Engineering log", 3), copy.limitations],
                ...s.changelog.map((l) => [l.date, l.entry]),
              ]}
            />
          ),
        });
      default:
        return project ? <Study item={project} /> : article;
    }
  };
  return (
    <>
      <div
        className="site"
        data-accent={design.accent}
        data-font={design.typography}
        data-headings={design.headings}
        data-spacing={design.spacing}
        data-width={design.width}
        data-buttons={design.buttons}
        data-radius={design.radius}
        data-bg={design.background}
        data-still={motion.animations === false}
        data-nohover={motion["hover effects"] === false}
        data-noentry={motion["page transitions"] === false}
        data-noparallax={motion.parallax === false}
        data-no3d={motion["3D effects"] === false}
        data-noshaders={motion["shader effects"] === false}
      >
        <Effects
          key={path}
          flags={motion}
          settings={Object.fromEntries(order.map((n) => [n, panel(n)?.motion]))}
          preview={preview}
        />
        <Nav
          key={"nav" + path}
          current={path}
          name={p.name}
          {...nav}
          extra={extra}
          answers={[
            ["/about", "About " + p.name, p.bio],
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
          data-page={path}
          className={"wrap " + (home ? "" : "inner")}
          id="main"
          key={"main" + path}
        >
          {path !== "/contact" && heading}
          {home && !order.includes("Hero") && <h1 className="sr">{p.name}</h1>}
          {content()}
        </main>
        {!footer.hidden && (
          <footer className="wrap">
            {footer.text && <p>{footer.text}</p>}
            {path !== "/contact" && (
              <Link className="footerCall" href={footer.href || "/contact"}>
                {footer.button || "Get in touch"} <ArrowUpRight />
              </Link>
            )}
            <div className="foot">
              <Link href="/" className="brand">
                <Mark />
                {footer.brand || p.name}
              </Link>
              {nav.links.slice(1).map(([u, n]) => (
                <Link key={u} href={u}>
                  {n}
                </Link>
              ))}
            </div>
          </footer>
        )}
      </div>
    </>
  );
}
