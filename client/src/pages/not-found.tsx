import { useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";
import "./Home/minimal.css";

const LINKS = [
  { href: "/", label: "Homepage", note: "Work, experience and contact" },
  { href: "/prompts", label: "Prompt library", note: "Coding & video prompts, free sounds" },
  { href: "/learn", label: "Playbook", note: "AI guides, agent skills and GitHub repos" },
  { href: "/desk", label: "3D desk", note: "An interactive tour of my setup" },
];

export default function NotFound() {
  usePageMeta("Page not found — Mark Remetio");

  useEffect(() => {
    document.body.classList.add("mn-body");
    return () => document.body.classList.remove("mn-body");
  }, []);

  return (
    <div className="mn ready">
      <main className="mn-wrap nf">
        <div className="mn-eyebrow mn-mono">
          <span>Error 404</span>
          <span>{typeof window !== "undefined" ? window.location.pathname : ""}</span>
        </div>
        <h1 className="mn-display">
          This page took a <em>wrong turn.</em>
        </h1>
        <p className="mn-lede mn-muted">The link may be old or mistyped. Here's where you can go instead.</p>
        <ul className="mn-index mn-list nf-links">
          {LINKS.map((l, i) => (
            <li key={l.href}>
              <a className="mn-proj" href={l.href}>
                <span className="mn-mono idx">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="t">{l.label}</span>
                  <span className="d">{l.note}</span>
                </span>
                <span />
                <span className="go">
                  <ArrowUpRight size={20} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
