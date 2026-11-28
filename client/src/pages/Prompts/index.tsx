import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Check, Copy, Download, Moon, Pause, Play, Search, Shuffle, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { usePageMeta } from "@/hooks/usePageMeta";
import { PaletteButton } from "@/components/CommandPalette";
import { MobileMenu, NavMenus, SupportButton } from "@/components/SiteNav";
import { FIX_GROUPS, FIX_PROMPTS } from "./fixPrompts";
import { BannerBuilder, VideoBuilder } from "./builders";
import { ResumeBuilder } from "./resumeBuilder";
import { SvgStudio } from "./svgStudio";
import { MOTIONS } from "./motionData";
import { MotionLibrary, motionPrompt } from "./motionLibrary";
import { ClaudeMdBuilder } from "./claudeMdBuilder";
import { PromptImprover } from "./promptImprover";
import { LandingBuilder } from "./landingBuilder";
import { ColourStudio } from "./colourStudio";
import { LIBS, type Lib } from "./libraries";
import { CopyButton, PromptCard, PromptOfTheDay, SavedTab, useFavs, type SavedExtra } from "./promptKit";
import "../Home/minimal.css";
import "./prompts.css";

/**
 * Prompt library: original coding prompts, a credited index of the MIT-licensed
 * awesome-opus5-5-videos collection, and a CC0 sound-effects pack. The video
 * and sound data are static JSON in /public/data, fetched only when their tab opens.
 */

interface VideoPrompt {
  id: string;
  title: string;
  author: string;
  authorUrl: string | null;
  postUrl: string | null;
  category: string;
  tags: string[];
  prompt: string;
  partial: boolean;
  poster: string | null;
  remakeUrl: string | null;
  added?: string;
}
interface Sound {
  id: string;
  name: string;
  group: string;
  file: string;
  duration: number;
  source: string;
  license: string;
}

const TABS = [
  { id: "coding", label: "Coding", group: "Libraries" },
  { id: "uiux", label: "UI/UX", group: "Libraries" },
  { id: "image", label: "Image", group: "Libraries" },
  { id: "writing", label: "Writing", group: "Libraries" },
  { id: "data", label: "Data & SQL", group: "Libraries" },
  { id: "automation", label: "Automation", group: "Libraries" },
  { id: "fixes", label: "Fix-it", group: "Libraries" },
  { id: "claude-md", label: "CLAUDE.md", group: "Builders" },
  { id: "improve", label: "Prompt improver", group: "Builders" },
  { id: "landing-builder", label: "Landing page", group: "Builders" },
  { id: "colours", label: "Colours & fonts", group: "Builders" },
  { id: "video-builder", label: "Video builder", group: "Builders" },
  { id: "banner-builder", label: "Banner builder", group: "Builders" },
  { id: "resume-builder", label: "Resume builder", group: "Builders" },
  { id: "svg-builder", label: "SVG studio", group: "Builders" },
  { id: "motion", label: "Motion", group: "Media" },
  { id: "videos", label: "Video", group: "Media" },
  { id: "sounds", label: "Sound effects", group: "Media" },
  { id: "saved", label: "Saved", group: "Yours" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const VIDEO_CATS: Record<string, string> = {
  motion: "Motion graphics",
  "3d": "3D scenes",
  explainer: "Explainers",
  interactive: "Games & interactive",
};
const VIDEO_PAGE = 24;
const VIDEO_COUNT = __SITE_COUNTS__.videoPrompts;
const SOUND_COUNT = __SITE_COUNTS__.sounds;

const fetchJson = <T,>(url: string) => fetch(url).then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(r.status)));

const matches = (q: string, ...fields: (string | undefined)[]) => {
  if (!q) return true;
  const hay = fields.join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
};

function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="pl-chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="pl-chip mn-mono"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <span>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Search field; press "/" anywhere on the page to focus it. */
function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)
        return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <label className="pl-search">
      <Search size={16} aria-hidden="true" />
      <input
        ref={ref}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        onKeyDown={(e) => e.key === "Escape" && (onChange(""), e.currentTarget.blur())}
      />
      <kbd className="mn-mono" aria-hidden="true">
        /
      </kbd>
    </label>
  );
}

// ───────────────────────────── coding ─────────────────────────────

function LibraryTab({ lib }: { lib: Lib }) {
  const { prompts, categories, noun } = lib;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const list = prompts.filter(
    (p) => (cat === "all" || p.category === cat) && matches(q, p.title, p.summary, p.prompt, p.tags.join(" ")),
  );
  return (
    <>
      <div className="pl-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder={`Search ${noun} prompts`} />
        <Chips
          label="Category"
          value={cat}
          onChange={setCat}
          options={[
            { value: "all", label: "All", count: prompts.length },
            ...categories.map((c) => ({
              value: c,
              label: c,
              count: prompts.filter((p) => p.category === c).length,
            })),
          ]}
        />
      </div>
      <p className="pl-count mn-mono">{list.length} prompts</p>
      <ul className="pl-code mn-list">
        {list.map((p) => (
          <PromptCard key={p.id} p={p} lib={lib} />
        ))}
      </ul>
      {list.length === 0 && <p className="pl-empty">Nothing matches that search.</p>}
    </>
  );
}

// ───────────────────────────── videos ─────────────────────────────

function VideoTab() {
  const { data, isError, isLoading } = useQuery({
    queryKey: ["/data/video-prompts.json"],
    queryFn: () => fetchJson<{ videos: VideoPrompt[] }>("/data/video-prompts.json"),
  });
  const videos = useMemo(() => data?.videos ?? [], [data]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<"new" | "short" | "long">("new");
  const [shown, setShown] = useState(VIDEO_PAGE);
  const [pick, setPick] = useState<VideoPrompt | null>(null);
  useEffect(() => {
    setShown(VIDEO_PAGE);
    setPick(null);
  }, [q, cat, sort]);

  const list = useMemo(() => {
    const out = videos.filter(
      (v) => (cat === "all" || v.category === cat) && matches(q, v.title, v.author, v.prompt, v.tags.join(" ")),
    );
    if (sort !== "new") out.sort((a, b) => (sort === "short" ? 1 : -1) * (a.prompt.length - b.prompt.length));
    return out;
  }, [videos, q, cat, sort]);

  if (isLoading) return <p className="pl-empty mn-mono">Loading {VIDEO_COUNT} video prompts…</p>;
  if (isError) return <p className="pl-empty">Couldn't load the video library. Try refreshing.</p>;

  return (
    <>
      <div className="pl-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search prompts, titles or creators" />
        <Chips
          label="Category"
          value={cat}
          onChange={setCat}
          options={[
            { value: "all", label: "All", count: videos.length },
            ...Object.entries(VIDEO_CATS).map(([value, label]) => ({
              value,
              label,
              count: videos.filter((v) => v.category === value).length,
            })),
          ]}
        />
        <Chips
          label="Sort"
          value={sort}
          onChange={setSort}
          options={[
            { value: "new", label: "Newest" },
            { value: "short", label: "Shortest prompt" },
            { value: "long", label: "Longest prompt" },
          ]}
        />
        <button
          type="button"
          className="pl-chip mn-mono"
          disabled={list.length === 0}
          onClick={() => setPick(list[Math.floor(Math.random() * list.length)])}
        >
          <Shuffle size={13} /> Surprise me
        </button>
      </div>
      <p className="pl-count mn-mono">
        {pick ? (
          <>
            Random pick ·{" "}
            <button type="button" className="pl-reset mn-mono" onClick={() => setPick(null)}>
              back to all {list.length}
            </button>
          </>
        ) : (
          `${list.length} videos`
        )}
      </p>
      <ul className="pl-videos mn-list">
        {(pick ? [pick] : list.slice(0, shown)).map((v) => (
          <li key={v.id} className="pl-card pl-video">
            <a
              className="pl-poster"
              href={v.postUrl ?? v.remakeUrl ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Watch “${v.title}” by @${v.author}`}
            >
              {v.poster ? <img src={v.poster} alt="" loading="lazy" decoding="async" /> : <span />}
              <Play size={22} aria-hidden="true" />
            </a>
            <div className="pl-meta mn-mono">
              {VIDEO_CATS[v.category] ?? v.category}
              {v.tags.length > 0 && ` · ${v.tags.slice(0, 2).join(", ")}`}
            </div>
            <h3>{v.title}</h3>
            <p className="pl-by">
              by{" "}
              {v.authorUrl ? (
                <a href={v.authorUrl} target="_blank" rel="noopener noreferrer">
                  @{v.author}
                </a>
              ) : (
                `@${v.author}`
              )}
              {v.partial && <span className="pl-flag mn-mono">Partial prompt</span>}
            </p>
            <details className="pl-prompt">
              <summary className="mn-mono">Read prompt</summary>
              <pre>{v.prompt}</pre>
            </details>
            <div className="pl-actions">
              <CopyButton text={v.prompt} />
              {v.postUrl && (
                <a className="pl-link mn-mono" href={v.postUrl} target="_blank" rel="noopener noreferrer">
                  Original <ArrowUpRight size={13} />
                </a>
              )}
              {v.remakeUrl && (
                <a className="pl-link mn-mono" href={v.remakeUrl} target="_blank" rel="noopener noreferrer">
                  Remake <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="pl-empty">Nothing matches that search.</p>}
      {!pick && shown < list.length && (
        <button className="mn-btn pl-more" onClick={() => setShown((n) => n + VIDEO_PAGE)}>
          Show more ({list.length - shown} left)
        </button>
      )}
      <p className="pl-credit">
        Videos and prompts belong to their creators; each card links to the original post. Index compiled from{" "}
        <a href="https://github.com/yihui-dev/awesome-opus5-5-videos" target="_blank" rel="noopener noreferrer">
          awesome-opus5-5-videos
        </a>{" "}
        (MIT).
      </p>
    </>
  );
}

// ───────────────────────────── fix-it ─────────────────────────────

function FixTab() {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string>("all");
  const list = FIX_PROMPTS.filter(
    (f) => (group === "all" || f.group === group) && matches(q, f.problem, f.cause, f.prompt),
  );
  const groups = FIX_GROUPS.map((g) => [g, list.filter((f) => f.group === g)] as const).filter(([, l]) => l.length);
  return (
    <>
      <p className="pl-tip">
        First render of a code-made video look off? Paste the matching follow-up into the same Claude Code chat.
      </p>
      <div className="pl-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Describe the problem (sync, captions, stutter…)" />
        <Chips
          label="Problem area"
          value={group}
          onChange={setGroup}
          options={[
            { value: "all", label: "All", count: FIX_PROMPTS.length },
            ...FIX_GROUPS.map((g) => ({ value: g, label: g, count: FIX_PROMPTS.filter((f) => f.group === g).length })),
          ]}
        />
      </div>
      {groups.map(([g, items]) => (
        <section key={g} className="pl-group">
          <h3 className="mn-mono">
            {g} <span>{items.length}</span>
          </h3>
          <ul className="pl-fixes mn-list">
            {items.map((f) => (
              <li key={f.id} id={f.id} className="pl-fix">
                <div>
                  <h4>{f.problem}</h4>
                  <p className="pl-summary">
                    <span className="mn-mono">Why:</span> {f.cause}
                  </p>
                </div>
                <div className="pl-fix-body">
                  <p>{f.prompt}</p>
                  <CopyButton text={f.prompt} label="Copy fix" countKey={`fixes:${f.id}`} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 && <p className="pl-empty">No fixes match that search.</p>}
      <p className="pl-credit">The prompts here are written for this site and free to copy.</p>
    </>
  );
}

// ───────────────────────────── sounds ─────────────────────────────

function SoundTab() {
  const { data: sounds = [], isError, isLoading } = useQuery({
    queryKey: ["/data/sounds.json"],
    queryFn: () => fetchJson<Sound[]>("/data/sounds.json"),
  });
  const [q, setQ] = useState("");
  const [src, setSrc] = useState<"all" | "library" | "original">("all");
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = (s: Sound) => {
    if (!audio.current) {
      audio.current = new Audio();
      audio.current.onended = () => setPlaying(null);
    }
    const a = audio.current;
    if (playing === s.id) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = s.file;
    a.currentTime = 0;
    a.play().then(() => setPlaying(s.id), () => setPlaying(null));
  };

  const isOriginal = (s: Sound) => s.source.includes("original");
  const groups = useMemo(() => {
    const out = new Map<string, Sound[]>();
    for (const s of sounds) {
      if (src === "library" && isOriginal(s)) continue;
      if (src === "original" && !isOriginal(s)) continue;
      if (!matches(q, s.name, s.group, s.id)) continue;
      out.set(s.group, [...(out.get(s.group) ?? []), s]);
    }
    return Array.from(out);
  }, [sounds, q, src]);

  if (isLoading) return <p className="pl-empty mn-mono">Loading sounds…</p>;
  if (isError) return <p className="pl-empty">Couldn't load the sound list. Try refreshing.</p>;

  const originals = sounds.filter(isOriginal).length;
  return (
    <>
      <div className="pl-toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="Search sounds (whoosh, click, chime…)" />
        <Chips
          label="Source"
          value={src}
          onChange={setSrc}
          options={[
            { value: "all", label: "All", count: sounds.length },
            { value: "library", label: "CC0 pack", count: sounds.length - originals },
            { value: "original", label: "Made here", count: originals },
          ]}
        />
        <a className="mn-btn primary pl-zip" href="/sounds/mark-remetio-sfx.zip" download>
          <Download size={15} /> Download all ({sounds.length})
        </a>
      </div>
      <p className="pl-tip">
        Drop a file in your video folder and tell Claude where it goes, e.g.{" "}
        <code>Play whoosh-short.mp3 on every scene change, a little quieter than the voice.</code>
      </p>
      {groups.map(([group, items]) => (
        <section key={group} className="pl-group">
          <h3 className="mn-mono">
            {group} <span>{items.length}</span>
          </h3>
          <ul className="pl-sounds mn-list">
            {items.map((s) => (
              <li key={s.id} className={playing === s.id ? "on" : undefined}>
                <button
                  type="button"
                  className="pl-play"
                  onClick={() => toggle(s)}
                  aria-label={`${playing === s.id ? "Stop" : "Play"} ${s.name}`}
                >
                  {playing === s.id ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <span className="n">{s.name}</span>
                <span className="mn-mono src">{isOriginal(s) ? "Original" : s.source}</span>
                <span className="mn-mono dur">{s.duration.toFixed(2)} s</span>
                <a className="pl-dl" href={s.file} download aria-label={`Download ${s.name}`}>
                  <Download size={15} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 && <p className="pl-empty">No sounds match that search.</p>}
      <p className="pl-credit">
        Every sound here is public domain (CC0): use it in any project, no credit needed. Many come from{" "}
        <a href="https://kenney.nl/assets" target="_blank" rel="noopener noreferrer">
          Kenney
        </a>
        &apos;s CC0 packs; the “Original” sounds were synthesised for this site.
      </p>
    </>
  );
}

// ───────────────────────────── page ─────────────────────────────

const MOTION_SAVED: SavedExtra[] = MOTIONS.map((m) => ({
  key: `motion:${m.id}`,
  name: m.name,
  group: m.cat,
  text: motionPrompt(m, "css"),
  copyLabel: "Copy prompt",
  href: "#motion",
}));

const readTab = (): TabId => {
  const h = window.location.hash.slice(1).split("?")[0];
  return (TABS.find((t) => t.id === h)?.id ?? "coding") as TabId;
};

export default function Prompts() {
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<TabId>(readTab);
  const { favs } = useFavs();
  const lib = LIBS.find((l) => l.id === tab);

  usePageMeta(
    "Prompt Library — Mark Remetio",
    "Free coding prompts for agents, RAG and LLM cost optimization, 700+ credited Claude video prompts, and a CC0 sound-effects pack.",
  );

  useEffect(() => {
    document.body.classList.add("mn-body");
    const onHash = () => setTab(readTab());
    window.addEventListener("hashchange", onHash);
    return () => {
      document.body.classList.remove("mn-body");
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  // Keep the active tab visible in the scrolling tab bar (deep links, the Open button).
  useEffect(() => {
    const el = document.getElementById(`tab-${tab}`);
    const bar = el?.parentElement;
    if (el && bar) bar.scrollLeft = el.offsetLeft - bar.clientWidth / 2 + el.clientWidth / 2;
  }, [tab]);

  const select = (id: TabId) => {
    setTab(id);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="mn ready pl">
      <header className="mn-header scrolled">
        <div className="mn-wrap">
          <a className="mn-brand" href="/">
            <i aria-hidden="true" />
            Mark Remetio
          </a>
          <nav className="mn-nav" aria-label="Primary">
            <a href="/">Home</a>
            <NavMenus current="prompts" />
          </nav>
          <div className="mn-tools">
            <SupportButton />
            <PaletteButton />
            <button
              className="mn-icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <MobileMenu />
          </div>
        </div>
      </header>

      <section className="mn-wrap pl-hero">
        <div className="mn-eyebrow mn-mono">
          <span>Prompt library</span>
          <span>Free to copy</span>
        </div>
        <h1 className="mn-display">
          Prompts that <em>actually</em> ship.
        </h1>
        <p className="mn-lede">
          Coding, UI/UX, image, writing, data and automation prompts. Builders for CLAUDE.md files, landing pages, colour palettes, videos, banners, resumes and SVGs.
          A prompt improver, a live motion library, credited Claude videos and a free sound pack. Save favourites with ♥.
        </p>
        <div className="mn-stats">
          <div className="mn-stat">
            <b>{LIBS.reduce((n, l) => n + l.prompts.length, 0)}</b>
            <span className="mn-mono">Text prompts</span>
          </div>
          <div className="mn-stat">
            <b>{VIDEO_COUNT}</b>
            <span className="mn-mono">Video prompts</span>
          </div>
          <div className="mn-stat">
            <b>{SOUND_COUNT}</b>
            <span className="mn-mono">Sound effects</span>
          </div>
        </div>
      </section>

      <main className="mn-wrap pl-main">
        <PromptOfTheDay />
        <div className="pl-tabs" role="tablist" aria-label="Library">
          {TABS.map((t, i) => [
            t.group !== TABS[i - 1]?.group && (
              <span key={`g-${t.group}`} className="pl-tabgroup mn-mono" aria-hidden="true">
                {t.group}
              </span>
            ),
            <button
              key={t.id}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              onClick={(e) => {
                select(t.id);
                e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
              }}
            >
              {t.label}
              {t.id === "saved" && favs.length > 0 && <span className="pl-tabn">{favs.length}</span>}
            </button>,
          ])}
        </div>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {lib && <LibraryTab key={lib.id} lib={lib} />}
          {tab === "claude-md" && <ClaudeMdBuilder />}
          {tab === "improve" && <PromptImprover />}
          {tab === "landing-builder" && <LandingBuilder />}
          {tab === "colours" && <ColourStudio />}
          {tab === "saved" && <SavedTab extras={MOTION_SAVED} />}
          {tab === "video-builder" && <VideoBuilder />}
          {tab === "banner-builder" && <BannerBuilder />}
          {tab === "resume-builder" && <ResumeBuilder />}
          {tab === "svg-builder" && <SvgStudio />}
          {tab === "motion" && <MotionLibrary />}
          {tab === "videos" && <VideoTab />}
          {tab === "fixes" && <FixTab />}
          {tab === "sounds" && <SoundTab />}
        </div>
      </main>

      <footer className="mn-wrap mn-footer">
        <div className="mn-footer-row mn-mono">
          <span>© {new Date().getFullYear()} Mark Remetio</span>
          <nav aria-label="Footer">
            <a href="/">Home</a>
            <a href="/learn">Playbook</a>
            <a href="/desk">3D desk</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
