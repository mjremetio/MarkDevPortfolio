import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, Moon, RotateCcw, Shuffle, Sun, Wand2 } from "lucide-react";
import { bullets, useSharedState } from "./builders";
import "./svg.css";
import "./colour.css";

/**
 * Colour & font studio: builds a UI palette from one brand colour (OKLCH maths,
 * no libraries), auto-fixes WCAG contrast, pairs free Google Fonts with a fluid
 * type scale, and exports everything as CSS variables, Tailwind, JSON or a prompt.
 */

// ───────────────────────────── colour maths ─────────────────────────────

type RGB = [number, number, number];
type LCH = { l: number; c: number; h: number };

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

function parseHex(input: string): RGB | null {
  let h = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const rgbToHex = (rgb: RGB) =>
  "#" + rgb.map((v) => Math.round(clamp(v) * 255).toString(16).padStart(2, "0")).join("");

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055);

/** WCAG 2.x relative luminance of a hex colour. */
function luminance(hex: string) {
  const rgb = parseHex(hex) ?? [0, 0, 0];
  const [r, g, b] = rgb.map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours (1 to 21). */
function contrast(a: string, b: string) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function hexToLch(hex: string): LCH {
  const [r, g, b] = (parseHex(hex) ?? [0, 0, 0]).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(A, B);
  const h = c < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  return { l: L, c, h };
}

/** OKLCH to linear sRGB, unclamped (may be out of gamut). */
function lchToLinear({ l, c, h }: LCH): RGB {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

const inGamut = (rgb: RGB) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** OKLCH to hex, keeping lightness and hue and lowering chroma until it fits sRGB. */
function lchToHex(col: LCH): string {
  const l = clamp(col.l);
  const h = ((col.h % 360) + 360) % 360;
  let rgb = lchToLinear({ l, c: col.c, h });
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = col.c;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(lchToLinear({ l, c: mid, h }))) lo = mid;
      else hi = mid;
    }
    rgb = lchToLinear({ l, c: lo, h });
  }
  return rgbToHex(rgb.map(fromLinear) as RGB);
}

/** Small seeded PRNG (mulberry32) so a shuffle can be shared and repeated. */
function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────────────────────────── palette ─────────────────────────────

type Harmony = "mono" | "analogous" | "complementary" | "split" | "triadic";
type Mode = "light" | "dark";
type Role = "bg" | "surface" | "text" | "muted" | "border" | "primary" | "primaryContrast" | "accent" | "success" | "warning" | "danger";
type Palette = { colors: Record<Role, string>; scale: { step: number; hex: string }[]; fixes: string[] };

const HARMONIES: { id: Harmony; label: string; hint: string }[] = [
  { id: "mono", label: "Monochrome", hint: "One hue, different lightness" },
  { id: "analogous", label: "Analogous", hint: "Neighbour hue, 30° away" },
  { id: "complementary", label: "Complementary", hint: "Opposite hue, 180°" },
  { id: "split", label: "Split complementary", hint: "150° away" },
  { id: "triadic", label: "Triadic", hint: "120° away" },
];
const HUE_OFFSET: Record<Harmony, number> = { mono: 0, analogous: 30, complementary: 180, split: 150, triadic: 120 };

const ROLES: { id: Role; token: string; label: string; use: string }[] = [
  { id: "bg", token: "bg", label: "Background", use: "Page background" },
  { id: "surface", token: "surface", label: "Surface", use: "Cards, inputs, popovers" },
  { id: "text", token: "text", label: "Text", use: "Headings and body copy" },
  { id: "muted", token: "muted", label: "Muted text", use: "Hints, captions, meta" },
  { id: "border", token: "border", label: "Border", use: "Dividers and outlines" },
  { id: "primary", token: "primary", label: "Primary", use: "Main buttons and links" },
  { id: "primaryContrast", token: "primary-contrast", label: "Primary contrast", use: "Text on primary" },
  { id: "accent", token: "accent", label: "Accent", use: "Highlights and tags" },
  { id: "success", token: "success", label: "Success", use: "Confirmations" },
  { id: "warning", token: "warning", label: "Warning", use: "Cautions" },
  { id: "danger", token: "danger", label: "Danger", use: "Errors and destructive" },
];

const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const SCALE_L = [0.971, 0.936, 0.885, 0.808, 0.712, 0.627, 0.548, 0.47, 0.394, 0.324, 0.25];
const SCALE_C = [0.14, 0.3, 0.52, 0.76, 0.93, 1, 1, 0.9, 0.78, 0.64, 0.48];

/** Move a colour's lightness away from its backgrounds until it reaches the target ratio on all of them. */
function fixContrast(fg: LCH, bgs: string[], target: number, label: string, fixes: string[]): LCH {
  const worst = (col: LCH) => Math.min(...bgs.map((b) => contrast(lchToHex(col), b)));
  const before = worst(fg);
  if (before >= target) return fg;
  const dir = luminance(bgs[0]) > 0.179 ? -1 : 1;
  const out = { ...fg, l: clamp(fg.l) };
  while (worst(out) < target) {
    const next = clamp(out.l + dir * 0.004);
    if (next === out.l) break;
    out.l = next;
  }
  fixes.push(`${label} ${dir < 0 ? "darkened" : "lightened"} from ${before.toFixed(2)}:1 to ${worst(out).toFixed(2)}:1 to reach ${target}:1.`);
  return out;
}

/** Pick white or a dark tinted ink for text on primary, nudging the primary only if neither reaches 4.5:1. */
function fixPrimary(p: LCH, fixes: string[]) {
  const inks = ["#ffffff", lchToHex({ l: 0.2, c: Math.min(0.045, p.c * 0.35), h: p.h })];
  const options = inks.map((ink, i) => {
    const q = { ...p, l: clamp(p.l) };
    const dir = i === 0 ? -1 : 1;
    while (contrast(lchToHex(q), ink) < 4.5) {
      const next = clamp(q.l + dir * 0.004);
      if (next === q.l) break;
      q.l = next;
    }
    return { ink, q, moved: Math.abs(q.l - p.l), ratio: contrast(lchToHex(q), ink) };
  });
  options.sort((a, b) => a.moved - b.moved || b.ratio - a.ratio);
  const best = options[0];
  if (best.moved > 0) {
    const was = contrast(lchToHex(p), best.ink);
    fixes.push(`Primary ${best.q.l < p.l ? "darkened" : "lightened"} so its button text goes from ${was.toFixed(2)}:1 to ${best.ratio.toFixed(2)}:1.`);
  }
  return { primary: best.q, ink: best.ink };
}

function primaryScale(baseHex: string) {
  const b = hexToLch(baseHex);
  const c = b.c < 0.02 ? b.c : Math.max(b.c, 0.06);
  return SCALE_STEPS.map((step, i) => ({ step, hex: lchToHex({ l: SCALE_L[i], c: c * SCALE_C[i], h: b.h }) }));
}

function makePalette(baseHex: string, harmony: Harmony, mode: Mode, seed: number): Palette {
  const base = hexToLch(baseHex);
  const r = rng(seed * 7919 + 13);
  const varied = seed !== 0;
  const rand = () => (varied ? r() : 0.5);
  const side = varied && r() < 0.5 ? -1 : 1;
  const jitter = (rand() - 0.5) * 24;
  const tint = 0.004 + rand() * 0.016;
  const bgShift = (rand() - 0.5) * 0.03;
  const accShift = (rand() - 0.5) * 0.16;
  const accChroma = 0.8 + rand() * 0.4;

  const grey = base.c < 0.03;
  const h = base.h;
  const nc = grey ? Math.min(tint, base.c) : tint;
  const light = mode === "light";

  const bgL = light ? 0.982 + bgShift * 0.5 : 0.17 + bgShift;
  const bg: LCH = { l: bgL, c: nc * (light ? 1 : 1.2), h };
  const surface: LCH = light ? { l: Math.min(0.998, bgL + 0.016), c: nc * 0.5, h } : { l: bgL + 0.05, c: nc * 1.2, h };
  const border: LCH = { l: light ? bgL - 0.085 : bgL + 0.12, c: nc * 1.4, h };
  let text: LCH = { l: light ? 0.22 : 0.95, c: nc * (light ? 2 : 1), h };
  let muted: LCH = { l: light ? 0.5 : 0.72, c: nc * 2, h };

  const prim: LCH = light ? { ...base } : { ...base, l: Math.max(base.l, 0.65) };
  const mono = harmony === "mono";
  let accent: LCH = {
    l: clamp(mono ? prim.l + (prim.l > 0.55 ? -0.18 : 0.18) + accShift * 0.5 : prim.l + accShift),
    c: (mono ? base.c * 0.7 : grey ? 0.12 : Math.max(base.c, 0.1)) * accChroma,
    h: mono ? h + jitter * 0.3 : h + side * HUE_OFFSET[harmony] + jitter,
  };
  if (!light) accent.l = Math.max(accent.l, 0.62);
  let success: LCH = { l: light ? 0.55 : 0.76, c: 0.15, h: 150 };
  let warning: LCH = { l: light ? 0.62 : 0.8, c: 0.15, h: 75 };
  let danger: LCH = { l: light ? 0.56 : 0.7, c: 0.19, h: 27 };

  const fixes: string[] = [];
  const bgHex = lchToHex(bg);
  const surfHex = lchToHex(surface);
  const on = [bgHex, surfHex];
  text = fixContrast(text, on, 7, "Text", fixes);
  muted = fixContrast(muted, on, 4.5, "Muted text", fixes);
  accent = fixContrast(accent, on, 4.5, "Accent", fixes);
  success = fixContrast(success, on, 4.5, "Success", fixes);
  warning = fixContrast(warning, on, 4.5, "Warning", fixes);
  danger = fixContrast(danger, on, 4.5, "Danger", fixes);
  const { primary, ink } = fixPrimary(prim, fixes);

  return {
    colors: {
      bg: bgHex,
      surface: surfHex,
      text: lchToHex(text),
      muted: lchToHex(muted),
      border: lchToHex(border),
      primary: lchToHex(primary),
      primaryContrast: ink,
      accent: lchToHex(accent),
      success: lchToHex(success),
      warning: lchToHex(warning),
      danger: lchToHex(danger),
    },
    scale: primaryScale(baseHex),
    fixes,
  };
}

type Pair = { fg: Role; bg: Role; label: string; kind: "text" | "ui"; target?: number };
const PAIRS: Pair[] = [
  { fg: "text", bg: "bg", label: "Text on background", kind: "text", target: 7 },
  { fg: "text", bg: "surface", label: "Text on surface", kind: "text", target: 7 },
  { fg: "muted", bg: "bg", label: "Muted on background", kind: "text", target: 4.5 },
  { fg: "muted", bg: "surface", label: "Muted on surface", kind: "text", target: 4.5 },
  { fg: "primaryContrast", bg: "primary", label: "Button text on primary", kind: "text", target: 4.5 },
  { fg: "primary", bg: "bg", label: "Primary on background", kind: "ui" },
  { fg: "accent", bg: "bg", label: "Accent on background", kind: "text", target: 4.5 },
  { fg: "success", bg: "surface", label: "Success on surface", kind: "text", target: 4.5 },
  { fg: "warning", bg: "surface", label: "Warning on surface", kind: "text", target: 4.5 },
  { fg: "danger", bg: "surface", label: "Danger on surface", kind: "text", target: 4.5 },
];

// ───────────────────────────── fonts ─────────────────────────────

type Face = { family: string; weights: string; kind: "sans" | "serif" | "mono" };
type Pairing = { id: string; heading: Face; headingWeight: number; body: Face; mono?: Face; vibe: string };

const f = (family: string, weights: string, kind: Face["kind"] = "sans"): Face => ({ family, weights, kind });
const PAIRINGS: Pairing[] = [
  { id: "inter", heading: f("Inter", "700"), headingWeight: 700, body: f("Inter", "400;500;600"), mono: f("JetBrains Mono", "400;500", "mono"), vibe: "Neutral product UI" },
  { id: "space-inter", heading: f("Space Grotesk", "600;700"), headingWeight: 700, body: f("Inter", "400;500;600"), mono: f("Space Mono", "400;700", "mono"), vibe: "Techy startup" },
  { id: "fraunces-inter", heading: f("Fraunces", "600;700", "serif"), headingWeight: 600, body: f("Inter", "400;500;600"), mono: f("JetBrains Mono", "400;500", "mono"), vibe: "Warm editorial" },
  { id: "playfair-source", heading: f("Playfair Display", "600;700", "serif"), headingWeight: 700, body: f("Source Sans 3", "400;600"), mono: f("Source Code Pro", "400;500", "mono"), vibe: "Classic magazine" },
  { id: "dm", heading: f("DM Serif Display", "", "serif"), headingWeight: 400, body: f("DM Sans", "400;500;700"), mono: f("DM Mono", "400;500", "mono"), vibe: "Elegant and friendly" },
  { id: "syne-manrope", heading: f("Syne", "600;700"), headingWeight: 700, body: f("Manrope", "400;500;600"), mono: f("JetBrains Mono", "400;500", "mono"), vibe: "Bold creative studio" },
  { id: "plex", heading: f("IBM Plex Sans", "600;700"), headingWeight: 600, body: f("IBM Plex Sans", "400;500"), mono: f("IBM Plex Mono", "400;500", "mono"), vibe: "Engineering and docs" },
  { id: "instrument-geist", heading: f("Instrument Serif", "", "serif"), headingWeight: 400, body: f("Geist", "400;500;600"), mono: f("Geist Mono", "400;500", "mono"), vibe: "Modern minimal" },
  { id: "archivo", heading: f("Archivo Black", ""), headingWeight: 400, body: f("Archivo", "400;500;600"), vibe: "Loud and punchy" },
  { id: "lora-nunito", heading: f("Lora", "600;700", "serif"), headingWeight: 600, body: f("Nunito Sans", "400;600"), vibe: "Calm and readable" },
  { id: "outfit", heading: f("Outfit", "600;700"), headingWeight: 600, body: f("Outfit", "400;500"), mono: f("Fira Code", "400;500", "mono"), vibe: "Geometric and clean" },
  { id: "sora", heading: f("Sora", "600;700"), headingWeight: 600, body: f("Sora", "400;500"), mono: f("JetBrains Mono", "400;500", "mono"), vibe: "Crisp fintech" },
  { id: "bricolage-inter", heading: f("Bricolage Grotesque", "600;700"), headingWeight: 700, body: f("Inter", "400;500;600"), mono: f("Fira Code", "400;500", "mono"), vibe: "Playful and quirky" },
  { id: "crimson-work", heading: f("Crimson Pro", "600;700", "serif"), headingWeight: 600, body: f("Work Sans", "400;500;600"), vibe: "Literary and thoughtful" },
  { id: "unbounded-rubik", heading: f("Unbounded", "600;700"), headingWeight: 700, body: f("Rubik", "400;500"), mono: f("Space Mono", "400;700", "mono"), vibe: "Gaming and events" },
  { id: "cormorant-montserrat", heading: f("Cormorant Garamond", "600;700", "serif"), headingWeight: 600, body: f("Montserrat", "400;500;600"), vibe: "Luxury and fashion" },
];

const FALLBACK: Record<Face["kind"], string> = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
};
const stack = (face: Face | undefined, kind: Face["kind"] = "mono") => (face ? `"${face.family}", ${FALLBACK[face.kind]}` : FALLBACK[kind]);

function fontsUrl(p: Pairing) {
  const fams = new Map<string, Set<string>>();
  for (const face of [p.heading, p.body, p.mono]) {
    if (!face) continue;
    const set = fams.get(face.family) ?? new Set<string>();
    face.weights.split(";").filter(Boolean).forEach((w) => set.add(w));
    fams.set(face.family, set);
  }
  const parts = Array.from(fams, ([family, ws]) => {
    const name = family.replace(/ /g, "+");
    const list = Array.from(ws).sort((a, b) => Number(a) - Number(b));
    return `family=${name}${list.length ? `:wght@${list.join(";")}` : ""}`;
  });
  return `https://fonts.googleapis.com/css2?${parts.join("&")}&display=swap`;
}

const loadedFonts = new Set<string>();
function loadPairing(p: Pairing) {
  if (loadedFonts.has(p.id) || typeof document === "undefined") return;
  loadedFonts.add(p.id);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = fontsUrl(p);
  link.dataset.colourStudio = p.id;
  document.head.appendChild(link);
}

// ───────────────────────────── type scale ─────────────────────────────

type TypeStep = { id: string; label: string; min: number; max: number; css: string; leading: number };

const RATIOS: { v: number; label: string }[] = [
  { v: 1.125, label: "Major second" },
  { v: 1.2, label: "Minor third" },
  { v: 1.25, label: "Major third" },
  { v: 1.333, label: "Perfect fourth" },
];
const STEPS: { id: string; label: string; n: number; leading: number }[] = [
  { id: "h1", label: "H1", n: 5, leading: 1.1 },
  { id: "h2", label: "H2", n: 4, leading: 1.15 },
  { id: "h3", label: "H3", n: 3, leading: 1.2 },
  { id: "h4", label: "H4", n: 2, leading: 1.25 },
  { id: "h5", label: "H5", n: 1, leading: 1.3 },
  { id: "h6", label: "H6", n: 0, leading: 1.35 },
  { id: "body", label: "Body", n: 0, leading: 1.6 },
  { id: "small", label: "Small", n: -1, leading: 1.5 },
];
const VW_MIN = 360;
const VW_MAX = 1280;
const round = (n: number, d = 4) => +n.toFixed(d);
const rem = (px: number) => `${round(px / 16)}rem`;

/** Fluid size: min at 360px wide, max at 1280px wide. */
function fluid(minPx: number, maxPx: number) {
  if (Math.abs(maxPx - minPx) < 0.05) return rem(maxPx);
  const slope = (maxPx - minPx) / (VW_MAX - VW_MIN);
  const intercept = minPx - slope * VW_MIN;
  return `clamp(${rem(minPx)}, ${rem(intercept)} + ${round(slope * 100, 3)}vw, ${rem(maxPx)})`;
}

function typeScale(base: number, ratio: number): TypeStep[] {
  const minBase = Math.max(14, base - 1);
  const minRatio = 1 + (ratio - 1) * 0.75;
  return STEPS.map((s) => {
    const max = Math.max(12, base * ratio ** s.n);
    const min = Math.max(12, Math.min(max, minBase * minRatio ** s.n));
    return { id: s.id, label: s.label, min: round(min, 2), max: round(max, 2), css: fluid(min, max), leading: s.leading };
  });
}

// ───────────────────────────── exports ─────────────────────────────

type Tokens = {
  light: Palette;
  dark: Palette;
  mode: Mode;
  both: boolean;
  base: string;
  harmony: Harmony;
  pairing: Pairing;
  scale: TypeStep[];
};

const roleVars = (p: Palette, indent = "  ") => ROLES.map((r) => `${indent}--color-${r.token}: ${p.colors[r.id]};`).join("\n");
const scaleVars = (p: Palette, indent = "  ") => p.scale.map((s) => `${indent}--color-primary-${s.step}: ${s.hex};`).join("\n");
const harmonyLabel = (h: Harmony) => HARMONIES.find((x) => x.id === h)?.label.toLowerCase() ?? h;

function fontVars(t: Tokens, indent = "  ") {
  return [
    `${indent}--font-heading: ${stack(t.pairing.heading)};`,
    `${indent}--font-body: ${stack(t.pairing.body)};`,
    `${indent}--font-mono: ${stack(t.pairing.mono)};`,
  ].join("\n");
}

function cssExport(t: Tokens) {
  const root = t.both ? t.light : t.mode === "dark" ? t.dark : t.light;
  const rootMode = t.both ? "light" : t.mode;
  const text = t.scale.map((s) => `  --text-${s.id}: ${s.css};`).join("\n");
  const dark = t.both
    ? `\n\n[data-theme="dark"] {\n  color-scheme: dark;\n${roleVars(t.dark)}\n}`
    : "";
  const note = t.both && t.mode === "dark" ? `\n   Dark is your default: put data-theme="dark" on <html>.` : "";
  return `/* Colour & font tokens. Base ${t.base}, ${harmonyLabel(t.harmony)} harmony.
   Contrast checked: text 7:1+, muted 4.5:1+, button text 4.5:1+.${note} */
@import url("${fontsUrl(t.pairing)}");

:root {
  color-scheme: ${rootMode};
${roleVars(root)}

  /* primary tint scale */
${scaleVars(root)}

  /* typography: ${t.pairing.heading.family} + ${t.pairing.body.family} */
${fontVars(t)}
${text}
  --leading-heading: 1.15;
  --leading-body: 1.6;
}${dark}

/* base styles */
body {
  background: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-body);
  font-size: var(--text-body);
  line-height: var(--leading-body);
}
h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
  font-weight: ${t.pairing.headingWeight};
  line-height: var(--leading-heading);
}
${STEPS.slice(0, 6).map((s) => `${s.id} { font-size: var(--text-${s.id}); }`).join("\n")}
small { font-size: var(--text-small); }
code, kbd, pre { font-family: var(--font-mono); }
`;
}

function tailwindV3(t: Tokens) {
  const colors = ROLES.filter((r) => r.id !== "primary" && r.id !== "primaryContrast")
    .map((r) => `        ${r.token.includes("-") ? `"${r.token}"` : r.token}: "var(--color-${r.token})",`)
    .join("\n");
  const scale = t.light.scale.map((s) => `          ${s.step}: "${s.hex}",`).join("\n");
  const fam = (face: Face | undefined) =>
    `[${[face ? `'"${face.family}"'` : "", ...FALLBACK[face?.kind ?? "mono"].split(", ").map((x) => `"${x}"`)].filter(Boolean).join(", ")}]`;
  const sizes = t.scale.map((s) => `        ${s.id}: ["${s.css}", { lineHeight: "${s.leading}" }],`).join("\n");
  return `// tailwind.config.js (Tailwind v3.4+)
// Colours read the CSS variables from the CSS tab, so light and dark both work.
// Utilities: bg-bg, bg-surface, text-text, text-muted, border-border,
// bg-primary text-primary-contrast, bg-primary-600, font-heading, text-h1 ...
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
${colors}
        primary: {
          DEFAULT: "var(--color-primary)",
          contrast: "var(--color-primary-contrast)",
${scale}
        },
      },
      fontFamily: {
        heading: ${fam(t.pairing.heading)},
        body: ${fam(t.pairing.body)},
        mono: ${fam(t.pairing.mono)},
      },
      fontSize: {
${sizes}
      },
    },
  },
};
`;
}

function tailwindV4(t: Tokens) {
  const root = t.both ? t.light : t.mode === "dark" ? t.dark : t.light;
  const sizes = t.scale.map((s) => `  --text-${s.id}: ${s.css};\n  --text-${s.id}--line-height: ${s.leading};`).join("\n");
  const dark = t.both ? `\n\n[data-theme="dark"] {\n${roleVars(t.dark)}\n}` : "";
  return `/* app.css (Tailwind v4). Utilities: bg-bg, text-text, text-muted, bg-primary,
   text-primary-contrast, bg-primary-600, font-heading, text-h1 ... */
@import url("${fontsUrl(t.pairing)}");
@import "tailwindcss";

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

@theme {
${roleVars(root)}

${scaleVars(root)}

${fontVars(t)}

${sizes}
}${dark}
`;
}

function jsonExport(t: Tokens) {
  const col = (p: Palette) => Object.fromEntries(ROLES.map((r) => [r.token, { $type: "color", $value: p.colors[r.id] }]));
  const themes: Record<string, unknown> = t.both ? { light: col(t.light), dark: col(t.dark) } : { [t.mode]: col(t.mode === "dark" ? t.dark : t.light) };
  const fam = (face: Face | undefined) => ({ $type: "fontFamily", $value: [...(face ? [face.family] : []), ...FALLBACK[face?.kind ?? "mono"].split(", ")] });
  const data = {
    color: {
      ...themes,
      primary: Object.fromEntries(t.light.scale.map((s) => [String(s.step), { $type: "color", $value: s.hex }])),
    },
    font: { heading: fam(t.pairing.heading), body: fam(t.pairing.body), mono: fam(t.pairing.mono) },
    fontWeight: { heading: { $type: "fontWeight", $value: t.pairing.headingWeight } },
    fontSize: Object.fromEntries(
      t.scale.map((s) => [s.id, { $value: s.css, $description: `${s.min}px at ${VW_MIN}px wide, ${s.max}px at ${VW_MAX}px wide; line-height ${s.leading}` }]),
    ),
    $extensions: {
      "colour-studio": { base: t.base, harmony: t.harmony, defaultMode: t.mode, pairing: t.pairing.vibe, googleFonts: fontsUrl(t.pairing) },
    },
  };
  return JSON.stringify(data, null, 2) + "\n";
}

function promptExport(t: Tokens) {
  const p = t.mode === "dark" ? t.dark : t.light;
  const ratios = PAIRS.map((pr) => `${pr.label}: ${contrast(p.colors[pr.fg], p.colors[pr.bg]).toFixed(2)}:1`);
  return `Apply this colour palette and typography to my project. Treat the tokens below as the single source of truth for colour and type.

## Tokens
\`\`\`css
${cssExport(t).trim()}
\`\`\`

## Fonts
${bullets([
  `Headings: ${t.pairing.heading.family} (weight ${t.pairing.headingWeight}). Body: ${t.pairing.body.family}.${t.pairing.mono ? ` Code: ${t.pairing.mono.family}.` : ""} Mood: ${t.pairing.vibe.toLowerCase()}.`,
  `Load them from Google Fonts with display=swap (${fontsUrl(t.pairing)}), or use the project's existing font setup (next/font, @fontsource) if it has one.`,
])}

## Checked contrast (${t.mode} theme)
${bullets(ratios)}

## Rules
${bullets([
  "First find where colours and fonts live today (Tailwind config, CSS variables, a theme file, CSS-in-JS) and map them onto these tokens. Do not add a second, competing theme system.",
  "Use the tokens everywhere. No raw hex, rgb or named colours in components; replace each hard-coded colour with the matching role (text, muted, border, surface, primary and so on).",
  "Keep WCAG AA contrast: 4.5:1 for body text, 3:1 for large text and UI parts like borders of inputs and focus rings. The pairs above already pass; check any new pairing you introduce.",
  "Update hover, active, focus-visible and disabled states so they come from the tokens too (for example the primary 600 or 700 step for hover in light mode, a 2px focus ring in the primary colour with an offset). Every interactive element needs a visible focus state.",
  t.both
    ? 'Wire dark mode to the [data-theme="dark"] block. If the project already toggles a .dark class or uses prefers-color-scheme, apply the same values there instead.'
    : `This is a ${t.mode} theme only. Leave any existing dark mode alone unless it clashes, and tell me if it does.`,
  "Typography: headings use --font-heading, body text --font-body, code --font-mono. Apply the type scale to h1 to h6, body and small, and keep body line-height around 1.6.",
  "Do not change layout, copy or behaviour. Keep the diff focused on colour and type.",
])}

When you finish, list the files you changed and any colour you could not map to a token, with a suggestion for each.`;
}

// ───────────────────────────── helpers ─────────────────────────────

function copyText(t: string) {
  return navigator.clipboard?.writeText(t).catch(() => undefined);
}
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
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
const readable = (hex: string) => (contrast(hex, "#ffffff") >= contrast(hex, "#111111") ? "#ffffff" : "#111111");
const cssVars = (vars: Record<string, string>) => vars as CSSProperties;

// ───────────────────────────── palette view ─────────────────────────────

function Swatches({ p }: { p: Palette }) {
  const [flash, setFlash] = useFlash();
  return (
    <div className="cs-swatches">
      {ROLES.map((r) => {
        const hex = p.colors[r.id];
        return (
          <button
            key={r.id}
            type="button"
            className="cs-swatch"
            onClick={() => (copyText(hex), setFlash(r.id))}
            aria-label={`Copy ${r.label} ${hex}`}
            title={`${r.use}. Click to copy.`}
          >
            <span className="cs-chip" style={{ background: hex, color: readable(hex) }}>
              {flash === r.id ? <Check size={16} /> : "Aa"}
            </span>
            <span className="cs-swatch-meta">
              <b>{r.label}</b>
              <span className="mn-mono">{flash === r.id ? "Copied" : hex}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Scale({ p, base }: { p: Palette; base: string }) {
  const [flash, setFlash] = useFlash();
  const bl = hexToLch(base).l;
  const nearest = SCALE_L.reduce((best, l, i) => (Math.abs(l - bl) < Math.abs(SCALE_L[best] - bl) ? i : best), 0);
  return (
    <div className="cs-block">
      <div className="cs-head">
        <h3>Primary scale</h3>
        <span className="mn-mono">50 to 950</span>
      </div>
      <div className="cs-scale">
        {p.scale.map((s, i) => (
          <button
            key={s.step}
            type="button"
            style={{ background: s.hex, color: readable(s.hex) }}
            onClick={() => (copyText(s.hex), setFlash(String(s.step)))}
            aria-label={`Copy primary ${s.step} ${s.hex}`}
            title={`${s.step} ${s.hex}${i === nearest ? " (closest to your base)" : ""}`}
          >
            <b>{s.step}</b>
            <span>{flash === String(s.step) ? "Copied" : s.hex.slice(1)}</span>
            {i === nearest && <i aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function ContrastTable({ p }: { p: Palette }) {
  return (
    <div className="cs-block">
      <div className="cs-head">
        <h3>Contrast check</h3>
        <span className="mn-mono">WCAG 2.2</span>
      </div>
      <table className="cs-table">
        <thead>
          <tr>
            <th scope="col">Pair</th>
            <th scope="col">Ratio</th>
            <th scope="col">AA</th>
            <th scope="col">AAA</th>
          </tr>
        </thead>
        <tbody>
          {PAIRS.map((pr) => {
            const fg = p.colors[pr.fg];
            const bg = p.colors[pr.bg];
            const r = contrast(fg, bg);
            const aa = pr.kind === "ui" ? r >= 3 : r >= 4.5;
            const aaa = r >= 7;
            return (
              <tr key={pr.label}>
                <th scope="row">
                  <span className="cs-aa" style={{ color: fg, background: bg }} aria-hidden="true">
                    Aa
                  </span>
                  <span>
                    {pr.label}
                    {pr.kind === "ui" && <small className="mn-mono"> UI 3:1</small>}
                  </span>
                </th>
                <td className="mn-mono">{r.toFixed(2)}</td>
                <td>
                  <span className={`cs-badge ${aa ? "ok" : "no"}`}>{aa ? "Pass" : "Fail"}</span>
                </td>
                <td>
                  {pr.kind === "ui" ? (
                    <span className="cs-badge na">n/a</span>
                  ) : (
                    <span className={`cs-badge ${aaa ? "ok" : "no"}`}>{aaa ? "Pass" : "Fail"}</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {p.fixes.length > 0 ? (
        <ul className="cs-fixes">
          {p.fixes.map((x) => (
            <li key={x}>
              <Wand2 size={13} aria-hidden="true" /> {x}
            </li>
          ))}
        </ul>
      ) : (
        <p className="cs-fixes-none">No fixes needed: every pair passed on the first try.</p>
      )}
    </div>
  );
}

function Preview({ p, pairing }: { p: Palette; pairing: Pairing }) {
  const c = p.colors;
  const vars = cssVars({
    "--c-bg": c.bg,
    "--c-surface": c.surface,
    "--c-text": c.text,
    "--c-muted": c.muted,
    "--c-border": c.border,
    "--c-primary": c.primary,
    "--c-on-primary": c.primaryContrast,
    "--c-accent": c.accent,
    "--c-success": c.success,
    "--c-warning": c.warning,
    "--c-danger": c.danger,
    "--c-heading": stack(pairing.heading),
    "--c-body": stack(pairing.body),
    "--c-weight": String(pairing.headingWeight),
  });
  return (
    <div className="cs-block">
      <div className="cs-head">
        <h3>In context</h3>
        <span className="mn-mono">
          {pairing.heading.family} + {pairing.body.family}
        </span>
      </div>
      <div className="cs-pv" style={vars}>
        <div className="cs-pv-card">
          <p className="cs-pv-eyebrow">Weekly report</p>
          <h4>Your projects are on track</h4>
          <p className="cs-pv-body">
            Three launches shipped this week and the team closed 42 tickets. Review the summary below, then share it with your
            clients.
          </p>
          <p className="cs-pv-muted">Updated 5 minutes ago by Sam</p>
          <label className="cs-pv-field">
            <span>Email</span>
            <input type="email" placeholder="you@example.com" />
          </label>
          <div className="cs-pv-badges">
            <span className="s">Paid</span>
            <span className="w">Due soon</span>
            <span className="d">Overdue</span>
          </div>
          <div className="cs-pv-btns">
            <button type="button" className="pri">
              Share report
            </button>
            <button type="button" className="sec">
              Preview
            </button>
            <a href="#colours" onClick={(e) => e.preventDefault()}>
              View details
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const normHex = (v: string) => rgbToHex(parseHex(v) ?? [0, 0, 0]);

function PaletteView({
  s,
  set,
  palette,
  pairing,
}: {
  s: State;
  set: <K extends keyof State>(k: K, v: State[K]) => void;
  palette: Palette;
  pairing: Pairing;
}) {
  const [hexText, setHexText] = useState(s.base);
  useEffect(() => setHexText(s.base), [s.base]);
  return (
    <>
      <div className="cs-controls">
        <div className="cs-base">
          <label className="cs-picker" title="Pick a brand colour" style={{ background: s.base }}>
            <input type="color" value={s.base} onChange={(e) => set("base", e.target.value)} aria-label="Brand colour" />
          </label>
          <input
            className="cs-hex mn-mono"
            value={hexText}
            spellCheck={false}
            maxLength={7}
            aria-label="Brand colour hex"
            aria-invalid={!HEX_RE.test(hexText)}
            onChange={(e) => {
              setHexText(e.target.value);
              if (HEX_RE.test(e.target.value)) set("base", normHex(e.target.value));
            }}
            onBlur={() => setHexText(s.base)}
          />
        </div>
        <div className="bd-chips" role="radiogroup" aria-label="Harmony">
          {HARMONIES.map((h) => (
            <button
              key={h.id}
              type="button"
              role="radio"
              aria-checked={s.harmony === h.id}
              aria-pressed={s.harmony === h.id}
              className="pl-chip mn-mono"
              title={h.hint}
              onClick={() => set("harmony", h.id)}
            >
              {h.label}
            </button>
          ))}
        </div>
        <div className="cs-row">
          <div className="bd-chips" role="radiogroup" aria-label="UI mode">
            {(["light", "dark"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={s.mode === m}
                aria-pressed={s.mode === m}
                className="pl-chip mn-mono"
                onClick={() => set("mode", m)}
              >
                {m === "light" ? <Sun size={13} /> : <Moon size={13} />} {m}
              </button>
            ))}
          </div>
          <button type="button" className="mn-btn sv-shuffle cs-btn" onClick={() => set("seed", Math.floor(Math.random() * 99999) + 1)}>
            <Shuffle size={15} /> Shuffle
          </button>
          {s.seed !== 0 && (
            <button type="button" className="mn-btn sv-shuffle cs-btn" onClick={() => set("seed", 0)} title="Back to the unshuffled palette">
              <RotateCcw size={15} /> Original
            </button>
          )}
          {s.seed !== 0 && <span className="cs-seed mn-mono">Variation {s.seed}</span>}
        </div>
      </div>

      <div className="cs-grid">
        <div className="cs-col">
          <div className="cs-block">
            <div className="cs-head">
              <h3>Roles</h3>
              <span className="mn-mono">Click to copy</span>
            </div>
            <Swatches p={palette} />
          </div>
          <Scale p={palette} base={s.base} />
        </div>
        <div className="cs-col">
          <Preview p={palette} pairing={pairing} />
          <ContrastTable p={palette} />
        </div>
      </div>
    </>
  );
}

// ───────────────────────────── fonts view ─────────────────────────────

function FontCard({ p, selected, onPick }: { p: Pairing; selected: boolean; onPick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      loadPairing(p);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          loadPairing(p);
          io.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [p]);
  return (
    <button ref={ref} type="button" className="cs-font" aria-pressed={selected} onClick={onPick}>
      <span className="cs-font-vibe mn-mono">{p.vibe}</span>
      <span className="cs-font-h" style={{ fontFamily: stack(p.heading), fontWeight: p.headingWeight }}>
        Ship ideas people love
      </span>
      <span className="cs-font-b" style={{ fontFamily: stack(p.body) }}>
        Good type does its job quietly. It sets the tone, keeps long reads comfortable and gives headings a clear voice.
      </span>
      {p.mono && (
        <span className="cs-font-m" style={{ fontFamily: stack(p.mono) }}>
          const ratio = 4.5; // {p.mono.family}
        </span>
      )}
      <span className="cs-font-names mn-mono">
        {p.heading.family} + {p.body.family}
        {p.mono ? ` + ${p.mono.family}` : ""}
      </span>
    </button>
  );
}

function FontsView({ s, set, pairing, scale }: { s: State; set: <K extends keyof State>(k: K, v: State[K]) => void; pairing: Pairing; scale: TypeStep[] }) {
  const [flash, setFlash] = useFlash();
  return (
    <>
      <div className="cs-fonts">
        {PAIRINGS.map((p) => (
          <FontCard key={p.id} p={p} selected={p.id === pairing.id} onPick={() => set("font", p.id)} />
        ))}
      </div>

      <div className="cs-block cs-type">
        <div className="cs-head">
          <h3>Type scale</h3>
          <span className="mn-mono">
            Fluid from {VW_MIN}px to {VW_MAX}px wide
          </span>
        </div>
        <div className="cs-type-ctl">
          <label className="sv-slider">
            <span className="mn-mono">
              Base size <b>{s.size}px</b>
            </span>
            <input type="range" min={14} max={20} step={1} value={s.size} onChange={(e) => set("size", Number(e.target.value))} />
          </label>
          <div className="bd-chips" role="radiogroup" aria-label="Scale ratio">
            {RATIOS.map((r) => (
              <button
                key={r.v}
                type="button"
                role="radio"
                aria-checked={s.ratio === r.v}
                aria-pressed={s.ratio === r.v}
                className="pl-chip mn-mono"
                onClick={() => set("ratio", r.v)}
              >
                {r.v} <span>{r.label}</span>
              </button>
            ))}
          </div>
        </div>
        <ol className="cs-steps">
          {scale.map((t) => {
            const heading = t.id.startsWith("h");
            return (
              <li key={t.id}>
                <span className="cs-step-k mn-mono">{t.label}</span>
                <span
                  className="cs-step-s"
                  style={{
                    fontSize: t.css,
                    lineHeight: t.leading,
                    fontFamily: stack(heading ? pairing.heading : pairing.body),
                    fontWeight: heading ? pairing.headingWeight : 400,
                  }}
                >
                  {heading ? "Clear headings" : t.id === "body" ? "Body text reads best at 45 to 75 characters per line." : "Small print and captions"}
                </span>
                <button type="button" className="cs-step-c mn-mono" onClick={() => (copyText(t.css), setFlash(t.id))} title="Copy clamp() value">
                  {flash === t.id ? <Check size={12} /> : <Copy size={12} />} {t.min}px to {t.max}px
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

// ───────────────────────────── export view ─────────────────────────────

type Fmt = "css" | "tailwind" | "json" | "prompt";
const FMTS: { id: Fmt; label: string }[] = [
  { id: "css", label: "CSS" },
  { id: "tailwind", label: "Tailwind" },
  { id: "json", label: "JSON" },
  { id: "prompt", label: "Prompt" },
];

function ExportView({ tokens, setBoth }: { tokens: Tokens; setBoth: (v: boolean) => void }) {
  const [fmt, setFmt] = useState<Fmt>("css");
  const [tw, setTw] = useState<"v3" | "v4">("v4");
  const [flash, setFlash] = useFlash();
  const out = useMemo(() => {
    if (fmt === "css") return { text: cssExport(tokens), file: "tokens.css", type: "text/css" };
    if (fmt === "tailwind")
      return tw === "v3"
        ? { text: tailwindV3(tokens), file: "tailwind.config.js", type: "text/javascript" }
        : { text: tailwindV4(tokens), file: "app.css", type: "text/css" };
    if (fmt === "json") return { text: jsonExport(tokens), file: "tokens.json", type: "application/json" };
    return { text: promptExport(tokens), file: "apply-palette-prompt.md", type: "text/markdown" };
  }, [fmt, tw, tokens]);

  return (
    <div className="cs-export">
      <div className="cs-export-top">
        <div className="sv-modes cs-tabs" role="tablist" aria-label="Export format">
          {FMTS.map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={fmt === x.id} onClick={() => setFmt(x.id)}>
              {x.label}
            </button>
          ))}
        </div>
        <div className="bd-chips">
          {fmt === "tailwind" &&
            (["v3", "v4"] as const).map((v) => (
              <button key={v} type="button" className="pl-chip mn-mono" aria-pressed={tw === v} onClick={() => setTw(v)}>
                {v === "v3" ? "v3 config" : "v4 @theme"}
              </button>
            ))}
          <button type="button" className="pl-chip mn-mono" aria-pressed={tokens.both} onClick={() => setBoth(!tokens.both)} title="Include light and dark themes">
            {tokens.both ? "Light + dark" : `${tokens.mode} only`}
          </button>
        </div>
      </div>
      <div className="sv-acts big cs-acts">
        <button type="button" onClick={() => (copyText(out.text), setFlash(out.file))}>
          {flash === out.file ? <Check size={15} /> : <Copy size={15} />} {flash === out.file ? "Copied" : "Copy"}
        </button>
        <button type="button" onClick={() => download(out.file, out.text, out.type)}>
          <Download size={15} /> {out.file}
        </button>
        <span className="mn-mono">
          {out.text.split("\n").length} lines, {(out.text.length / 1024).toFixed(1)} KB
        </span>
      </div>
      <pre className="sv-code cs-code" tabIndex={0} aria-label={`${out.file} contents`}>
        {out.text}
      </pre>
      {fmt === "prompt" && <p className="cs-hint">Paste into Claude or Claude Code inside your project. It embeds the tokens, the checked contrast ratios and the rules to follow.</p>}
    </div>
  );
}

// ───────────────────────────── studio ─────────────────────────────

interface State {
  base: string;
  harmony: string;
  mode: string;
  seed: number;
  font: string;
  size: number;
  ratio: number;
  both: boolean;
}
const DEFAULTS: State = { base: "#e5480f", harmony: "complementary", mode: "light", seed: 0, font: "space-inter", size: 16, ratio: 1.25, both: true };

type View = "palette" | "fonts" | "export";

export function ColourStudio() {
  const [s, setS] = useSharedState("colours", DEFAULTS);
  const [view, setView] = useState<View>("palette");
  const set = <K extends keyof State>(k: K, v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  // URL state is untrusted: narrow everything to known values.
  const base = HEX_RE.test(s.base) ? normHex(s.base) : DEFAULTS.base;
  const harmony: Harmony = HARMONIES.find((h) => h.id === s.harmony)?.id ?? "complementary";
  const mode: Mode = s.mode === "dark" ? "dark" : "light";
  const seed = Number.isFinite(s.seed) ? Math.abs(Math.floor(s.seed)) : 0;
  const pairing = PAIRINGS.find((p) => p.id === s.font) ?? PAIRINGS[1];
  const size = clamp(Math.round(s.size), 14, 20);
  const ratio = RATIOS.find((r) => r.v === s.ratio)?.v ?? 1.25;
  const safe: State = { ...s, base, harmony, mode, seed, size, ratio, font: pairing.id };

  const light = useMemo(() => makePalette(base, harmony, "light", seed), [base, harmony, seed]);
  const dark = useMemo(() => makePalette(base, harmony, "dark", seed), [base, harmony, seed]);
  const palette = mode === "dark" ? dark : light;
  const scale = useMemo(() => typeScale(size, ratio), [size, ratio]);
  const tokens = useMemo<Tokens>(
    () => ({ light, dark, mode, both: s.both, base, harmony, pairing, scale }),
    [light, dark, mode, s.both, base, harmony, pairing, scale],
  );

  useEffect(() => loadPairing(pairing), [pairing]);

  return (
    <div className="sv cs">
      <div className="sv-top">
        <div className="sv-modes" role="tablist" aria-label="Colour and font studio">
          {(
            [
              ["palette", "Palette"],
              ["fonts", "Fonts"],
              ["export", "Export"],
            ] as [View, string][]
          ).map(([v, l]) => (
            <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}>
              {l}
            </button>
          ))}
        </div>
        <div className="cs-sum" aria-label="Current selection">
          <span className="cs-dots" aria-hidden="true">
            {(["bg", "text", "primary", "accent"] as Role[]).map((r) => (
              <i key={r} style={{ background: palette.colors[r] }} />
            ))}
          </span>
          <span className="mn-mono">
            {pairing.heading.family}
            {pairing.body.family !== pairing.heading.family ? ` + ${pairing.body.family}` : ""}
          </span>
        </div>
      </div>

      {view === "palette" && <PaletteView s={safe} set={set} palette={palette} pairing={pairing} />}
      {view === "fonts" && <FontsView s={safe} set={set} pairing={pairing} scale={scale} />}
      {view === "export" && <ExportView tokens={tokens} setBoth={(v) => set("both", v)} />}

      <p className="pl-credit">
        Colours are built in OKLCH with this page's own maths, then checked against WCAG 2.2 contrast. Fonts are free Google Fonts and load only
        when you see them.
      </p>
    </div>
  );
}
