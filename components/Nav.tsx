"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  Menu,
  Search,
  X,
  Terminal,
  Command,
} from "lucide-react";
import { pages } from "@/lib/navigation";
const links = Object.entries(pages);
const commands: Record<string, string> = {
  help: "whoami · about · skills · projects · sierra · research · vision · contact · clear",
  whoami: "Vedant · Independent Developer & AI Builder",
  about: "Independent learner studying Java, algorithms and financial markets.",
  skills:
    "Java and DSA in progress. Exploring automation and quantitative finance.",
  projects: "Sierra · active development",
  sierra: "Personal AI assistant in development.",
  research: "Mathematics and financial markets.",
  vision: "Building intelligence. Engineering my future.",
  contact: "Visit /contact to write to me.",
};
export function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" width="35" height="35">
      <path
        fill="currentColor"
        d="M2 2H31V7H13L23 18 13 29H32V34H2V32L15 18 2 4Z"
      />
      <path
        fill="#ed1414"
        d="M29 10l1.6 4.3H35l-3.6 2.8 1.4 4.3-3.8-2.7-3.8 2.7 1.4-4.3-3.6-2.8h4.4Z"
      />
    </svg>
  );
}
export function Nav({
  extra,
  answers,
}: {
  extra: string[][];
  answers: string[][];
}) {
  const path = usePathname(),
    dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [mode, set] = useState("Search"),
    [q, query] = useState(""),
    [idx, select] = useState(0),
    [lines, log] = useState<string[]>([]);
  function open(m: string) {
    set(m);
    query("");
    select(0);
    dialog.current?.showModal();
    requestAnimationFrame(() => input.current?.focus());
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("Search");
      }
    }
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const ask = mode === "Ask the portfolio";
  const words =
    q
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter(
        (w) =>
          w.length > 1 &&
          !"what is does the how about are can you who his and for vedant"
            .split(" ")
            .includes(w),
      ) ?? [];
  const rows = ask
    ? answers
        .map((row) => ({
          row,
          score: words.filter((w) => row.join(" ").toLowerCase().includes(w))
            .length,
        }))
        .filter((r) => !words.length || r.score)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((r) => r.row)
    : [...links, ...extra].filter(([url, label]) =>
        (label + " " + url).toLowerCase().includes(q.toLowerCase()),
      );
  const terminal = mode === "Terminal";
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header>
        <div className="wrap bar">
          <Link className="brand" href="/">
            <Mark />
            Vedant
          </Link>
          <nav>
            {links.slice(0, 5).map(([url, name]) => (
              <Link
                key={url}
                aria-current={url === path ? "page" : undefined}
                href={url}
              >
                {name}
              </Link>
            ))}
            <button onClick={() => open("Menu")}>
              More <ChevronDown size={14} />
            </button>
          </nav>
          <div className="actions">
            <button
              className="search"
              aria-label="Search"
              onClick={() => open("Search")}
            >
              <Search size={18} />
              <kbd>
                <Command size={12} /> K
              </kbd>
            </button>
            <Link className="talk" href="/contact">
              Contact <ArrowUpRight size={16} />
            </Link>
            <button
              aria-label="Menu"
              className="mobile"
              onClick={() => open("Menu")}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <dialog
        ref={dialog}
        aria-label={mode}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="panel">
          <div className="between">
            <span className="mono">{mode}</span>
            <button aria-label="Close" onClick={() => dialog.current?.close()}>
              <X />
            </button>
          </div>
          {ask && (
            <p>
              Local search of public excerpts. Questions stay in your browser.
            </p>
          )}
          {mode !== "Menu" && (
            <input
              ref={input}
              aria-label={mode}
              value={q}
              placeholder={
                terminal
                  ? "Type help"
                  : ask
                    ? "What is Sierra?"
                    : "Search pages, projects and notes"
              }
              onChange={(e) => {
                query(e.target.value);
                select(0);
              }}
              onKeyDown={(e) => {
                if (terminal) {
                  if (e.key === "Enter") {
                    const cmd = q.trim().toLowerCase();
                    log(
                      cmd === "clear"
                        ? []
                        : [
                            ...lines.slice(-6),
                            "› " + cmd,
                            Object.hasOwn(commands, cmd)
                              ? commands[cmd]
                              : "Type help for commands.",
                          ],
                    );
                    query("");
                  }
                  return;
                }
                if (!rows.length) return;
                if (e.key === "Enter")
                  document.getElementById("option" + idx)?.click();
                if (["ArrowDown", "ArrowUp"].includes(e.key)) {
                  e.preventDefault();
                  const i =
                    (idx + (e.key === "ArrowDown" ? 1 : -1) + rows.length) %
                    rows.length;
                  select(i);
                  document
                    .getElementById("option" + i)
                    ?.scrollIntoView({ block: "nearest" });
                }
              }}
            />
          )}
          {terminal ? (
            <pre>{lines.join("\n")}</pre>
          ) : (
            <div className="results">
              {(mode === "Menu" ? links : rows).map(([u, n, snippet], i) => (
                <Link
                  key={i}
                  id={"option" + i}
                  className={mode !== "Menu" && idx === i ? "selected" : ""}
                  onClick={() => dialog.current?.close()}
                  href={u}
                >
                  <span>
                    {n}
                    {snippet && <small>{snippet}</small>}
                  </span>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
              {!rows.length && <p>No matches</p>}
            </div>
          )}
          {!terminal && (
            <div className="tools">
              <button
                onClick={() => open(ask ? "Search" : "Ask the portfolio")}
              >
                {ask ? "Search pages" : "Ask the portfolio"}
              </button>
              <button onClick={() => open("Terminal")}>
                <Terminal size={16} /> Terminal
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
