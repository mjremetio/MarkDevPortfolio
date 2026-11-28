/**
 * The SVG studio's original templates (CC0) and the pure helpers that draw
 * them. No React or CSS here, so the build config can import it to count.
 */
// ───────────────────────────── shared bits ─────────────────────────────

export type Join = "round" | "sharp";
export type Style = "outline" | "solid" | "duotone";
export type Opts = { ink: string; accent: string; bg: string; w: number; join: Join; style: Style };
export type Pal = { id: string; label: string; ink: string; accent: string; bg: string };

export const PALETTES: Pal[] = [
  { id: "ember", label: "Ember", ink: "#111110", accent: "#e5480f", bg: "#f1efe9" },
  { id: "ocean", label: "Ocean", ink: "#0f172a", accent: "#0ea5e9", bg: "#e0f2fe" },
  { id: "forest", label: "Forest", ink: "#14281d", accent: "#2f9e44", bg: "#ebf5ec" },
  { id: "grape", label: "Grape", ink: "#1e1033", accent: "#8b5cf6", bg: "#f3efff" },
  { id: "sun", label: "Sun", ink: "#2b2000", accent: "#f59f00", bg: "#fff6db" },
  { id: "mono", label: "Mono", ink: "#111111", accent: "#555555", bg: "#ffffff" },
];

export const r1 = (n: number) => Math.round(n * 10) / 10;

/** Deterministic random numbers so a seed always gives the same shape. */
export function rng(seed: number) {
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
export function smooth(pts: [number, number][], closed: boolean) {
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

export function blobPath(seed: number, points: number, wobble: number, size = 200) {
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

export function starPoints(cx: number, cy: number, spikes: number, outer: number, inner: number) {
  const out: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    out.push(`${r1(cx + Math.cos(a) * r)},${r1(cy + Math.sin(a) * r)}`);
  }
  return out.join(" ");
}

export const svgDoc = (vb: string, title: string, body: string, extra = "") => {
  const [, , w, h] = vb.split(" ").map(Number);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}"${extra}>\n  <title>${title}</title>\n  ${body}\n</svg>`;
};

// ───────────────────────────── templates ─────────────────────────────

export type Cat = "Icons" | "Logo marks" | "Patterns" | "Dividers" | "Shapes" | "Animated" | "Illustrations";
export const CATS: Cat[] = ["Icons", "Logo marks", "Patterns", "Dividers", "Shapes", "Animated", "Illustrations"];

export type Tpl = { id: string; name: string; cat: Cat; vb: string; brief: string; body: (o: Opts) => string };

/** Outline icon wrapper; inner shapes carry no paint so style can be swapped. */
export const ic =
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

export const ICONS: [string, string, string, string][] = [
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

export const zigzag = (() => {
  let d = "M0 40";
  for (let x = 0; x < 1440; x += 60) d += `L${x + 30} 0L${x + 60} 40`;
  return `${d}V120H0z`;
})();

export const TEMPLATES: Tpl[] = [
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

export const isIcon = (t: Tpl) => t.cat === "Icons";
export const stretchy = (t: Tpl) => t.cat === "Dividers";

export function renderTpl(t: Tpl, o: Opts) {
  return svgDoc(t.vb, t.name, t.body(o), stretchy(t) ? ` preserveAspectRatio="none"` : "");
}
