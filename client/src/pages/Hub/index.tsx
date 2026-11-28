import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Bot,
  BookOpen,
  Boxes,
  Check,
  Copy,
  FileText,
  Github,
  Hammer,
  Home as HomeIcon,
  Layers,
  Lightbulb,
  Linkedin,
  Mail,
  MessageCircle,
  Monitor,
  Moon,
  Rocket,
  Sparkles,
  Sun,
  Trophy,
  Wrench,
  X,
} from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { usePageMeta } from "@/hooks/usePageMeta";
import { PaletteButton } from "@/components/CommandPalette";
import { useContentSection } from "@/hooks/useContentSection";
import ProjectCover from "@/components/ProjectCover";
import { getRenderableImageSource } from "@/utils/imagePath";
import { getContactContent, getHeroContent, getProjectsContent } from "@/utils/contentLoader";
import { DEFAULT_CREDENTIALS, experiences, SERVICES } from "../Home/data";
import { CODING_PROMPTS } from "../Prompts/codingPrompts";
import { FIX_PROMPTS } from "../Prompts/fixPrompts";
import "../Home/minimal.css";
import "./hub.css";

/**
 * "Hub" homepage variant: an animated build-pipeline intro, then an app-style
 * shell (profile sidebar + bento grid). Same CMS content as the homepage.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

const PIPELINE = [
  { icon: Lightbulb, label: "Idea" },
  { icon: FileText, label: "Spec & domain model" },
  { icon: Bot, label: "Build with agents" },
  { icon: Rocket, label: "Shipped" },
];

const DRIVERS = [
  "Claude Code",
  "Cursor",
  "n8n",
  "LangGraph",
  "Supabase",
  "pgvector",
  "Vercel",
  "React",
  "Laravel",
  "SwiftUI",
  "GitHub",
  "Figma",
];

const AI_BUILDS = [
  ["Tool-using agents", "MCP servers", "Multi-agent orchestration", "Browser agents", "Guardrails"],
  ["RAG pipelines", "Hybrid search + rerank", "Evals & LLM-as-judge", "Prompt caching", "Model routing"],
];

const isRealUrl = (u?: string) => !!u && /^https?:\/\/[^/]+/.test(u);

function Marquee({ items, reverse, className = "" }: { items: string[]; reverse?: boolean; className?: string }) {
  return (
    <div className={`hb-marquee ${className}`} aria-hidden="true">
      <div className={`hb-marquee-track${reverse ? " rev" : ""}`}>
        {[...items, ...items].map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
    </div>
  );
}

/** Pipeline steps tick green one after another, once. */
function Intro({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStep(PIPELINE.length);
      return;
    }
    const t = window.setInterval(() => setStep((s) => (s < PIPELINE.length ? s + 1 : s)), 650);
    return () => window.clearInterval(t);
  }, []);
  const done = step >= PIPELINE.length;
  return (
    <section className="hb-intro">
      <h1>
        Ideas in. <em>Shipped software</em> out.
      </h1>
      <ol className="hb-pipe" style={{ ["--n" as string]: PIPELINE.length, ["--k" as string]: Math.max(0, step - 1) }}>
        {PIPELINE.map(({ icon: Icon, label }, i) => (
          <li key={label} className={i < step ? "on" : undefined}>
            <span className="node">
              <Icon size={20} />
              <i className="tick" aria-hidden="true">
                <Check size={11} strokeWidth={3} />
              </i>
            </span>
            <span className="lbl">{label}</span>
          </li>
        ))}
      </ol>
      <p className={`hb-status mn-mono${done ? " done" : ""}`} aria-live="polite">
        {done ? "Pipeline complete · deployed to production" : "Running pipeline…"}
      </p>
      <button className="hb-enter mn-mono" onClick={onDone}>
        Enter ↓
      </button>
    </section>
  );
}

function HelpWidget({ email, linkedin }: { email: string; linkedin?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    panel.current?.querySelector<HTMLElement>("a,button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="hb-help">
      {open && (
        <div ref={panel} className="hb-help-panel" role="dialog" aria-label="Quick contact">
          <div className="hb-help-head">
            <b>Hi! How can I help?</b>
            <button className="mn-icon" onClick={() => setOpen(false)} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          {email && (
            <a href={`mailto:${email}?subject=Project%20inquiry`}>
              <Mail size={15} /> Start a project
            </a>
          )}
          {email && (
            <button
              onClick={() =>
                navigator.clipboard?.writeText(email).then(
                  () => setCopied(true),
                  () => {},
                )
              }
            >
              {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied!" : "Copy my email"}
            </button>
          )}
          {linkedin && (
            <a href={linkedin} target="_blank" rel="noopener noreferrer">
              <Linkedin size={15} /> Message me on LinkedIn
            </a>
          )}
          <a href="/prompts">
            <Sparkles size={15} /> Grab a free prompt
          </a>
          <a href="/learn#skills">
            <BookOpen size={15} /> Learn agent skills
          </a>
        </div>
      )}
      {!open && <span className="hb-help-bubble">How can I help?</span>}
      <button className="hb-help-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Quick contact">
        <MessageCircle size={22} />
        <i aria-hidden="true" />
      </button>
    </div>
  );
}

export default function Hub() {
  usePageMeta(
    "Mark Remetio — Full-Stack & AI Engineer",
    "Full-stack and AI engineer: agents, RAG, Domain-Driven Design and production web apps. Projects, services and a free prompt library.",
  );
  const { theme, toggleTheme } = useTheme();
  const [hero] = useContentSection<Any>("hero", getHeroContent());
  const [projectsC] = useContentSection<Any>("projects", getProjectsContent());
  const [contact] = useContentSection<Any>("contact", getContactContent());
  const [creds] = useContentSection<Any>("credentials", DEFAULT_CREDENTIALS);

  useEffect(() => {
    document.body.classList.add("mn-body");
    return () => document.body.classList.remove("mn-body");
  }, []);

  const app = useRef<HTMLDivElement>(null);
  const enter = () => app.current?.scrollIntoView({ behavior: "smooth" });

  const name: string = hero?.name ?? "Mark Remetio";
  const email: string = contact?.email || "";
  const status: string = hero?.badges?.[0]?.text ?? "Available for work";
  const socials: { name: string; url: string }[] = (contact?.socialLinks ?? []).filter((s: Any) => isRealUrl(s.url));
  const linkedin = socials.find((s) => /linkedin/i.test(s.url))?.url;
  const github = socials.find((s) => /github/i.test(s.url))?.url;

  const [avatarStep, setAvatarStep] = useState(0);
  const avatar = [getRenderableImageSource(hero?.profilePicture), "/mark-remetio.jpg"].filter(Boolean)[avatarStep] as
    | string
    | undefined;

  // Rotating preview: projects with screenshots first (live ones leading), then
  // the rest as typographic covers.
  const shots = useMemo(() => {
    const all = ((projectsC?.projects ?? []) as Any[]).map((p) => ({
      title: p.title as string,
      img: getRenderableImageSource(p.imagePlaceholder),
      url: p.liveLink as string | undefined,
      tech: (Array.isArray(p.technologies) ? p.technologies : String(p.technologies ?? "").split(","))
        .map((t: string) => t.trim())
        .filter(Boolean)
        .slice(0, 3)
        .join(" · "),
    }));
    // Static screenshots first (legacy /api/uploads paths may 404), live sites before others.
    const rank = (p: (typeof all)[number]) =>
      (p.img && !p.img.startsWith("/api/") ? 0 : 2) + (isRealUrl(p.url) ? 0 : 1);
    const unique = all.filter((p, i) => all.findIndex((q) => q.title === p.title) === i);
    return unique.sort((a, b) => rank(a) - rank(b)).slice(0, 8);
  }, [projectsC]);
  const projectCount = (projectsC?.projects ?? []).length;
  const [shot, setShot] = useState(0);
  const [broken, setBroken] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (shots.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setShot((i) => (i + 1) % shots.length), 3200);
    return () => window.clearInterval(t);
  }, [shots.length]);

  const awards: Any[] = creds?.achievements ?? [];
  const certs: Any[] = creds?.certifications ?? [];
  const years = hero?.stats?.[0]?.value ?? "7+";

  const nav = [
    { href: "#top", label: "Home", icon: HomeIcon, on: true },
    { href: "/#work", label: "Projects", icon: Boxes },
    { href: "/prompts", label: "Prompt library", icon: Sparkles },
    { href: "/stack", label: "My stack", icon: Wrench },
    { href: "/learn", label: "Claude Playbook", icon: BookOpen },
    { href: "/desk", label: "3D desk", icon: Monitor },
    { href: "/", label: "Full portfolio", icon: Layers },
  ];

  return (
    <div className="mn ready hb">
      <svg className="hb-contours" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-50 180 C 180 40, 420 300, 640 160 S 1020 -20, 1260 120" />
        <path d="M-60 520 C 220 380, 380 700, 700 560 S 1080 360, 1280 520" />
        <path d="M200 960 C 260 760, 520 820, 600 700 S 860 560, 980 940" />
        <ellipse cx="300" cy="420" rx="190" ry="150" />
        <ellipse cx="980" cy="760" rx="240" ry="130" />
      </svg>

      <Intro onDone={enter} />

      <div className="hb-app" ref={app} id="top">
        <aside className="hb-side">
          <div className="hb-id">
            {avatar ? (
              <img
                className="hb-avatar"
                src={avatar}
                alt={name}
                width={96}
                height={96}
                onError={() => setAvatarStep((s) => s + 1)}
              />
            ) : (
              <span className="hb-avatar" />
            )}
            <h2>
              {name} <BadgeCheck size={18} className="hb-verified" aria-label="Verified" />
            </h2>
            <p className="mn-mono">@mjremetio · Manila</p>
            <div className="hb-socials">
              {linkedin && (
                <a href={linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                  <Linkedin size={16} />
                </a>
              )}
              {github && (
                <a href={github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                  <Github size={16} />
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} aria-label="Email">
                  <Mail size={16} />
                </a>
              )}
              <button
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
          <PaletteButton className="hb-search" />
          <nav className="hb-nav" aria-label="Primary">
            {nav.map(({ href, label, icon: Icon, on }) => (
              <a key={label} href={href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
                <Icon size={17} /> {label}
              </a>
            ))}
          </nav>
          <p className="hb-foot mn-mono">© {new Date().getFullYear()} {name}</p>
        </aside>

        <main className="hb-main">
          <header className="hb-head">
            <div>
              <h1>
                I build software that <em>thinks</em>, and ships.
              </h1>
              <p className="mn-muted">
                Full-stack &amp; AI engineer. Agents, RAG and domain-driven web apps, from first spec to production.
              </p>
            </div>
            {email && (
              <a className="mn-btn primary" href={`mailto:${email}`}>
                <Mail size={15} /> Let's talk
              </a>
            )}
          </header>

          <div className="hb-drivers">
            <div className="hb-drivers-label">
              <span className="mn-mono">Daily drivers</span>
              <b>Tools I build with</b>
            </div>
            <Marquee items={DRIVERS} />
          </div>

          <div className="hb-bento">
            {/* profile */}
            <article className="hb-card hb-profile">
              <span className="hb-pill mn-mono">
                <i className="dot" /> {status}
              </span>
              {avatar && <img className="hb-portrait" src={avatar} alt="" />}
              <p className="mn-mono hb-hi">Hi, I'm</p>
              <h3>{name}</h3>
              <p className="mn-mono hb-roles">Full-stack · AI engineer · DDD · Manila</p>
              <p className="hb-tag">
                Spec it. Build it. <b>Ship it.</b>
              </p>
              <div className="hb-mini-stats">
                <div>
                  <b>{years}</b>
                  <span className="mn-mono">Years</span>
                </div>
                <div>
                  <b>{projectCount}</b>
                  <span className="mn-mono">Projects</span>
                </div>
                <div>
                  <b>{awards.length + certs.length}</b>
                  <span className="mn-mono">Credentials</span>
                </div>
              </div>
            </article>

            {/* projects */}
            <article className="hb-card hb-projects">
              <div className="hb-card-head">
                <span className="hb-ico">
                  <Boxes size={17} />
                </span>
                <div>
                  <h3>Projects</h3>
                  <p>Web apps, LMS platforms, AI tools and iOS apps, all in production.</p>
                </div>
              </div>
              <div className="hb-shots">
                {shots.map((s, i) => (
                  <a
                    key={s.title}
                    href={isRealUrl(s.url) ? s.url : "/#work"}
                    target={isRealUrl(s.url) ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className={`hb-shot${i === shot % shots.length ? " on" : ""}`}
                    tabIndex={i === shot % shots.length ? 0 : -1}
                    aria-label={s.title}
                  >
                    <span className="hb-browser" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    {s.img && !broken.has(s.img) ? (
                      <>
                        <img
                          src={s.img}
                          alt=""
                          loading="lazy"
                          onError={() => setBroken((b) => new Set(b).add(s.img!))}
                        />
                        <span className="hb-shot-title">{s.title}</span>
                      </>
                    ) : (
                      <ProjectCover title={s.title} tech={s.tech} />
                    )}
                  </a>
                ))}
              </div>
              <a className="hb-more mn-mono" href="/#work">
                All {projectCount} projects <ArrowUpRight size={13} />
              </a>
            </article>

            {/* AI builds */}
            <article className="hb-card hb-ai">
              <div className="hb-card-head">
                <span className="hb-ico">
                  <Bot size={17} />
                </span>
                <div>
                  <h3>AI builds</h3>
                  <p>Agents, RAG and the LLMOps that keep them cheap and reliable.</p>
                </div>
              </div>
              <Marquee items={AI_BUILDS[0]} className="chips" />
              <Marquee items={AI_BUILDS[1]} className="chips" reverse />
            </article>

            {/* focus */}
            <article className="hb-card hb-focus">
              <div className="hb-card-head">
                <span className="hb-ico">
                  <Rocket size={17} />
                </span>
                <div>
                  <h3>Focus</h3>
                  <p>AI engineer. Domain-driven builder.</p>
                </div>
              </div>
              <div className="hb-orb" aria-hidden="true">
                <Hammer size={26} />
              </div>
              <span className="hb-pill solid mn-mono">AI-native workflow</span>
            </article>

            {/* services */}
            <article className="hb-card hb-services">
              <div className="hb-card-head">
                <span className="hb-ico">
                  <Layers size={17} />
                </span>
                <div>
                  <h3>Services</h3>
                  <p>What you can hire me for.</p>
                </div>
              </div>
              <ol>
                {SERVICES.map((s, i) => (
                  <li key={s.title}>
                    <span>{s.title}</span>
                    <span className="mn-mono">{String(i + 1).padStart(2, "0")}</span>
                  </li>
                ))}
              </ol>
            </article>

            {/* recognition */}
            <article className="hb-card hb-creds">
              <div className="hb-card-head">
                <span className="hb-ico">
                  <Trophy size={17} />
                </span>
                <div>
                  <h3>Recognition</h3>
                  <p>Awards and certifications.</p>
                </div>
              </div>
              <ul className="mn-list">
                {[...awards.slice(0, 2), ...certs.slice(0, 3)].map((c: Any, i: number) => (
                  <li key={i}>
                    <b>{c.title ?? c.name}</b>
                    <span className="mn-mono">{c.issuer ?? c.description ?? ""}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* experience */}
            <article className="hb-card hb-exp">
              <div className="hb-card-head">
                <span className="hb-ico">
                  <Hammer size={17} />
                </span>
                <div>
                  <h3>Experience</h3>
                  <p>Where I've shipped.</p>
                </div>
              </div>
              <ul className="mn-list">
                {experiences.slice(0, 4).map((x) => (
                  <li key={x.company}>
                    <b>{x.company}</b>
                    <span>{x.title}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* prompt library */}
            <a className="hb-card hb-library" href="/prompts">
              <div className="hb-card-head">
                <span className="hb-ico">
                  <Sparkles size={17} />
                </span>
                <div>
                  <h3>Free prompt library</h3>
                  <p>Copy-paste prompts I actually use, plus a sound pack.</p>
                </div>
              </div>
              <div className="hb-lib-stats">
                <div>
                  <b>{CODING_PROMPTS.length}</b>
                  <span className="mn-mono">Coding</span>
                </div>
                <div>
                  <b>703</b>
                  <span className="mn-mono">Video</span>
                </div>
                <div>
                  <b>{FIX_PROMPTS.length}</b>
                  <span className="mn-mono">Fix-it</span>
                </div>
                <div>
                  <b>76</b>
                  <span className="mn-mono">Sounds</span>
                </div>
              </div>
              <span className="hb-more mn-mono">
                Browse the library <ArrowUpRight size={13} />
              </span>
            </a>
          </div>
        </main>
      </div>

      <HelpWidget email={email} linkedin={linkedin} />
    </div>
  );
}
