import { ConfirmAction } from "./ConfirmAction";
import {
  hasProjectData,
  missingField,
  projectRequired,
} from "@/lib/project-edit";
import { useState, type ReactNode } from "react";
import {
  areas,
  topics,
  engineering,
  researchFields,
  statuses,
} from "@/lib/catalog";
import { isSierra, pages, markets, subjects } from "@/lib/navigation";
import type { Content, Article } from "@/lib/content";

const choices: Record<string, string[]> = {
  data: ["None", "Historical", "Synthetic", "Simulated", "Educational", "Live"],
  featureStatus: [...statuses],
  area: ["", ...Object.keys(areas)],
};
const suggestions: Record<string, string[]> = {
  topic: topics,
  category: [...new Set([...markets, ...subjects])],
  kind: [
    "Research paper",
    "Technical article",
    "Programming note",
    "Mathematics note",
    "Engineering documentation",
    "Trading research",
    "Learning record",
  ],
  capability: Object.values(areas).flatMap((v) => v.split("|")),
};
const long = new Set([
  ...Object.keys(engineering),
  ...Object.keys(researchFields),
  "concepts",
  "exercises",
  "evidence",
  "description",
  "intro",
  "bio",
  "vision",
  "approach",
  "values",
  "contactIntro",
  "researchIntro",
  "identityIntro",
  "identityDetail",
  "researchSummary",
  "detail",
  "body",
  "privacy",
  "limitations",
  "entry",
  "history",
  "challenge",
  "notes",
  "next",
]);
type Change<T> = (next: T) => void;
function fields<T extends object>(
  obj: T,
  change: Change<T>,
  labels: Partial<Record<keyof T, string>>,
  feature = false,
) {
  return Object.entries(labels).map(([key, label]) => {
    const required =
      labels === projectLabels && Object.hasOwn(projectRequired, key);
    const value = obj[key as keyof T] ?? (key === "gallery" ? [] : "");
    const list = feature && key === "name" ? "capability" : key;
    const set = (v: unknown) => change({ ...obj, [key]: v });
    const text = String(value ?? "");
    const options =
      choices[feature && key === "status" ? "featureStatus" : key];
    return (
      <label key={key}>
        {String(label)}
        {typeof value === "boolean" ? (
          <input
            type="checkbox"
            checked={value}
            onChange={(e) => set(e.target.checked)}
          />
        ) : options ? (
          <select value={text} onChange={(e) => set(e.target.value)}>
            {options.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : Array.isArray(value) ? (
          <textarea
            rows={2}
            value={value.join("\n")}
            onChange={(e) =>
              set(e.target.value ? e.target.value.split("\n") : [])
            }
          />
        ) : long.has(key) ? (
          <textarea
            aria-required={required || undefined}
            data-field={key}
            rows={key === "body" ? 14 : 3}
            value={text}
            onChange={(e) => set(e.target.value)}
          />
        ) : (
          <input
            aria-required={required || undefined}
            data-field={key}
            type={
              key === "date" || key === "updated"
                ? "date"
                : key === "solved"
                  ? "number"
                  : key === "email"
                    ? "email"
                    : "text"
            }
            list={suggestions[list] ? "options-" + list : undefined}
            min={key === "solved" ? 0 : undefined}
            value={text}
            onChange={(e) =>
              set(
                key === "solved"
                  ? e.target.value === ""
                    ? null
                    : e.target.valueAsNumber
                  : e.target.value,
              )
            }
          />
        )}
      </label>
    );
  });
}
type Item = { name?: string; topic?: string; title?: string; entry?: string };
function List<T extends Item>({
  items,
  change,
  blank,
  label,
  render,
  include = () => true,
  protect = () => false,
  initialIndex,
  remove,
  hint,
}: {
  items: T[];
  change: Change<T[]>;
  blank: T;
  label: string;
  render: (item: T, set: Change<T>) => ReactNode;
  include?: (item: T) => boolean;
  protect?: (item: T) => boolean;
  initialIndex?: number;
  remove?: Change<T[]>;
  hint?: (item: T) => ReactNode;
}) {
  const [active, open] = useState<number | null>(initialIndex ?? null);
  const [filter, setFilter] = useState("");
  const visible = items
    .map((_, i) => i)
    .filter(
      (i) =>
        include(items[i]) &&
        (items.length <= 4 ||
          i === active ||
          JSON.stringify(items[i])
            .toLowerCase()
            .includes(filter.trim().toLowerCase())),
    );
  return (
    <section className="records">
      {items.length > 4 && (
        <label>
          Filter {label} entries
          <input
            type="search"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              open(null);
            }}
          />
        </label>
      )}
      {visible.map((index, position) => {
        const item = items[index];
        const title =
          item.name || item.title || item.topic || item.entry || "New " + label;
        const move = (to: number) => {
          const next = [...items],
            other = visible[to];
          [next[index], next[other]] = [next[other], next[index]];
          change(next);
          open(other);
        };
        return (
          <div className="record" key={index}>
            <button
              className="recordTitle"
              aria-expanded={active === index}
              onClick={() => open(active === index ? null : index)}
            >
              {title}
              <span aria-hidden>{active === index ? "−" : "+"}</span>
            </button>
            {hint?.(item)}
            {active === index && (
              <div className="recordBody">
                {render(item, (next) =>
                  change(items.map((v, j) => (j === index ? next : v))),
                )}
                <div className="recordActions">
                  <button
                    disabled={!!filter || position === 0}
                    onClick={() => move(position - 1)}
                  >
                    Move up
                  </button>
                  <button
                    disabled={!!filter || position === visible.length - 1}
                    onClick={() => move(position + 1)}
                  >
                    Move down
                  </button>
                  {!remove && !protect(item) && (
                    <button
                      onClick={() => {
                        if (
                          confirm("Remove this " + label + " from your draft?")
                        ) {
                          change(items.filter((_, i) => i !== index));
                          open(null);
                        }
                      }}
                    >
                      Remove {label}
                    </button>
                  )}
                </div>
                {remove && !protect(item) && (
                  <ConfirmAction
                    label={"Remove " + label}
                    confirmation="Confirm removal"
                    onConfirm={() => {
                      remove(items.filter((_, i) => i !== index));
                      setFilter("");
                      open(null);
                    }}
                  >
                    Remove “{title}” and save all current edits as a private
                    draft? Publish separately to update the local site.
                  </ConfirmAction>
                )}
              </div>
            )}
          </div>
        );
      })}
      <button
        className="addRecord"
        onClick={() => {
          open(items.length);
          change([...items, structuredClone(blank)]);
        }}
      >
        + Add {label}
      </button>
    </section>
  );
}

const project: Content["projects"][number] = {
  name: "",
  description: "",
  category: "",
  status: "",
  image: "",
  repo: "",
  demo: "",
  stack: "",
  history: "",
  challenge: "",
  flagship: false,
};
const article: Article = {
  title: "",
  slug: "",
  date: "",
  updated: "",
  body: "",
  data: "None",
  sources: [],
  tags: [],
  research: false,
  published: false,
  limitations: "",
  category: "",
};
const row = { title: "", description: "" };
const rowLabels = { title: "Title", description: "Description" };
const projectLabels = {
  ...projectRequired,
  stack: "Technology",
  challenge: "Challenge",
  history: "Development timeline",
  slug: "Case study slug (optional for other projects, lowercase letters, digits and hyphens)",
  ...engineering,
  gallery: "Additional screenshot paths (one per line)",
  image: "Image path",
  repo: "Repository URL",
  demo: "Demo URL",
};

export function PageFields({
  page,
  draft,
  edit,
  issue,
  removeProject,
}: {
  page: string;
  draft: Content;
  edit: Change<Content>;
  issue?: { index: number; attempt: number };
  removeProject: Change<Content["projects"]>;
}) {
  const { profile, copy, projects, sierra, learning } = draft;
  const update =
    <K extends keyof Content>(key: K) =>
    (value: Content[K]) =>
      edit({ ...draft, [key]: value });
  const profileFields = (
    labels: Partial<Record<keyof Content["profile"], string>>,
  ) => fields(profile, update("profile"), labels);
  const words = (labels: Partial<Record<keyof Content["copy"], string>>) =>
    fields(copy, update("copy"), labels);
  const featured = projects.findIndex(isSierra);
  const projectForm = (item: typeof project, set: Change<typeof project>) =>
    fields(
      item,
      (next) => set({ ...next, flagship: isSierra(item) }),
      projectLabels,
    );
  const research = page === "/research";
  const linked = (
    key: "goals" | "skills",
    source: string,
    defaults: Content["journey"],
  ) => {
    const rows = draft[key];
    return (
      <>
        <label>
          Use entries from {source}
          <input
            type="checkbox"
            checked={rows === null}
            onChange={(e) => {
              if (
                e.target.checked &&
                !confirm("Replace custom entries with the linked list?")
              )
                return;
              update(key)(e.target.checked ? null : defaults);
            }}
          />
        </label>
        {rows === null ? (
          <p>Uncheck to edit a separate copy of these entries.</p>
        ) : (
          <List
            label={key === "skills" ? "skill" : "goal"}
            items={rows}
            blank={row}
            change={update(key)}
            render={(item, set) => fields(item, set, rowLabels)}
          />
        )}
      </>
    );
  };
  function body() {
    switch (page) {
      case "/":
        return (
          <>
            {profileFields({
              name: "Display name",
              philosophy: "Personal philosophy",
              intro: "Introduction",
            })}
            {words({
              role: "Professional headline",
              aspiration: "Secondary headline",
              workLink: "Projects button",
              journeyLink: "Journey button",
              focusTitle: "Current focus heading",
              curriculumTitle: "Journey heading",
              researchTitle: "Research heading",
              researchSummary: "Research summary",
            })}
            <p>
              Current focus shows the first three Learning Dashboard topics.
              About and Projects supply the other highlights.
            </p>
            {fields(draft.settings, update("settings"), {
              title: "Site title",
              description: "Search description",
            })}
          </>
        );
      case "/about":
        return (
          <>
            {profileFields({
              bio: "Biography",
              vision: "Looking ahead (also on Vision)",
            })}
            {words({ approach: "How I learn", values: "What I value" })}
          </>
        );
      case "/projects":
        return (
          <List
            key={issue?.attempt}
            initialIndex={issue?.index}
            remove={removeProject}
            hint={(item) => {
              if (!hasProjectData(item))
                return <small>Empty project · skipped on publish</small>;
              const field = missingField(item);
              return field ? (
                <small>Required to publish · {projectRequired[field]}</small>
              ) : null;
            }}
            items={projects}
            label="project"
            change={update("projects")}
            blank={project}
            protect={isSierra}
            render={projectForm}
          />
        );
      case "/research":
      case "/library":
        return (
          <>
            {research && words({ researchIntro: "Research introduction" })}
            <p>
              Published articles appear in Library. Enable Show in Research to
              include an article on both pages. Use a unique lowercase slug with
              letters, numbers and hyphens.
            </p>
            <List
              items={draft.articles}
              label="article"
              change={update("articles")}
              blank={{ ...article, research }}
              include={(a) => !research || a.research}
              render={(item, set) =>
                fields(item, set, {
                  title: "Article title",
                  kind: "Publication type",
                  ...researchFields,
                  figure: "Research figure path",
                  slug: "URL slug",
                  category: "Category",
                  tags: "Tags (one per line)",
                  date: "Publication date",
                  updated: "Last updated",
                  body: "Article body (Markdown)",
                  sources: "Source URLs (one per line)",
                  data: "Data type",
                  limitations: "Limitations",
                  published: "Published (requires date)",
                  research: "Show in Research",
                })
              }
            />
          </>
        );
      case "/identity":
        return (
          <>
            {words({
              identityIntro: "Artwork introduction",
              identityDetail: "Design notes",
            })}
            <h3>Symbols</h3>
            {Object.entries(profile.symbols).map(([name, value]) => (
              <div key={name}>
                <label>
                  {name}
                  <textarea
                    value={value}
                    onChange={(e) =>
                      update("profile")({
                        ...profile,
                        symbols: { ...profile.symbols, [name]: e.target.value },
                      })
                    }
                  />
                </label>
                <button
                  onClick={() => {
                    if (confirm("Remove this symbol?")) {
                      const symbols = { ...profile.symbols };
                      delete symbols[name];
                      update("profile")({ ...profile, symbols });
                    }
                  }}
                >
                  Remove {name}
                </button>
              </div>
            ))}
            <button
              onClick={() => {
                const name = prompt("New symbol name")?.trim();
                if (name && !(name in profile.symbols))
                  update("profile")({
                    ...profile,
                    symbols: { ...profile.symbols, [name]: "" },
                  });
              }}
            >
              + Add symbol
            </button>
          </>
        );
      case "/sierra":
        return (
          <>
            {words({
              sierraTagline: "Project tagline",
              privacy: "Privacy goals",
              limitations: "Limitations",
            })}
            {featured >= 0 ? (
              projectForm(projects[featured], (next) =>
                update("projects")(
                  projects.map((p, i) => (i === featured ? next : p)),
                ),
              )
            ) : (
              <button
                onClick={() =>
                  update("projects")([
                    { ...project, name: "Sierra", flagship: true },
                    ...projects,
                  ])
                }
              >
                Add Sierra project
              </button>
            )}
            {fields(sierra, update("sierra"), {
              stack: "Sierra technology",
              screenshot: "Screenshot path",
              video: "Video URL",
            })}
            <h3>Capability roadmap</h3>
            <List
              items={sierra.features}
              label="feature"
              blank={{ name: "", status: "Planned" as const, detail: "" }}
              change={(features) => update("sierra")({ ...sierra, features })}
              render={(item, set) =>
                fields(
                  item,
                  set,
                  {
                    name: "Feature name",
                    area: "Capability group",
                    evidence: "Verification evidence (required for Verified)",
                    detail: "Details",
                    status: "Capability status",
                  },
                  true,
                )
              }
            />
            <h3>Proposed flows</h3>
            <List
              items={draft.flows}
              change={update("flows")}
              label="flow"
              blank={{ name: "", input: "", review: "", result: "" }}
              protect={() => draft.flows.length === 1}
              render={(item, set) =>
                fields(item, set, {
                  name: "Flow name",
                  input: "Start",
                  review: "Review",
                  result: "Result",
                })
              }
            />
            <h3>Changelog</h3>
            <List
              items={sierra.changelog}
              label="change"
              blank={{ date: "", entry: "" }}
              change={(changelog) => update("sierra")({ ...sierra, changelog })}
              render={(item, set) =>
                fields(item, set, { date: "Date", entry: "Change" })
              }
            />
          </>
        );
      case "/skills":
        return linked(
          "skills",
          "Learning Dashboard",
          learning.map((a) => ({
            title: a.topic,
            description: [a.status, a.next].filter(Boolean).join(" · "),
          })),
        );
      case "/journey":
        return (
          <List
            items={draft.journey}
            label="milestone"
            change={update("journey")}
            blank={row}
            render={(item, set) => fields(item, set, rowLabels)}
          />
        );
      case "/learning":
        return (
          <List
            items={learning}
            label="topic"
            blank={{
              topic: "",
              category: "",
              status: "",
              next: "",
              notes: "",
              solved: null,
              log: [],
            }}
            change={update("learning")}
            render={(item, set) => (
              <>
                {fields(item, set, {
                  topic: "Topic",
                  concepts: "Completed concepts",
                  exercises: "Practical exercises",
                  association: "Related project",
                  category: "Category",
                  status: "Status",
                  next: "Next step",
                  notes: "Notes",
                  solved: "Problems solved",
                })}
                <List
                  items={item.log}
                  label="log entry"
                  blank={{ date: "", entry: "", completed: false }}
                  change={(log) => set({ ...item, log })}
                  render={(entry, save) =>
                    fields(entry, save, {
                      date: "Date",
                      entry: "Entry",
                      completed: "Completed",
                    })
                  }
                />
              </>
            )}
          />
        );
      case "/vision":
        return (
          <>
            {words({ visionIntro: "Vision introduction" })}
            {profileFields({ vision: "Vision statement" })}
            {linked(
              "goals",
              "the last two Journey milestones",
              draft.journey.slice(-2),
            )}
          </>
        );
      case "/contact":
        return (
          <>
            <h3>Other professional links</h3>
            <List
              items={draft.connections}
              change={update("connections")}
              label="link"
              blank={{ title: "", href: "" }}
              render={(item, set) =>
                fields(item, set, {
                  title: "Link label",
                  href: "HTTPS address",
                })
              }
            />
            {words({ contactIntro: "Contact introduction" })}
            {profileFields({
              email: "Public email",
              github: "GitHub URL",
              linkedin: "LinkedIn URL",
              resume: "Resume URL",
            })}
            {fields(draft.settings, update("settings"), {
              contactOpen: "Accept messages locally",
            })}
          </>
        );
    }
  }
  return (
    <>
      {page !== "/" && (
        <label>
          Page heading
          <input
            value={draft.headings[page] ?? ""}
            placeholder={
              page === "/research" ? "Trading & research" : pages[page]
            }
            onChange={(e) => {
              const headings = { ...draft.headings };
              if (e.target.value) headings[page] = e.target.value;
              else delete headings[page];
              update("headings")(headings);
            }}
          />
        </label>
      )}
      {body()}
      <details>
        <summary>Navigation and search metadata</summary>
        {(["labels", "descriptions"] as const).map((key) => (
          <label key={key}>
            {key === "labels" ? "Navigation label" : "Page description"}
            <input
              maxLength={key === "labels" ? 32 : 320}
              value={draft[key][page] ?? ""}
              placeholder={key === "labels" ? pages[page] : "Use page content"}
              onChange={(e) => {
                const values = { ...draft[key] };
                if (e.target.value) values[page] = e.target.value;
                else delete values[page];
                update(key)(values);
              }}
            />
          </label>
        ))}
      </details>
      {Object.entries(suggestions).map(([key, options]) => (
        <datalist key={key} id={"options-" + key}>
          {options.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      ))}
    </>
  );
}
