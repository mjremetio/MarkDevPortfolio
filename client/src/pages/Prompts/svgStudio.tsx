import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Shuffle, Sparkles, Wand2 } from "lucide-react";
import { bullets, Field, Multi, OutputPanel, Pick, pick, Step, useSharedState, type Opt } from "./builders";
import "./svg.css";
import {
  type Join,
  type Style,
  type Opts,
  type Pal,
  PALETTES,
  r1,
  rng,
  smooth,
  blobPath,
  svgDoc,
  type Cat,
  CATS,
  type Tpl,
  TEMPLATES,
  isIcon,
  stretchy,
  renderTpl,
} from "./svgTemplates";

/**
 * SVG studio: an original template gallery (copy / download / prompt), a small
 * parametric creator (waves, blobs, patterns) and a prompt builder for asking
 * an AI to write an SVG. Every design here is hand-made for this site and CC0.
 */


function copyText(t: string) {
  return navigator.clipboard?.writeText(t).catch(() => undefined);
}
function download(name: string, svg: string) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function useFlash() {
  const [key, setKey] = useState("");
  useEffect(() => {
    if (!key) return;
    const t = window.setTimeout(() => setKey(""), 1400);
    return () => window.clearTimeout(t);
  }, [key]);
  return [key, setKey] as const;
}


const CAT_RULES: Record<Cat, string> = {
  Icons: "24×24 viewBox on a 2 px safety margin, strokes not fills, consistent stroke width, round caps and joins, optical balance with other icons",
  "Logo marks": "64×64 viewBox, solid shapes only, recognisable at 16 px, no text or fonts, works in one colour",
  Patterns: "seamless tile using <pattern>, no visible seams when repeated, low contrast so text stays readable on top",
  Dividers: "1440 wide, stretches with preserveAspectRatio=\"none\", the shape fills to the bottom edge so it joins the next section",
  Shapes: "one or two elements, smooth curves, usable as a background or mask",
  Animated: "SMIL animation (<animate>/<animateTransform>) so it also plays as an <img>, seamless loop, respectful of reduced motion when inlined",
  Illustrations: "flat style, at most 3 colours plus tints, simple geometry, readable at half size",
};

function tplPrompt(t: Tpl, o: Opts) {
  return `Create an SVG: ${t.brief}.

## Requirements
${bullets([
  `viewBox="${t.vb}". ${CAT_RULES[t.cat]}.`,
  `Colours: ink ${o.ink}, accent ${o.accent}, background ${o.bg}.`,
  isIcon(t) && `Style: ${o.style}, stroke width ${o.w}, ${o.join === "round" ? "round" : "square"} caps and joins.`,
  "Hand-written, optimised SVG: no raster images, no external fonts or links, as few paths as possible, coordinates rounded to 1 decimal.",
  "Include a <title> for accessibility.",
])}

Return only the SVG code, then one line describing it. Then give me 3 variations as separate SVGs.`;
}

// ───────────────────────────── gallery ─────────────────────────────

function Gallery({ pal, onCustomize }: { pal: Pal; onCustomize: (t: Tpl) => void }) {
  const [cat, setCat] = useState<Cat | "All">("All");
  const [q, setQ] = useState("");
  const [w, setW] = useState(2);
  const [style, setStyle] = useState<Style>("outline");
  const [flash, setFlash] = useFlash();
  const o: Opts = { ink: pal.ink, accent: pal.accent, bg: pal.bg, w, join: "round", style };
  const list = TEMPLATES.filter(
    (t) => (cat === "All" || t.cat === cat) && (!q || `${t.name} ${t.cat} ${t.brief}`.toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <>
      <div className="sv-bar">
        <input className="sv-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${TEMPLATES.length} SVGs…`} aria-label="Search SVG templates" />
        <div className="bd-chips" role="group" aria-label="Category">
          {(["All", ...CATS] as const).map((c) => (
            <button key={c} type="button" className="pl-chip mn-mono" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c} <span>{c === "All" ? TEMPLATES.length : TEMPLATES.filter((t) => t.cat === c).length}</span>
            </button>
          ))}
        </div>
      </div>
      {(cat === "All" || cat === "Icons") && (
        <div className="sv-iconopts">
          <span className="mn-mono">Icons</span>
          {(["outline", "duotone", "solid"] as Style[]).map((s) => (
            <button key={s} type="button" className="pl-chip mn-mono" aria-pressed={style === s} onClick={() => setStyle(s)}>
              {s}
            </button>
          ))}
          <label className="sv-range mn-mono">
            Stroke {w}
            <input type="range" min={1} max={3} step={0.25} value={w} onChange={(e) => setW(Number(e.target.value))} />
          </label>
        </div>
      )}
      <div className="sv-grid">
        {list.map((t) => {
          const svg = renderTpl(t, o);
          return (
            <article key={t.id} className={`sv-card${isIcon(t) ? " icon" : ""}${stretchy(t) ? " wide" : ""}`}>
              <div className="sv-prev" style={{ background: pal.bg }} dangerouslySetInnerHTML={{ __html: svg }} />
              <div className="sv-meta">
                <b>{t.name}</b>
                <span className="mn-mono">{t.cat}</span>
              </div>
              <div className="sv-acts">
                <button type="button" onClick={() => (copyText(svg), setFlash(`svg-${t.id}`))} title="Copy SVG code">
                  {flash === `svg-${t.id}` ? <Check size={14} /> : <Copy size={14} />} SVG
                </button>
                <button type="button" onClick={() => download(`${t.id}.svg`, svg)} title="Download .svg" aria-label={`Download ${t.name}`}>
                  <Download size={14} />
                </button>
                <button type="button" onClick={() => (copyText(tplPrompt(t, o)), setFlash(`p-${t.id}`))} title="Copy a prompt to make this and 3 variations">
                  {flash === `p-${t.id}` ? <Check size={14} /> : <Sparkles size={14} />} Prompt
                </button>
                <button type="button" onClick={() => onCustomize(t)} title="Open in the prompt builder" aria-label={`Customise ${t.name}`}>
                  <Wand2 size={14} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {list.length === 0 && <p className="pl-empty">No SVGs match that search.</p>}
    </>
  );
}

// ───────────────────────────── brands (Simple Icons, CC0) ─────────────────────────────

type Brand = { s: string; t: string; h: string; g?: string };
type BrandIndex = { source: string; license: string; version: string; count: number; icons: Brand[] };

const POPULAR = (
  "google netflix youtube spotify apple github figma vercel claude anthropic discord notion stripe react nextdotjs typescript javascript python " +
  "docker tailwindcss supabase firebase meta instagram facebook x tiktok whatsapp telegram reddit airbnb uber paypal shopify wordpress " +
  "dropbox googledrive gmail zoom twitch steam playstation android linux ubuntu nodedotjs vite npm git gitlab framer webflow cloudflare netlify " +
  "postgresql mongodb redis kotlin swift rust go flutter googlechrome firefoxbrowser safari visa mastercard coinbase pinterest snapchat " +
  "medium dribbble behance producthunt"
).split(" ");

let brandCache: Promise<BrandIndex> | null = null;
const loadBrands = () => (brandCache ??= fetch("/data/brands.json").then((r) => r.json() as Promise<BrandIndex>));

function useBrands() {
  const [data, setData] = useState<BrandIndex | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let alive = true;
    loadBrands()
      .then((d) => alive && setData(d))
      .catch(() => {
        brandCache = null;
        if (alive) setErr(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  return { data, err };
}

const lum = (hex: string) => {
  const n = parseInt(hex, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

async function brandSvg(b: Brand, color: string | null) {
  const raw = await fetch(`/brands/${b.s}.svg`).then((r) => r.text());
  return color ? raw.replace("<svg ", `<svg fill="${color}" `) : raw;
}

const PAGE = 96;

function Brands() {
  const { data, err } = useBrands();
  const [q, setQ] = useState("");
  const [view, setView] = useState<"popular" | "all">("popular");
  const [mono, setMono] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [flash, setFlash] = useFlash();
  useEffect(() => setLimit(PAGE), [q, view]);

  const list = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    if (needle) {
      const hits = data.icons.filter((b) => b.t.toLowerCase().includes(needle) || b.s.includes(needle.replace(/[^a-z0-9]/g, "")));
      return hits.sort((a, b) => Number(!a.t.toLowerCase().startsWith(needle)) - Number(!b.t.toLowerCase().startsWith(needle)));
    }
    if (view === "popular") {
      const by = new Map(data.icons.map((b) => [b.s, b] as const));
      return POPULAR.map((s) => by.get(s)).filter(Boolean) as Brand[];
    }
    return data.icons;
  }, [data, q, view]);

  if (err) return <p className="pl-empty">Couldn't load the brand icons. Try again in a moment.</p>;
  if (!data) return <p className="pl-empty">Loading brand icons…</p>;

  const shown = list.slice(0, limit);
  const act = async (b: Brand, kind: "copy" | "dl") => {
    const svg = await brandSvg(b, mono ? null : `#${b.h}`);
    if (kind === "copy") {
      copyText(svg);
      setFlash(`b-${b.s}`);
    } else download(`${b.s}.svg`, svg);
  };

  return (
    <>
      <div className="sv-bar">
        <input
          className="sv-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${data.count.toLocaleString()} brands: Netflix, Google, Stripe…`}
          aria-label="Search brand icons"
        />
        <div className="bd-chips" role="group" aria-label="Brand view">
          <button type="button" className="pl-chip mn-mono" aria-pressed={!q && view === "popular"} onClick={() => (setQ(""), setView("popular"))}>
            Popular <span>{POPULAR.length}</span>
          </button>
          <button type="button" className="pl-chip mn-mono" aria-pressed={!q && view === "all"} onClick={() => (setQ(""), setView("all"))}>
            All A–Z <span>{data.count.toLocaleString()}</span>
          </button>
          <button type="button" className="pl-chip mn-mono" aria-pressed={mono} onClick={() => setMono((m) => !m)}>
            {mono ? "Mono" : "Brand colour"}
          </button>
        </div>
      </div>
      {q && <p className="sv-count mn-mono">{list.length.toLocaleString()} matches</p>}
      <div className="sv-grid brands">
        {shown.map((b) => {
          const dark = lum(b.h) > 0.82;
          return (
            <article key={b.s} className="sv-card brand">
              <div className={`sv-prev${dark && !mono ? " dark" : ""}`}>
                <span
                  className="sv-mask"
                  role="img"
                  aria-label={b.t}
                  style={{
                    WebkitMaskImage: `url(/brands/${b.s}.svg)`,
                    maskImage: `url(/brands/${b.s}.svg)`,
                    background: mono ? "var(--mn-fg)" : `#${b.h}`,
                  }}
                />
              </div>
              <div className="sv-meta">
                <b title={b.t}>{b.t}</b>
                <button type="button" className="sv-hex mn-mono" onClick={() => (copyText(`#${b.h}`), setFlash(`h-${b.s}`))} title="Copy brand colour">
                  <i style={{ background: `#${b.h}` }} />
                  {flash === `h-${b.s}` ? "copied" : `#${b.h}`}
                </button>
              </div>
              <div className="sv-acts">
                <button type="button" onClick={() => act(b, "copy")} title="Copy SVG code">
                  {flash === `b-${b.s}` ? <Check size={14} /> : <Copy size={14} />} SVG
                </button>
                <button type="button" onClick={() => act(b, "dl")} title="Download .svg" aria-label={`Download ${b.t}`}>
                  <Download size={14} />
                </button>
                {b.g && (
                  <a className="sv-guide" href={b.g} target="_blank" rel="noopener noreferrer" title="Brand guidelines">
                    Guidelines <ArrowUpRight size={12} />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {list.length === 0 && <p className="pl-empty">No brand matches “{q}”. A few brands aren't in the set because their owners asked to be left out.</p>}
      {list.length > limit && (
        <button type="button" className="mn-btn sv-more" onClick={() => setLimit((l) => l + PAGE * 2)}>
          Show more ({(list.length - limit).toLocaleString()} left)
        </button>
      )}
      <p className="pl-credit">
        Brand icons from{" "}
        <a href="https://simpleicons.org" target="_blank" rel="noopener noreferrer">
          Simple Icons
        </a>{" "}
        (CC0, v{data.version}). Logos are trademarks of their owners: use them to refer to the brand, follow its guidelines, and don't imply
        endorsement.
      </p>
    </>
  );
}

// ───────────────────────────── creator ─────────────────────────────

type Gen = "wave" | "blob" | "pattern";
type PatKind = "dots" | "grid" | "diagonal" | "cross" | "checker";

function makeWave(o: Opts, seed: number, layers: number, amp: number, freq: number) {
  const W = 1440;
  const H = 320;
  const rand = rng(seed);
  let body = "";
  for (let i = 0; i < layers; i++) {
    const base = H * 0.3 + (i * H * 0.45) / Math.max(1, layers);
    const phase = rand() * Math.PI * 2;
    const n = freq * 4 + 1;
    const pts: [number, number][] = [];
    for (let k = 0; k < n; k++) {
      const x = (k / (n - 1)) * W;
      const y = base + Math.sin((x / W) * freq * Math.PI * 2 + phase) * amp * (0.7 + 0.3 * rand());
      pts.push([x, Math.max(0, Math.min(H, y))]);
    }
    body += `<path d="${smooth(pts, false)}L${W} ${H}L0 ${H}Z" fill="${o.accent}" fill-opacity="${r1((i + 1) / layers)}"/>`;
  }
  return svgDoc(`0 0 ${W} ${H}`, "Wave", body, ` preserveAspectRatio="none"`);
}

function makeBlob(o: Opts, seed: number, points: number, wobble: number, gradient: boolean) {
  const d = blobPath(seed, points, wobble);
  const body = gradient
    ? `<defs><linearGradient id="cr-blob-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.accent}"/><stop offset="1" stop-color="${o.ink}"/></linearGradient></defs><path d="${d}" fill="url(#cr-blob-g)"/>`
    : `<path d="${d}" fill="${o.accent}"/>`;
  return svgDoc("0 0 200 200", "Blob", body);
}

function makePattern(o: Opts, kind: PatKind, size: number, weight: number) {
  const s = size;
  const tile: Record<PatKind, string> = {
    dots: `<circle cx="${s / 2}" cy="${s / 2}" r="${r1(weight * 1.2)}" fill="${o.accent}"/>`,
    grid: `<path d="M${s} 0H0V${s}" fill="none" stroke="${o.accent}" stroke-width="${weight}"/>`,
    diagonal: `<path d="M0 ${s}L${s} 0M${-s / 4} ${s / 4}L${s / 4} ${-s / 4}M${(s * 3) / 4} ${(s * 5) / 4}L${(s * 5) / 4} ${(s * 3) / 4}" stroke="${o.accent}" stroke-width="${weight}"/>`,
    cross: `<path d="M${s / 2} ${s / 2 - s / 5}V${s / 2 + s / 5}M${s / 2 - s / 5} ${s / 2}H${s / 2 + s / 5}" stroke="${o.accent}" stroke-width="${weight}" stroke-linecap="round"/>`,
    checker: `<rect width="${s / 2}" height="${s / 2}" fill="${o.accent}" fill-opacity="0.5"/><rect x="${s / 2}" y="${s / 2}" width="${s / 2}" height="${s / 2}" fill="${o.accent}" fill-opacity="0.5"/>`,
  };
  const body = `<defs><pattern id="cr-pat" width="${s}" height="${s}" patternUnits="userSpaceOnUse">${tile[kind]}</pattern></defs><rect width="480" height="320" fill="${o.bg}"/><rect width="480" height="320" fill="url(#cr-pat)"/>`;
  return svgDoc("0 0 480 320", `Pattern (${kind})`, body);
}

function Slider({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="sv-slider">
      <span className="mn-mono">
        {label} <b>{value}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function Creator({ pal }: { pal: Pal }) {
  const [gen, setGen] = useState<Gen>("wave");
  const [seed, setSeed] = useState(7);
  const [layers, setLayers] = useState(3);
  const [amp, setAmp] = useState(40);
  const [freq, setFreq] = useState(2);
  const [points, setPoints] = useState(7);
  const [wobble, setWobble] = useState(0.6);
  const [gradient, setGradient] = useState(true);
  const [pat, setPat] = useState<PatKind>("dots");
  const [size, setSize] = useState(24);
  const [weight, setWeight] = useState(2);
  const [flash, setFlash] = useFlash();
  const o: Opts = { ink: pal.ink, accent: pal.accent, bg: pal.bg, w: 2, join: "round", style: "outline" };
  const svg =
    gen === "wave" ? makeWave(o, seed, layers, amp, freq) : gen === "blob" ? makeBlob(o, seed, points, wobble, gradient) : makePattern(o, pat, size, weight);
  return (
    <div className="sv-creator">
      <div className="sv-controls">
        <div className="bd-chips" role="radiogroup" aria-label="Generator">
          {(["wave", "blob", "pattern"] as Gen[]).map((g) => (
            <button key={g} type="button" role="radio" aria-checked={gen === g} className="pl-chip mn-mono" aria-pressed={gen === g} onClick={() => setGen(g)}>
              {g}
            </button>
          ))}
        </div>
        {gen === "wave" && (
          <>
            <Slider label="Layers" value={layers} min={1} max={5} onChange={setLayers} />
            <Slider label="Height" value={amp} min={5} max={110} onChange={setAmp} />
            <Slider label="Waves" value={freq} min={1} max={8} onChange={setFreq} />
          </>
        )}
        {gen === "blob" && (
          <>
            <Slider label="Points" value={points} min={3} max={14} onChange={setPoints} />
            <Slider label="Wobble" value={wobble} min={0} max={1} step={0.05} onChange={setWobble} />
            <label className="sv-check">
              <input type="checkbox" checked={gradient} onChange={(e) => setGradient(e.target.checked)} /> Gradient fill
            </label>
          </>
        )}
        {gen === "pattern" && (
          <>
            <div className="bd-chips" role="radiogroup" aria-label="Pattern">
              {(["dots", "grid", "diagonal", "cross", "checker"] as PatKind[]).map((k) => (
                <button key={k} type="button" className="pl-chip mn-mono" aria-pressed={pat === k} onClick={() => setPat(k)}>
                  {k}
                </button>
              ))}
            </div>
            <Slider label="Tile size" value={size} min={8} max={64} step={2} onChange={setSize} />
            <Slider label="Weight" value={weight} min={0.5} max={6} step={0.5} onChange={setWeight} />
          </>
        )}
        {gen !== "pattern" && (
          <button type="button" className="mn-btn sv-shuffle" onClick={() => setSeed(Math.floor(Math.random() * 100000))}>
            <Shuffle size={15} /> Shuffle
          </button>
        )}
      </div>
      <div className="sv-out">
        <div className={`sv-stage ${gen}`} style={{ background: pal.bg }} dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="sv-acts big">
          <button type="button" onClick={() => (copyText(svg), setFlash("svg"))}>
            {flash === "svg" ? <Check size={15} /> : <Copy size={15} />} Copy SVG
          </button>
          <button type="button" onClick={() => download(`${gen}-${gen === "pattern" ? pat : seed}.svg`, svg)}>
            <Download size={15} /> Download
          </button>
          <span className="mn-mono">{(svg.length / 1024).toFixed(1)} KB</span>
        </div>
        <pre className="sv-code">{svg}</pre>
      </div>
    </div>
  );
}

// ───────────────────────────── prompt builder ─────────────────────────────

const S_KIND: Opt[] = [
  { id: "icon", label: "Single icon", hint: "24×24 UI icon" },
  { id: "iconset", label: "Icon set", hint: "A matching family" },
  { id: "logo", label: "Logo mark", hint: "Abstract or monogram" },
  { id: "illustration", label: "Illustration", hint: "Spot or hero art" },
  { id: "pattern", label: "Pattern", hint: "Seamless background" },
  { id: "divider", label: "Section divider", hint: "Waves, curves, zigzags" },
  { id: "animated", label: "Animated SVG", hint: "Loaders, micro-motion" },
  { id: "chart", label: "Chart / diagram", hint: "Data or flow" },
];
const S_STYLE: Opt[] = [
  { id: "outline", label: "Outline", hint: "Strokes, no fills" },
  { id: "solid", label: "Solid", hint: "Filled shapes" },
  { id: "duotone", label: "Duotone", hint: "Outline + tinted fill" },
  { id: "flat", label: "Flat", hint: "Simple colour blocks" },
  { id: "geometric", label: "Geometric", hint: "Circles, grids, ratios" },
  { id: "isometric", label: "Isometric", hint: "30° 3D look" },
  { id: "hand", label: "Hand-drawn", hint: "Wobbly, sketchy lines" },
];
const S_SIZE: Opt[] = [
  { id: "24", label: "24 × 24", hint: "UI icons" },
  { id: "64", label: "64 × 64", hint: "Logo marks" },
  { id: "512", label: "512 × 512", hint: "App icon / art" },
  { id: "1440x320", label: "1440 × 320", hint: "Dividers, banners" },
  { id: "800x500", label: "800 × 500", hint: "Illustrations" },
];
const S_STROKE: Opt[] = [
  { id: "1.5", label: "1.5 px", hint: "Light" },
  { id: "2", label: "2 px", hint: "Regular" },
  { id: "2.5", label: "2.5 px", hint: "Bold" },
];
const S_CORNER: Opt[] = [
  { id: "round", label: "Rounded", hint: "Round caps and joins" },
  { id: "sharp", label: "Sharp", hint: "Square caps, mitred joins" },
];
const S_COLOR: Opt[] = [
  { id: "current", label: "currentColor", hint: "Inherits text colour" },
  { id: "palette", label: "Studio palette", hint: "The swatch picked above" },
  { id: "brand", label: "My brand", hint: "Your hex codes" },
];
const S_ANIM: Opt[] = [
  { id: "none", label: "Static" },
  { id: "smil", label: "SMIL", hint: "Plays as <img> too" },
  { id: "css", label: "CSS keyframes", hint: "Inline <style>" },
  { id: "hover", label: "On hover", hint: "CSS, inline SVG only" },
];
const S_RULES: Opt[] = [
  { id: "optimise", label: "Optimised (SVGO-clean)" },
  { id: "a11y", label: "<title> + role=\"img\"" },
  { id: "grid", label: "Snap to pixel grid" },
  { id: "nofont", label: "No text / fonts" },
  { id: "react", label: "Also as a React component" },
  { id: "dark", label: "Works on dark backgrounds" },
];

interface SvgState {
  kind: string;
  subject: string;
  use: string;
  style: string;
  size: string;
  stroke: string;
  corner: string;
  color: string;
  brand: string;
  anim: string;
  rules: string[];
  notes: string;
}

const S_DEFAULT: SvgState = {
  kind: "icon",
  subject: "",
  use: "",
  style: "outline",
  size: "24",
  stroke: "2",
  corner: "round",
  color: "current",
  brand: "",
  anim: "none",
  rules: ["optimise", "a11y", "nofont"],
  notes: "",
};

const KIND_TPL: Record<string, Cat> = {
  icon: "Icons",
  iconset: "Icons",
  logo: "Logo marks",
  illustration: "Illustrations",
  pattern: "Patterns",
  divider: "Dividers",
  animated: "Animated",
  chart: "Illustrations",
};
const KIND_FOR_CAT: Record<Cat, string> = {
  Icons: "icon",
  "Logo marks": "logo",
  Patterns: "pattern",
  Dividers: "divider",
  Shapes: "illustration",
  Animated: "animated",
  Illustrations: "illustration",
};
const SIZE_FOR_CAT: Record<Cat, string> = {
  Icons: "24",
  "Logo marks": "64",
  Patterns: "512",
  Dividers: "1440x320",
  Shapes: "512",
  Animated: "64",
  Illustrations: "800x500",
};

const KIND_PHRASE: Record<string, string> = {
  icon: "an SVG icon",
  iconset: "a matching set of SVG icons",
  logo: "an SVG logo mark",
  illustration: "an SVG illustration",
  pattern: "a seamless SVG pattern",
  divider: "an SVG section divider",
  animated: "an animated SVG",
  chart: "an SVG chart or diagram",
};

function buildSvgPrompt(s: SvgState, pal: Pal) {
  const [w, h] = s.size.includes("x") ? s.size.split("x") : [s.size, s.size];
  const lined = ["icon", "iconset"].includes(s.kind) || s.style === "outline" || s.style === "duotone" || s.style === "hand";
  const colours =
    s.color === "current"
      ? "use currentColor for every stroke and fill so it inherits the text colour (one colour only)"
      : s.color === "palette"
        ? `ink ${pal.ink}, accent ${pal.accent}, background ${pal.bg}; tints of these only`
        : `my brand colours ${s.brand || "[hex codes]"}; tints of these only`;
  const subject = s.subject.trim() || "[describe it]";
  return `Write ${KIND_PHRASE[s.kind]} by hand: ${subject}.${s.use.trim() ? ` It will be used for ${s.use.trim()}.` : ""}

## Specs
${bullets([
  `viewBox="0 0 ${w} ${h}", width ${w} and height ${h}${s.kind === "divider" ? `, preserveAspectRatio="none" so it stretches full width` : ""}.`,
  `Style: ${pick(S_STYLE, s.style)!.label.toLowerCase()} (${pick(S_STYLE, s.style)!.hint!.toLowerCase()}).`,
  lined && `Stroke: ${s.stroke} px, ${s.corner === "round" ? "round caps and joins" : "square caps and mitred joins"}, consistent across every shape.`,
  `Colours: ${colours}.`,
  s.kind === "iconset" && "Icons: [list them]. Same grid, stroke, corner radius and visual weight so they read as one family; 2 px padding inside the 24 grid.",
  s.kind === "pattern" && "Build it as a seamless <pattern> tile with no visible seams when repeated.",
  s.kind === "chart" && "Data: [paste values]. Label axes with real numbers; keep labels as paths if fonts are not allowed.",
  s.anim !== "none" &&
    `Animation: ${
      s.anim === "smil"
        ? "SMIL (<animate>/<animateTransform>) so it plays even as an <img>"
        : s.anim === "css"
          ? "CSS @keyframes in an inline <style>"
          : "CSS transitions that run on :hover (inline SVG)"
    }; a seamless loop under 2 seconds, with a prefers-reduced-motion fallback.`,
])}

## Rules
${bullets([
  "Hand-written vector only: no <image>, no base64, no external links.",
  s.rules.includes("optimise") && "Optimised: as few paths as possible, no editor metadata, coordinates rounded to 1 decimal.",
  s.rules.includes("a11y") && 'Accessible: role="img" with a <title> (and <desc> if it carries meaning).',
  s.rules.includes("grid") && "Snap straight edges to whole or half pixels so it is crisp at 1x.",
  s.rules.includes("nofont") && "No <text> and no fonts: any letters are drawn as paths.",
  s.rules.includes("dark") && "Check it on both a light and a dark background; adjust if anything disappears.",
  "Unique ids for gradients, patterns and filters so it can be inlined next to other SVGs.",
])}${s.notes.trim() ? `\n\n## Notes\n${s.notes.trim()}` : ""}

Return the SVG code${s.rules.includes("react") ? ", then the same SVG as a typed React component that forwards props (size, className) and uses currentColor where it can" : ""}. Then give 2 variations.`;
}

function BuilderPreview({ s, pal }: { s: SvgState; pal: Pal }) {
  const brandHex = s.brand.match(/#[0-9a-f]{3,6}/gi) ?? [];
  const ink = s.color === "brand" && brandHex[1] ? brandHex[1] : s.color === "current" ? "currentColor" : pal.ink;
  const accent = s.color === "brand" && brandHex[0] ? brandHex[0] : s.color === "current" ? "currentColor" : pal.accent;
  const style: Style = s.style === "solid" || s.style === "duotone" ? s.style : "outline";
  const o: Opts = { ink, accent, bg: s.color === "current" ? "transparent" : pal.bg, w: Number(s.stroke), join: s.corner as Join, style };
  const cat = KIND_TPL[s.kind];
  const tpls = TEMPLATES.filter((t) => t.cat === cat);
  const shown = cat === "Icons" ? tpls.slice(0, s.kind === "iconset" ? 8 : 4) : tpls.slice(0, 2);
  return (
    <div className={`sv-bprev ${cat === "Icons" ? "icons" : ""}`} style={{ color: pal.ink }} aria-hidden="true">
      {shown.map((t) => (
        <div key={t.id} className={stretchy(t) ? "wide" : undefined} dangerouslySetInnerHTML={{ __html: renderTpl(t, o) }} />
      ))}
    </div>
  );
}

function Builder({ s, setS, pal }: { s: SvgState; setS: (f: (p: SvgState) => SvgState) => void; pal: Pal }) {
  const set = <K extends keyof SvgState>(k: K) => (v: SvgState[K]) => setS((p) => ({ ...p, [k]: v }));
  const prompt = useMemo(() => buildSvgPrompt(s, pal), [s, pal]);
  const lined = ["icon", "iconset"].includes(s.kind) || ["outline", "duotone", "hand"].includes(s.style);
  return (
    <div className="bd">
      <div className="bd-steps">
        <Step n={1} title="What are you making?">
          <Pick label="Kind" options={S_KIND} value={s.kind} onChange={set("kind")} />
        </Step>
        <Step n={2} title="Describe it">
          <div className="bd-row">
            <Field label="Subject" value={s.subject} onChange={set("subject")} placeholder={s.kind === "iconset" ? "Icons for a budgeting app" : "A fox head made of triangles"} />
            <Field label="Used for" value={s.use} onChange={set("use")} placeholder="Navbar, app icon, landing page hero…" />
          </div>
        </Step>
        <Step n={3} title="Style">
          <Pick label="Style" options={S_STYLE} value={s.style} onChange={set("style")} />
          {lined && <Pick label="Stroke" options={S_STROKE} value={s.stroke} onChange={set("stroke")} cols={3} />}
          <Pick label="Corners" options={S_CORNER} value={s.corner} onChange={set("corner")} cols={2} />
        </Step>
        <Step n={4} title="Size & colour">
          <Pick label="Size" options={S_SIZE} value={s.size} onChange={set("size")} cols={3} />
          <Pick label="Colour" options={S_COLOR} value={s.color} onChange={set("color")} cols={3} />
          {s.color === "brand" && <Field label="Hex codes" value={s.brand} onChange={set("brand")} placeholder="#e5480f, #111110" />}
        </Step>
        <Step n={5} title="Motion">
          <Pick label="Animation" options={S_ANIM} value={s.anim} onChange={set("anim")} cols={4} />
        </Step>
        <Step n={6} title="Rules">
          <Multi label="Rules" options={S_RULES} value={s.rules} onChange={set("rules")} />
          <Field label="Notes" area value={s.notes} onChange={set("notes")} placeholder="References, things to avoid…" />
        </Step>
      </div>
      <OutputPanel
        title={`${pick(S_KIND, s.kind)!.label} · ${pick(S_STYLE, s.style)!.label}`}
        summary={`${pick(S_SIZE, s.size)!.label}, ${pick(S_COLOR, s.color)!.label}${s.anim !== "none" ? `, ${pick(S_ANIM, s.anim)!.label} animation` : ""}.`}
        preview={<BuilderPreview s={s} pal={pal} />}
        prompt={prompt}
        file="svg-prompt.md"
        onReset={() => setS(() => S_DEFAULT)}
        target="Claude, ChatGPT or Claude Code"
      />
    </div>
  );
}

// ───────────────────────────── studio ─────────────────────────────

type Mode = "templates" | "brands" | "creator" | "builder";

export function SvgStudio() {
  const [s, setS] = useSharedState("svg-builder", S_DEFAULT);
  const [mode, setMode] = useState<Mode>(() => (/[?&]c=/.test(window.location.hash) ? "builder" : "templates"));
  const [palId, setPalId] = useState("ember");
  const [custom, setCustom] = useState<string | null>(null);
  const base = PALETTES.find((p) => p.id === palId)!;
  const pal: Pal = custom ? { ...base, accent: custom } : base;

  const customize = (t: Tpl) => {
    setS(() => ({
      ...S_DEFAULT,
      kind: KIND_FOR_CAT[t.cat],
      size: SIZE_FOR_CAT[t.cat],
      subject: t.brief,
      color: "palette",
      anim: t.cat === "Animated" ? "smil" : "none",
    }));
    setMode("builder");
    window.scrollTo({ top: (document.querySelector(".sv") as HTMLElement | null)?.offsetTop ?? 0, behavior: "smooth" });
  };

  return (
    <div className="sv">
      <div className="sv-top">
        <div className="sv-modes" role="tablist" aria-label="SVG studio">
          {(
            [
              ["templates", `Templates (${TEMPLATES.length})`],
              ["brands", "Brand icons"],
              ["creator", "Creator"],
              ["builder", "Prompt builder"],
            ] as [Mode, string][]
          ).map(([m, l]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}>
              {l}
            </button>
          ))}
        </div>
        <div className="sv-pal" role="radiogroup" aria-label="Palette">
          {PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={palId === p.id && !custom}
              title={p.label}
              aria-label={p.label}
              onClick={() => (setPalId(p.id), setCustom(null))}
              style={{ background: `linear-gradient(135deg, ${p.accent} 50%, ${p.ink} 50%)` }}
            />
          ))}
          <label className="sv-custom" title="Custom accent colour">
            <input type="color" value={pal.accent} onChange={(e) => setCustom(e.target.value)} aria-label="Custom accent colour" />
          </label>
        </div>
      </div>
      {mode === "templates" && <Gallery pal={pal} onCustomize={customize} />}
      {mode === "brands" && <Brands />}
      {mode === "creator" && <Creator pal={pal} />}
      {mode === "builder" && <Builder s={s} setS={setS} pal={pal} />}
      {mode !== "brands" && <p className="pl-credit">Every SVG here is original and free to use (CC0). Colours follow the palette you pick.</p>}
    </div>
  );
}
