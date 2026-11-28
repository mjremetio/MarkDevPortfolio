import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Hero stats strip: three slots that take turns swapping to the next number
 * from a pool of real counts (build-time content counts, live projects and a
 * site visitor counter). Pauses on hover/focus, off-screen, in a background
 * tab, and entirely under prefers-reduced-motion.
 */

type Stat = { id: string; value: string; label: string; href?: string };

const SLOTS = 3;
const EVERY_MS = 3200;

/** "30+" → counts 0 → 30 once visible, keeping the prefix/suffix. Writes the DOM directly. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const m = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(value);
    if (!el || !m || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window))
      return;
    const target = parseFloat(m[2].replace(/,/g, ""));
    const decimals = (m[2].split(".")[1] ?? "").length;
    const grouped = m[2].includes(",");
    const fmt = (v: number) => (grouped ? Math.round(v).toLocaleString("en-US") : v.toFixed(decimals));
    el.textContent = `${m[1]}0${m[3]}`;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 1200);
        el.textContent = `${m[1]}${fmt(target * (1 - Math.pow(1 - k, 4)))}${m[3]}`;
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

// ── visitor counter (abacus.jasoncameron.dev; only a counter name is sent) ──

const COUNTER = "https://abacus.jasoncameron.dev";
const COUNTER_KEY = "markremetio-com/visits";
const PROD_HOSTS = ["www.markremetio.com", "markremetio.com"];

let visits: Promise<number | null> | null = null;

/** Counts one visit per browser session on the live site; elsewhere only reads. */
function loadVisits() {
  return (visits ??= (async () => {
    let seen = true;
    try {
      seen = !PROD_HOSTS.includes(location.hostname) || sessionStorage.getItem("mr-visit") === "1";
    } catch {
      /* storage blocked: read only */
    }
    try {
      const r = await fetch(`${COUNTER}/${seen ? "get" : "hit"}/${COUNTER_KEY}`, { cache: "no-store" });
      if (!r.ok) return null;
      const { value } = (await r.json()) as { value?: unknown };
      if (!seen) {
        try {
          sessionStorage.setItem("mr-visit", "1");
        } catch {
          /* ignore */
        }
      }
      return typeof value === "number" && value > 0 ? value : null;
    } catch {
      return null;
    }
  })());
}

function useVisits() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    loadVisits().then((v) => alive && setN(v));
    return () => {
      alive = false;
    };
  }, []);
  return n;
}

const fmt = (n: number) => n.toLocaleString("en-US");

export function SiteStats({ years, style }: { years?: string; style?: React.CSSProperties }) {
  const visitors = useVisits();
  const c = __SITE_COUNTS__;

  const pool: Stat[] = useMemo(() => {
    const list: Stat[] = [
      { id: "coding", value: fmt(c.codingPrompts), label: "Coding prompts", href: "/prompts#coding" },
      { id: "icons", value: fmt(c.brandIcons + c.svgTemplates), label: "SVG & brand icons", href: "/prompts#svg-builder" },
      { id: "sounds", value: fmt(c.sounds), label: "Free sound effects", href: "/prompts#sounds" },
      { id: "videos", value: fmt(c.videoPrompts), label: "Video prompts", href: "/prompts#videos" },
      { id: "catalog", value: fmt(c.catalog), label: "Claude Code add-ons", href: "/learn#cc/skills" },
      { id: "fixes", value: fmt(c.fixPrompts), label: "Fix-it prompts", href: "/prompts#fixes" },
      { id: "uiux", value: fmt(c.uiuxPrompts), label: "UI/UX prompts", href: "/prompts#uiux" },
      { id: "motions", value: fmt(c.motions), label: "Motion presets", href: "/prompts#motion" },
      { id: "image", value: fmt(c.imagePrompts), label: "Image prompts", href: "/prompts#image" },
      { id: "writing", value: fmt(c.writingPrompts), label: "Writing prompts", href: "/prompts#writing" },
      { id: "data", value: fmt(c.dataPrompts), label: "Data & SQL prompts", href: "/prompts#data" },
      { id: "automation", value: fmt(c.automationPrompts), label: "Automation prompts", href: "/prompts#automation" },
      { id: "repos", value: fmt(c.repos), label: "GitHub repos picked", href: "/learn#repos" },
      { id: "templates", value: fmt(c.svgTemplates), label: "Original SVG designs", href: "/prompts#svg-builder" },
    ];
    list.splice(3, 0, { id: "projects", value: "100+", label: "Projects shipped", href: "#work" });
    if (years) list.splice(5, 0, { id: "years", value: years, label: "Years shipping", href: "#bio" });
    if (visitors) list.unshift({ id: "visitors", value: fmt(visitors), label: "Site visitors" });
    return list;
  }, [c, years, visitors]);

  // Indices into the pool for each slot, and where the next swap comes from.
  const [shown, setShown] = useState<string[]>(() => pool.slice(0, SLOTS).map((s) => s.id));
  const turn = useRef(1); // slot 0 (visitors) changes last
  const paused = useRef(false);
  const visible = useRef(true);
  const root = useRef<HTMLDivElement>(null);

  // A visitor count that arrives late takes the first slot.
  useEffect(() => {
    if (visitors) setShown((s) => (s.includes("visitors") ? s : ["visitors", ...s.slice(0, SLOTS - 1)]));
  }, [visitors]);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting));
    io.observe(el);
    const id = window.setInterval(() => {
      if (paused.current || !visible.current || document.hidden) return;
      setShown((cur) => {
        const slot = turn.current++ % SLOTS;
        const ids = pool.map((s) => s.id);
        // next stat after the one in this slot that isn't already on screen
        let i = ids.indexOf(cur[slot]);
        for (let k = 0; k < ids.length; k++) {
          i = (i + 1) % ids.length;
          if (!cur.includes(ids[i])) break;
        }
        if (cur.includes(ids[i])) return cur;
        const next = cur.slice();
        next[slot] = ids[i];
        return next;
      });
    }, EVERY_MS);
    return () => {
      io.disconnect();
      window.clearInterval(id);
    };
  }, [pool]);

  const byId = new Map(pool.map((s) => [s.id, s] as const));
  const hold = (v: boolean) => () => (paused.current = v);

  return (
    <div
      ref={root}
      className="mn-stats rv"
      style={style}
      onMouseEnter={hold(true)}
      onMouseLeave={hold(false)}
      onFocus={hold(true)}
      onBlur={hold(false)}
    >
      {shown.map((id, slot) => {
        const s = byId.get(id) ?? pool[slot];
        if (!s) return null;
        const inner = (
          <>
            <CountUp value={s.value} />
            <span className="mn-mono">
              {s.id === "visitors" && <i className="mn-live" aria-hidden="true" />}
              {s.label}
            </span>
          </>
        );
        return s.href ? (
          <a className="mn-stat" key={`${slot}-${s.id}`} href={s.href}>
            {inner}
          </a>
        ) : (
          <div className="mn-stat" key={`${slot}-${s.id}`}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
