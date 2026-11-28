import { Command } from "cmdk";
import { DialogDescription, DialogTitle } from "@radix-ui/react-dialog";
import { useLocation } from "wouter";
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  Clapperboard,
  Database,
  Code2,
  Copy,
  FileText,
  Github,
  Heart,
  Home,
  Image,
  Layers,
  LayoutTemplate,
  Linkedin,
  Mail,
  Monitor,
  Moon,
  Music,
  Palette as PaletteIcon,
  PenLine,
  Shapes,
  Sparkles,
  Sun,
  User,
  Wand2,
  Workflow,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTheme } from "@/hooks/useTheme";
import { useContentSection } from "@/hooks/useContentSection";
import { getContactContent } from "@/utils/contentLoader";
import { CODING_PROMPTS } from "@/pages/Prompts/codingPrompts";
import { FIX_PROMPTS } from "@/pages/Prompts/fixPrompts";
import { STACK } from "@/pages/Stack/data";

type Icon = LucideIcon;

const PAGES: { label: string; to: string; icon: Icon; hint?: string; keywords?: string[] }[] = [
  { label: "Home", to: "/", icon: Home },
  { label: "Work", to: "/#work", icon: Boxes, hint: "Projects", keywords: ["portfolio", "projects", "case studies"] },
  { label: "About", to: "/#bio", icon: User, keywords: ["bio", "experience"] },
  { label: "Services", to: "/#services", icon: Layers, keywords: ["hire", "pricing"] },
  { label: "Skills & stack", to: "/#stack", icon: Code2, keywords: ["skills", "technologies"] },
  { label: "Contact", to: "/#say-hi", icon: Mail, keywords: ["email", "hire"] },
  { label: "Hub", to: "/hub", icon: Sparkles, hint: "App-style overview" },
  { label: "Prompt library", to: "/prompts", icon: Sparkles, keywords: ["coding prompts"] },
  { label: "Video prompt builder", to: "/prompts#video-builder", icon: Clapperboard, keywords: ["hyperframes", "remotion"] },
  { label: "Banner prompt builder", to: "/prompts#banner-builder", icon: Image, keywords: ["chatgpt", "graphic", "poster"] },
  { label: "Resume / CV builder", to: "/prompts#resume-builder", icon: FileText, keywords: ["cv", "portfolio", "job", "pdf"] },
  { label: "UI/UX prompts", to: "/prompts#uiux", icon: Layers, keywords: ["design", "ux", "ui", "accessibility", "a11y", "audit", "figma"] },
  { label: "Motion library", to: "/prompts#motion", icon: Sparkles, keywords: ["animation", "css", "framer", "gsap", "transition", "keyframes"] },
  { label: "SVG studio", to: "/prompts#svg-builder", icon: Shapes, keywords: ["svg", "icon", "logo", "pattern", "wave", "blob", "vector"] },
  { label: "Video prompts", to: "/prompts#videos", icon: Clapperboard, hint: "703 credited" },
  { label: "Fix-it prompts", to: "/prompts#fixes", icon: Wrench },
  { label: "Sound effects", to: "/prompts#sounds", icon: Music, hint: "Free CC0 pack" },
  { label: "Tools I use", to: "/stack", icon: Wrench, keywords: ["stack", "plugins"] },
  { label: "Playbook", to: "/learn", icon: BookOpen, keywords: ["guides", "learn", "claude", "ai", "repos"] },
  { label: "Playbook · Agent Skills", to: "/learn#skills", icon: BookOpen, keywords: ["matt pocock"] },
  { label: "Playbook · Go Deeper", to: "/learn#go-deeper", icon: BookOpen },
  { label: "Playbook · GitHub repos", to: "/learn#repos", icon: Github, keywords: ["open source", "mcp", "skills", "github links"] },
  { label: "Claude Code skills", to: "/learn#cc/skills", icon: Boxes, hint: "Catalog", keywords: ["aitmpl", "templates", "components"] },
  { label: "Claude Code agents", to: "/learn#cc/agents", icon: Boxes, hint: "Catalog", keywords: ["subagents", "aitmpl"] },
  { label: "Claude Code commands", to: "/learn#cc/commands", icon: Boxes, hint: "Catalog", keywords: ["slash", "aitmpl"] },
  { label: "Claude Code hooks", to: "/learn#cc/hooks", icon: Boxes, hint: "Catalog", keywords: ["aitmpl"] },
  { label: "Claude Code settings", to: "/learn#cc/settings", icon: Boxes, hint: "Catalog", keywords: ["aitmpl", "settings.json"] },
  { label: "MCP servers catalog", to: "/learn#cc/mcps", icon: Boxes, hint: "Catalog", keywords: ["mcp", "aitmpl"] },
  { label: "Claude Code mods", to: "/learn#cc/mods", icon: Boxes, hint: "Catalog", keywords: ["aitmpl"] },
  { label: "Claude Code plugins", to: "/learn#cc/plugins", icon: Boxes, hint: "Catalog", keywords: ["aitmpl"] },
  { label: "Trending components", to: "/learn#trending", icon: Sparkles, hint: "Updated daily", keywords: ["popular", "aitmpl", "installs"] },
  { label: "3D desk", to: "/desk", icon: Monitor, keywords: ["three.js"] },
];

function Item({
  value,
  keywords,
  icon: Icon,
  children,
  hint,
  onSelect,
}: {
  value: string;
  keywords?: string[];
  icon: Icon;
  children: ReactNode;
  hint?: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item value={value} keywords={keywords} onSelect={onSelect} className="cp-item">
      <Icon size={16} />
      <span className="cp-label">{children}</span>
      {hint && <span className="cp-hint">{hint}</span>}
    </Command.Item>
  );
}

/**
 * Word-based matching instead of cmdk's fuzzy subsequence match (which lets
 * "banner" hit unrelated prompts letter by letter). Every search word must
 * appear in the title or keywords; title hits, and hits at a word start, rank higher.
 */
function filter(value: string, search: string, keywords: string[] = []) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const title = value.toLowerCase().replace(/^\S+ /, ""); // drop the "page "/"tool " prefix
  const extra = keywords.join(" ").toLowerCase();
  let score = 0;
  for (const w of words) {
    const i = title.indexOf(w);
    if (i >= 0) score += i === 0 || /[^a-z0-9]/.test(title[i - 1]) ? 3 : 2;
    else if (extra.includes(w)) score += 1;
    else return 0;
  }
  return score / (words.length * 3);
}

/** After a route change, wait for the target section to render, then scroll to it. */
function scrollToHash(hash: string) {
  let tries = 0;
  const step = () => {
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (tries++ < 40) window.setTimeout(step, 75);
  };
  step();
}

export default function Palette({
  open,
  onOpenChange,
  onToast,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onToast: (msg: string) => void;
}) {
  const [path, navigate] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [contact] = useContentSection<{ email?: string; socialLinks?: { name: string; url: string }[] }>(
    "contact",
    getContactContent(),
  );
  const email = contact?.email ?? "";
  const social = (re: RegExp) => contact?.socialLinks?.find((s) => re.test(s.url) && /^https?:\/\/[^/]+\/./.test(s.url))?.url;
  const linkedin = social(/linkedin/i);
  const github = social(/github/i);

  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };
  const go = (to: string) =>
    run(() => {
      const [p, hash] = to.split("#");
      const target = p || "/";
      if (target === path) {
        if (hash) {
          history.replaceState(null, "", `${target}#${hash}`);
          window.dispatchEvent(new HashChangeEvent("hashchange"));
          scrollToHash(hash);
        } else window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      navigate(to);
      if (hash) scrollToHash(hash);
      else window.scrollTo(0, 0);
    });
  const copy = (text: string, msg: string) =>
    run(() => navigator.clipboard?.writeText(text).then(() => onToast(msg), () => onToast("Couldn't copy")));
  const open_ = (url: string) => run(() => window.open(url, "_blank", "noopener,noreferrer"));

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Search the site"
      className="cp"
      filter={filter}
      overlayClassName="cp-overlay"
      contentClassName="cp-content"
    >
      <DialogTitle className="cp-sr">Search the site</DialogTitle>
      <DialogDescription className="cp-sr">
        Jump to a page, open a prompt, copy a fix-it prompt or run an action.
      </DialogDescription>
      <div className="cp-head">
        <Command.Input className="cp-input" placeholder="Search pages, prompts, tools…" autoFocus />
        <kbd className="cp-esc">esc</kbd>
      </div>
      <Command.List className="cp-list">
        <Command.Empty className="cp-empty">No matches. Try “agent”, “captions” or “supabase”.</Command.Empty>

        <Command.Group heading="Go to" className="cp-group">
          {PAGES.map((p) => (
            <Item key={p.to} value={`page ${p.label}`} keywords={p.keywords} icon={p.icon} hint={p.hint} onSelect={() => go(p.to)}>
              {p.label}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Actions" className="cp-group">
          <Item value="action toggle theme dark light mode" icon={theme === "dark" ? Sun : Moon} onSelect={() => run(toggleTheme)}>
            Switch to {theme === "dark" ? "light" : "dark"} mode
          </Item>
          {email && (
            <Item value="action copy email address" icon={Copy} hint={email} onSelect={() => copy(email, "Email copied")}>
              Copy email
            </Item>
          )}
          {email && (
            <Item value="action email start a project hire" icon={Mail} onSelect={() => run(() => (window.location.href = `mailto:${email}?subject=Project%20inquiry`))}>
              Start a project by email
            </Item>
          )}
          {linkedin && (
            <Item value="action linkedin profile" icon={Linkedin} onSelect={() => open_(linkedin)}>
              LinkedIn
            </Item>
          )}
          {github && (
            <Item value="action github profile code" icon={Github} onSelect={() => open_(github)}>
              GitHub
            </Item>
          )}
        </Command.Group>

        <Command.Group heading="Coding prompts" className="cp-group">
          {CODING_PROMPTS.map((p) => (
            <Item
              key={p.id}
              value={`prompt ${p.title}`}
              keywords={[p.category, ...(p.tags ?? [])]}
              icon={Code2}
              hint={p.category}
              onSelect={() => go(`/prompts#${p.id}`)}
            >
              {p.title}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Fix-it prompts · copies the prompt" className="cp-group">
          {FIX_PROMPTS.map((f) => (
            <Item key={f.id} value={`fix ${f.problem}`} keywords={[f.group, f.cause]} icon={Zap} hint={f.group} onSelect={() => copy(f.prompt, "Fix-it prompt copied")}>
              {f.problem}
            </Item>
          ))}
        </Command.Group>

        <Command.Group heading="Tools" className="cp-group">
          {STACK.flatMap((g) =>
            g.tools.map((t) => (
              <Item key={`${g.id}-${t.name}`} value={`tool ${t.name}`} keywords={[t.does, t.kind, g.title]} icon={ArrowUpRight} hint={g.title} onSelect={() => go(`/stack#${g.id}`)}>
                {t.name}
              </Item>
            )),
          )}
        </Command.Group>
      </Command.List>
      <div className="cp-foot">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> move
        </span>
        <span>
          <kbd>↵</kbd> open
        </span>
        <span>
          <kbd>esc</kbd> close
        </span>
      </div>
    </Command.Dialog>
  );
}
