import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Link2, RotateCcw } from "lucide-react";
import "./builders.css";

/**
 * Interactive prompt builders: pick options step by step, the prompt assembles
 * live in a side panel, and a preview stage demos the choices. Option sets and
 * wording are original to this site.
 */

export type Opt = { id: string; label: string; hint?: string };

// ───────────────────────── shareable state (#tab?c=…) ─────────────────────────

const toB64 = (s: string) =>
  btoa(String.fromCharCode(...Array.from(new TextEncoder().encode(s)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = (s: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

/** Builder state kept in the URL hash, so any setup can be shared as a link. Only
 * fields that differ from the defaults are stored; unknown or mistyped fields are ignored. */
export function useSharedState<T extends object>(tab: string, defaults: T) {
  const [s, setS] = useState<T>(() => {
    const m = window.location.hash.match(/[?&]c=([\w-]+)/);
    if (!m) return defaults;
    try {
      const saved = JSON.parse(fromB64(m[1])) as Record<string, unknown>;
      const next = { ...defaults } as Record<string, unknown>;
      for (const [k, v] of Object.entries(saved)) {
        const d = (defaults as Record<string, unknown>)[k];
        if (d !== undefined && Array.isArray(d) === Array.isArray(v) && typeof d === typeof v) next[k] = v;
      }
      return next as T;
    } catch {
      return defaults;
    }
  });
  useEffect(() => {
    const diff = Object.fromEntries(
      Object.entries(s).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify((defaults as Record<string, unknown>)[k])),
    );
    const hash = Object.keys(diff).length ? `#${tab}?c=${toB64(JSON.stringify(diff))}` : `#${tab}`;
    if (window.location.hash !== hash) history.replaceState(null, "", hash);
  }, [s, tab, defaults]);
  return [s, setS] as const;
}

// ───────────────────────────── shared UI ─────────────────────────────

export function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="bd-step">
      <h3>
        <span className="mn-mono">{String(n).padStart(2, "0")}</span> {title}
      </h3>
      {hint && <p className="bd-hint">{hint}</p>}
      {children}
    </section>
  );
}

export function Pick({
  options,
  value,
  onChange,
  label,
  cols,
}: {
  options: Opt[];
  value: string;
  onChange: (v: string) => void;
  label: string;
  cols?: number;
}) {
  return (
    <div className="bd-opts" role="radiogroup" aria-label={label} style={cols ? { ["--cols" as string]: cols } : undefined}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className="bd-opt"
          onClick={() => onChange(o.id)}
        >
          <b>{o.label}</b>
          {o.hint && <span>{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

export function Multi({
  options,
  value,
  onChange,
  label,
}: {
  options: Opt[];
  value: string[];
  onChange: (v: string[]) => void;
  label: string;
}) {
  return (
    <div className="bd-chips" role="group" aria-label={label}>
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            className="pl-chip mn-mono"
            aria-pressed={on}
            title={o.hint}
            onClick={() => onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id])}
          >
            {on && <Check size={12} />} {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  area,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  area?: boolean;
}) {
  return (
    <label className="bd-field">
      <span className="mn-mono">{label}</span>
      {area ? (
        <textarea rows={3} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

export function OutputPanel({
  title,
  summary,
  preview,
  prompt,
  file,
  onReset,
  target,
  extra,
}: {
  title: string;
  summary: string;
  preview: ReactNode;
  extra?: ReactNode;
  prompt: string;
  file: string;
  onReset: () => void;
  target: string;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(t);
  }, [copied]);
  const words = prompt.split(/\s+/).filter(Boolean).length;
  const [outVisible, setOutVisible] = useState(false);
  useEffect(() => {
    const el = document.getElementById("bd-out");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOutVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const copy = () => navigator.clipboard?.writeText(prompt).then(() => setCopied(true), () => {});
  const [shared, setShared] = useState(false);
  useEffect(() => {
    if (!shared) return;
    const t = window.setTimeout(() => setShared(false), 1600);
    return () => window.clearTimeout(t);
  }, [shared]);
  const share = () => navigator.clipboard?.writeText(window.location.href).then(() => setShared(true), () => {});
  const download = () => {
    const url = URL.createObjectURL(new Blob([prompt], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: file });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
    <aside className="bd-out" id="bd-out" aria-label="Your prompt">
      <p className="mn-mono bd-out-k">Live demo</p>
      {preview}
      {extra}
      <p className="bd-out-title">{title}</p>
      <p className="bd-out-sum">{summary}</p>
      <div className="bd-out-meta mn-mono">
        <span>The prompt</span>
        <span>{words} words</span>
      </div>
      <pre className="bd-prompt">{prompt}</pre>
      <div className="bd-actions">
        <button
          className="mn-btn primary"
          onClick={copy}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy prompt"}
        </button>
        <button className="mn-btn" onClick={share} aria-label="Copy a link to this setup" title="Copy a link to this setup">
          {shared ? <Check size={15} /> : <Link2 size={15} />}
        </button>
        <button className="mn-btn" onClick={download} aria-label="Download as Markdown">
          <Download size={15} /> .md
        </button>
        <button className="mn-btn" onClick={onReset} aria-label="Reset all choices">
          <RotateCcw size={15} />
        </button>
      </div>
      <p className="bd-out-foot mn-mono">Paste into {target}</p>
    </aside>
    <div className="bd-mbar" hidden={outVisible}>
      <span className="mn-mono">{words} words</span>
      <a className="mn-btn" href="#bd-out" onClick={(e) => {
        e.preventDefault();
        document.getElementById("bd-out")?.scrollIntoView({ behavior: "smooth" });
      }}>
        Preview ↓
      </a>
      <button className="mn-btn primary" onClick={copy}>
        {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Copied" : "Copy"}
      </button>
    </div>
    </>
  );
}

export const pick = (list: Opt[], id: string) => list.find((o) => o.id === id);
const labels = (list: Opt[], ids: string[]) => ids.map((id) => pick(list, id)?.label).filter(Boolean) as string[];
export const bullets = (lines: (string | false | undefined)[]) =>
  lines
    .filter(Boolean)
    .map((l) => `- ${l}`)
    .join("\n");

/** Fit an aspect ratio ("w / h") inside the panel width and a max height. */
const stageSize = (ratio: string, maxH: number) => {
  const [w, h] = ratio.split("/").map(Number);
  return { aspectRatio: ratio, width: `min(100%, ${Math.round((maxH * w) / h)}px)` };
};

// ───────────────────────────── video builder ─────────────────────────────

const V_ENGINE: Opt[] = [
  { id: "hyperframes", label: "HyperFrames", hint: "HTML + GSAP rendered to MP4" },
  { id: "remotion", label: "Remotion", hint: "React components rendered to video" },
  { id: "html", label: "Plain HTML + ffmpeg", hint: "Canvas/CSS frames captured headless" },
];
const V_TYPE: Opt[] = [
  { id: "talking", label: "Talking head", hint: "You on camera" },
  { id: "voiceover", label: "Voice-over explainer", hint: "Only your voice, all motion graphics" },
  { id: "screen", label: "Screen tutorial", hint: "App or code walkthrough" },
  { id: "product", label: "Product / b-roll", hint: "Footage of a thing or place" },
];
const V_FORMAT: Opt[] = [
  { id: "9x16", label: "Vertical 9:16", hint: "1080×1920 · Reels, TikTok, Shorts" },
  { id: "16x9", label: "Horizontal 16:9", hint: "1920×1080 · YouTube" },
  { id: "1x1", label: "Square 1:1", hint: "1080×1080 · feeds" },
  { id: "both", label: "9:16 + 16:9", hint: "Two reframed versions" },
];
const V_CAPTION: Opt[] = [
  { id: "subtitle", label: "Clean subtitles", hint: "Full lines, bold sans, soft shadow" },
  { id: "karaoke", label: "Karaoke", hint: "The spoken word lights up" },
  { id: "pop", label: "Bold pop", hint: "1–2 huge words, key words coloured" },
  { id: "pills", label: "Word pills", hint: "Each word in a rounded pill" },
  { id: "type", label: "Typewriter", hint: "Mono text types itself" },
  { id: "serif", label: "Editorial serif", hint: "Italic lines fade up" },
  { id: "none", label: "No captions" },
];
const V_POS: Opt[] = [
  { id: "lower", label: "Lower third" },
  { id: "middle", label: "Middle" },
  { id: "upper", label: "Upper third" },
];
const V_LOOK: Opt[] = [
  { id: "dark", label: "Dark tech", hint: "Near-black, glow cards, one accent" },
  { id: "paper", label: "Warm paper", hint: "Cream paper, ink type, collage scraps" },
  { id: "light", label: "Clean minimal", hint: "White space, monochrome, soft shadows" },
  { id: "neon", label: "Neon night", hint: "Deep navy, lime + magenta accents" },
  { id: "brand", label: "My brand", hint: "Your colours and font" },
];
const V_MOTION: Opt[] = [
  { id: "keyword", label: "Keyword pop-ups", hint: "Short phrases land on the words" },
  { id: "steps", label: "Step cards", hint: "01 / 02 / 03 build across" },
  { id: "counter", label: "Number counters", hint: "Stats count up and land" },
  { id: "chart", label: "Charts", hint: "Bars and lines draw in" },
  { id: "chat", label: "AI chat window", hint: "A prompt types, a reply appears" },
  { id: "zoom", label: "Screen zooms", hint: "Punch into the part that matters" },
  { id: "check", label: "Checklist", hint: "Items tick as you say them" },
  { id: "name", label: "Name lower-third" },
  { id: "flow", label: "Workflow diagram", hint: "Nodes appear, connectors draw" },
];
const V_TRANS: Opt[] = [
  { id: "cut", label: "Hard cut" },
  { id: "fade", label: "Crossfade" },
  { id: "push", label: "Push slide" },
  { id: "zoom", label: "Zoom through" },
  { id: "iris", label: "Circle iris" },
  { id: "whip", label: "Whip blur" },
  { id: "camera", label: "3D camera move" },
];
const V_SOUND: Opt[] = [
  { id: "voice", label: "Voice only" },
  { id: "subtle", label: "Subtle SFX", hint: "Soft clicks and swishes" },
  { id: "full", label: "Full sound design", hint: "Whooshes, risers, hits" },
];
const V_MUSIC: Opt[] = [
  { id: "none", label: "No music" },
  { id: "bed", label: "Quiet bed", hint: "Ducked under the voice" },
  { id: "beat", label: "Cut to the beat", hint: "Scene changes on beats" },
];
const V_PACE: Opt[] = [
  { id: "fast", label: "Fast & tight", hint: "Every gap trimmed" },
  { id: "natural", label: "Natural", hint: "Short breaths kept" },
  { id: "story", label: "Story", hint: "Room for beats and reactions" },
];
const V_RULES: Opt[] = [
  { id: "sync", label: "Sync to word timestamps" },
  { id: "gpu", label: "Transform/opacity only" },
  { id: "safe", label: "Keep clear of app UI" },
  { id: "orphans", label: "No orphan words" },
  { id: "frames", label: "Frame-check every transition" },
  { id: "export", label: "H.264 MP4 + faststart" },
  { id: "purpose", label: "No decoration for its own sake" },
];

interface VideoState {
  preset: string;
  engine: string;
  file: string;
  type: string;
  format: string;
  caption: string;
  pos: string;
  look: string;
  brand: string;
  motion: string[];
  trans: string[];
  sound: string;
  music: string;
  pace: string;
  rules: string[];
  notes: string;
}

const V_DEFAULT: VideoState = {
  preset: "blank",
  engine: "hyperframes",
  file: "",
  type: "voiceover",
  format: "9x16",
  caption: "karaoke",
  pos: "lower",
  look: "dark",
  brand: "",
  motion: ["keyword", "counter"],
  trans: ["push"],
  sound: "subtle",
  music: "bed",
  pace: "natural",
  rules: V_RULES.map((r) => r.id),
  notes: "",
};

const V_PRESETS: (Opt & { set: Partial<VideoState> })[] = [
  { id: "blank", label: "Blank", hint: "Defaults only", set: {} },
  {
    id: "creator",
    label: "Clean creator",
    hint: "Minimal, premium, calm",
    set: { caption: "subtitle", look: "light", trans: ["fade"], sound: "subtle", music: "bed", pace: "natural", motion: ["keyword", "name"] },
  },
  {
    id: "shorts",
    label: "Punchy shorts",
    hint: "Loud, fast, kinetic",
    set: { format: "9x16", caption: "pop", look: "neon", trans: ["whip", "zoom"], sound: "full", music: "beat", pace: "fast", motion: ["keyword", "counter", "check"] },
  },
  {
    id: "tech",
    label: "Tech explainer",
    hint: "Screens, AI windows, diagrams",
    set: { type: "screen", format: "16x9", caption: "karaoke", look: "dark", trans: ["push", "camera"], motion: ["chat", "zoom", "flow", "steps"], pace: "natural" },
  },
  {
    id: "doc",
    label: "Story documentary",
    hint: "Paper collage, serif, charts",
    set: { type: "voiceover", format: "16x9", caption: "serif", look: "paper", trans: ["fade", "iris"], motion: ["chart", "counter", "keyword"], pace: "story", music: "bed" },
  },
  {
    id: "product",
    label: "Product demo",
    hint: "Real UI, zooms, ticks",
    set: { type: "product", format: "16x9", caption: "pills", look: "light", trans: ["zoom", "push"], motion: ["zoom", "check", "name"], sound: "subtle", music: "bed", pace: "natural" },
  },
  {
    id: "talking",
    label: "Talking-head reel",
    hint: "Your face, bold captions",
    set: { type: "talking", format: "9x16", caption: "karaoke", pos: "middle", look: "dark", trans: ["cut", "zoom"], motion: ["keyword", "name"], sound: "subtle", music: "none", pace: "fast" },
  },
  {
    id: "tutorial",
    label: "Step-by-step tutorial",
    hint: "Screen recording, numbered steps",
    set: { type: "screen", format: "16x9", caption: "subtitle", look: "light", trans: ["push"], motion: ["steps", "zoom", "check"], sound: "subtle", music: "bed", pace: "natural" },
  },
  {
    id: "data",
    label: "Data story",
    hint: "Charts, counters, flows",
    set: { type: "voiceover", format: "16x9", caption: "type", look: "dark", trans: ["camera", "fade"], motion: ["chart", "counter", "flow"], sound: "subtle", music: "bed", pace: "story" },
  },
  {
    id: "teaser",
    label: "Launch teaser",
    hint: "Brand colours, both formats",
    set: { type: "product", format: "both", caption: "type", look: "brand", trans: ["whip", "iris"], motion: ["keyword", "counter"], sound: "full", music: "beat", pace: "fast" },
  },
  {
    id: "ad",
    label: "15-second ad",
    hint: "Square, hook, offer, CTA",
    set: { type: "voiceover", format: "1x1", caption: "pills", look: "neon", trans: ["whip"], motion: ["keyword", "check", "counter"], sound: "full", music: "beat", pace: "fast" },
  },
  {
    id: "news",
    label: "AI news recap",
    hint: "Chat windows, quick hits",
    set: { type: "voiceover", format: "9x16", caption: "pop", pos: "upper", look: "dark", trans: ["push", "zoom"], motion: ["chat", "keyword", "name"], sound: "full", music: "beat", pace: "fast" },
  },
];

const LOOK_TEXT: Record<string, string> = {
  dark: "near-black background, white type, glowing cards, a single accent colour",
  paper: "warm cream paper texture, ink-black serif and sans type, collage cut-outs and hand-drawn marks",
  light: "white space, monochrome type, soft shadows, restrained motion",
  neon: "deep navy background with lime and magenta accents, glow and diagrams",
};

function buildVideoPrompt(s: VideoState) {
  const fmt = pick(V_FORMAT, s.format)!;
  const engine = pick(V_ENGINE, s.engine)!;
  const look = s.look === "brand" ? `my brand: ${s.brand || "[colours, font]"}` : `${pick(V_LOOK, s.look)!.label} (${LOOK_TEXT[s.look]})`;
  const trans = labels(V_TRANS, s.trans);
  const motion = labels(V_MOTION, s.motion);
  const rules = labels(V_RULES, s.rules);
  return `Edit my video in Claude Code as a code-rendered motion piece using ${engine.label} (${engine.hint}).

Source: ${s.file || "[path/to/video.mp4]"}
Video type: ${pick(V_TYPE, s.type)!.label} (${pick(V_TYPE, s.type)!.hint})
Format: ${fmt.label} (${fmt.hint})

## Workflow
${bullets([
  "Transcribe the audio to word-level timestamps first; every visual cue keys off a word, never a guessed duration.",
  "Plan the scenes as a short table (time, spoken line, visual) and show it to me before building.",
  "Build scene by scene, render a low-res preview, then the final.",
])}

## Look
${bullets([
  `Style: ${look}.`,
  `Captions: ${s.caption === "none" ? "none" : `${pick(V_CAPTION, s.caption)!.label} (${pick(V_CAPTION, s.caption)!.hint}), ${pick(V_POS, s.pos)!.label.toLowerCase()}`}.`,
  motion.length > 0 && `Motion pieces to use where they help the line being spoken: ${motion.join(", ")}.`,
  trans.length > 0 && `Transitions: ${trans.join(", ")}. Match the transition energy to the content.`,
])}

## Sound
${bullets([
  `Effects: ${pick(V_SOUND, s.sound)!.label}${pick(V_SOUND, s.sound)!.hint ? ` (${pick(V_SOUND, s.sound)!.hint?.toLowerCase()})` : ""}. Keep effects under the voice.`,
  `Music: ${pick(V_MUSIC, s.music)!.label}${s.music !== "none" ? ", ducked under speech" : ""}.`,
  "Master to about -14 LUFS integrated, true peak at or below -1 dBTP.",
])}

## Pace
${bullets([`${pick(V_PACE, s.pace)!.label}: ${pick(V_PACE, s.pace)!.hint?.toLowerCase()}.`])}
${rules.length ? `\n## Quality rules\n${bullets(rules)}\n` : ""}${s.notes.trim() ? `\n## Notes\n${s.notes.trim()}\n` : ""}
When it's rendered, give me the file path, its duration, and three stills from the start, middle and end.`;
}

function VideoPreview({ s }: { s: VideoState }) {
  const [scene, setScene] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setScene((n) => (n + 1) % 2), 2600);
    return () => window.clearInterval(t);
  }, []);
  const ratio = s.format === "16x9" ? "16 / 9" : s.format === "1x1" ? "1 / 1" : "9 / 14";
  const words = ["Ship", "agents", "that", "actually", "work"];
  return (
    <div className={`bd-stage v look-${s.look}`} style={stageSize(ratio, 240)} aria-hidden="true">
      <div key={`${scene}-${s.trans[0] ?? "cut"}`} className={`bd-scene t-${s.trans[0] ?? "cut"} s${scene}`}>
        {scene === 0 ? (
          <div className="bd-card">
            <span className="mn-mono">Step 01</span>
            <b>Plan the spec</b>
          </div>
        ) : (
          <div className="bd-big">
            <b>3×</b>
            <span className="mn-mono">faster reviews</span>
          </div>
        )}
      </div>
      {s.caption !== "none" && (
        <div key={`${s.caption}-${scene}`} className={`bd-cap c-${s.caption} p-${s.pos}`}>
          {words.map((w, i) => (
            <span key={i} style={{ ["--i" as string]: i }}>
              {w}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function VideoBuilder() {
  const [s, setS] = useSharedState("video-builder", V_DEFAULT);
  const set = <K extends keyof VideoState>(k: K) => (v: VideoState[K]) => setS((p) => ({ ...p, [k]: v }));
  const prompt = useMemo(() => buildVideoPrompt(s), [s]);
  return (
    <div className="bd">
      <div className="bd-steps">
        <Step n={1} title="Start from a preset" hint="One click sets every step. Change anything after.">
          <Pick
            label="Preset"
            options={V_PRESETS}
            value={s.preset}
            onChange={(id) => setS({ ...V_DEFAULT, ...V_PRESETS.find((p) => p.id === id)!.set, preset: id })}
          />
        </Step>
        <Step n={2} title="Your video">
          <Field label="Video file" value={s.file} onChange={set("file")} placeholder="~/Videos/take-03.mp4" />
          <Pick label="Video type" options={V_TYPE} value={s.type} onChange={set("type")} />
          <Pick label="Format" options={V_FORMAT} value={s.format} onChange={set("format")} />
          <Pick label="Render engine" options={V_ENGINE} value={s.engine} onChange={set("engine")} cols={3} />
        </Step>
        <Step n={3} title="Captions" hint="Watch the demo: the caption style plays on the stage.">
          <Pick label="Caption style" options={V_CAPTION} value={s.caption} onChange={set("caption")} />
          {s.caption !== "none" && <Pick label="Position" options={V_POS} value={s.pos} onChange={set("pos")} cols={3} />}
        </Step>
        <Step n={4} title="Look">
          <Pick label="Look" options={V_LOOK} value={s.look} onChange={set("look")} />
          {s.look === "brand" && (
            <Field label="Brand colours & font" value={s.brand} onChange={set("brand")} placeholder="#e5480f on #0b0b0a, Geist" />
          )}
        </Step>
        <Step n={5} title="Motion pieces" hint="Claude places each one only where it helps the line being spoken.">
          <Multi label="Motion" options={V_MOTION} value={s.motion} onChange={set("motion")} />
        </Step>
        <Step n={6} title="Transitions" hint="The first one you pick plays in the demo.">
          <Multi label="Transitions" options={V_TRANS} value={s.trans} onChange={set("trans")} />
        </Step>
        <Step n={7} title="Sound">
          <Pick label="Effects" options={V_SOUND} value={s.sound} onChange={set("sound")} cols={3} />
          <Pick label="Music" options={V_MUSIC} value={s.music} onChange={set("music")} cols={3} />
        </Step>
        <Step n={8} title="Pace">
          <Pick label="Pace" options={V_PACE} value={s.pace} onChange={set("pace")} cols={3} />
        </Step>
        <Step n={9} title="Quality rules" hint="Finishing rules Claude checks on every frame.">
          <Multi label="Rules" options={V_RULES} value={s.rules} onChange={set("rules")} />
        </Step>
        <Step n={10} title="Anything else?">
          <Field
            label="Notes"
            area
            value={s.notes}
            onChange={set("notes")}
            placeholder="Names to spell right, things to avoid, a reference video…"
          />
        </Step>
      </div>
      <OutputPanel
        title={`${pick(V_TYPE, s.type)!.label} · ${pick(V_FORMAT, s.format)!.label}`}
        summary={`${pick(V_LOOK, s.look)!.label} look, ${s.caption === "none" ? "no captions" : `${pick(V_CAPTION, s.caption)!.label.toLowerCase()} captions`}, ${pick(V_PACE, s.pace)!.label.toLowerCase()} pace.`}
        preview={<VideoPreview s={s} />}
        prompt={prompt}
        file="video-prompt.md"
        onReset={() => setS(V_DEFAULT)}
        target="Claude Code"
      />
    </div>
  );
}

// ───────────────────────────── banner builder ─────────────────────────────

const B_TARGET: Opt[] = [
  { id: "image", label: "Image model", hint: "ChatGPT, Gemini or similar generates it" },
  { id: "code", label: "Claude codes it", hint: "HTML/SVG you can edit and export" },
];
const B_DIRECTION: (Opt & { set: Partial<BannerState>; sample: string })[] = [
  { id: "launch", label: "Product launch", hint: "Hero product, bold type", set: { comp: "left", palette: "dark", type: "grotesk", photo: "studio", texture: "none" }, sample: "Meet the new standard." },
  { id: "editorial", label: "Editorial story", hint: "Magazine layout, serif", set: { comp: "grid", palette: "warm", type: "serif", photo: "golden", texture: "grain" }, sample: "The quiet revolution" },
  { id: "swiss", label: "Swiss grid", hint: "Precise, minimal, data", set: { comp: "grid", palette: "mono", type: "grotesk", photo: "render", texture: "none" }, sample: "Data, made clear." },
  { id: "glass", label: "Glass tech", hint: "Frosted panels, glow", set: { comp: "center", palette: "cool", type: "grotesk", photo: "render", texture: "glass" }, sample: "Built for what's next" },
  { id: "arcade", label: "Retro arcade", hint: "8-bit, neon, chunky", set: { comp: "type", palette: "vibrant", type: "mono", photo: "render", texture: "halftone" }, sample: "LEVEL UP" },
  { id: "minimal", label: "Quiet minimal", hint: "Lots of air, one accent", set: { comp: "center", palette: "mono", type: "serif", photo: "studio", texture: "none" }, sample: "Less, but better." },
  { id: "event", label: "Event poster", hint: "Big date, loud type", set: { comp: "type", palette: "vibrant", type: "condensed", photo: "dramatic", texture: "grain" }, sample: "LIVE 05.26" },
  { id: "personal", label: "Personal brand", hint: "Portrait + headline", set: { comp: "right", palette: "warm", type: "rounded", photo: "golden", texture: "none" }, sample: "Hi, I'm Mark." },
  { id: "sale", label: "Flash sale", hint: "Huge number, urgent", set: { goal: "offer", comp: "type", palette: "vibrant", type: "condensed", photo: "studio", texture: "none" }, sample: "50% OFF" },
  { id: "saas", label: "SaaS feature", hint: "Product UI, soft gradient", set: { goal: "launch", comp: "left", palette: "cool", type: "grotesk", photo: "render", texture: "none" }, sample: "Ship faster with AI" },
  { id: "webinar", label: "Webinar / talk", hint: "Speaker, title, date", set: { goal: "event", comp: "right", palette: "dark", type: "grotesk", photo: "dramatic", texture: "grain" }, sample: "Live: Agents 101" },
  { id: "hiring", label: "We're hiring", hint: "Warm, human, clear role", set: { goal: "hire", comp: "center", palette: "warm", type: "rounded", photo: "golden", texture: "none" }, sample: "We're hiring." },
  { id: "clicky", label: "Thumbnail punch", hint: "Face, 3 words, contrast", set: { goal: "teach", comp: "split", palette: "vibrant", type: "condensed", photo: "dramatic", texture: "none" }, sample: "I TRIED IT" },
  { id: "brutalist", label: "Brutalist", hint: "Raw grid, mono, loud", set: { comp: "grid", palette: "mono", type: "mono", photo: "flatlay", texture: "paper" }, sample: "NO FILTER." },
  { id: "luxury", label: "Luxury", hint: "Dark, serif, restraint", set: { goal: "brand", comp: "center", palette: "dark", type: "serif", photo: "dramatic", texture: "grain" }, sample: "Crafted to last" },
  { id: "lifestyle", label: "Food & lifestyle", hint: "Flat lay, warm, paper", set: { goal: "brand", comp: "split", palette: "warm", type: "serif", photo: "flatlay", texture: "paper" }, sample: "Fresh every morning" },
];
const B_FORMAT: (Opt & { hint: string; r: string })[] = [
  { id: "landscape", label: "Landscape banner", hint: "1600 × 900", r: "16 / 9" },
  { id: "square", label: "Square post", hint: "1080 × 1080", r: "1 / 1" },
  { id: "portrait", label: "Portrait post", hint: "1080 × 1350", r: "4 / 5" },
  { id: "story", label: "Story", hint: "1080 × 1920", r: "9 / 16" },
  { id: "thumb", label: "YouTube thumbnail", hint: "1280 × 720", r: "16 / 9" },
  { id: "linkedin", label: "LinkedIn banner", hint: "1584 × 396", r: "4 / 1" },
  { id: "hero", label: "Website hero", hint: "1920 × 800", r: "12 / 5" },
];
const B_GOAL: Opt[] = [
  { id: "launch", label: "Launch a product" },
  { id: "offer", label: "Promote an offer" },
  { id: "event", label: "Announce an event" },
  { id: "brand", label: "Build awareness" },
  { id: "hire", label: "Recruit people" },
  { id: "teach", label: "Educate" },
];
const B_COMP: Opt[] = [
  { id: "left", label: "Text left, subject right" },
  { id: "right", label: "Subject left, text right" },
  { id: "center", label: "Centred hero" },
  { id: "type", label: "Oversized type" },
  { id: "grid", label: "Editorial grid" },
  { id: "split", label: "Split screen" },
];
const B_PALETTE: Opt[] = [
  { id: "dark", label: "Dark + accent", hint: "Near-black, one hot colour" },
  { id: "mono", label: "Monochrome", hint: "Black, white, one accent" },
  { id: "warm", label: "Warm", hint: "Cream, terracotta, ochre" },
  { id: "cool", label: "Cool", hint: "Ice blue, slate, violet" },
  { id: "vibrant", label: "Vibrant", hint: "High-saturation pop" },
  { id: "brand", label: "My brand", hint: "Your hex codes" },
];
const B_TYPE: Opt[] = [
  { id: "grotesk", label: "Bold grotesk" },
  { id: "serif", label: "Editorial serif" },
  { id: "condensed", label: "Condensed display" },
  { id: "mono", label: "Mono / tech" },
  { id: "rounded", label: "Rounded friendly" },
];
const B_PHOTO: Opt[] = [
  { id: "studio", label: "Studio softbox" },
  { id: "golden", label: "Golden hour" },
  { id: "dramatic", label: "Dramatic rim light" },
  { id: "flatlay", label: "Top-down flat lay" },
  { id: "render", label: "Clean 3D render" },
];
const B_TEXTURE: Opt[] = [
  { id: "none", label: "None" },
  { id: "grain", label: "Film grain" },
  { id: "halftone", label: "Halftone" },
  { id: "paper", label: "Paper" },
  { id: "glass", label: "Frosted glass" },
];

interface BannerState {
  target: string;
  direction: string;
  subject: string;
  audience: string;
  format: string;
  goal: string;
  headline: string;
  cta: string;
  comp: string;
  palette: string;
  brand: string;
  type: string;
  photo: string;
  texture: string;
  notes: string;
}

const B_DEFAULT: BannerState = {
  target: "image",
  direction: "launch",
  subject: "",
  audience: "",
  format: "landscape",
  goal: "launch",
  headline: "",
  cta: "",
  comp: "left",
  palette: "dark",
  brand: "",
  type: "grotesk",
  photo: "studio",
  texture: "none",
  notes: "",
};

function buildBannerPrompt(s: BannerState) {
  const fmt = B_FORMAT.find((f) => f.id === s.format)!;
  const dir = B_DIRECTION.find((d) => d.id === s.direction)!;
  const palette = s.palette === "brand" ? `my brand colours: ${s.brand || "[hex codes]"}` : `${pick(B_PALETTE, s.palette)!.label} (${pick(B_PALETTE, s.palette)!.hint})`;
  const intro =
    s.target === "code"
      ? `Design and build one finished static graphic as a single self-contained HTML file (inline SVG/CSS, no external images unless I attach them), sized exactly ${fmt.hint.replace(/ /g, "")} px, then export it to PNG with a headless browser.`
      : `Create one finished static graphic at ${fmt.hint.replace(/ /g, "")} px. If you can't generate images here, give me a detailed design brief instead.`;
  return `${intro}

## Brief
${bullets([
  `Format: ${fmt.label} (${fmt.hint}).`,
  `Goal: ${pick(B_GOAL, s.goal)!.label}.`,
  `Subject: ${s.subject || "[product or subject]"}.`,
  s.audience && `Audience: ${s.audience}.`,
  `Headline: ${s.headline ? `"${s.headline}" (exact, spelled as written)` : "suggest three short options and use the strongest"}.`,
  s.cta && `Supporting copy / CTA: "${s.cta}".`,
])}

## Art direction
${bullets([
  `Direction: ${dir.label} (${dir.hint?.toLowerCase()}).`,
  `Composition: ${pick(B_COMP, s.comp)!.label.toLowerCase()}, with a clear hierarchy: headline first, subject second, CTA third.`,
  `Palette: ${palette}.`,
  `Typography: ${pick(B_TYPE, s.type)!.label.toLowerCase()}; at most two typefaces.`,
  `Image style: ${pick(B_PHOTO, s.photo)!.label.toLowerCase()}.`,
  s.texture !== "none" && `Texture: subtle ${pick(B_TEXTURE, s.texture)!.label.toLowerCase()}.`,
])}

## Rules
${bullets([
  "All text spelled exactly as given; no extra words, no fake logos.",
  "Keep text inside a 6% safe margin and readable at thumbnail size.",
  "Strong contrast between text and background (WCAG AA or better).",
  s.target === "code" && "Use real fonts from Google Fonts and check the layout at 100% before exporting.",
])}${s.notes.trim() ? `\n\n## Notes\n${s.notes.trim()}` : ""}`;
}

function BannerPreview({ s, mini }: { s: BannerState; mini?: boolean }) {
  const fmt = mini ? { r: "16 / 9" } : B_FORMAT.find((f) => f.id === s.format)!;
  const style = s.palette === "brand" && /#[0-9a-f]{3,6}/i.test(s.brand) ? { ["--b-accent" as string]: s.brand.match(/#[0-9a-f]{3,6}/i)![0] } : undefined;
  return (
    <div
      className={`bd-stage b pal-${s.palette} ty-${s.type} co-${s.comp} tx-${s.texture}${mini ? " mini" : ""}`}
      style={mini ? { aspectRatio: fmt.r, width: "100%", ...style } : { ...stageSize(fmt.r, 260), ...style }}
      aria-hidden="true"
    >
      <div className="bd-b-copy">
        <span className="mn-mono">{pick(B_GOAL, s.goal)!.label}</span>
        <b>{s.headline || "Your headline here"}</b>
        <i>{s.cta || "Learn more →"}</i>
      </div>
      <div className="bd-b-subject">
        <span>{s.subject || "Subject"}</span>
      </div>
    </div>
  );
}

export function BannerBuilder() {
  const [s, setS] = useSharedState("banner-builder", B_DEFAULT);
  const set = <K extends keyof BannerState>(k: K) => (v: BannerState[K]) => setS((p) => ({ ...p, [k]: v }));
  const prompt = useMemo(() => buildBannerPrompt(s), [s]);
  return (
    <div className="bd">
      <div className="bd-steps">
        <Step n={1} title="Who makes it?">
          <Pick label="Target" options={B_TARGET} value={s.target} onChange={set("target")} cols={2} />
        </Step>
        <Step n={2} title="Pick a direction" hint="Each direction sets the art-direction steps below.">
          <div className="bd-dirs" role="radiogroup" aria-label="Direction">
            {B_DIRECTION.map((d) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={s.direction === d.id}
                className="bd-opt bd-dir"
                onClick={() => setS((p) => ({ ...p, direction: d.id, ...d.set }))}
              >
                <BannerPreview mini s={{ ...s, ...d.set, headline: s.headline || d.sample }} />
                <b>{d.label}</b>
                <span>{d.hint}</span>
              </button>
            ))}
          </div>
        </Step>
        <Step n={3} title="What are we designing?">
          <div className="bd-row">
            <Field label="Product or subject" value={s.subject} onChange={set("subject")} placeholder="Noise-cancelling earbuds" />
            <Field label="Audience" value={s.audience} onChange={set("audience")} placeholder="Remote workers, 25–40" />
          </div>
          <div className="bd-row">
            <Field label="Headline (exact)" value={s.headline} onChange={set("headline")} placeholder="Leave blank for suggestions" />
            <Field label="Supporting copy / CTA" value={s.cta} onChange={set("cta")} placeholder="Pre-order today" />
          </div>
          <Pick label="Format" options={B_FORMAT} value={s.format} onChange={set("format")} />
          <Pick label="Goal" options={B_GOAL} value={s.goal} onChange={set("goal")} cols={3} />
        </Step>
        <Step n={4} title="Composition">
          <Pick label="Composition" options={B_COMP} value={s.comp} onChange={set("comp")} cols={3} />
        </Step>
        <Step n={5} title="Palette & type">
          <Pick label="Palette" options={B_PALETTE} value={s.palette} onChange={set("palette")} />
          {s.palette === "brand" && <Field label="Hex codes" value={s.brand} onChange={set("brand")} placeholder="#e5480f, #0b0b0a" />}
          <Pick label="Typography" options={B_TYPE} value={s.type} onChange={set("type")} cols={3} />
        </Step>
        <Step n={6} title="Image style & texture">
          <Pick label="Image style" options={B_PHOTO} value={s.photo} onChange={set("photo")} cols={3} />
          <Pick label="Texture" options={B_TEXTURE} value={s.texture} onChange={set("texture")} cols={3} />
        </Step>
        <Step n={7} title="Anything else?">
          <Field label="Notes" area value={s.notes} onChange={set("notes")} placeholder="Logo placement, references, things to avoid…" />
        </Step>
      </div>
      <OutputPanel
        title={`${B_DIRECTION.find((d) => d.id === s.direction)!.label} · ${B_FORMAT.find((f) => f.id === s.format)!.label}`}
        summary={`${pick(B_COMP, s.comp)!.label}, ${pick(B_PALETTE, s.palette)!.label.toLowerCase()} palette, ${pick(B_TYPE, s.type)!.label.toLowerCase()}.`}
        preview={<BannerPreview s={s} />}
        prompt={prompt}
        file="banner-prompt.md"
        onReset={() => setS(B_DEFAULT)}
        target={s.target === "code" ? "Claude or Claude Code" : "ChatGPT or Gemini (attach your logo there)"}
      />
    </div>
  );
}
