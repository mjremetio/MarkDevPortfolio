import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Shuffle, Sparkles, Wand2 } from "lucide-react";
import { bullets, Field, Multi, OutputPanel, Pick, pick, Step, useSharedState, type Opt } from "./builders";
import "./svg.css";

/**
 * SVG studio: an original template gallery (copy / download / prompt), a small
 * parametric creator (waves, blobs, patterns) and a prompt builder for asking
 * an AI to write an SVG. Every design here is hand-made for this site and CC0.
 */

// ───────────────────────────── shared bits ─────────────────────────────

type Join = "round" | "sharp";
type Style = "outline" | "solid" | "duotone";
type Opts = { ink: string; accent: string; bg: string; w: number; join: Join; style: Style };
type Pal = { id: string; label: string; ink: string; accent: string; bg: string };

const PALETTES: Pal[] = [
  { id: "ember", label: "Ember", ink: "#111110", accent: "#e5480f", bg: "#f1efe9" },
  { id: "ocean", label: "Ocean", ink: "#0f172a", accent: "#0ea5e9", bg: "#e0f2fe" },
  { id: "forest", label: "Forest", ink: "#14281d", accent: "#2f9e44", bg: "#ebf5ec" },
  { id: "grape", label: "Grape", ink: "#1e1033", accent: "#8b5cf6", bg: "#f3efff" },
  { id: "sun", label: "Sun", ink: "#2b2000", accent: "#f59f00", bg: "#fff6db" },
  { id: "mono", label: "Mono", ink: "#111111", accent: "#555555", bg: "#ffffff" },
];

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Deterministic random numbers so a seed always gives the same shape. */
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

/** Smooth curve through points (Catmull-Rom → cubic Bézier). */
function smooth(pts: [number, number][], closed: boolean) {
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

function blobPath(seed: number, points: number, wobble: number, size = 200) {
  const rand = rng(seed);
  const c = size / 2;
  const pts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2 + (rand() - 0.5) * (0.6 / points);
    const r = size * 0.38 * (1 - wobble * 0.45 * rand());
    pts.push([c + Math.cos(a) * r, c + Math.sin(a) * r]);
  }
  return smooth(pts, true);
}

function starPoints(cx: number, cy: number, spikes: number, outer: number, inner: number) {
  const out: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    out.push(`${r1(cx + Math.cos(a) * r)},${r1(cy + Math.sin(a) * r)}`);
  }
  return out.join(" ");
}

const svgDoc = (vb: string, title: string, body: string, extra = "") => {
  const [, , w, h] = vb.split(" ").map(Number);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}"${extra}>\n  <title>${title}</title>\n  ${body}\n</svg>`;
};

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

// ───────────────────────────── templates ─────────────────────────────

type Cat = "Icons" | "Logo marks" | "Patterns" | "Dividers" | "Shapes" | "Animated" | "Illustrations";
const CATS: Cat[] = ["Icons", "Logo marks", "Patterns", "Dividers", "Shapes", "Animated", "Illustrations"];

type Tpl = { id: string; name: string; cat: Cat; vb: string; brief: string; body: (o: Opts) => string };

/** Outline icon wrapper; inner shapes carry no paint so style can be swapped. */
const ic =
  (inner: string) =>
  (o: Opts): string => {
    const cap = o.join === "round" ? "round" : "square";
    const joinA = o.join === "round" ? "round" : "miter";
    const g = (fill: string) =>
      `<g fill="${fill}" stroke="${o.ink}" stroke-width="${o.w}" stroke-linecap="${cap}" stroke-linejoin="${joinA}">${inner}</g>`;
    if (o.style === "solid") return g(o.ink);
    if (o.style === "duotone") return `<g fill="${o.accent}" fill-opacity="0.3" stroke="none">${inner}</g>${g("none")}`;
    return g("none");
  };

const ICONS: [string, string, string, string][] = [
  ["home", "Home", "a house: pitched roof and a door", `<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>`],
  ["search", "Search", "a magnifying glass", `<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/>`],
  ["bell", "Bell", "a notification bell", `<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>`],
  ["heart", "Heart", "a heart for likes or favourites", `<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>`],
  ["chat", "Chat", "a speech bubble", `<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>`],
  ["sparkle", "AI sparkle", "a four-point sparkle with a small plus, for AI features", `<path d="m11 3 1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M19 3v4M17 5h4"/>`],
  ["rocket", "Rocket", "a rocket launching diagonally", `<path d="m13 17-6-6c2-5 6-8 13-8 0 7-3 11-7 14z"/><circle cx="15" cy="9" r="1.5"/><path d="m7 14-3 3M10 17l-3 3"/>`],
  ["code", "Code", "code brackets with a slash", `<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>`],
  ["upload", "Upload", "a cloud with an up arrow", `<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-1 9"/><path d="M12 12v8M9 15l3-3 3 3"/>`],
  ["lock", "Lock", "a padlock", `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`],
  ["calendar", "Calendar", "a calendar page", `<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>`],
  ["sun", "Sun", "a sun with eight rays", `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`],
  ["user", "User", "a person: head and shoulders", `<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>`],
  ["mail", "Mail", "an envelope", `<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>`],
  ["check", "Check circle", "a tick inside a circle", `<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>`],
  ["trash", "Trash", "a bin with a lid", `<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>`],
  ["edit", "Edit", "a pencil", `<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>`],
  ["download", "Download", "an arrow down onto a tray", `<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>`],
  ["link", "Link", "two chain links", `<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>`],
  ["star", "Star", "a five-point star", `<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.4l-5.6 2.9 1.1-6.2L3 9.7l6.2-.9z"/>`],
  ["bookmark", "Bookmark", "a bookmark ribbon", `<path d="M6 3h12v18l-6-4-6 4z"/>`],
  ["play", "Play", "a play triangle", `<path d="M7 4v16l13-8z"/>`],
  ["pause", "Pause", "two pause bars", `<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>`],
  ["camera", "Camera", "a camera body with a lens", `<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>`],
  ["pin", "Map pin", "a location pin", `<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>`],
  ["cart", "Cart", "a shopping cart", `<path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>`],
  ["folder", "Folder", "a folder", `<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>`],
  ["file", "File", "a document with a folded corner", `<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>`],
  ["globe", "Globe", "a globe with meridians", `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>`],
  ["bolt", "Bolt", "a lightning bolt", `<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>`],
  ["filter", "Filter", "a funnel", `<path d="M3 5h18l-7 8v6l-4 2v-8z"/>`],
  ["plus", "Plus circle", "a plus inside a circle", `<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>`],
  ["eye", "Eye", "an eye", `<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>`],
  ["clock", "Clock", "a clock face", `<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`],
  ["terminal", "Terminal", "a terminal window with a prompt", `<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>`],
  ["image", "Image", "a picture frame with a mountain and sun", `<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-9 9"/>`],
  ["phone", "Mobile", "a smartphone", `<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>`],
];

const zigzag = (() => {
  let d = "M0 40";
  for (let x = 0; x < 1440; x += 60) d += `L${x + 30} 0L${x + 60} 40`;
  return `${d}V120H0z`;
})();

const TEMPLATES: Tpl[] = [
  ...ICONS.map(([id, name, what, inner]) => ({
    id: `icon-${id}`,
    name,
    cat: "Icons" as Cat,
    vb: "0 0 24 24",
    brief: `a 24×24 UI icon of ${what}`,
    body: ic(inner),
  })),
  // logo marks
  {
    id: "mark-hex",
    name: "Hex core",
    cat: "Logo marks",
    vb: "0 0 64 64",
    brief: "an abstract logo mark: a solid hexagon with a smaller hexagon cut out of its centre",
    body: (o) => `<path d="M32 4 56 18v28L32 60 8 46V18z" fill="${o.accent}"/><path d="m32 20 10.4 6v12L32 44l-10.4-6V26z" fill="${o.bg}"/>`,
  },
  {
    id: "mark-orbit",
    name: "Orbit",
    cat: "Logo marks",
    vb: "0 0 64 64",
    brief: "an abstract logo mark: a solid planet with a tilted orbit ring and a small moon on the ring",
    body: (o) =>
      `<circle cx="32" cy="32" r="11" fill="${o.accent}"/><ellipse cx="32" cy="32" rx="26" ry="10" fill="none" stroke="${o.ink}" stroke-width="3" transform="rotate(-28 32 32)"/><circle cx="54" cy="21" r="4" fill="${o.ink}"/>`,
  },
  {
    id: "mark-bars",
    name: "Rising bars",
    cat: "Logo marks",
    vb: "0 0 64 64",
    brief: "a growth logo mark: three rounded vertical bars rising left to right, the tallest in the accent colour",
    body: (o) =>
      `<rect x="8" y="34" width="12" height="22" rx="4" fill="${o.ink}"/><rect x="26" y="22" width="12" height="34" rx="4" fill="${o.ink}"/><rect x="44" y="8" width="12" height="48" rx="4" fill="${o.accent}"/>`,
  },
  {
    id: "mark-leaf",
    name: "Leaf",
    cat: "Logo marks",
    vb: "0 0 64 64",
    brief: "a minimal leaf logo mark with a single vein line",
    body: (o) => `<path d="M12 52C12 27 29 12 54 12c0 25-16 40-42 40z" fill="${o.accent}"/><path d="M12 52 40 24" stroke="${o.bg}" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    id: "mark-monogram",
    name: "Monogram M",
    cat: "Logo marks",
    vb: "0 0 64 64",
    brief: "a monogram logo: the letter M drawn as a single thick stroke inside a rounded square, no fonts",
    body: (o) =>
      `<rect x="4" y="4" width="56" height="56" rx="16" fill="${o.ink}"/><path d="M19 44V20l13 15 13-15v24" fill="none" stroke="${o.bg}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="16" r="4" fill="${o.accent}"/>`,
  },
  // patterns
  {
    id: "pat-dots",
    name: "Dot grid",
    cat: "Patterns",
    vb: "0 0 240 240",
    brief: "a seamless dot-grid background pattern using an SVG <pattern> tile",
    body: (o) =>
      `<defs><pattern id="pat-dots-p" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="2" fill="${o.ink}" fill-opacity="0.35"/></pattern></defs><rect width="240" height="240" fill="${o.bg}"/><rect width="240" height="240" fill="url(#pat-dots-p)"/>`,
  },
  {
    id: "pat-grid",
    name: "Graph paper",
    cat: "Patterns",
    vb: "0 0 240 240",
    brief: "a seamless graph-paper background: fine lines every 12 px with a stronger line every 48 px",
    body: (o) =>
      `<defs><pattern id="pat-grid-s" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="${o.accent}" stroke-opacity="0.25" stroke-width="0.6"/></pattern><pattern id="pat-grid-l" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="url(#pat-grid-s)"/><path d="M48 0H0V48" fill="none" stroke="${o.accent}" stroke-opacity="0.55" stroke-width="1"/></pattern></defs><rect width="240" height="240" fill="${o.bg}"/><rect width="240" height="240" fill="url(#pat-grid-l)"/>`,
  },
  {
    id: "pat-diagonal",
    name: "Diagonal stripes",
    cat: "Patterns",
    vb: "0 0 240 240",
    brief: "a seamless diagonal-stripe background at 45 degrees",
    body: (o) =>
      `<defs><pattern id="pat-diag-p" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="14" fill="${o.accent}" fill-opacity="0.55"/></pattern></defs><rect width="240" height="240" fill="${o.bg}"/><rect width="240" height="240" fill="url(#pat-diag-p)"/>`,
  },
  {
    id: "pat-plus",
    name: "Plus field",
    cat: "Patterns",
    vb: "0 0 240 240",
    brief: "a seamless pattern of small plus signs on a 30 px grid, alternating ink and accent",
    body: (o) =>
      `<defs><pattern id="pat-plus-p" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M15 10v10M10 15h10" stroke="${o.ink}" stroke-width="2" stroke-linecap="round"/><path d="M45 40v10M40 45h10" stroke="${o.accent}" stroke-width="2" stroke-linecap="round"/></pattern></defs><rect width="240" height="240" fill="${o.bg}"/><rect width="240" height="240" fill="url(#pat-plus-p)"/>`,
  },
  // dividers
  {
    id: "div-wave",
    name: "Wave",
    cat: "Dividers",
    vb: "0 0 1440 120",
    brief: "a full-width wave section divider, 1440×120, that stretches with preserveAspectRatio=\"none\"",
    body: (o) => `<path d="M0 72C240 120 480 24 720 60s480 72 720 24V120H0z" fill="${o.accent}"/>`,
  },
  {
    id: "div-layers",
    name: "Layered waves",
    cat: "Dividers",
    vb: "0 0 1440 120",
    brief: "a full-width divider of three overlapping waves fading from light to solid",
    body: (o) =>
      `<path d="M0 40C300 90 520 0 820 40s460 50 620 10V120H0z" fill="${o.accent}" fill-opacity="0.3"/><path d="M0 70C280 30 560 110 860 70s420-30 580 0V120H0z" fill="${o.accent}" fill-opacity="0.6"/><path d="M0 96C320 70 600 120 900 96s400-20 540-6V120H0z" fill="${o.accent}"/>`,
  },
  {
    id: "div-zigzag",
    name: "Zigzag",
    cat: "Dividers",
    vb: "0 0 1440 120",
    brief: "a full-width zigzag divider with 24 sharp teeth",
    body: (o) => `<path d="${zigzag}" fill="${o.ink}"/>`,
  },
  {
    id: "div-curve",
    name: "Soft curve",
    cat: "Dividers",
    vb: "0 0 1440 120",
    brief: "a full-width divider: one gentle concave curve",
    body: (o) => `<path d="M0 0Q720 150 1440 0V120H0z" fill="${o.ink}"/>`,
  },
  // shapes
  {
    id: "shape-blob",
    name: "Blob",
    cat: "Shapes",
    vb: "0 0 200 200",
    brief: "an organic blob shape made of one smooth closed path",
    body: (o) => `<path d="${blobPath(11, 7, 0.6)}" fill="${o.accent}"/>`,
  },
  {
    id: "shape-orb",
    name: "Gradient orb",
    cat: "Shapes",
    vb: "0 0 200 200",
    brief: "a glowing gradient orb using a radial gradient with a soft highlight",
    body: (o) =>
      `<defs><radialGradient id="orb-g" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.35" stop-color="${o.accent}"/><stop offset="1" stop-color="${o.ink}"/></radialGradient></defs><circle cx="100" cy="100" r="80" fill="url(#orb-g)"/>`,
  },
  {
    id: "shape-squircle",
    name: "Squircle",
    cat: "Shapes",
    vb: "0 0 200 200",
    brief: "a squircle (superellipse) app-icon shape",
    body: (o) => `<path d="M100 12c70 0 88 18 88 88s-18 88-88 88-88-18-88-88 18-88 88-88z" fill="${o.ink}"/>`,
  },
  {
    id: "shape-burst",
    name: "Starburst",
    cat: "Shapes",
    vb: "0 0 200 200",
    brief: "a 16-point starburst badge shape, the kind used for 'New' or 'Sale' stickers",
    body: (o) => `<polygon points="${starPoints(100, 100, 16, 90, 72)}" fill="${o.accent}"/><circle cx="100" cy="100" r="54" fill="none" stroke="${o.bg}" stroke-width="3" stroke-dasharray="4 6"/>`,
  },
  {
    id: "shape-aurora",
    name: "Aurora blur",
    cat: "Shapes",
    vb: "0 0 200 200",
    brief: "a soft aurora background: two overlapping blurred circles using feGaussianBlur",
    body: (o) =>
      `<defs><filter id="aur-b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter></defs><rect width="200" height="200" fill="${o.bg}"/><g filter="url(#aur-b)"><circle cx="75" cy="85" r="50" fill="${o.accent}"/><circle cx="130" cy="120" r="45" fill="${o.ink}" fill-opacity="0.55"/></g>`,
  },
  // animated
  {
    id: "anim-spinner",
    name: "Spinner",
    cat: "Animated",
    vb: "0 0 48 48",
    brief: "a loading spinner: a faint track and a rotating arc, animated with SMIL so it works as an <img>",
    body: (o) =>
      `<circle cx="24" cy="24" r="18" fill="none" stroke="${o.ink}" stroke-opacity="0.15" stroke-width="5"/><path d="M24 6a18 18 0 0 1 18 18" fill="none" stroke="${o.accent}" stroke-width="5" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 24 24" to="360 24 24" dur="0.9s" repeatCount="indefinite"/></path>`,
  },
  {
    id: "anim-dots",
    name: "Pulsing dots",
    cat: "Animated",
    vb: "0 0 60 20",
    brief: "three dots that fade in and out in sequence (SMIL)",
    body: (o) =>
      [10, 30, 50]
        .map(
          (x, i) =>
            `<circle cx="${x}" cy="10" r="6" fill="${o.accent}"><animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" begin="${i * 0.2}s" repeatCount="indefinite"/></circle>`,
        )
        .join(""),
  },
  {
    id: "anim-typing",
    name: "Typing bubble",
    cat: "Animated",
    vb: "0 0 72 40",
    brief: "a chat typing indicator: a bubble with three bouncing dots (SMIL)",
    body: (o) =>
      `<rect x="2" y="2" width="68" height="34" rx="17" fill="${o.bg}" stroke="${o.ink}" stroke-opacity="0.15"/>` +
      [22, 36, 50]
        .map(
          (x, i) =>
            `<circle cx="${x}" cy="19" r="4.5" fill="${o.ink}"><animate attributeName="cy" values="19;13;19;19" keyTimes="0;0.25;0.5;1" dur="1.1s" begin="${i * 0.15}s" repeatCount="indefinite"/></circle>`,
        )
        .join(""),
  },
  {
    id: "anim-check",
    name: "Check draw",
    cat: "Animated",
    vb: "0 0 64 64",
    brief: "a success checkmark that draws itself inside a circle, using stroke-dashoffset (SMIL)",
    body: (o) =>
      `<circle cx="32" cy="32" r="28" fill="${o.accent}"/><path d="m20 33 8 8 16-18" fill="none" stroke="${o.bg}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="40" stroke-dashoffset="40"><animate attributeName="stroke-dashoffset" values="40;0;0" keyTimes="0;0.4;1" dur="2s" repeatCount="indefinite"/></path>`,
  },
  {
    id: "anim-pulse",
    name: "Live pulse",
    cat: "Animated",
    vb: "0 0 64 64",
    brief: "a 'live' indicator: a solid dot with a ring that expands and fades (SMIL)",
    body: (o) =>
      `<circle cx="32" cy="32" r="10" fill="none" stroke="${o.accent}" stroke-width="3"><animate attributeName="r" values="10;28" dur="1.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.4s" repeatCount="indefinite"/></circle><circle cx="32" cy="32" r="9" fill="${o.accent}"/>`,
  },
  // illustrations
  {
    id: "ill-landscape",
    name: "Landscape",
    cat: "Illustrations",
    vb: "0 0 320 200",
    brief: "a flat landscape illustration: sky, a large sun and two layers of mountains",
    body: (o) =>
      `<rect width="320" height="200" fill="${o.bg}"/><circle cx="220" cy="78" r="34" fill="${o.accent}"/><path d="m0 160 70-70 50 45 60-75 90 100 50-40v80H0z" fill="${o.ink}" fill-opacity="0.35"/><path d="m0 200 80-55 60 30 70-45 110 70z" fill="${o.ink}"/>`,
  },
  {
    id: "ill-browser",
    name: "Browser wireframe",
    cat: "Illustrations",
    vb: "0 0 320 200",
    brief: "a browser window wireframe: title bar with three dots, a hero block, a button and two cards",
    body: (o) =>
      `<rect x="10" y="10" width="300" height="180" rx="12" fill="${o.bg}" stroke="${o.ink}" stroke-width="2"/><path d="M10 38h300" stroke="${o.ink}" stroke-width="2"/><circle cx="28" cy="24" r="4" fill="${o.accent}"/><circle cx="42" cy="24" r="4" fill="${o.ink}" fill-opacity="0.3"/><circle cx="56" cy="24" r="4" fill="${o.ink}" fill-opacity="0.3"/><rect x="30" y="56" width="150" height="14" rx="4" fill="${o.ink}"/><rect x="30" y="78" width="110" height="8" rx="4" fill="${o.ink}" fill-opacity="0.35"/><rect x="30" y="96" width="60" height="18" rx="9" fill="${o.accent}"/><rect x="30" y="128" width="120" height="44" rx="8" fill="${o.ink}" fill-opacity="0.12"/><rect x="164" y="128" width="126" height="44" rx="8" fill="${o.ink}" fill-opacity="0.12"/><rect x="200" y="54" width="90" height="60" rx="8" fill="${o.accent}" fill-opacity="0.35"/>`,
  },
  {
    id: "ill-chart",
    name: "Stats card",
    cat: "Illustrations",
    vb: "0 0 320 200",
    brief: "a dashboard stats card: a big number, a bar chart and a trend line",
    body: (o) =>
      `<rect x="10" y="10" width="300" height="180" rx="16" fill="${o.bg}" stroke="${o.ink}" stroke-opacity="0.15" stroke-width="2"/><rect x="30" y="32" width="70" height="8" rx="4" fill="${o.ink}" fill-opacity="0.35"/><rect x="30" y="48" width="110" height="22" rx="5" fill="${o.ink}"/>` +
      [40, 70, 55, 95, 80, 120]
        .map((h, i) => `<rect x="${30 + i * 44}" y="${170 - h}" width="26" height="${h}" rx="5" fill="${o.ink}" fill-opacity="0.15"/>`)
        .join("") +
      `<path d="M43 130 87 100l44 15 44-40 44 15 44-45" fill="none" stroke="${o.accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  {
    id: "ill-empty",
    name: "Empty state box",
    cat: "Illustrations",
    vb: "0 0 320 200",
    brief: "an empty-state illustration: an open isometric box with a few sparkles above it",
    body: (o) =>
      `<path d="m160 70 70 30v60l-70 30-70-30v-60z" fill="${o.bg}" stroke="${o.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="m90 100 70 30 70-30M160 130v60" fill="none" stroke="${o.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="m90 100-22-24 70-30 22 24M230 100l22-24-70-30-22 24" fill="${o.accent}" fill-opacity="0.25" stroke="${o.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="m160 18 3 8 8 3-8 3-3 8-3-8-8-3 8-3zM206 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${o.accent}"/>`,
  },
  {
    id: "mark-spark",
    name: "Soft spark",
    cat: "Logo marks",
    vb: "0 0 64 64",
    brief: "a soft four-point spark logo mark with rounded tips and a small dot",
    body: (o) => `<path d="M32 6c2 14 12 24 26 26-14 2-24 12-26 26-2-14-12-24-26-26 14-2 24-12 26-26z" fill="${o.accent}"/><circle cx="50" cy="14" r="4" fill="${o.ink}"/>`,
  },
  {
    id: "mark-stack",
    name: "Layer stack",
    cat: "Logo marks",
    vb: "0 0 64 64",
    brief: "a logo mark of three stacked rhombus layers, the top one in the accent colour",
    body: (o) =>
      `<path d="m32 40 24-10 0 4-24 10-24-10v-4z" fill="${o.ink}" fill-opacity="0.4"/><path d="m32 32 24-10v4L32 36 8 26v-4z" fill="${o.ink}" fill-opacity="0.7"/><path d="M32 8 56 18 32 28 8 18z" fill="${o.accent}"/>`,
  },
  {
    id: "pat-triangles",
    name: "Triangles",
    cat: "Patterns",
    vb: "0 0 240 240",
    brief: "a seamless pattern of small alternating up and down triangles",
    body: (o) =>
      `<defs><pattern id="pat-tri-p" width="30" height="26" patternUnits="userSpaceOnUse"><path d="M15 4 24 22H6z" fill="${o.accent}" fill-opacity="0.45"/></pattern></defs><rect width="240" height="240" fill="${o.bg}"/><rect width="240" height="240" fill="url(#pat-tri-p)"/>`,
  },
  {
    id: "pat-waves",
    name: "Wavy lines",
    cat: "Patterns",
    vb: "0 0 240 240",
    brief: "a seamless pattern of thin horizontal wavy lines",
    body: (o) =>
      `<defs><pattern id="pat-wav-p" width="40" height="16" patternUnits="userSpaceOnUse"><path d="M0 8c10-8 10 8 20 0s10 8 20 0" fill="none" stroke="${o.accent}" stroke-width="1.6"/></pattern></defs><rect width="240" height="240" fill="${o.bg}"/><rect width="240" height="240" fill="url(#pat-wav-p)"/>`,
  },
  {
    id: "shape-ring",
    name: "Gradient ring",
    cat: "Shapes",
    vb: "0 0 200 200",
    brief: "a thick ring with a conic-style gradient from accent to ink",
    body: (o) =>
      `<defs><linearGradient id="ring-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.accent}"/><stop offset="1" stop-color="${o.ink}"/></linearGradient></defs><circle cx="100" cy="100" r="66" fill="none" stroke="url(#ring-g)" stroke-width="28"/>`,
  },
  {
    id: "shape-arch",
    name: "Arch",
    cat: "Shapes",
    vb: "0 0 200 200",
    brief: "a tall arch shape like a window, with a smaller circle in the top",
    body: (o) => `<path d="M40 190V100a60 60 0 0 1 120 0v90z" fill="${o.accent}"/><circle cx="100" cy="92" r="22" fill="${o.bg}"/>`,
  },
  {
    id: "anim-equalizer",
    name: "Equalizer",
    cat: "Animated",
    vb: "0 0 48 48",
    brief: "a music equalizer: four bars bouncing at different speeds (SMIL)",
    body: (o) =>
      [6, 16, 26, 36]
        .map(
          (x, i) =>
            `<rect x="${x}" y="12" width="6" height="24" rx="3" fill="${o.accent}"><animate attributeName="height" values="10;30;14;26;10" dur="${0.9 + i * 0.17}s" repeatCount="indefinite"/><animate attributeName="y" values="29;9;25;13;29" dur="${0.9 + i * 0.17}s" repeatCount="indefinite"/></rect>`,
        )
        .join(""),
  },
  {
    id: "anim-progress",
    name: "Progress ring",
    cat: "Animated",
    vb: "0 0 64 64",
    brief: "a circular progress ring that fills from 0 to 100% and resets (SMIL)",
    body: (o) =>
      `<circle cx="32" cy="32" r="26" fill="none" stroke="${o.ink}" stroke-opacity="0.12" stroke-width="6"/><circle cx="32" cy="32" r="26" fill="none" stroke="${o.accent}" stroke-width="6" stroke-linecap="round" stroke-dasharray="163.4" stroke-dashoffset="163.4" transform="rotate(-90 32 32)"><animate attributeName="stroke-dashoffset" values="163.4;0;0" keyTimes="0;0.8;1" dur="2.4s" repeatCount="indefinite"/></circle>`,
  },
  {
    id: "ill-phone",
    name: "Phone mockup",
    cat: "Illustrations",
    vb: "0 0 320 200",
    brief: "a smartphone mockup showing an app screen with a header, a card and a button",
    body: (o) =>
      `<rect width="320" height="200" fill="${o.bg}"/><rect x="118" y="12" width="84" height="176" rx="14" fill="${o.ink}"/><rect x="124" y="22" width="72" height="156" rx="9" fill="${o.bg}"/><rect x="146" y="16" width="28" height="4" rx="2" fill="${o.bg}" fill-opacity="0.4"/><rect x="132" y="34" width="40" height="7" rx="3" fill="${o.ink}"/><rect x="132" y="50" width="56" height="48" rx="7" fill="${o.accent}" fill-opacity="0.35"/><rect x="132" y="106" width="56" height="5" rx="2.5" fill="${o.ink}" fill-opacity="0.3"/><rect x="132" y="116" width="40" height="5" rx="2.5" fill="${o.ink}" fill-opacity="0.3"/><rect x="132" y="152" width="56" height="16" rx="8" fill="${o.accent}"/>`,
  },
  {
    id: "ill-team",
    name: "Team avatars",
    cat: "Illustrations",
    vb: "0 0 320 200",
    brief: "a row of four overlapping round team avatars with simple head-and-shoulder silhouettes and a '+12' bubble",
    body: (o) =>
      `<rect width="320" height="200" fill="${o.bg}"/>` +
      [0, 1, 2, 3]
        .map((i) => {
          const cx = 76 + i * 46;
          return `<g><circle cx="${cx}" cy="100" r="30" fill="${i % 2 ? o.accent : o.ink}" fill-opacity="${i % 2 ? 0.55 : 0.85}" stroke="${o.bg}" stroke-width="4"/><circle cx="${cx}" cy="92" r="9" fill="${o.bg}"/><path d="M${cx - 15} 120a15 13 0 0 1 30 0z" fill="${o.bg}"/></g>`;
        })
        .join("") +
      `<circle cx="260" cy="100" r="30" fill="${o.bg}" stroke="${o.ink}" stroke-opacity="0.2" stroke-width="2"/><path d="M247 100h10M252 95v10" stroke="${o.ink}" stroke-width="3" stroke-linecap="round"/><path d="M263 94l4-2v16" fill="none" stroke="${o.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M272 95a4 4 0 0 1 7 2c0 3-7 7-7 11h8" fill="none" stroke="${o.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
];

const isIcon = (t: Tpl) => t.cat === "Icons";
const stretchy = (t: Tpl) => t.cat === "Dividers";

function renderTpl(t: Tpl, o: Opts) {
  return svgDoc(t.vb, t.name, t.body(o), stretchy(t) ? ` preserveAspectRatio="none"` : "");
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
