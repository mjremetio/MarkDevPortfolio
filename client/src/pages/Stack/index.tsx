import { useEffect, useState } from "react";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { usePageMeta } from "@/hooks/usePageMeta";
import { PaletteButton } from "@/components/CommandPalette";
import { PRINCIPLES, STACK } from "./data";
import "../Home/minimal.css";
import "./stack.css";

const KINDS = ["All", ...Array.from(new Set(STACK.flatMap((g) => g.tools.map((t) => t.kind))))];
const TOTAL = STACK.reduce((n, g) => n + g.tools.length, 0);

export default function Stack() {
  const { theme, toggleTheme } = useTheme();
  const [kind, setKind] = useState("All");
  usePageMeta(
    "Stack — Mark Remetio",
    "The tools Mark Remetio builds with: Claude Code and its plugins, a code-rendered video pipeline, this site's libraries and the automation behind it.",
  );
  useEffect(() => {
    document.body.classList.add("mn-body");
    return () => document.body.classList.remove("mn-body");
  }, []);

  return (
    <div className="mn ready st">
      <header className="mn-header scrolled">
        <div className="mn-wrap">
          <a className="mn-brand" href="/">
            <i aria-hidden="true" />
            Mark Remetio
          </a>
          <nav className="mn-nav" aria-label="Primary">
            <a href="/">Home</a>
            <a href="/prompts">Prompts</a>
            <a href="/stack" className="on" aria-current="page">
              Tools
            </a>
            <a href="/learn">Playbook</a>
          </nav>
          <div className="mn-tools">
            <PaletteButton />
            <button
              className="mn-icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </header>

      <section className="mn-wrap st-hero">
        <div className="mn-eyebrow mn-mono">
          <span>The stack</span>
          <span>{TOTAL} tools</span>
        </div>
        <h1 className="mn-display">
          What I <em>build</em> with.
        </h1>
        <p className="mn-lede">
          The agents, add-ons, video pipeline, site libraries and work tools behind everything here. Hosting and payment
          providers are left out on purpose.
        </p>
        <nav className="st-toc mn-mono" aria-label="Sections">
          {STACK.map((g) => (
            <a key={g.id} href={`#${g.id}`}>
              {g.title} <span>{g.tools.length}</span>
            </a>
          ))}
        </nav>
      </section>

      <section className="mn-wrap st-rules" aria-labelledby="rules-h">
        <h2 id="rules-h">How a tool gets in</h2>
        <ol>
          {PRINCIPLES.map((p, i) => (
            <li key={p.title}>
              <span className="mn-mono">{String(i + 1).padStart(2, "0")}</span>
              <b>{p.title}</b>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <main className="mn-wrap st-main">
        <div className="st-filter" role="group" aria-label="Filter by type">
          {KINDS.map((k) => (
            <button key={k} className="pl-chip mn-mono" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {k}
            </button>
          ))}
        </div>
        {STACK.map((g) => {
          const tools = kind === "All" ? g.tools : g.tools.filter((t) => t.kind === kind);
          if (!tools.length) return null;
          return (
            <section key={g.id} id={g.id} className="st-group" aria-labelledby={`${g.id}-h`}>
              <header>
                <h2 id={`${g.id}-h`}>{g.title}</h2>
                <p>{g.blurb}</p>
              </header>
              <div className="st-table" role="table" aria-label={g.title}>
                <div className="st-row st-head mn-mono" role="row">
                  <span role="columnheader">Tool</span>
                  <span role="columnheader">What it does</span>
                  <span role="columnheader">What I use it for</span>
                  <span role="columnheader">Type</span>
                </div>
                {tools.map((t) => (
                  <div key={t.name} className="st-row" role="row">
                    <span role="cell" className="st-name">
                      {t.url ? (
                        <a href={t.url} {...(t.url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                          {t.name} <ArrowUpRight size={13} />
                        </a>
                      ) : (
                        <b>{t.name}</b>
                      )}
                      {t.by && <small>{t.by}</small>}
                    </span>
                    <span role="cell">{t.does}</span>
                    <span role="cell" className="st-use">
                      {t.use}
                    </span>
                    <span role="cell">
                      <i className={`st-kind mn-mono k-${t.kind.toLowerCase().replace(/\s/g, "-")}`}>{t.kind}</i>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
        <p className="st-credit">
          Page format inspired by{" "}
          <a href="https://elronnaranja.com/stack/" target="_blank" rel="noopener noreferrer">
            Elron Naranja's stack
          </a>
          . Spot something outdated? <a href="/#contact">Tell me</a>.
        </p>
      </main>

      <footer className="mn-wrap mn-footer">
        <div className="mn-footer-row mn-mono">
          <span>© {new Date().getFullYear()} Mark Remetio</span>
          <nav aria-label="Footer">
            <a href="/">Home</a>
            <a href="/prompts">Prompts</a>
            <a href="/learn">Playbook</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
