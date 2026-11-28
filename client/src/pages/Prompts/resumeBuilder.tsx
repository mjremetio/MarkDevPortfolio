import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Printer, Trash2 } from "lucide-react";
import { Field, Multi, OutputPanel, Pick, Step, bullets, pick, useSharedState, type Opt } from "./builders";
import "./resume.css";

/**
 * Resume / CV / portfolio builder. Layout choices live in the shareable URL like
 * the other builders; the person's own details live only in localStorage and
 * never go into a link.
 */

// ───────────────────────────── options ─────────────────────────────

const R_KIND: Opt[] = [
  { id: "resume", label: "Resume", hint: "1–2 pages, tailored to one job" },
  { id: "cv", label: "CV", hint: "Full history: education, research, talks" },
  { id: "portfolio", label: "Portfolio site", hint: "A one-page site that shows your work" },
];
const R_TEMPLATE: (Opt & { site: string })[] = [
  { id: "editorial", label: "Editorial", hint: "Serif name, mono labels, hairlines", site: "Editorial: big serif name, mono labels, thin rules, lots of air" },
  { id: "modern", label: "Modern sidebar", hint: "Accent column for contact & skills", site: "Modern: accent sidebar/nav, card grid for projects" },
  { id: "classic", label: "Classic ATS", hint: "One column, plain headings, parses cleanly", site: "Classic: simple one column, plain headings, fast and accessible" },
  { id: "compact", label: "Compact", hint: "Two columns, dense, fits more on a page", site: "Compact: dense two-column layout, small type, scannable" },
];
const R_ACCENT: (Opt & { hex: string })[] = [
  { id: "ink", label: "Ink", hex: "#1a1a18" },
  { id: "ember", label: "Ember", hex: "#d9480f" },
  { id: "navy", label: "Navy", hex: "#1e3a8a" },
  { id: "forest", label: "Forest", hex: "#166534" },
  { id: "plum", label: "Plum", hex: "#6b21a8" },
];
const R_REGION: Opt[] = [
  { id: "us", label: "US / Canada", hint: "Letter, no photo or personal details" },
  { id: "uk", label: "UK / Europe", hint: "A4, usually called a CV" },
  { id: "ph", label: "Philippines / Asia", hint: "A4, photo optional" },
  { id: "remote", label: "International remote", hint: "Time zone + work setup line" },
];
const R_LEVEL: Opt[] = [
  { id: "entry", label: "Student / entry" },
  { id: "mid", label: "Mid-level" },
  { id: "senior", label: "Senior" },
  { id: "lead", label: "Lead / manager" },
  { id: "switch", label: "Career switch" },
];
const R_TONE: Opt[] = [
  { id: "confident", label: "Confident", hint: "Direct, results first" },
  { id: "warm", label: "Warm", hint: "Human, approachable" },
  { id: "technical", label: "Technical", hint: "Precise, stack-heavy" },
  { id: "concise", label: "Concise", hint: "Shortest possible lines" },
];
const R_POLISH: Opt[] = [
  { id: "quantify", label: "Quantify impact", hint: "Numbers where they're true" },
  { id: "keywords", label: "Match job keywords (ATS)" },
  { id: "verbs", label: "Action-verb bullets" },
  { id: "trim", label: "Fit the page limit" },
  { id: "summary", label: "Write a summary" },
  { id: "gaps", label: "Handle gaps honestly" },
  { id: "cover", label: "Also a cover letter" },
  { id: "linkedin", label: "Also LinkedIn headline + About" },
];
const R_AI: Opt[] = [
  { id: "chat", label: "Claude / ChatGPT", hint: "Rewrite the content, return Markdown" },
  { id: "code", label: "Claude Code", hint: "Build it as HTML and export a PDF" },
];
const R_STACK: Opt[] = [
  { id: "html", label: "Single HTML file", hint: "No build step, host anywhere" },
  { id: "vite", label: "React + Vite" },
  { id: "next", label: "Next.js" },
  { id: "astro", label: "Astro" },
];

interface ResumeState {
  kind: string;
  template: string;
  accent: string;
  region: string;
  level: string;
  tone: string;
  polish: string[];
  ai: string;
  stack: string;
  notes: string;
}
const R_DEFAULT: ResumeState = {
  kind: "resume",
  template: "editorial",
  accent: "ember",
  region: "us",
  level: "mid",
  tone: "confident",
  polish: ["quantify", "verbs", "keywords", "trim"],
  ai: "chat",
  stack: "html",
  notes: "",
};

// ───────────────────────────── the person's details (local only) ─────────────────────────────

interface Job {
  role: string;
  org: string;
  dates: string;
  points: string;
}
interface School {
  school: string;
  degree: string;
  year: string;
}
interface Project {
  name: string;
  link: string;
  desc: string;
}
interface Profile {
  name: string;
  title: string;
  location: string;
  email: string;
  phone: string;
  links: string;
  summary: string;
  skills: string;
  jobs: Job[];
  schools: School[];
  projects: Project[];
  targetRole: string;
  jobAd: string;
}
const EMPTY: Profile = {
  name: "",
  title: "",
  location: "",
  email: "",
  phone: "",
  links: "",
  summary: "",
  skills: "",
  jobs: [{ role: "", org: "", dates: "", points: "" }],
  schools: [{ school: "", degree: "", year: "" }],
  projects: [],
  targetRole: "",
  jobAd: "",
};
/** Fictional sample shown until the person types their own details. */
const SAMPLE: Profile = {
  name: "Alex Santos",
  title: "Product Designer",
  location: "Cebu, Philippines",
  email: "alex@example.com",
  phone: "+63 900 000 0000",
  links: "alexsantos.design · linkedin.com/in/alexsantos",
  summary:
    "Product designer with 6 years shaping web and mobile apps for fintech and logistics teams. I turn messy workflows into calm, tested interfaces and ship them alongside engineers.",
  skills: "Figma, Design systems, User research, Prototyping, HTML/CSS, React basics, Accessibility",
  jobs: [
    {
      role: "Senior Product Designer",
      org: "Northwind Pay",
      dates: "2022 – Present",
      points:
        "Led the redesign of the merchant dashboard used by 40k businesses\nBuilt a 120-component design system shared by 4 squads\nCut onboarding drop-off from 38% to 21% with a guided setup",
    },
    {
      role: "Product Designer",
      org: "Harbor Logistics",
      dates: "2019 – 2022",
      points: "Designed the driver app for 3,000 daily deliveries\nRan 30+ usability sessions with drivers and dispatchers",
    },
  ],
  schools: [{ school: "University of San Carlos", degree: "BS Information Technology", year: "2018" }],
  projects: [
    { name: "Tipid", link: "tipid.app", desc: "Budget tracker for shared households. Concept to launch in 8 weeks." },
    { name: "Wayfinder kit", link: "", desc: "Open-source icon and signage set for transit apps." },
  ],
  targetRole: "",
  jobAd: "",
};
const LS_KEY = "rb-profile-v1";

function useProfile() {
  const [p, setP] = useState<Profile>(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Profile>) } : EMPTY;
    } catch {
      return EMPTY;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(p));
    } catch {
      /* private mode: keep it in memory */
    }
  }, [p]);
  return [p, setP] as const;
}

const hasContent = (p: Profile) =>
  [p.name, p.title, p.summary, p.skills, ...p.jobs.map((j) => j.role + j.org + j.points), ...p.projects.map((x) => x.name)].some(
    (v) => v.trim(),
  );
const lines = (s: string) =>
  s
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
const list = (s: string) =>
  s
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

/** The person's details as plain text for the prompt. */
function profileText(p: Profile) {
  const out: string[] = [];
  const head = [p.name, p.title].filter(Boolean).join(" — ");
  if (head) out.push(head);
  const contact = [p.location, p.email, p.phone, p.links].filter((x) => x.trim()).join(" · ");
  if (contact) out.push(contact);
  if (p.summary.trim()) out.push(`\nSummary\n${p.summary.trim()}`);
  const jobs = p.jobs.filter((j) => (j.role + j.org + j.points).trim());
  if (jobs.length)
    out.push(
      `\nExperience\n${jobs
        .map((j) => `${[j.role, j.org].filter(Boolean).join(", ")}${j.dates ? ` (${j.dates})` : ""}\n${lines(j.points).map((l) => `- ${l}`).join("\n")}`)
        .join("\n\n")}`,
    );
  const schools = p.schools.filter((s) => (s.school + s.degree).trim());
  if (schools.length) out.push(`\nEducation\n${schools.map((s) => `- ${[s.degree, s.school, s.year].filter(Boolean).join(", ")}`).join("\n")}`);
  const projects = p.projects.filter((x) => (x.name + x.desc).trim());
  if (projects.length) out.push(`\nProjects\n${projects.map((x) => `- ${x.name}${x.link ? ` (${x.link})` : ""}: ${x.desc}`).join("\n")}`);
  if (p.skills.trim()) out.push(`\nSkills\n${list(p.skills).join(", ")}`);
  return out.join("\n");
}

// ───────────────────────────── prompt ─────────────────────────────

const REGION_RULE: Record<string, string> = {
  us: "US/Canada conventions: US Letter, no photo, no age, marital status or full address (city is enough); one page under ~10 years of experience, two at most.",
  uk: "UK/Europe conventions: A4; call it a CV; two pages is fine; no photo for the UK (ask me before adding one for mainland Europe).",
  ph: "Philippines/Asia conventions: A4; a photo is optional (leave a slot only if I say so); leave out age, religion and marital status unless the job asks.",
  remote: "International remote conventions: A4; add my time zone, working hours overlap and remote setup in one line under the contact details.",
};
const POLISH_RULE: Record<string, string> = {
  quantify: "Quantify impact where the numbers are true. Where a number would help but I haven't given one, put a placeholder like [X%] and list what you need from me at the end. Never invent figures.",
  keywords: "Mirror the important keywords from the job ad naturally (skills, tools, titles) so it passes ATS screening; no keyword stuffing.",
  verbs: "Start every bullet with a strong past-tense action verb (present tense for my current role); one idea per bullet, no 'responsible for'.",
  trim: "Fit the page limit: cut weak or repeated bullets first, keep 3–5 bullets per recent role and 1–2 for older ones.",
  summary: "Write a 2–3 line summary at the top aimed at the target role.",
  gaps: "If there are gaps in my history, don't hide them; suggest one honest line for each if I've given a reason.",
  cover: "After the resume, write a short cover letter (under 250 words) for this job in the same tone.",
  linkedin: "After the resume, write a LinkedIn headline (under 220 characters) and an About section (under 1,500 characters).",
};

function buildResumePrompt(s: ResumeState, p: Profile) {
  const tpl = R_TEMPLATE.find((t) => t.id === s.template)!;
  const accent = R_ACCENT.find((a) => a.id === s.accent)!;
  const details = hasContent(p) ? profileText(p) : "[Paste your current resume, LinkedIn export or rough notes here]";
  const target = p.targetRole.trim() || "[target role]";
  const ad = p.jobAd.trim();
  const tone = `${pick(R_TONE, s.tone)!.label.toLowerCase()} (${pick(R_TONE, s.tone)!.hint?.toLowerCase()})`;

  if (s.kind === "portfolio") {
    const stack = pick(R_STACK, s.stack)!;
    return `Build my personal portfolio website: a fast, responsive one-page site that gets me hired as a ${target}.

## Me
${details}

## Site
${bullets([
  `Stack: ${stack.label}${stack.hint ? ` (${stack.hint.toLowerCase()})` : ""}.`,
  `Look: ${tpl.site}. Accent colour ${accent.hex}; everything else neutral.`,
  "Sections in order: hero (name, one-line pitch, primary CTA to contact), selected work, about, experience, contact.",
  "Selected work as case studies: problem, my role, stack, result (with a number if I gave one), link.",
  `Copy tone: ${tone}. Write for a ${pick(R_LEVEL, s.level)!.label.toLowerCase()} candidate; use my words where they're good.`,
  "Real semantic HTML, keyboard accessible, good contrast, meta and Open Graph tags, favicon.",
  "Lighthouse 95+ on mobile: optimised images, no layout shift, system or one web font.",
])}

## Rules
${bullets([
  "Don't invent employers, projects, metrics or testimonials. Use clear [placeholders] and list them at the end.",
  "No stock-photo clichés or fake logos.",
  "Tell me how to deploy it (Vercel, Netlify or GitHub Pages) in five steps or fewer.",
])}${s.notes.trim() ? `\n\n## Notes\n${s.notes.trim()}` : ""}`;
  }

  const doc = s.kind === "cv" ? "CV" : "resume";
  const output =
    s.ai === "code"
      ? `Build it as one self-contained HTML file styled as "${tpl.label}" (${tpl.hint?.toLowerCase()}), accent ${accent.hex}, ${s.region === "us" ? "US Letter" : "A4"} with print CSS, then export a PDF with a headless browser and check it page by page.`
      : `Return the finished ${doc} in clean Markdown (headings, bullets, no tables) that I can paste into a template, then a short list of anything you need from me.`;
  return `Act as a senior recruiter and ${doc} writer. Rewrite my ${doc} for the role below.

## Target
${bullets([
  `Role: ${target}.`,
  `Level: ${pick(R_LEVEL, s.level)!.label.toLowerCase()}.`,
  `Tone: ${tone}.`,
  REGION_RULE[s.region],
  s.kind === "cv" && "Keep the full history: education, research, publications, talks, teaching and awards each get a section if I have them.",
])}${ad ? `\n\n## Job ad\n${ad}` : ""}

## My current ${doc}
${details}

## How to improve it
${bullets([...s.polish.map((id) => POLISH_RULE[id]), "Plain, specific language; no buzzwords like 'synergy' or 'results-driven'.", "Keep everything true: don't add employers, titles, dates, degrees or skills I didn't give you."])}

## Output
${output}${s.notes.trim() ? `\n\n## Notes\n${s.notes.trim()}` : ""}`;
}

// ───────────────────────────── preview ─────────────────────────────

const PAGE = { letter: { w: 816, h: 1056 }, a4: { w: 794, h: 1123 } };

function Doc({ s, p }: { s: ResumeState; p: Profile }) {
  const jobs = p.jobs.filter((j) => (j.role + j.org + j.points).trim());
  const schools = p.schools.filter((x) => (x.school + x.degree).trim());
  const projects = p.projects.filter((x) => (x.name + x.desc).trim());
  const skills = list(p.skills);
  const contact = [p.location, p.email, p.phone, ...p.links.split(/·|\|/)].map((x) => x.trim()).filter(Boolean);
  const sec = (title: string, body: ReactNode) => (
    <section className="rd-sec">
      <h3>{title}</h3>
      {body}
    </section>
  );
  const exp = jobs.length > 0 &&
    sec(
      "Experience",
      jobs.map((j, i) => (
        <div className="rd-job" key={i}>
          <div className="rd-job-h">
            <b>{j.role}</b>
            {j.org && <span>{j.org}</span>}
            {j.dates && <em>{j.dates}</em>}
          </div>
          <ul>
            {lines(j.points).map((l, k) => (
              <li key={k}>{l}</li>
            ))}
          </ul>
        </div>
      )),
    );
  const proj = projects.length > 0 &&
    sec(
      "Projects",
      projects.map((x, i) => (
        <div className="rd-proj" key={i}>
          <b>{x.name}</b>
          {x.link && <em>{x.link}</em>}
          <p>{x.desc}</p>
        </div>
      )),
    );
  const edu = schools.length > 0 &&
    sec(
      "Education",
      schools.map((x, i) => (
        <div className="rd-edu" key={i}>
          <b>{x.degree}</b>
          <span>
            {x.school}
            {x.year && ` · ${x.year}`}
          </span>
        </div>
      )),
    );
  const sk = skills.length > 0 &&
    sec(
      "Skills",
      <ul className="rd-skills">
        {skills.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>,
    );
  const head = (
    <header className="rd-head">
      <h1>{p.name || "Your Name"}</h1>
      {p.title && <p className="rd-title">{p.title}</p>}
      {contact.length > 0 && (
        <p className="rd-contact">
          {contact.map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </p>
      )}
    </header>
  );
  const summary = p.summary.trim() && <p className="rd-summary">{p.summary}</p>;
  const split = s.template === "modern" || s.template === "compact";
  return (
    <div className={`rd t-${s.template}`}>
      {split ? (
        <>
          {s.template === "compact" && head}
          <div className="rd-cols">
            <aside className="rd-side">
              {s.template === "modern" && head}
              {sk}
              {edu}
            </aside>
            <div className="rd-main">
              {summary}
              {exp}
              {proj}
            </div>
          </div>
        </>
      ) : (
        <>
          {head}
          {summary}
          {exp}
          {proj}
          {edu}
          {sk}
        </>
      )}
    </div>
  );
}

function Site({ s, p }: { s: ResumeState; p: Profile }) {
  const work = p.projects.filter((x) => x.name.trim()).length
    ? p.projects.filter((x) => x.name.trim()).map((x) => ({ t: x.name, d: x.desc }))
    : p.jobs.filter((j) => j.role.trim()).map((j) => ({ t: j.org || j.role, d: lines(j.points)[0] ?? j.role }));
  return (
    <div className={`rs t-${s.template}`}>
      <nav className="rs-nav">
        <b>{p.name || "Your Name"}</b>
        <span>Work</span>
        <span>About</span>
        <span>Contact</span>
      </nav>
      <section className="rs-hero">
        <p className="rs-k">{p.title || "Your role"}</p>
        <h1>{p.summary ? p.summary.split(/(?<=\.)\s/)[0] : "One line about the work you do best."}</h1>
        <span className="rs-cta">Get in touch →</span>
      </section>
      <section className="rs-work">
        {work.slice(0, 4).map((w, i) => (
          <div className="rs-card" key={i}>
            <div className="rs-shot" />
            <b>{w.t}</b>
            <span>{w.d}</span>
          </div>
        ))}
      </section>
    </div>
  );
}

/**
 * Renders a fixed-size page and scales it to fit the panel: as wide as the panel
 * allows, but only as tall as the space the rest of the sticky panel leaves, so
 * the prompt keeps ~150px. Only the first page is shown; a tag says when the
 * content runs onto a second one.
 */
function fitHeight(el: HTMLElement) {
  const panel = el.closest(".bd-out") as HTMLElement | null;
  if (!panel) return 460;
  const cs = getComputedStyle(panel);
  const max = Number.parseFloat(cs.maxHeight);
  if (!Number.isFinite(max)) return 460; // stacked mobile layout: no height cap
  const kids = Array.from(panel.children) as HTMLElement[];
  const others = kids
    .filter((k) => !k.contains(el) && !k.classList.contains("bd-prompt"))
    .reduce((n, k) => n + k.offsetHeight, 0);
  const chrome = Number.parseFloat(cs.paddingTop) + Number.parseFloat(cs.paddingBottom) + (Number.parseFloat(cs.rowGap) || 0) * (kids.length - 1);
  return Math.min(460, Math.max(150, max - chrome - others - 150 - 24));
}

function Scaled({ w, h, children, corner }: { w: number; h: number; children: ReactNode; corner?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      setScale(Math.min(el.clientWidth / w, fitHeight(el) / h));
      if (inner.current) setOver(inner.current.scrollHeight > h + 4);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (inner.current) ro.observe(inner.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [w, h]);
  return (
    <div ref={ref} className="rb-fit">
      <div className="rb-frame" style={{ width: w * scale, height: h * scale }}>
        <div className="rb-scale" style={{ width: w, height: h, transform: `scale(${scale})` }}>
          <div ref={inner} className="rb-page">
            {children}
          </div>
        </div>
        {over && <span className="rb-break mn-mono">continues on page 2</span>}
        {corner}
      </div>
    </div>
  );
}

// ───────────────────────────── editors ─────────────────────────────

function Repeat<T>({
  items,
  blank,
  onChange,
  add,
  render,
}: {
  items: T[];
  blank: T;
  onChange: (v: T[]) => void;
  add: string;
  render: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  return (
    <div className="rb-rep">
      {items.map((it, i) => (
        <div className="rb-item" key={i}>
          {render(it, (patch) => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x))))}
          <button type="button" className="rb-del" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label="Remove">
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <button type="button" className="rb-add mn-mono" onClick={() => onChange([...items, blank])}>
        <Plus size={13} /> {add}
      </button>
    </div>
  );
}

// ───────────────────────────── builder ─────────────────────────────

export function ResumeBuilder() {
  const [s, setS] = useSharedState("resume-builder", R_DEFAULT);
  const [mine, setMine] = useProfile();
  const set = <K extends keyof ResumeState>(k: K) => (v: ResumeState[K]) => setS((x) => ({ ...x, [k]: v }));
  const up = <K extends keyof Profile>(k: K) => (v: Profile[K]) => setMine((x) => ({ ...x, [k]: v }));
  const sample = !hasContent(mine);
  const shown = sample ? { ...SAMPLE, targetRole: mine.targetRole, jobAd: mine.jobAd } : mine;
  const prompt = useMemo(() => buildResumePrompt(s, mine), [s, mine]);
  const portfolio = s.kind === "portfolio";
  const paper = s.region === "us" ? PAGE.letter : PAGE.a4;
  const accent = R_ACCENT.find((a) => a.id === s.accent)!.hex;
  const style = { "--rd-accent": accent } as CSSProperties;

  const printDoc = () => {
    const css = document.createElement("style");
    css.textContent = `@page { size: ${s.region === "us" ? "letter" : "A4"}; margin: 0; }`;
    document.head.appendChild(css);
    document.body.classList.add("rb-printing");
    const done = () => {
      document.body.classList.remove("rb-printing");
      css.remove();
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };

  const doc = <Doc s={s} p={shown} />;
  return (
    <div className="bd rb" style={style}>
      <div className="bd-steps">
        <Step n={1} title="What are you making?">
          <Pick label="Document" options={R_KIND} value={s.kind} onChange={set("kind")} cols={3} />
        </Step>
        <Step n={2} title="Pick a template" hint={portfolio ? "Sets the look of the site." : "All four print cleanly; Classic is the safest for ATS uploads."}>
          <Pick label="Template" options={R_TEMPLATE} value={s.template} onChange={set("template")} cols={2} />
          <div className="rb-swatches" role="radiogroup" aria-label="Accent colour">
            {R_ACCENT.map((a) => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={s.accent === a.id}
                aria-label={a.label}
                title={a.label}
                className="rb-swatch"
                style={{ background: a.hex }}
                onClick={() => set("accent")(a.id)}
              />
            ))}
          </div>
        </Step>
        <Step n={3} title="About you" hint="Stays in this browser only. It's never added to share links.">
          <div className="rb-tools">
            {sample ? (
              <button type="button" className="mn-btn" onClick={() => setMine({ ...SAMPLE, targetRole: mine.targetRole, jobAd: mine.jobAd })}>
                Start from the sample
              </button>
            ) : (
              <button type="button" className="mn-btn" onClick={() => setMine(EMPTY)}>
                Clear my details
              </button>
            )}
          </div>
          <div className="bd-row">
            <Field label="Full name" value={mine.name} onChange={up("name")} placeholder="Alex Santos" />
            <Field label="Title" value={mine.title} onChange={up("title")} placeholder="Product Designer" />
          </div>
          <div className="bd-row">
            <Field label="Location" value={mine.location} onChange={up("location")} placeholder="Cebu, Philippines" />
            <Field label="Email" value={mine.email} onChange={up("email")} placeholder="you@example.com" />
          </div>
          <div className="bd-row">
            <Field label="Phone" value={mine.phone} onChange={up("phone")} placeholder="Optional" />
            <Field label="Links" value={mine.links} onChange={up("links")} placeholder="site.com · linkedin.com/in/you" />
          </div>
          <Field label="Summary" area value={mine.summary} onChange={up("summary")} placeholder="Two or three lines about what you do and for whom." />
          <Field label="Skills (comma-separated)" value={mine.skills} onChange={up("skills")} placeholder="React, TypeScript, Figma…" />
        </Step>
        <Step n={4} title="Experience">
          <Repeat
            items={mine.jobs}
            blank={{ role: "", org: "", dates: "", points: "" }}
            onChange={up("jobs")}
            add="Add a role"
            render={(j, setJ) => (
              <>
                <div className="bd-row">
                  <Field label="Role" value={j.role} onChange={(v) => setJ({ role: v })} />
                  <Field label="Company" value={j.org} onChange={(v) => setJ({ org: v })} />
                </div>
                <Field label="Dates" value={j.dates} onChange={(v) => setJ({ dates: v })} placeholder="2022 – Present" />
                <Field label="What you did (one per line)" area value={j.points} onChange={(v) => setJ({ points: v })} placeholder="Led…&#10;Built…" />
              </>
            )}
          />
        </Step>
        <Step n={5} title={portfolio ? "Projects to show" : "Projects & education"}>
          <Repeat
            items={mine.projects}
            blank={{ name: "", link: "", desc: "" }}
            onChange={up("projects")}
            add="Add a project"
            render={(x, setX) => (
              <>
                <div className="bd-row">
                  <Field label="Project" value={x.name} onChange={(v) => setX({ name: v })} />
                  <Field label="Link" value={x.link} onChange={(v) => setX({ link: v })} placeholder="Optional" />
                </div>
                <Field label="One-line result" value={x.desc} onChange={(v) => setX({ desc: v })} />
              </>
            )}
          />
          <Repeat
            items={mine.schools}
            blank={{ school: "", degree: "", year: "" }}
            onChange={up("schools")}
            add="Add education"
            render={(x, setX) => (
              <div className="bd-row rb-3">
                <Field label="Degree" value={x.degree} onChange={(v) => setX({ degree: v })} />
                <Field label="School" value={x.school} onChange={(v) => setX({ school: v })} />
                <Field label="Year" value={x.year} onChange={(v) => setX({ year: v })} />
              </div>
            )}
          />
        </Step>
        <Step n={6} title="The job you want">
          <Field label="Target role" value={mine.targetRole} onChange={up("targetRole")} placeholder="Senior Frontend Engineer" />
          {!portfolio && <Field label="Job ad (optional, paste it)" area value={mine.jobAd} onChange={up("jobAd")} placeholder="Paste the posting so the keywords match." />}
          <Pick label="Region" options={R_REGION} value={s.region} onChange={set("region")} cols={2} />
          <Pick label="Level" options={R_LEVEL} value={s.level} onChange={set("level")} cols={3} />
          <Pick label="Tone" options={R_TONE} value={s.tone} onChange={set("tone")} cols={2} />
        </Step>
        {portfolio ? (
          <Step n={7} title="Build it with">
            <Pick label="Stack" options={R_STACK} value={s.stack} onChange={set("stack")} cols={2} />
          </Step>
        ) : (
          <Step n={7} title="How should the AI improve it?">
            <Multi label="Improvements" options={R_POLISH} value={s.polish} onChange={set("polish")} />
            <Pick label="AI" options={R_AI} value={s.ai} onChange={set("ai")} cols={2} />
          </Step>
        )}
        <Step n={8} title="Anything else?">
          <Field label="Notes" area value={s.notes} onChange={set("notes")} placeholder="Things to emphasise or leave out…" />
        </Step>
      </div>
      <OutputPanel
        title={`${pick(R_KIND, s.kind)!.label} · ${pick(R_TEMPLATE, s.template)!.label}`}
        summary={
          portfolio
            ? `${pick(R_STACK, s.stack)!.label}, ${pick(R_TONE, s.tone)!.label.toLowerCase()} copy.`
            : `${pick(R_REGION, s.region)!.label}, ${s.region === "us" ? "Letter" : "A4"}, ${pick(R_LEVEL, s.level)!.label.toLowerCase()}, ${s.polish.length} improvements.`
        }
        preview={
          <div className="rb-preview">
            {portfolio ? (
              <Scaled w={1100} h={700}>
                <Site s={s} p={shown} />
              </Scaled>
            ) : (
              <Scaled
                w={paper.w}
                h={paper.h}
                corner={
                  <button type="button" className="rb-print-btn mn-mono" onClick={printDoc} title="Print or save as PDF">
                    <Printer size={13} /> PDF
                  </button>
                }
              >
                {doc}
              </Scaled>
            )}
            {sample && <p className="rb-badge mn-mono">Sample data · add your details in step 3</p>}
          </div>
        }
        prompt={prompt}
        file={portfolio ? "portfolio-prompt.md" : `${s.kind}-prompt.md`}
        onReset={() => setS(R_DEFAULT)}
        target={portfolio || s.ai === "code" ? "Claude Code" : "Claude or ChatGPT"}
      />
      {!portfolio &&
        createPortal(
          <div className="rb-print" style={{ ...style, width: paper.w }} aria-hidden="true">
            {doc}
          </div>,
          document.body,
        )}
    </div>
  );
}
