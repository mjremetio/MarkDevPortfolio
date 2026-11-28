import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, RotateCcw, Sparkles } from "lucide-react";
import "./motion.css";
import { FavButton } from "./promptKit";
import { type Motion, type MotionCat, MOTION_CATS, MOTIONS } from "./motionData";

/**
 * Motion library: original CSS motion presets with a live demo, the CSS to
 * copy, and a prompt that asks an AI to build the same motion in your stack
 * (CSS, Tailwind, Framer Motion or GSAP). Free to use (CC0).
 */

// ───────────────────────────── demos ─────────────────────────────

function DemoBody({ m }: { m: Motion }) {
  const c = `mo-${m.id}`;
  switch (m.demo) {
    case "list":
      return (
        <div className={`mo-d-list ${c}`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} />
          ))}
        </div>
      );
    case "button":
      return (
        <button type="button" className={`mo-d-btn ${m.id === "fill" ? "outline" : ""} ${c}`}>
          {m.id === "nudge" ? (
            <>
              Read more <span className="arrow">→</span>
            </>
          ) : m.id === "ripple" ? (
            "Tap feedback"
          ) : (
            "Hover me"
          )}
        </button>
      );
    case "link":
      return (
        <a className={`mo-d-link ${c}`} href="#motion" onClick={(e) => e.preventDefault()}>
          Hover this link
        </a>
      );
    case "card":
      return (
        <div className={`mo-d-card ${c}`}>
          <i />
          <b />
          <span />
        </div>
      );
    case "spinner":
      return <div className={c} />;
    case "dots":
      return (
        <div className={c}>
          <span />
          <span />
          <span />
        </div>
      );
    case "skeleton":
      return (
        <div className={`mo-d-skel ${c}`}>
          <i />
          <b />
          <span />
        </div>
      );
    case "bar":
      return <div className={`mo-d-bar ${c}`} />;
    case "toast":
      return (
        <div className={`mo-d-toast ${c}`}>
          <Check size={14} /> Changes saved
        </div>
      );
    case "check":
      return (
        <svg className={c} viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <circle cx="32" cy="32" r="28" fill="var(--mn-accent)" />
          <path d="m20 33 8 8 16-18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "badge":
      return (
        <div className="mo-d-badgewrap">
          <span className="mo-d-cart">Cart</span>
          <span className={`mo-d-badge ${c}`}>3</span>
        </div>
      );
    case "text":
      return <span className={`mo-d-text ${c}`}>{m.id === "typewriter" ? "npm run ship-it" : "Motion"}</span>;
    case "letters":
      return (
        <span className={`mo-d-text big ${c}`}>
          {"MOTION".split("").map((ch, i) => (
            <span key={i} style={{ ["--i" as string]: i }}>
              {ch}
            </span>
          ))}
        </span>
      );
    case "marquee":
      return (
        <div className={`mo-d-marquee ${c}`}>
          <div>
            {[0, 1].map((k) => ["React", "Vite", "GSAP", "Framer", "CSS", "SVG"].map((w) => <span key={`${k}${w}`}>{w}</span>))}
          </div>
        </div>
      );
    case "modal":
      return (
        <div className="mo-d-screen">
          <div className="mo-d-backdrop mo-modal-backdrop" />
          <div className={`mo-d-modal ${c}`}>
            <b />
            <span />
            <i />
          </div>
        </div>
      );
    case "drawer":
      return (
        <div className="mo-d-screen">
          <div className={`mo-d-drawer ${c}`}>
            <b />
            <span />
            <span />
          </div>
        </div>
      );
    case "accordion":
      return (
        <div className="mo-d-acc">
          <div className="mo-d-acc-head">What is motion design?</div>
          <div className={c}>
            <div>
              <p>Movement that explains what changed.</p>
            </div>
          </div>
        </div>
      );
    default:
      return <div className={`mo-d-box ${c}`} />;
  }
}

// ───────────────────────────── prompts ─────────────────────────────

type Target = "css" | "tailwind" | "framer" | "gsap";
const TARGETS: { id: Target; label: string }[] = [
  { id: "css", label: "CSS" },
  { id: "tailwind", label: "Tailwind" },
  { id: "framer", label: "Framer Motion" },
  { id: "gsap", label: "GSAP" },
];

const TARGET_RULES: Record<Target, string> = {
  css: "Plain CSS: one reusable class (plus keyframes). If it needs a trigger (scroll, click), add the smallest JS to toggle a class.",
  tailwind:
    "Tailwind: add the keyframes and animation to my Tailwind config (or @theme in Tailwind v4) and give me the utility class names to use. Use arbitrary values only if needed.",
  framer:
    "Framer Motion (motion/react): a reusable component or variants object with initial/animate/exit (or whileHover/whileTap for hover effects). Use useReducedMotion() for the fallback.",
  gsap: "GSAP: gsap.fromTo (or a timeline for multi-step motion) inside gsap.context() / useGSAP so it cleans up on unmount. Use ScrollTrigger only if I ask for scroll-triggered.",
};

export function motionPrompt(m: Motion, t: Target) {
  const when = m.trigger === "hover" ? "on hover and keyboard focus" : m.trigger === "loop" ? "as a continuous loop" : "when the element appears";
  return `Add a "${m.name}" animation to [the element, e.g. the hero heading / product cards / save button] in my [React / Vue / Svelte / plain HTML] project.

What it is for: ${m.use}
When it runs: ${when}.
Timing: ${m.timing}.

Reference CSS (match this motion and timing exactly):
\`\`\`css
${m.css}
\`\`\`

## Requirements
- ${TARGET_RULES[t]}
- Animate transform, opacity${m.id === "clip-reveal" ? ", clip-path" : ""}${m.id === "blur-in" ? ", filter" : ""} only where possible, so it stays smooth and causes no layout shift.
- Reduced motion: when prefers-reduced-motion is set, ${m.reduced}.
- Keep it reusable so I can apply it to other elements, and make the duration easy to tune.
- Don't change anything else about the element's look.

Return the code, where each piece goes, and one line on how to make it faster or slower.`;
}

// ───────────────────────────── library ─────────────────────────────

function useFlash() {
  const [key, setKey] = useState("");
  useEffect(() => {
    if (!key) return;
    const t = window.setTimeout(() => setKey(""), 1400);
    return () => window.clearTimeout(t);
  }, [key]);
  return [key, setKey] as const;
}

const copy = (t: string) => navigator.clipboard?.writeText(t).catch(() => undefined);

export function MotionLibrary() {
  const [cat, setCat] = useState<MotionCat | "All">("All");
  const [q, setQ] = useState("");
  const [target, setTarget] = useState<Target>("css");
  const [replay, setReplay] = useState<Record<string, number>>({});
  const [tick, setTick] = useState(0);
  const [flash, setFlash] = useFlash();
  const grid = useRef<HTMLDivElement>(null);

  // Entrance-style demos replay every few seconds while the grid is on screen.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (grid.current) io.observe(grid.current);
    const id = window.setInterval(() => visible && !document.hidden && setTick((t) => t + 1), 3000);
    return () => {
      io.disconnect();
      window.clearInterval(id);
    };
  }, []);

  const styles = useMemo(() => MOTIONS.map((m) => m.css).join("\n"), []);
  const needle = q.trim().toLowerCase();
  const list = MOTIONS.filter(
    (m) => (cat === "All" || m.cat === cat) && (!needle || `${m.name} ${m.cat} ${m.use}`.toLowerCase().includes(needle)),
  );

  return (
    <div className="mo">
      <style>{styles}</style>
      <div className="mo-bar">
        <input
          className="sv-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${MOTIONS.length} motions…`}
          aria-label="Search motions"
        />
        <div className="bd-chips" role="group" aria-label="Category">
          {(["All", ...MOTION_CATS] as const).map((c) => (
            <button key={c} type="button" className="pl-chip mn-mono" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c} <span>{c === "All" ? MOTIONS.length : MOTIONS.filter((m) => m.cat === c).length}</span>
            </button>
          ))}
        </div>
        <div className="mo-target" role="radiogroup" aria-label="Prompt target">
          <span className="mn-mono">Prompts for</span>
          {TARGETS.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={target === t.id} onClick={() => setTarget(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mo-grid" ref={grid}>
        {list.map((m) => {
          const k = m.trigger === "load" ? `${tick}-${replay[m.id] ?? 0}` : String(replay[m.id] ?? 0);
          return (
            <article key={m.id} className="mo-card" style={{ ["--accent" as string]: "var(--mn-accent)" }}>
              <div className={`mo-stage ${m.trigger}`}>
                <DemoBody key={k} m={m} />
                {m.trigger === "hover" && <span className="mo-hint mn-mono">hover</span>}
                {m.trigger === "load" && (
                  <button
                    type="button"
                    className="mo-replay"
                    aria-label={`Replay ${m.name}`}
                    onClick={() => setReplay((r) => ({ ...r, [m.id]: (r[m.id] ?? 0) + 1 }))}
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>
              <div className="sv-meta">
                <b>{m.name}</b>
                <FavButton k={`motion:${m.id}`} name={m.name} />
              </div>
              <p className="mo-use">{m.use}</p>
              <div className="sv-acts">
                <button type="button" onClick={() => (copy(m.css), setFlash(`c-${m.id}`))} title="Copy the CSS">
                  {flash === `c-${m.id}` ? <Check size={14} /> : <Copy size={14} />} CSS
                </button>
                <button type="button" onClick={() => (copy(motionPrompt(m, target)), setFlash(`p-${m.id}`))} title="Copy a prompt to build this">
                  {flash === `p-${m.id}` ? <Check size={14} /> : <Sparkles size={14} />} Prompt
                </button>
                <span>{m.timing.split(",")[0]}</span>
              </div>
            </article>
          );
        })}
      </div>
      {list.length === 0 && <p className="pl-empty">No motions match that search.</p>}
      <p className="pl-credit">
        Every motion here is original, free to use (CC0) and includes a reduced-motion fallback. Prompts follow the target you pick above.
      </p>
    </div>
  );
}
