import type { CSSProperties } from "react";
import "./project-cover.css";

/**
 * Typographic cover for a project with no screenshot: the title, its stack and
 * a hue derived from the title, so each project keeps the same colour everywhere.
 * Deliberately not a fake screenshot.
 */
export default function ProjectCover({ title, tech, className = "" }: { title: string; tech?: string; className?: string }) {
  let h = 0;
  for (const c of title) h = (h * 31 + c.charCodeAt(0)) % 360;
  const initials = title
    .replace(/[—–-].*$/, "")
    .split(/\s+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  return (
    <div className={`pc ${className}`} style={{ "--pc-h": h } as CSSProperties}>
      <span className="pc-mark" aria-hidden="true">
        {initials}
      </span>
      <span className="pc-title">{title}</span>
      {tech && <span className="pc-tech">{tech}</span>}
    </div>
  );
}
