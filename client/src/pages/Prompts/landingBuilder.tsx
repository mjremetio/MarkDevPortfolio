import { useMemo } from "react";
import { bullets, Field, Multi, OutputPanel, Pick, Step, useSharedState, type Opt } from "./builders";
import "./landing.css";

/**
 * Landing page builder: pick a page type, describe the product, choose sections,
 * style, tone, stack and extras. The prompt asks a coding agent to build the page
 * with real copy, and the preview draws a live wireframe of the chosen sections.
 */

// ───────────────────────────── options ─────────────────────────────

const L_TYPE: (Opt & { focus: string; cta: string; hero: string })[] = [
  {
    id: "saas",
    label: "SaaS product",
    hint: "Software, trials and demos",
    focus: "turn visitors into trial signups by showing the product early and answering what it does, who it is for and why now",
    cta: "Start free trial",
    hero: "a crisp product UI screenshot or mockup on the right",
  },
  {
    id: "portfolio",
    label: "Portfolio",
    hint: "Your work and how to hire you",
    focus: "show the best work fast and make it easy for a client or employer to get in touch",
    cta: "Get in touch",
    hero: "a portrait or a collage of selected work",
  },
  {
    id: "agency",
    label: "Agency / services",
    hint: "Services, case studies, calls",
    focus: "build trust with proof and results, then get qualified leads to book a call",
    cta: "Book a call",
    hero: "a case-study collage or short showreel loop",
  },
  {
    id: "app",
    label: "App download",
    hint: "Mobile app installs",
    focus: "show the app in use and drive installs from both app stores",
    cta: "Download the app",
    hero: "a phone mockup of the app with App Store and Google Play badges next to the CTA",
  },
  {
    id: "waitlist",
    label: "Waitlist / launch",
    hint: "Collect emails before launch",
    focus: "build anticipation and collect email signups before launch",
    cta: "Join the waitlist",
    hero: "a teaser visual, with the email field and button inline in the hero itself",
  },
  {
    id: "event",
    label: "Event / webinar",
    hint: "Registrations for a date",
    focus: "make the date, format and value obvious and get people registered",
    cta: "Save my seat",
    hero: "the date, time, time zone and location (or online), plus speaker faces",
  },
  {
    id: "local",
    label: "Local business",
    hint: "Visits, calls and bookings",
    focus: "help nearby customers trust the business and call, book or visit",
    cta: "Book now",
    hero: "a real photo of the place or team, with address, opening hours and a tap-to-call phone number",
  },
  {
    id: "course",
    label: "Course / ebook",
    hint: "Sell a course or ebook",
    focus: "make the outcome concrete, show what is inside and sell the product",
    cta: "Get the course",
    hero: "a cover or course mockup with a short list of what the buyer gets",
  },
];

/** Listed in the order the sections appear on the page. */
const L_SECTIONS: Opt[] = [
  { id: "hero", label: "Hero", hint: "Headline, subhead, CTA, visual" },
  { id: "logos", label: "Logo strip", hint: "Social proof" },
  { id: "demo", label: "Screenshot / demo", hint: "Framed product view" },
  { id: "features", label: "Features grid", hint: "3 or 6 benefit cards" },
  { id: "how", label: "How it works", hint: "3 numbered steps" },
  { id: "stats", label: "Stats", hint: "Big numbers" },
  { id: "comparison", label: "Comparison table", hint: "You vs the alternatives" },
  { id: "testimonials", label: "Testimonials", hint: "Quote cards" },
  { id: "team", label: "Team", hint: "People behind it" },
  { id: "pricing", label: "Pricing", hint: "3 plans, middle highlighted" },
  { id: "faq", label: "FAQ", hint: "Objection-handling accordion" },
  { id: "newsletter", label: "Newsletter signup", hint: "Email capture" },
  { id: "cta", label: "Final CTA", hint: "Closing band" },
  { id: "footer", label: "Footer", hint: "Links, legal, social" },
];
const SECTION_ORDER = L_SECTIONS.map((o) => o.id);

const L_STYLE: (Opt & {
  type: string;
  colour: string;
  spacing: string;
  radius: string;
  imagery: string;
  motion: string;
})[] = [
  {
    id: "minimal",
    label: "Minimal / editorial",
    hint: "Lots of air, big type, hairlines",
    type: "a large editorial serif or tight grotesk for headings (e.g. Instrument Serif or Inter Tight), a neutral sans for body at 17 to 18px, generous line height",
    colour: "off-white background, near-black text, greys for secondary text, one restrained accent used only for CTAs and links",
    spacing: "very generous: 120 to 160px between sections on desktop, a 12-column grid with wide margins, max text width around 65ch",
    radius: "small or none (0 to 6px); 1px hairline borders instead of shadows",
    imagery: "few images, large and cropped with intent; real photography or clean product shots, no stock clichés",
    motion: "quiet fades and small upward reveals",
  },
  {
    id: "brutalist",
    label: "Bold / brutalist",
    hint: "Thick borders, raw grid, loud",
    type: "a heavy grotesk or condensed display face in huge sizes, plus a monospace for labels and small text",
    colour: "high contrast black and white with one loud flat accent (acid yellow, red or electric blue); no gradients",
    spacing: "tight and dense, a visible grid, sections divided by thick rules",
    radius: "zero radius everywhere; 2 to 4px solid black borders and hard offset shadows",
    imagery: "raw screenshots, high-contrast cut-outs, oversized type used as the main graphic",
    motion: "snappy and instant: hard cuts, marquee text, no soft easing",
  },
  {
    id: "gradient",
    label: "Soft gradient SaaS",
    hint: "Pastel mesh, glass, rounded",
    type: "a modern geometric or humanist sans (e.g. Inter, Geist or Plus Jakarta Sans), semibold headings with slightly tight tracking",
    colour: "white or very light background, a soft mesh gradient behind the hero (violet, blue and pink at low saturation), a single saturated brand colour for buttons",
    spacing: "comfortable: 96 to 120px between sections, cards with 24 to 32px padding",
    radius: "rounded: 12 to 16px on cards, full pill buttons, soft layered shadows and subtle frosted glass",
    imagery: "product UI in floating cards and device frames, simple line icons in tinted squares",
    motion: "smooth fade and slide-up on scroll, gentle hover lift on cards",
  },
  {
    id: "dark",
    label: "Dark tech",
    hint: "Near-black, glow, mono details",
    type: "a technical grotesk (e.g. Geist or Inter) for headings, a monospace for labels, code and numbers",
    colour: "near-black background (#0a0a0b range), off-white text, one neon accent (cyan, green or violet) used for glows, borders and CTAs",
    spacing: "balanced: 96 to 128px between sections, cards on a subtle grid or dotted background",
    radius: "medium: 8 to 12px, 1px borders at low opacity, accent glow on focus and hover",
    imagery: "product UI in dark mode, code snippets, terminal windows, abstract grid or line graphics",
    motion: "subtle glow pulses, beams along borders, staggered reveals",
  },
  {
    id: "playful",
    label: "Playful / illustrated",
    hint: "Bright colours, shapes, characters",
    type: "a rounded or quirky display face (e.g. Fredoka, Bricolage Grotesque) for headings, a friendly sans for body",
    colour: "a warm light background with 3 to 4 bright, harmonious colours used for shapes, cards and highlights",
    spacing: "airy and loose, with overlapping shapes and stickers breaking the grid on purpose",
    radius: "very rounded: 20px or more, chunky buttons with a solid offset shadow",
    imagery: "custom-style flat illustrations, blobs, doodles and simple characters (SVG, not stock)",
    motion: "bouncy springs, wiggles on hover, shapes that drift slightly",
  },
  {
    id: "luxury",
    label: "Luxury / serif",
    hint: "Refined, calm, lots of space",
    type: "an elegant high-contrast serif (e.g. Cormorant, Playfair Display) for headings, light uppercase tracked sans for labels, a quiet sans for body",
    colour: "ivory or deep charcoal background, muted neutrals, one metallic accent (soft gold or bronze) used sparingly",
    spacing: "extremely generous: 160px or more between sections, narrow centred text columns, lots of empty space",
    radius: "none or very small; thin 1px lines and fine dividers",
    imagery: "full-bleed, high-end photography with soft light; never busy or cluttered",
    motion: "slow, long fades and gentle parallax only",
  },
  {
    id: "corporate",
    label: "Corporate clean",
    hint: "Trustworthy, structured, blue",
    type: "a dependable sans (e.g. Inter, IBM Plex Sans or Source Sans) with clear weights and a strict type scale",
    colour: "white and light grey backgrounds, dark slate text, a trustworthy blue as the primary colour, green for success states",
    spacing: "structured: an even 8px spacing system, 80 to 112px between sections, clear content blocks",
    radius: "modest: 4 to 8px, light borders and very soft shadows",
    imagery: "clean product screenshots, diagrams, real team or customer photography, simple outline icons",
    motion: "minimal: short fades only",
  },
];

const L_TONE: (Opt & { guide: string })[] = [
  {
    id: "confident",
    label: "Confident & direct",
    hint: "Short claims, strong verbs",
    guide: "short sentences, strong verbs, specific claims; lead with the outcome and cut every filler word",
  },
  {
    id: "friendly",
    label: "Friendly & warm",
    hint: "Human, helpful, plain",
    guide: "conversational and warm, uses 'you' a lot, plain words, light reassurance; sounds like a helpful person, not a brand",
  },
  {
    id: "technical",
    label: "Technical & precise",
    hint: "Specs, numbers, no hype",
    guide: "precise and factual, concrete numbers and specs, correct terminology for an expert reader, no hype adjectives",
  },
  {
    id: "playful",
    label: "Playful",
    hint: "Witty, light, surprising",
    guide: "witty and light with a bit of surprise in headings, but every line still says something useful; jokes never hide the offer",
  },
  {
    id: "premium",
    label: "Premium & calm",
    hint: "Understated, refined",
    guide: "understated, calm and assured; fewer words, no exclamation marks, no urgency tricks, let the product speak",
  },
];

const L_STACK: (Opt & { setup: string[] })[] = [
  {
    id: "next",
    label: "Next.js + Tailwind",
    hint: "App Router, TypeScript",
    setup: [
      "Next.js (App Router) with TypeScript and Tailwind CSS.",
      "The page lives at app/page.tsx; each section is its own component in components/landing/.",
      "Put the design tokens in the Tailwind theme (colours, fonts, radius, spacing); load fonts with next/font and images with next/image.",
      "Set metadata through the Metadata API in app/layout.tsx.",
    ],
  },
  {
    id: "vite",
    label: "React + Vite + Tailwind",
    hint: "SPA, TypeScript",
    setup: [
      "React with Vite, TypeScript and Tailwind CSS.",
      "src/App.tsx composes the page; each section is its own component in src/components/landing/.",
      "Design tokens in the Tailwind theme and as CSS variables in src/index.css.",
      "Meta tags in index.html (or react-helmet-async if the page needs them dynamic).",
    ],
  },
  {
    id: "astro",
    label: "Astro",
    hint: "Static, near-zero JS",
    setup: [
      "Astro with TypeScript, shipping zero JavaScript by default.",
      "src/pages/index.astro composes the page; each section is a component in src/components/landing/.",
      "Design tokens as CSS variables in a global stylesheet (or Tailwind if you prefer); use astro:assets for images.",
      "Only hydrate the pieces that need it (FAQ accordion, forms) with client:visible.",
    ],
  },
  {
    id: "html",
    label: "Plain HTML / CSS",
    hint: "No build step",
    setup: [
      "Plain semantic HTML, one CSS file and a small vanilla JS file; no framework and no build step.",
      "Files: index.html, styles.css, main.js, and an assets/ folder.",
      "Design tokens as CSS custom properties on :root; modern CSS only (grid, clamp(), container queries where useful).",
    ],
  },
  {
    id: "wordpress",
    label: "WordPress block theme",
    hint: "theme.json + patterns",
    setup: [
      "A WordPress block theme (Full Site Editing) with theme.json holding every design token (palette, fonts, spacing, radius).",
      "Each section is a registered block pattern in patterns/, assembled in templates/front-page.html.",
      "Use core blocks only, so the client can edit every line of copy in the Site Editor.",
    ],
  },
  {
    id: "nocode",
    label: "Framer / Webflow notes",
    hint: "A build spec to recreate",
    setup: [
      "Do not write app code. Produce a build spec I can recreate in Framer or Webflow.",
      "List the design tokens as named styles and variables (colours, text styles, spacing, radius).",
      "For each section give the layout (stack or grid, columns, gaps, breakpoints), the components to make reusable, the final copy, and any interactions.",
      "Also produce a single static HTML/CSS reference file of the full page so I can compare.",
    ],
  },
];

const L_EXTRAS: (Opt & { crit: string })[] = [
  { id: "responsive", label: "Responsive, mobile-first", crit: "Built mobile-first; works with no horizontal scroll at 360, 768, 1024 and 1440px; tap targets at least 44px." },
  { id: "darkmode", label: "Dark mode", crit: "Dark mode that follows prefers-color-scheme, with a toggle that remembers the choice; every token has a dark value and contrast holds in both." },
  { id: "motion", label: "Scroll animations", hint: "Respect reduced motion", crit: "Scroll-triggered reveals using transform and opacity only; all motion is disabled or reduced under prefers-reduced-motion." },
  { id: "seo", label: "SEO meta + Open Graph", crit: "Unique title and meta description, canonical URL, Open Graph and Twitter card tags with a 1200 x 630 image, and JSON-LD structured data for the page type." },
  { id: "a11y", label: "Accessibility AA", crit: "WCAG 2.2 AA: one H1 and a logical heading order, landmarks, a skip link, visible focus states, labelled form fields, alt text, 4.5:1 text contrast; fully usable by keyboard." },
  { id: "analytics", label: "Analytics events on CTAs", crit: "Every CTA fires a named analytics event (e.g. cta_click with location and label) through one small track() helper that is easy to point at any provider." },
  { id: "lighthouse", label: "Lighthouse 95+", crit: "Lighthouse 95+ on Performance, Accessibility, Best Practices and SEO on mobile: optimised and lazy-loaded images with explicit sizes, preloaded fonts with font-display swap, no render-blocking scripts, CLS under 0.1." },
  { id: "form", label: "Form with validation", crit: "The signup or contact form validates on blur and submit with clear inline errors, has loading, success and error states, blocks double submits, includes a honeypot field, and posts to one clearly marked endpoint." },
];

// ───────────────────────────── state ─────────────────────────────

interface LandingState {
  type: string;
  name: string;
  value: string;
  audience: string;
  cta: string;
  sections: string[];
  style: string;
  tone: string;
  stack: string;
  extras: string[];
  notes: string;
}

const L_DEFAULT: LandingState = {
  type: "saas",
  name: "",
  value: "",
  audience: "",
  cta: "",
  sections: ["hero", "logos", "features", "how", "testimonials", "pricing", "faq", "cta", "footer"],
  style: "gradient",
  tone: "confident",
  stack: "next",
  extras: ["responsive", "motion", "seo", "a11y"],
  notes: "",
};

const ordered = (ids: string[]) => SECTION_ORDER.filter((id) => ids.includes(id));

/** Typed lookup that falls back to the first option, so a hand-edited share link never crashes the page. */
const byId = <T extends Opt>(list: T[], id: string): T => list.find((o) => o.id === id) ?? list[0];

// ───────────────────────────── prompt ─────────────────────────────

function sectionSpec(id: string, s: LandingState, cta: string, name: string): string {
  const t = s.type;
  switch (id) {
    case "hero":
      return `Hero: a headline built on the value proposition, a one-sentence subhead that says who it is for and the main result, the primary CTA "${cta}" with a quieter secondary action, and ${byId(L_TYPE, t).hero}.`;
    case "logos":
      return t === "local" || t === "portfolio"
        ? "Social proof strip: review rating summary or press and client mentions in one quiet row, with a short lead-in line."
        : "Logo strip: 5 to 6 monochrome customer or press logos with a short lead-in line (for example 'Trusted by teams at'). Use clearly labelled placeholder logos; never invent real endorsements.";
    case "demo":
      return "Screenshot / demo: one large product view (or a short looping video) in a browser or device frame, with 2 to 3 callouts that point at the parts that matter. Give it explicit width and height so nothing shifts while it loads.";
    case "features":
      return "Features grid: 3 or 6 cards, each with an icon, a short benefit-led title and one or two sentences. Lead with outcomes, not specs.";
    case "how":
      return `How it works: 3 numbered steps from first visit to result, each with a short title and one line, ending at "${cta}".`;
    case "stats":
      return "Stats: 3 to 4 big numbers with short labels. Use placeholder numbers marked with a TODO comment; never invent claims.";
    case "comparison":
      return `Comparison table: ${name} against 2 alternatives (or doing it by hand) across 5 to 7 rows. Use real <table> markup with a caption, check and cross icons that also have text labels, and let it scroll sideways on small screens.`;
    case "testimonials":
      return "Testimonials: 3 quote cards with a specific, result-focused quote, name, role or company, and an avatar. Mark them as placeholders to replace with real quotes.";
    case "team":
      return t === "portfolio"
        ? "About: a short first-person bio with a portrait, what you do best and who you like working with."
        : "Team: 3 to 6 people with photo, name, role and one human line each.";
    case "pricing":
      if (t === "event") return "Tickets: 2 to 3 ticket tiers with the middle one highlighted, each with price, what is included and its own button; show seats left or the sales deadline if relevant.";
      if (t === "course") return "Pricing: 1 to 3 purchase options with the recommended one highlighted, a clear list of what is included, and a money-back guarantee line.";
      return `Pricing: 3 plans with the middle one highlighted as the most popular. Each shows price, billing period, who it is for, 4 to 6 included items and its own CTA${t === "saas" ? ", with a monthly / yearly toggle" : ""}.`;
    case "faq":
      return "FAQ: 5 to 7 questions that answer real objections (price, setup time, cancelling, data, support) as an accessible accordion (buttons with aria-expanded), plus FAQPage JSON-LD.";
    case "newsletter":
      return "Newsletter signup: one line on what subscribers get and how often, a labelled email field, a submit button, success and error states, and a short privacy note.";
    case "cta":
      return `Final CTA: a closing band that restates the main promise in one line, the "${cta}" button again, and one reassurance line (for example no credit card needed, or a reply within a day).`;
    case "footer":
      return "Footer: logo with a one-line description, 3 to 4 link columns, social links, privacy and terms links, and the copyright with the current year.";
    default:
      return "";
  }
}

function buildLandingPrompt(s: LandingState) {
  const type = byId(L_TYPE, s.type);
  const style = byId(L_STYLE, s.style);
  const tone = byId(L_TONE, s.tone);
  const stack = byId(L_STACK, s.stack);
  const name = s.name.trim() || "[product name]";
  const cta = s.cta.trim() || type.cta;
  const secs = ordered(s.sections);
  const extras = L_EXTRAS.filter((e) => s.extras.includes(e.id));
  const nocode = s.stack === "nocode";

  return `Build a production-ready ${type.id === "saas" ? type.label : type.label.toLowerCase()} landing page for ${name}${nocode ? " as a build spec for Framer or Webflow" : ` with ${stack.label}`}. The page has one job: ${type.focus}.

## The product
${bullets([
  `Name: ${name}`,
  `Value proposition: ${s.value.trim() ? `"${s.value.trim()}"` : "[one line: what it does and the result it gives]"}`,
  `Audience: ${s.audience.trim() || "[who it is for]"}`,
  `Primary call to action: "${cta}". Every main button on the page uses this exact action.`,
])}

## Sections, in this order
${secs.length ? secs.map((id, i) => `${i + 1}. ${sectionSpec(id, s, cta, name)}`).join("\n") : "1. [pick at least one section]"}

## Visual style: ${style.label}
${bullets([
  `Type: ${style.type}.`,
  `Colour: ${style.colour}.`,
  `Spacing: ${style.spacing}.`,
  `Radius and borders: ${style.radius}.`,
  `Imagery: ${style.imagery}.`,
  `Motion feel: ${style.motion}.`,
  "Define these once as design tokens and use only the tokens in the sections; no one-off colours or sizes.",
])}

## Copy
${bullets([
  `Tone: ${tone.label.toLowerCase()}: ${tone.guide}.`,
  `Write real, specific copy for ${name} and this audience in every section. No lorem ipsum and no generic filler like "Unlock your potential".`,
  "Headlines under about 10 words; every section heading says a benefit, not a label.",
  "Where you need facts you do not have (logos, quotes, numbers, prices), use a clearly marked placeholder and list it at the end.",
])}

## Stack and setup
${bullets(stack.setup)}
${extras.length ? `\n## Acceptance criteria\n${bullets(extras.map((e) => e.crit))}\n` : ""}${s.notes.trim() ? `\n## Notes\n${s.notes.trim()}\n` : ""}
## Final checklist
${bullets([
  `All ${secs.length} sections are present, in the order above, and nothing extra was added.`,
  "No lorem ipsum anywhere; the copy reads as if written for this product.",
  secs.includes("hero") && `The primary CTA "${cta}" appears in the hero${secs.includes("cta") ? " and again in the final CTA" : ""}.`,
  "One H1, semantic landmarks (header, main, footer), and every image has meaningful alt text or is marked decorative.",
  "Checked at mobile, tablet and desktop widths with no layout breaks.",
  !nocode && "No console errors or warnings, and the project builds cleanly.",
])}

When you are done, tell me how to run it, list the files you created, and list every placeholder I still need to replace.`;
}

// ───────────────────────────── wireframe preview ─────────────────────────────

const Bar = ({ w, k = "", h }: { w: number | string; k?: string; h?: number }) => (
  <i className={`lb-bar ${k}`} style={{ width: typeof w === "number" ? `${w}%` : w, height: h }} />
);

function Head({ center = true }: { center?: boolean }) {
  return (
    <div className={`lb-head${center ? " c" : ""}`}>
      <Bar w={18} k="tag" />
      <Bar w={56} k="h2" />
    </div>
  );
}

function WfSection({ id, s }: { id: string; s: LandingState }) {
  const t = s.type;
  switch (id) {
    case "hero": {
      const centered = t === "waitlist" || t === "event" || t === "portfolio";
      const visual =
        t === "app" ? (
          <div className="lb-phone">
            <i />
          </div>
        ) : t === "portfolio" ? (
          <div className="lb-avatar" />
        ) : (
          <div className="lb-shot sm">
            <span className="lb-dots">
              <i />
              <i />
              <i />
            </span>
          </div>
        );
      return (
        <>
          <div className="lb-nav">
            <i className="lb-logo" />
            <span>
              <Bar w={22} />
              <Bar w={22} />
              <Bar w={22} />
            </span>
            <i className="lb-btn xs" />
          </div>
          <div className={`lb-hero${centered ? " c" : ""}`}>
            {centered && t === "portfolio" && visual}
            <div className="lb-hero-copy">
              <Bar w={90} k="h1" />
              <Bar w={70} k="h1" />
              <Bar w={80} k="p" />
              <Bar w={60} k="p" />
              {t === "waitlist" ? (
                <div className="lb-input-row">
                  <i className="lb-input" />
                  <i className="lb-btn" />
                </div>
              ) : t === "app" ? (
                <div className="lb-btns">
                  <i className="lb-badge" />
                  <i className="lb-badge" />
                </div>
              ) : (
                <div className="lb-btns">
                  <i className="lb-btn" />
                  <i className="lb-btn ghost" />
                </div>
              )}
            </div>
            {!centered && visual}
          </div>
        </>
      );
    }
    case "logos":
      return (
        <div className="lb-logos">
          <Bar w={34} k="tag" />
          <div>
            {[0, 1, 2, 3, 4].map((i) => (
              <i key={i} />
            ))}
          </div>
        </div>
      );
    case "demo":
      return (
        <>
          <Head />
          <div className="lb-shot">
            <span className="lb-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="lb-shot-ui">
              <i />
              <i />
            </span>
          </div>
        </>
      );
    case "features":
      return (
        <>
          <Head />
          <div className="lb-grid3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="lb-card">
                <i className="lb-icon" />
                <Bar w={70} k="h3" />
                <Bar w={90} k="p" />
                <Bar w={60} k="p" />
              </div>
            ))}
          </div>
        </>
      );
    case "how":
      return (
        <>
          <Head />
          <div className="lb-steps">
            {[1, 2, 3].map((n) => (
              <div key={n}>
                <b>{n}</b>
                <Bar w={70} k="h3" />
                <Bar w={85} k="p" />
              </div>
            ))}
          </div>
        </>
      );
    case "stats":
      return (
        <div className="lb-stats">
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <Bar w={70} k="num" />
              <Bar w={80} k="p" />
            </div>
          ))}
        </div>
      );
    case "comparison":
      return (
        <>
          <Head />
          <div className="lb-table">
            {[0, 1, 2, 3, 4].map((r) => (
              <div key={r} className={r === 0 ? "th" : undefined}>
                <Bar w={r === 0 ? 40 : 75} k="p" />
                <i className={r === 0 ? "lb-cellh us" : "lb-yes"} />
                <i className={r === 0 ? "lb-cellh" : r % 2 ? "lb-no" : "lb-yes dim"} />
              </div>
            ))}
          </div>
        </>
      );
    case "testimonials":
      return (
        <>
          <Head />
          <div className="lb-quotes">
            {[0, 1].map((i) => (
              <div key={i} className="lb-card">
                <b>&ldquo;</b>
                <Bar w={95} k="p" />
                <Bar w={85} k="p" />
                <Bar w={55} k="p" />
                <span className="lb-person">
                  <i className="lb-dot" />
                  <Bar w={40} k="p" />
                </span>
              </div>
            ))}
          </div>
        </>
      );
    case "team":
      return (
        <>
          <Head />
          <div className="lb-team">
            {[0, 1, 2, 3].map((i) => (
              <div key={i}>
                <i className="lb-dot lg" />
                <Bar w={70} k="h3" />
                <Bar w={50} k="p" />
              </div>
            ))}
          </div>
        </>
      );
    case "pricing":
      return (
        <>
          <Head />
          <div className="lb-pricing">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`lb-card${i === 1 ? " hot" : ""}`}>
                <Bar w={50} k="tag" />
                <Bar w={60} k="num" />
                <Bar w={85} k="p" />
                <Bar w={75} k="p" />
                <Bar w={80} k="p" />
                <i className={`lb-btn full${i === 1 ? "" : " ghost"}`} />
              </div>
            ))}
          </div>
        </>
      );
    case "faq":
      return (
        <>
          <Head />
          <div className="lb-faq">
            {[72, 58, 80, 64].map((w, i) => (
              <div key={i}>
                <Bar w={w} k="p" />
                <b>+</b>
              </div>
            ))}
          </div>
        </>
      );
    case "newsletter":
      return (
        <div className="lb-news">
          <Bar w={50} k="h2" />
          <Bar w={66} k="p" />
          <div className="lb-input-row">
            <i className="lb-input" />
            <i className="lb-btn" />
          </div>
        </div>
      );
    case "cta":
      return (
        <div className="lb-cta">
          <Bar w={70} k="h2" />
          <Bar w={50} k="p" />
          <i className="lb-btn" />
        </div>
      );
    case "footer":
      return (
        <div className="lb-footer">
          <div className="lb-fcols">
            <div>
              <i className="lb-logo" />
              <Bar w={80} k="p" />
            </div>
            {[0, 1, 2].map((c) => (
              <div key={c}>
                <Bar w={50} k="h3" />
                <Bar w={70} k="p" />
                <Bar w={60} k="p" />
                <Bar w={65} k="p" />
              </div>
            ))}
          </div>
          <Bar w="100%" k="rule" />
        </div>
      );
    default:
      return null;
  }
}

function LandingPreview({ s }: { s: LandingState }) {
  const secs = ordered(s.sections);
  return (
    <div className={`lb-wf st-${byId(L_STYLE, s.style).id}`} aria-hidden="true">
      {secs.length === 0 ? (
        <p className="lb-empty">Pick at least one section</p>
      ) : (
        secs.map((id) => (
          <section key={id} className={`lb-s lb-s-${id}`}>
            <span className="lb-label">{byId(L_SECTIONS, id).label}</span>
            <WfSection id={id} s={s} />
          </section>
        ))
      )}
    </div>
  );
}

// ───────────────────────────── builder ─────────────────────────────

const VALUE_PH: Record<string, string> = {
  saas: "Turn meeting notes into tasks automatically",
  portfolio: "Product designer who ships fast, clear interfaces",
  agency: "Websites that bring in qualified leads",
  app: "Track every habit in five seconds a day",
  waitlist: "The calmest way to manage your inbox, coming soon",
  event: "One hour on building AI agents that actually ship",
  local: "Fresh sourdough and coffee, baked every morning",
  course: "Learn to build full-stack apps in 30 days",
};

export function LandingBuilder() {
  const [s, setS] = useSharedState("landing-builder", L_DEFAULT);
  const set = <K extends keyof LandingState>(k: K) => (v: LandingState[K]) => setS((p) => ({ ...p, [k]: v }));
  const prompt = useMemo(() => buildLandingPrompt(s), [s]);
  const type = byId(L_TYPE, s.type);
  const style = byId(L_STYLE, s.style);
  const secCount = ordered(s.sections).length;
  return (
    <div className="bd">
      <div className="bd-steps">
        <Step n={1} title="Page type" hint="What should this page get people to do?">
          <Pick label="Page type" options={L_TYPE} value={s.type} onChange={set("type")} />
        </Step>
        <Step n={2} title="Describe it" hint="Claude writes the real copy from this.">
          <div className="bd-row">
            <Field label="Product name" value={s.name} onChange={set("name")} placeholder="Northwind" />
            <Field label="Primary call to action" value={s.cta} onChange={set("cta")} placeholder={type.cta} />
          </div>
          <Field label="One-line value proposition" value={s.value} onChange={set("value")} placeholder={VALUE_PH[s.type]} />
          <Field label="Audience" value={s.audience} onChange={set("audience")} placeholder="Small product teams who live in Slack" />
        </Step>
        <Step n={3} title="Sections" hint="They always appear in a sensible page order. Watch the wireframe update.">
          <Multi label="Sections" options={L_SECTIONS} value={s.sections} onChange={set("sections")} />
        </Step>
        <Step n={4} title="Visual style" hint="Each style becomes concrete type, colour, spacing, radius and imagery rules.">
          <Pick label="Visual style" options={L_STYLE} value={s.style} onChange={set("style")} />
        </Step>
        <Step n={5} title="Copy tone">
          <Pick label="Copy tone" options={L_TONE} value={s.tone} onChange={set("tone")} cols={3} />
        </Step>
        <Step n={6} title="Stack">
          <Pick label="Stack" options={L_STACK} value={s.stack} onChange={set("stack")} cols={3} />
        </Step>
        <Step n={7} title="Extras" hint="Each one becomes an acceptance criterion the page must pass.">
          <Multi label="Extras" options={L_EXTRAS} value={s.extras} onChange={set("extras")} />
          <Field
            label="Notes"
            area
            value={s.notes}
            onChange={set("notes")}
            placeholder="Brand colours, pages to link to, competitors to avoid sounding like…"
          />
        </Step>
      </div>
      <OutputPanel
        title={`${type.label} · ${style.label}`}
        summary={`${secCount} ${secCount === 1 ? "section" : "sections"}, ${byId(L_TONE, s.tone).label.toLowerCase()} copy, built with ${byId(L_STACK, s.stack).label}.`}
        preview={<LandingPreview s={s} />}
        prompt={prompt}
        file="landing-page-prompt.md"
        onReset={() => setS(L_DEFAULT)}
        target="Claude Code, Cursor or v0"
      />
    </div>
  );
}
