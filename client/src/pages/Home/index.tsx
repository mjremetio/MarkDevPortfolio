import { type CSSProperties, forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Check, Copy, Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { useContentSection as useSection } from "@/hooks/useContentSection";
import { getRenderableImageSource } from "@/utils/imagePath";
import { PaletteButton } from "@/components/CommandPalette";
import { MobileMenu, NavMenus, SUPPORT_URL, SupportButton } from "@/components/SiteNav";
import ProjectCover from "@/components/ProjectCover";
import {
  getAboutContent,
  getContactContent,
  getHeroContent,
  getProjectsContent,
  getSkillsContent,
} from "@/utils/contentLoader";
import { DEFAULT_CREDENTIALS, experiences, RESOURCE_TABS, SERVICES, STEPS } from "./data";
import "./minimal.css";

/**
 * Editorial-minimal homepage. Content still comes from the CMS
 * (/api/content/:section) with the bundled defaults as fallback, so admin
 * edits keep working.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

const NAV = [
  { id: "work", label: "Work" },
  { id: "bio", label: "About" },
  { id: "services", label: "Services" },
  { id: "stack", label: "Stack" },
  { id: "say-hi", label: "Contact" },
];

// ───────────────────────────── helpers ─────────────────────────────

const isRealUrl = (u?: string) => !!u && /^https?:\/\/[^/]+/.test(u);

const techList = (t: unknown): string[] =>
  Array.isArray(t) ? t.map(String) : typeof t === "string" ? t.split(",").map((s) => s.trim()).filter(Boolean) : [];

const skillName = (s: unknown) => (typeof s === "string" ? s : (s as { name?: string })?.name ?? "");

const pad = (n: number) => String(n).padStart(2, "0");

/** Reveal stagger step, read by `.rv` in minimal.css. */
const d = (n: number) => ({ "--d": n }) as CSSProperties;

function Clock({ timeZone, prefix }: { timeZone: string; prefix?: string }) {
  const fmt = useMemo(
    () => new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }),
    [timeZone],
  );
  const [now, setNow] = useState(() => fmt.format(new Date()));
  useEffect(() => {
    const t = window.setInterval(() => setNow(fmt.format(new Date())), 15000);
    return () => window.clearInterval(t);
  }, [fmt]);
  return (
    <>
      {prefix}
      {now}
    </>
  );
}

/** Fade elements with `.rv` in as they scroll into view. */
/**
 * Fades `.rv` elements in as they scroll into view. Also watches for `.rv`
 * elements added later (CMS content that arrives after the page is shown,
 * "show more" toggles), which would otherwise stay invisible.
 */
function useReveal(active: boolean) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".mn");
    if (!active || !root) return;
    const pending = () => root.querySelectorAll<HTMLElement>(".rv:not(.in)");
    if (!("IntersectionObserver" in window)) {
      pending().forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    const scan = () => pending().forEach((el) => io.observe(el)); // observing twice is a no-op
    scan();
    let raf = 0;
    const mo = new MutationObserver(() => {
      if (!raf) raf = requestAnimationFrame(() => ((raf = 0), scan()));
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [active]);
}

/** "30+" → counts 0 → 30 once visible, keeping the prefix/suffix. Writes the DOM directly. */
function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const m = /^(\D*)(\d+(?:\.\d+)?)(.*)$/.exec(value);
    if (!el || !m || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window))
      return;
    const target = parseFloat(m[2]);
    const decimals = (m[2].split(".")[1] ?? "").length;
    el.textContent = `${m[1]}0${m[3]}`;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        el.textContent = `${m[1]}${(target * (1 - Math.pow(1 - k, 4))).toFixed(decimals)}${m[3]}`;
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = value;
    };
  }, [value]);
  return (
    <b aria-label={value}>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </b>
  );
}

function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      className={`mn-copy mn-mono${copied ? " done" : ""}`}
      onClick={() => navigator.clipboard?.writeText(email).then(() => setCopied(true), () => {})}
      aria-live="polite"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
      {copied ? "Copied" : "Copy email"}
    </button>
  );
}

function MoreToggle({ open, onToggle, label }: { open: boolean; onToggle: () => void; label: string }) {
  return (
    <button className="mn-more mn-mono" onClick={onToggle} aria-expanded={open}>
      {open ? "Show fewer" : label}
      <ArrowDown size={14} />
    </button>
  );
}

type PreviewItem = { img: string | null; title: string; tech: string };
type PreviewHandle = { show: (item: PreviewItem | null) => void };

/**
 * Floating image that trails the cursor over the project index. Owns its own
 * state so hovering rows doesn't re-render the page, and only animates while
 * visible on hover-capable, wide screens.
 */
const CursorPreview = forwardRef<PreviewHandle>(function CursorPreview(_, handle) {
  const ref = useRef<HTMLDivElement>(null);
  const [item, setItem] = useState<PreviewItem | null>(null);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const pos = useRef({ x: 0, y: 0 });
  const target = useRef({ x: -1, y: -1 });
  const raf = useRef(0);

  useImperativeHandle(handle, () => ({ show: setItem }), []);

  const enabled = useMemo(() => window.matchMedia("(hover: hover) and (min-width: 821px)").matches, []);
  // Track the pointer from mount, so the card appears at the cursor instead of
  // sliding in from the top-left corner.
  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled]);

  const on = !!item && enabled;
  useEffect(() => {
    if (!on) return;
    pos.current = { ...target.current };
    const place = () => {
      if (ref.current) ref.current.style.translate = `${pos.current.x + 24}px ${pos.current.y - 90}px`;
    };
    place();
    const tick = () => {
      const p = pos.current;
      p.x += (target.current.x - p.x) * 0.16;
      p.y += (target.current.y - p.y) * 0.16;
      place();
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [on]);

  const img = item?.img && !failed.has(item.img) ? item.img : null;
  return (
    <div ref={ref} className={`mn-preview${on ? " on" : ""}`} aria-hidden="true">
      {item &&
        (img ? (
          <img src={img} alt="" onError={() => setFailed((f) => new Set(f).add(img))} />
        ) : (
          <ProjectCover title={item.title} tech={item.tech} />
        ))}
    </div>
  );
});

// ───────────────────────────── page ─────────────────────────────

const Home = () => {
  const [hero, heroOk] = useSection<Any>("hero", getHeroContent());
  const [about] = useSection<Any>("about", getAboutContent());
  const [projectsC, projOk] = useSection<Any>("projects", getProjectsContent());
  const [skills] = useSection<Any>("skills", getSkillsContent());
  const [contact] = useSection<Any>("contact", getContactContent());
  const [creds] = useSection<Any>("credentials", DEFAULT_CREDENTIALS);

  // Avoid flashing the bundled defaults before the live content arrives.
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), 1500);
    return () => window.clearTimeout(t);
  }, []);
  const ready = (heroOk && projOk) || timedOut;

  useEffect(() => {
    document.body.classList.add("mn-body");
    return () => document.body.classList.remove("mn-body");
  }, []);

  const name: string = hero?.name ?? "Mark Remetio";
  const lastName = name.trim().split(/\s+/).pop() ?? name;
  const email: string = contact?.email || "";
  const status: string = hero?.badges?.[0]?.text ?? "Available for work";
  const socials: { name: string; url: string }[] = useMemo(
    () => (contact?.socialLinks ?? []).filter((s: Any) => isRealUrl(s.url)),
    [contact],
  );

  // Live sites first; derived fields computed once per content change.
  const projects = useMemo(() => {
    const rows = ((projectsC?.projects ?? []) as Any[]).map((p) => ({
      ...p,
      live: isRealUrl(p.liveLink),
      img: getRenderableImageSource(p.imagePlaceholder) || null,
      tech: techList(p.technologies).slice(0, 2).join(" / "),
    }));
    return [...rows.filter((p) => p.live), ...rows.filter((p) => !p.live)];
  }, [projectsC]);
  const [allProjects, setAllProjects] = useState(false);
  const shownProjects = allProjects ? projects : projects.slice(0, 8);

  const awards: Any[] = creds?.achievements ?? [];
  const certs: Any[] = creds?.certifications ?? [];
  const [allCreds, setAllCreds] = useState(false);
  const shownAwards = allCreds ? awards : awards.slice(0, 4);
  const shownCerts = allCreds ? certs : certs.slice(0, 5);
  const hiddenCreds = awards.length + certs.length - shownAwards.length - shownCerts.length;

  const categories: Any[] = useMemo(() => skills?.categories ?? [], [skills]);
  const marquee = useMemo(() => {
    const seen = new Set<string>();
    for (const c of categories)
      for (const s of (c.skills ?? []).slice(0, 3)) {
        const n = skillName(s).split(/\s[(&]/)[0].trim();
        if (n) seen.add(n);
      }
    return Array.from(seen).slice(0, 16);
  }, [categories]);

  // Portrait: CMS image, then the bundled photo, then nothing.
  const cmsAvatar = getRenderableImageSource(hero?.profilePicture);
  const [avatarStep, setAvatarStep] = useState(0);
  const avatar = [cmsAvatar, "/mark-remetio.jpg"].filter(Boolean)[avatarStep] as string | undefined;

  const preview = useRef<PreviewHandle>(null);
  useReveal(ready);

  // Deep links (/#work): the browser tries to jump before content renders, so
  // jump again once the page is shown.
  useEffect(() => {
    if (!ready) return;
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 50);
    return () => window.clearTimeout(t);
  }, [ready]);

  const aboutParas: string[] = about?.description ?? [];
  const label = (title: string, caption?: string) => (
    <div className="mn-side">
      <div className="mn-side-inner">
        <span className="mn-mono num" />
        <h2>{title}</h2>
        {caption && <p className="mn-caption">{caption}</p>}
      </div>
    </div>
  );

  return (
    <div className={`mn${ready ? " ready" : ""}`}>
      <Header name={name} ready={ready} />

      {/* ── intro ── */}
      <section className="mn-wrap mn-hero" id="top">
        <div className="mn-eyebrow mn-mono rv">
          <span className="mn-status">{status}</span>
          <span>{hero?.title ?? "Full-Stack Developer"}</span>
          <span>Based in the Philippines</span>
        </div>
        <h1 className="mn-display rv" style={d(1)}>
          Building <em>thoughtful</em> web &amp; AI products.
        </h1>
        <div className="mn-hero-grid">
          {avatar ? (
            <img
              className="mn-portrait rv"
              style={d(2)}
              src={avatar}
              alt={name}
              width={150}
              height={188}
              onError={() => setAvatarStep((s) => s + 1)}
            />
          ) : (
            <span className="mn-portrait empty" aria-hidden="true" />
          )}
          <p className="mn-lede rv" style={d(3)}>
            I'm {name.split(" ")[0]}, a {String(hero?.title ?? "full-stack developer").toLowerCase()}.{" "}
            <span className="mn-muted">{hero?.shortDescription}</span>
          </p>
          <div className="mn-cta rv" style={d(4)}>
            {email && (
              <a className="mn-btn primary" href={`mailto:${email}`}>
                Start a project <ArrowUpRight size={15} />
              </a>
            )}
            <a className="mn-btn" href="/desk">
              Enter the 3D desk <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
        <a className="mn-scroll mn-mono rv" href="#work" style={d(5)}>
          <span className="line" aria-hidden="true" />
          Scroll to explore
        </a>
        {!!hero?.stats?.length && (
          <div className="mn-stats rv" style={d(5)}>
            {hero.stats.slice(0, 3).map((s: Any, i: number) => (
              <div className="mn-stat" key={i}>
                <CountUp value={String(s.value)} />
                <span className="mn-mono">{s.label}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {marquee.length > 0 && (
        <div className="mn-marquee" aria-hidden="true">
          <div className="mn-marquee-track">
            {[...marquee, ...marquee].map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
        </div>
      )}

      <main className="mn-wrap mn-main">
        {/* ── work ── */}
        <section className="mn-section" id="work">
          {label("Selected work", `${pad(projects.length)} projects, live sites first.`)}
          <div className="mn-col">
            <ul className="mn-index mn-list" onPointerLeave={() => preview.current?.show(null)}>
              {shownProjects.map((p, i) => {
                const inner = (
                  <>
                    <span className="mn-mono idx">{pad(i + 1)}</span>
                    <span>
                      <span className="t">
                        {p.title}
                        {p.live && <span className="mn-live mn-mono">Live</span>}
                      </span>
                      {p.description && <span className="d">{p.description}</span>}
                    </span>
                    <span className="mn-mono tech">{p.tech}</span>
                    <span className="go">{p.live ? <ArrowUpRight size={20} /> : null}</span>
                  </>
                );
                return (
                  <li key={`${p.title}-${i}`} className="rv" onPointerEnter={() => preview.current?.show(p)}>
                    {p.live ? (
                      <a className="mn-proj" href={p.liveLink} target="_blank" rel="noopener noreferrer">
                        {inner}
                      </a>
                    ) : (
                      <div className="mn-proj">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
            {projects.length > 8 && (
              <MoreToggle
                open={allProjects}
                onToggle={() => setAllProjects((v) => !v)}
                label={`View all ${projects.length} projects`}
              />
            )}
          </div>
        </section>

        {/* ── about ── */}
        <section className="mn-section" id="bio">
          {label("About", "A little context on who's behind the work.")}
          <div className="mn-col">
            {aboutParas[0] && <p className="mn-about-lead rv">{aboutParas[0]}</p>}
            {aboutParas.slice(1).map((para, i) => (
              <p key={i} className="mn-about-rest rv">
                {para}
              </p>
            ))}
            <dl className="mn-facts rv">
              <div>
                <dt className="mn-mono">Focus</dt>
                <dd>AI engineering, full-stack &amp; DDD</dd>
              </div>
              <div>
                <dt className="mn-mono">Experience</dt>
                <dd>{hero?.stats?.[0]?.value ?? "7+"} years shipping</dd>
              </div>
              <div>
                <dt className="mn-mono">Status</dt>
                <dd>{status}</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* ── experience ── */}
        <section className="mn-section" id="career">
          {label("Experience", "Click a role to see what I did there.")}
          <div className="mn-col">
            <div className="mn-rule">
              {experiences.map((x, i) => (
                <details key={x.company} className="mn-acc mn-role rv">
                  <summary>
                    <span className="mn-mono idx">{pad(i + 1)}</span>
                    <span className="a">{x.company}</span>
                    <span className="b">{x.title}</span>
                  </summary>
                  <ul>
                    {x.responsibilities.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── recognition ── */}
        {(awards.length > 0 || certs.length > 0) && (
          <section className="mn-section" id="recognition">
            {label("Recognition", "Awards and certifications along the way.")}
            <div className="mn-col">
              {shownAwards.length > 0 && (
                <div className="mn-awards rv">
                  {shownAwards.map((a: Any, i: number) => (
                    <div key={i}>
                      <div className="a">{a.title}</div>
                      {a.description && <div className="b">{a.description}</div>}
                    </div>
                  ))}
                </div>
              )}
              {shownCerts.length > 0 && (
                <>
                  <div className="mn-sub mn-mono">Certifications</div>
                  <ul className="mn-table mn-list">
                    {shownCerts.map((c: Any, i: number) => {
                      const row = (
                        <>
                          <span className="a">{c.name}</span>
                          <span className="b mn-mono">
                            {c.issuer}
                            {c.year ? ` · ${c.year}` : ""}
                          </span>
                        </>
                      );
                      return (
                        <li key={i} className="rv">
                          {isRealUrl(c.verifyUrl) ? (
                            <a className="mn-contents" href={c.verifyUrl} target="_blank" rel="noopener noreferrer">
                              {row}
                            </a>
                          ) : (
                            row
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              {(hiddenCreds > 0 || allCreds) && (
                <MoreToggle open={allCreds} onToggle={() => setAllCreds((v) => !v)} label={`Show ${hiddenCreds} more`} />
              )}
            </div>
          </section>
        )}

        {/* ── services + process ── */}
        <section className="mn-section" id="services">
          {label("Services", "What you can hire me for, and how a project runs.")}
          <div className="mn-col">
            <h3 className="mn-h3 rv">
              From first sketch to <em>production</em>, end to end.
            </h3>
            <ul className="mn-services mn-list">
              {SERVICES.map((s, i) => (
                <li key={s.title} className="rv">
                  <span className="mn-mono idx">{pad(i + 1)}</span>
                  <h4>{s.title}</h4>
                  <p>{s.description}</p>
                  <div className="tags">
                    {s.tags.map((t) => (
                      <span key={t} className="mn-mono">
                        {t}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mn-sub mn-mono">Process</div>
            <ol className="mn-steps mn-list">
              {STEPS.map((s, i) => (
                <li key={s.no} className="rv" style={d(i)}>
                  <span className="mn-mono idx">{s.no}</span>
                  <h4>{s.title}</h4>
                  <p>{s.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── stack ── */}
        {categories.length > 0 && (
          <section className="mn-section" id="stack">
            {label("Stack", "Tools I reach for most.")}
            <div className="mn-col">
              <div className="mn-stack">
                {categories.map((c: Any) => (
                  <div key={c.title} className="rv">
                    <h4>{c.title}</h4>
                    <ul className="mn-list">
                      {(c.skills ?? [])
                        .map(skillName)
                        .filter(Boolean)
                        .map((s: string) => (
                          <li key={s}>{s}</li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── resources ── */}
        <section className="mn-section" id="recommended">
          {label("Recommended", "Curated links, sorted by kind.")}
          <div className="mn-col">
            <h3 className="mn-h3 rv">
              Resources I <em>actually</em> use and recommend.
            </h3>
            <div className="mn-rule">
              {RESOURCE_TABS.map((tab) => (
                <details key={tab.key} className="mn-acc mn-details rv">
                  <summary>
                    {tab.label}
                    <span className="count mn-mono">{pad(tab.items.length)}</span>
                  </summary>
                  <ul className="mn-list">
                    {tab.items.map((r) => (
                      <li key={r.name}>
                        <a href={r.url} target="_blank" rel="noopener noreferrer">
                          <span>{r.name}</span>
                          <span>{r.desc}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
            <div className="mn-socials">
              <a className="mn-btn rv" href="/prompts">
                Browse the prompt library <ArrowUpRight size={15} />
              </a>
              <a className="mn-btn rv" href="/learn">
                Read my Playbook <ArrowUpRight size={15} />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ── contact ── */}
      <section className="mn-wrap mn-contact" id="say-hi">
        <div className="mn-eyebrow mn-mono rv">
          <span className="mn-status">{status}</span>
          <span>Freelance · Full-time · Consulting</span>
        </div>
        <h2 className="mn-display rv">
          Have an idea? Let's build it <em>together.</em>
        </h2>
        {email && (
          <div className="mn-email-row rv">
            <a className="mn-email" href={`mailto:${email}`}>
              {email} <ArrowUpRight size={28} />
            </a>
            <CopyEmail email={email} />
          </div>
        )}
        {socials.length > 0 && (
          <div className="mn-socials rv">
            {socials.map((s) => (
              <a key={s.url} className="mn-btn" href={s.url} target="_blank" rel="noopener noreferrer">
                {s.name} <ArrowUpRight size={15} />
              </a>
            ))}
          </div>
        )}
      </section>

      <footer className="mn-wrap mn-footer">
        <div className="mn-footer-row mn-mono">
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          <span className="mn-colophon">
            Set in Geist &amp; Instrument Serif · <Clock timeZone="Asia/Manila" prefix="Manila " />
          </span>
          <nav aria-label="Footer">
            <a href="/desk">3D desk</a>
            <a href="/prompts">Prompts</a>
            <a href="/stack">Tools</a>
            <a href="/learn">Playbook</a>
            {SUPPORT_URL && (
              <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">
                Buy me a coffee
              </a>
            )}
            <a href="#top">Back to top ↑</a>
          </nav>
        </div>
        <div className="mn-wordmark" aria-hidden="true">
          {lastName}
          <em>.</em>
        </div>
      </footer>

      <CursorPreview ref={preview} />
    </div>
  );
};

/** Which NAV section is in the middle band of the viewport. */
function useActiveSection(ready: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!ready || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    NAV.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [ready]);
  return active;
}

/** One rAF-throttled scroll handler: `.scrolled` on the header, progress into `--p`. */
function useScrollChrome() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      el.classList.toggle("scrolled", y > 8);
      el.style.setProperty("--p", (max > 0 ? Math.min(1, Math.max(0, y / max)) : 0).toFixed(4));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return ref;
}

function Header({ name, ready }: { name: string; ready: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const ref = useScrollChrome();
  const active = useActiveSection(ready);
  return (
    <header ref={ref} className="mn-header">
      <div className="mn-wrap">
        <a className="mn-brand" href="#top">
          <i aria-hidden="true" />
          {name}
        </a>
        <nav className="mn-nav" aria-label="Primary">
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              className={active === n.id ? "on" : undefined}
              aria-current={active === n.id ? "true" : undefined}
            >
              {n.label}
            </a>
          ))}
          <NavMenus />
        </nav>
        <div className="mn-tools">
          <SupportButton />
          <PaletteButton />
          <span className="mn-clock mn-mono" title="Local time in Manila">
            <Clock timeZone="Asia/Manila" prefix="PH " />
          </span>
          <button
            className="mn-icon"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <MobileMenu sections={NAV.map((n) => ({ href: `#${n.id}`, label: n.label }))} />
        </div>
      </div>
      <div className="mn-progress" aria-hidden="true" />
    </header>
  );
}

export default Home;
