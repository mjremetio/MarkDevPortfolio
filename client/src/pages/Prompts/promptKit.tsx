import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Check, Copy, Heart } from "lucide-react";
import { LIBS, type LibraryPrompt, type Lib } from "./libraries";
import "./kit.css";

/**
 * Shared pieces for the prompt libraries: the copy button (with copy counts),
 * favourites saved in this browser, the prompt card, prompt of the day and
 * the Saved tab.
 */

// ───────────────────────────── copy counts ─────────────────────────────
// Counts live on abacus.jasoncameron.dev (same service as the visitor count).
// Only a counter name is sent. Copies are counted on the live site only.

const COUNTER = "https://abacus.jasoncameron.dev";
const NS = "markremetio-com";
const LIVE = ["www.markremetio.com", "markremetio.com"];
const counts = new Map<string, Promise<number>>();

const counterKey = (k: string) => `c-${k}`.replace(/[^A-Za-z0-9_.-]/g, "-").slice(0, 64);

function readCount(k: string) {
  let p = counts.get(k);
  if (!p) {
    p = fetch(`${COUNTER}/info/${NS}/${counterKey(k)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { value?: number } | null) => (j && typeof j.value === "number" && j.value > 0 ? j.value : 0))
      .catch(() => 0);
    counts.set(k, p);
  }
  return p;
}

function bumpCount(k: string) {
  if (!LIVE.includes(location.hostname)) return;
  const p = fetch(`${COUNTER}/hit/${NS}/${counterKey(k)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { value?: number } | null) => (j && typeof j.value === "number" ? j.value : 0))
    .catch(() => 0);
  counts.set(k, p);
  window.dispatchEvent(new CustomEvent("mr-copied", { detail: k }));
}

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));

/** "Copied 1.2k×" badge; fetches only once the badge scrolls into view. */
export function CopyCount({ k }: { k: string }) {
  const [n, setN] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const load = () => readCount(k).then((v) => alive && setN(v));
    // The badge is hidden until it has a number, so watch its card instead.
    const target = el.closest("li, aside, article") ?? el.parentElement ?? el;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        io.disconnect();
        load();
      }
    });
    io.observe(target);
    const onCopied = (e: Event) => (e as CustomEvent<string>).detail === k && load();
    window.addEventListener("mr-copied", onCopied);
    return () => {
      alive = false;
      io.disconnect();
      window.removeEventListener("mr-copied", onCopied);
    };
  }, [k]);
  return (
    <span ref={ref} className="kit-count mn-mono" hidden={n < 1}>
      Copied {compact(n)}×
    </span>
  );
}

export function CopyButton({ text, label = "Copy prompt", countKey }: { text: string; label?: string; countKey?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1600);
    return () => window.clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      className={`pl-copy mn-mono${done ? " done" : ""}`}
      onClick={() =>
        navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            if (countKey) bumpCount(countKey);
          },
          () => {},
        )
      }
      aria-live="polite"
    >
      {done ? <Check size={13} /> : <Copy size={13} />}
      {done ? "Copied" : label}
    </button>
  );
}

// ───────────────────────────── favourites ─────────────────────────────

const FAV_KEY = "mr-favs";
const listeners = new Set<() => void>();
let favCache: string[] | null = null;

function readFavs(): string[] {
  if (favCache) return favCache;
  try {
    const v = JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]");
    favCache = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    favCache = [];
  }
  return favCache;
}

function writeFavs(next: string[]) {
  favCache = next;
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: favourites last for this visit */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === FAV_KEY) {
      favCache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

export function useFavs() {
  const favs = useSyncExternalStore(subscribe, readFavs, () => [] as string[]);
  const toggle = (k: string) => writeFavs(favs.includes(k) ? favs.filter((x) => x !== k) : [...favs, k]);
  return { favs, toggle, has: (k: string) => favs.includes(k) };
}

export function FavButton({ k, name }: { k: string; name: string }) {
  const { has, toggle } = useFavs();
  const on = has(k);
  return (
    <button
      type="button"
      className={`kit-fav${on ? " on" : ""}`}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from saved` : `Save ${name}`}
      title={on ? "Saved: click to remove" : "Save for later"}
      onClick={() => toggle(k)}
    >
      <Heart size={15} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

// ───────────────────────────── prompt card ─────────────────────────────

export function PromptCard({ p, lib, showLib }: { p: LibraryPrompt; lib: Lib; showLib?: boolean }) {
  const key = `${lib.id}:${p.id}`;
  return (
    <li id={p.id} className="pl-card">
      <div className="pl-meta mn-mono">
        {showLib ? `${lib.label} · ` : ""}
        {p.category} · {p.level}
      </div>
      <FavButton k={key} name={p.title} />
      <h3>{p.title}</h3>
      <p className="pl-summary">{p.summary}</p>
      <div className="pl-tags">
        {p.tags.map((t) => (
          <span key={t} className="mn-mono">
            {t}
          </span>
        ))}
      </div>
      <details className="pl-prompt">
        <summary className="mn-mono">Read prompt</summary>
        <pre>{p.prompt}</pre>
      </details>
      <div className="kit-actions">
        <CopyButton text={p.prompt} countKey={key} />
        <CopyCount k={key} />
      </div>
    </li>
  );
}

// ───────────────────────────── prompt of the day ─────────────────────────────

function todaysPick() {
  const all = LIBS.flatMap((lib) => lib.prompts.map((p) => ({ p, lib })));
  const d = new Date();
  const day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  // Stride through the list so consecutive days jump between libraries.
  return all[(day * 37) % all.length];
}

/** Opens a prompt in its library tab and scrolls to it. */
export function openPrompt(libId: string, promptId: string) {
  window.location.hash = libId;
  let tries = 0;
  const find = () => {
    const el = document.getElementById(promptId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.querySelector("details")?.setAttribute("open", "");
      el.classList.add("kit-flash");
      window.setTimeout(() => el.classList.remove("kit-flash"), 1600);
    } else if (tries++ < 20) window.setTimeout(find, 60);
  };
  window.setTimeout(find, 60);
}

export function PromptOfTheDay() {
  const [{ p, lib }] = useState(todaysPick);
  const key = `${lib.id}:${p.id}`;
  return (
    <aside className="kit-potd" aria-label="Prompt of the day">
      <div className="kit-potd-head mn-mono">
        <span>Prompt of the day</span>
        <span>{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
      </div>
      <div className="kit-potd-body">
        <div>
          <div className="pl-meta mn-mono">
            {lib.label} · {p.category}
          </div>
          <h2>{p.title}</h2>
          <p>{p.summary}</p>
        </div>
        <div className="kit-potd-acts">
          <CopyButton text={p.prompt} countKey={key} />
          <button type="button" className="pl-copy mn-mono" onClick={() => openPrompt(lib.id, p.id)}>
            Open <ArrowUpRight size={13} />
          </button>
          <FavButton k={key} name={p.title} />
        </div>
      </div>
    </aside>
  );
}

// ───────────────────────────── saved tab ─────────────────────────────

export type SavedExtra = { key: string; name: string; group: string; text: string; copyLabel: string; href: string };

export function SavedTab({ extras = [] }: { extras?: SavedExtra[] }) {
  const { favs, toggle } = useFavs();
  const groups = LIBS.map((lib) => ({ lib, items: lib.prompts.filter((p) => favs.includes(`${lib.id}:${p.id}`)) })).filter((g) => g.items.length);
  const others = extras.filter((x) => favs.includes(x.key));
  const total = groups.reduce((n, g) => n + g.items.length, 0) + others.length;

  if (!total)
    return (
      <div className="kit-empty">
        <Heart size={22} />
        <p>
          Nothing saved yet. Tap the <b>♥</b> on any prompt or motion and it shows up here. Saved items stay in this browser.
        </p>
      </div>
    );

  return (
    <>
      <div className="kit-saved-bar">
        <p className="pl-count mn-mono">{total} saved in this browser</p>
        <button type="button" className="pl-copy mn-mono" onClick={() => favs.forEach((k) => toggle(k))}>
          Clear all
        </button>
      </div>
      {groups.map(({ lib, items }) => (
        <section key={lib.id} className="kit-saved-group">
          <h3 className="mn-mono">{lib.label}</h3>
          <ul className="pl-code mn-list">
            {items.map((p) => (
              <PromptCard key={p.id} p={p} lib={lib} />
            ))}
          </ul>
        </section>
      ))}
      {others.length > 0 && (
        <section className="kit-saved-group">
          <h3 className="mn-mono">Motion</h3>
          <ul className="kit-mini">
            {others.map((x) => (
              <li key={x.key}>
                <a href={x.href}>{x.name}</a>
                <span className="mn-mono">{x.group}</span>
                <CopyButton text={x.text} label={x.copyLabel} countKey={x.key} />
                <FavButton k={x.key} name={x.name} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
