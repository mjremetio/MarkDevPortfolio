import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUpRight, ChevronDown, Coffee, Menu, X } from "lucide-react";
import "./siteNav.css";

/**
 * The site-wide menus: Prompts, Tools and Playbook, each with a sub-nav.
 * Desktop shows them as hover/focus dropdowns inside `.mn-nav`; below the
 * nav breakpoint `MobileMenu` lists the same links in a sheet.
 */

/**
 * Buy Me a Coffee page, e.g. "https://buymeacoffee.com/yourname".
 * Every support link on the site renders only when this is set.
 */
export const SUPPORT_URL = "https://buymeacoffee.com/ovoxdkm61b";

/** Header pill linking to the support page; renders nothing until SUPPORT_URL is set. */
export function SupportButton() {
  if (!SUPPORT_URL) return null;
  return (
    <a className="mn-support" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" title="Buy me a coffee">
      <Coffee size={15} aria-hidden="true" />
      <span>Support</span>
    </a>
  );
}

type Item = { label: string; href: string; hint?: string };
type Column = { title?: string; items: Item[] };
type MenuDef = { id: "prompts" | "tools" | "playbook"; label: string; href: string; all: string; columns: Column[] };

export const MENUS: MenuDef[] = [
  {
    id: "prompts",
    label: "Prompts",
    href: "/prompts",
    all: "All prompts",
    columns: [
      {
        title: "Libraries",
        items: [
          { label: "Coding", href: "/prompts#coding" },
          { label: "UI/UX", href: "/prompts#uiux" },
          { label: "Image generation", href: "/prompts#image" },
          { label: "Writing & content", href: "/prompts#writing" },
          { label: "Data & SQL", href: "/prompts#data" },
          { label: "Automation", href: "/prompts#automation" },
          { label: "Fix-it", href: "/prompts#fixes" },
          { label: "Saved ♥", href: "/prompts#saved" },
        ],
      },
      {
        title: "Builders & media",
        items: [
          { label: "CLAUDE.md builder", href: "/prompts#claude-md" },
          { label: "Prompt improver", href: "/prompts#improve" },
          { label: "Landing page builder", href: "/prompts#landing-builder" },
          { label: "Colours & fonts", href: "/prompts#colours" },
          { label: "SVG studio", href: "/prompts#svg-builder" },
          { label: "Video / banner / resume", href: "/prompts#video-builder" },
          { label: "Motion library", href: "/prompts#motion" },
          { label: "Videos & sounds", href: "/prompts#videos" },
        ],
      },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    href: "/stack",
    all: "The whole stack",
    columns: [
      {
        items: [
          { label: "The core", href: "/stack#core", hint: "What every project starts in" },
          { label: "Claude Code add-ons", href: "/stack#addons", hint: "Plugins and skills I keep installed" },
          { label: "Video & media", href: "/stack#video", hint: "Code-rendered video, script to MP4" },
          { label: "This website", href: "/stack#site", hint: "What this site runs on" },
          { label: "Automation & work tools", href: "/stack#work", hint: "The automation behind it" },
        ],
      },
    ],
  },
  {
    id: "playbook",
    label: "Playbook",
    href: "/learn",
    all: "Open the Playbook",
    columns: [
      {
        title: "Guides",
        items: [
          { label: "Start Here", href: "/learn#basics" },
          { label: "Head Start", href: "/learn#head-start" },
          { label: "Go Deeper", href: "/learn#go-deeper" },
          { label: "Extras", href: "/learn#extras" },
          { label: "Agent Skills", href: "/learn#skills" },
          { label: "GitHub Repos", href: "/learn#repos" },
        ],
      },
      {
        title: "Claude Code catalog",
        items: [
          { label: "Skills", href: "/learn#cc/skills" },
          { label: "Agents", href: "/learn#cc/agents" },
          { label: "Commands", href: "/learn#cc/commands" },
          { label: "Hooks", href: "/learn#cc/hooks" },
          { label: "MCPs", href: "/learn#cc/mcps" },
          { label: "Plugins", href: "/learn#cc/plugins" },
          { label: "Trending", href: "/learn#trending" },
        ],
      },
    ],
  },
];

export type MenuId = MenuDef["id"];

function Dropdown({ m, current }: { m: MenuDef; current?: MenuId }) {
  // Hover and focus open the panel in CSS; `closed` lets Escape or a click
  // dismiss it until the pointer or focus leaves.
  const [closed, setClosed] = useState(false);
  const close = () => {
    setClosed(true);
    (document.activeElement as HTMLElement | null)?.blur();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  };
  const on = current === m.id;
  return (
    <div
      className="mn-dd"
      data-closed={closed || undefined}
      onMouseLeave={() => setClosed(false)}
      onFocus={() => setClosed(false)}
      onKeyDown={onKey}
    >
      <a href={m.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined} aria-haspopup="true">
        {m.label}
        <ChevronDown size={13} aria-hidden="true" />
      </a>
      <div className="mn-dd-pop">
        <div className={`mn-dd-panel${m.columns.length > 1 ? " cols" : ""}`} aria-label={`${m.label} sections`}>
          {m.columns.map((c, i) => (
            <div key={i} className="mn-dd-col">
              {c.title && <span className="mn-dd-title mn-mono">{c.title}</span>}
              {c.items.map((it) => (
                <a key={it.href} href={it.href} onClick={close} className={it.hint ? "rich" : undefined}>
                  <b>{it.label}</b>
                  {it.hint && <span>{it.hint}</span>}
                </a>
              ))}
            </div>
          ))}
          <a className="mn-dd-all" href={m.href} onClick={close}>
            {m.all} <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}

/** The three dropdown menus, rendered inside an existing `.mn-nav`. */
export function NavMenus({ current }: { current?: MenuId }) {
  return (
    <>
      {MENUS.map((m) => (
        <Dropdown key={m.id} m={m} current={current} />
      ))}
    </>
  );
}

/** Menu button plus sheet for widths where `.mn-nav` is hidden. */
export function MobileMenu({ sections }: { sections?: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);
  const links = sections?.length ? sections : [{ href: "/", label: "Home" }];
  return (
    <div className="mn-mm" ref={ref}>
      <button className="mn-icon" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
      {open && (
        <nav className="mn-mm-sheet" aria-label="Site menu" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
          <div className="mn-mm-group">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="top">
                {l.label}
              </a>
            ))}
          </div>
          {MENUS.map((m) => (
            <div key={m.id} className="mn-mm-group">
              <a href={m.href} className="top">
                {m.label}
              </a>
              <div className="mn-mm-sub">
                {m.columns.flatMap((c) => c.items).map((it) => (
                  <a key={it.href} href={it.href}>
                    {it.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
          {SUPPORT_URL && (
            <div className="mn-mm-group">
              <a href={SUPPORT_URL} className="top" target="_blank" rel="noopener noreferrer">
                Buy me a coffee
              </a>
            </div>
          )}
        </nav>
      )}
    </div>
  );
}
