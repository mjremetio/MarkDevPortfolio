import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Bot,
  Boxes,
  Check,
  Copy,
  Github,
  LayoutGrid,
  List,
  Package,
  Plug,
  Puzzle,
  Search,
  Settings,
  Terminal,
  TrendingUp,
  Webhook,
  type LucideIcon,
} from "lucide-react";

/**
 * The Claude Code catalog and trending board inside the Playbook. Data comes
 * from Claude Code Templates (aitmpl.com, MIT, github.com/davila7/claude-code-templates),
 * synced daily by scripts/sync-aitmpl.mjs into /data/aitmpl/*.json.
 */

export const CC_TYPES: { id: string; label: string; one: string; flag: string; icon: LucideIcon; blurb: string }[] = [
  { id: "skills", label: "Skills", one: "skill", flag: "skill", icon: Boxes, blurb: "Packaged know-how Claude loads when a task calls for it: design, testing, docs, security and more." },
  { id: "agents", label: "Agents", one: "agent", flag: "agent", icon: Bot, blurb: "Subagents with their own role and tools, for reviews, research, refactors and specialist work." },
  { id: "commands", label: "Commands", one: "command", flag: "command", icon: Terminal, blurb: "Slash commands that run a repeatable prompt: generate tests, audit dependencies, write docs." },
  { id: "settings", label: "Settings", one: "setting", flag: "setting", icon: Settings, blurb: "Ready settings.json fragments: permissions, models, providers, status lines and timeouts." },
  { id: "hooks", label: "Hooks", one: "hook", flag: "hook", icon: Webhook, blurb: "Scripts that run on Claude Code events: format on save, block risky commands, notify, log." },
  { id: "mcps", label: "MCPs", one: "MCP server", flag: "mcp", icon: Plug, blurb: "MCP server configs that connect Claude to databases, browsers, design tools and APIs." },
  { id: "mods", label: "Mods", one: "mod", flag: "mod", icon: Puzzle, blurb: "Function-hook mods that change how Claude Code behaves, from guardrails to UI tweaks." },
  { id: "plugins", label: "Plugins", one: "plugin", flag: "plugin", icon: Package, blurb: "Bundles of skills, agents, commands and hooks you install in one go." },
];

type Item = { n: string; c: string; d: string; dl: number; p: string };
type Catalog = { updated: string; source: string; repo: string; types: Record<string, Item[]> };
type Meta = { updated: string; counts: Record<string, number> };

const cache: Record<string, Promise<unknown>> = {};
/** Files read live from upstream GitHub (refreshed there daily), with the
 * copy bundled at build time as the fallback. */
const LIVE: Record<string, string> = {
  "trending.json": "https://raw.githubusercontent.com/davila7/claude-code-templates/main/docs/trending-data.json",
};
const getJson = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  });
function useJson<T>(file: string, enabled = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    cache[file] ??= LIVE[file]
      ? getJson(LIVE[file])
          .then((d) => {
            if (!d || typeof d !== "object" || !("trending" in d) || !("installers" in d)) throw new Error("shape");
            return d;
          })
          .catch(() => getJson(`/data/aitmpl/${file}`))
      : getJson(`/data/aitmpl/${file}`);
    cache[file].then(
      (d) => live && setData(d as T),
      () => {
        delete cache[file];
        if (live) setError(true);
      },
    );
    return () => {
      live = false;
    };
  }, [file, enabled]);
  return { data, error };
}
export const useCatalogMeta = () => useJson<Meta>("meta.json").data;

const UPPER = new Set(["ui", "ux", "api", "mcp", "ai", "sql", "aws", "gcp", "seo", "css", "html", "js", "ts", "pdf", "llm", "qa", "ci", "cd", "ios", "db", "cli", "jwt", "url", "rag", "ml", "gpu", "k8s", "tdd", "ddd", "pr", "prd", "ux", "a11y", "n8n"]);
export const title = (name: string) =>
  name
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => (UPPER.has(w.toLowerCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
const fmt = (n: number) => n.toLocaleString("en-US");
const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n));
const slugPath = (p: string) => p.replace(/\.(md|json)$/, "");
const install = (type: string, p: string) => `npx claude-code-templates@latest --${CC_TYPES.find((t) => t.id === type)!.flag} ${slugPath(p)}`;
const aitmplUrl = (type: string, it: Item) => `https://www.aitmpl.com/component/${type}/${it.c}/${it.n}`;
const sourceUrl = (type: string, p: string) =>
  `https://github.com/davila7/claude-code-templates/${/\.(md|json)$/.test(p) ? "blob" : "tree"}/main/cli-tool/components/${type}/${p}`;

function Credit({ updated }: { updated?: string }) {
  const d = updated ? new Date(updated) : null;
  return (
    <p className="cc-credit mn-mono">
      Data from{" "}
      <a href="https://www.aitmpl.com" target="_blank" rel="noopener noreferrer">
        Claude Code Templates
      </a>{" "}
      (MIT) · from GitHub, refreshed daily{d && !Number.isNaN(d.getTime()) ? ` · updated ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : ""}
    </p>
  );
}

function CopyCmd({ cmd }: { cmd: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1500);
    return () => window.clearTimeout(t);
  }, [done]);
  return (
    <div className="cc-install">
      <code>{cmd}</code>
      <button onClick={() => navigator.clipboard?.writeText(cmd).then(() => setDone(true), () => {})} aria-label="Copy install command">
        {done ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </div>
  );
}

// ───────────────────────────── catalog list + detail ─────────────────────────────

export function CatalogView({
  type,
  item,
  go,
  query,
  setQuery,
}: {
  type: string;
  item: string;
  go: (hash: string) => void;
  query: string;
  setQuery: (v: string) => void;
}) {
  const T = CC_TYPES.find((t) => t.id === type) ?? CC_TYPES[0];
  const { data, error } = useJson<Catalog>("catalog.json");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<"popular" | "az">("popular");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [limit, setLimit] = useState(48);
  useEffect(() => {
    setCat("all");
    setLimit(48);
  }, [type]);
  useEffect(() => setLimit(48), [query, cat, sort]);

  const items = data?.types[T.id] ?? [];
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of items) m.set(it.c, (m.get(it.c) ?? 0) + 1);
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [items]);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = useMemo(() => {
    const list = items.filter(
      (it) => (cat === "all" || it.c === cat) && words.every((w) => `${it.n} ${it.c} ${it.d}`.toLowerCase().includes(w)),
    );
    return sort === "az" ? [...list].sort((a, b) => a.n.localeCompare(b.n)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, cat, sort, query]);
  const Icon = T.icon;

  if (error) return <p className="lp-empty">Couldn't load the catalog. Check your connection and reload.</p>;

  const it = item ? items.find((x) => slugPath(x.p) === item) : undefined;
  if (item) {
    if (!data) return <p className="lp-empty">Loading…</p>;
    if (!it) return <p className="lp-empty">That component isn't in the catalog any more.</p>;
    return (
      <article className="lp-detail">
        <nav className="lp-crumbs mn-mono" aria-label="Breadcrumb">
          <button onClick={() => go("")}>playbook</button>
          <span>/</span>
          <button onClick={() => go(`cc/${T.id}`)}>{T.id}</button>
          <span>/</span>
          <span>{it.c}</span>
          <span>/</span>
          <b>{title(it.n)}</b>
        </nav>
        <div className="lp-detail-grid">
          <div className="lp-detail-main">
            <header className="lp-detail-head">
              <span className="lp-tile" aria-hidden="true">
                <Icon size={22} />
              </span>
              <div>
                <h1>{title(it.n)}</h1>
                <p className="lp-chips">
                  <span className="lp-chip mn-mono">{it.c}</span>
                  <span className="lp-chip lp-chip-meta mn-mono">
                    <ArrowDown size={11} /> {fmt(it.dl)}
                  </span>
                </p>
              </div>
            </header>
            <div className="lp-body">
              <p>{it.d || "No description yet."}</p>
              <div className="lp-list">
                <h4 className="mn-mono">Install</h4>
                <CopyCmd cmd={install(T.id, it.p)} />
              </div>
              <p className="cc-note">
                Installs into your project's <code>.claude/</code> folder. Read what a {T.one} does before you install it: it can change how
                Claude Code behaves.
              </p>
            </div>
          </div>
          <aside className="lp-about">
            <h2 className="mn-mono">About</h2>
            <p>{T.blurb}</p>
            <dl>
              <div>
                <dt>Type</dt>
                <dd>
                  <button onClick={() => go(`cc/${T.id}`)}>{T.label}</button>
                </dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{it.c}</dd>
              </div>
              <div>
                <dt>Downloads</dt>
                <dd>{fmt(it.dl)}</dd>
              </div>
            </dl>
            <a className="lp-copy" href={aitmplUrl(T.id, it)} target="_blank" rel="noopener noreferrer">
              View on aitmpl.com <ArrowUpRight size={15} />
            </a>
            <a className="lp-copy" href={sourceUrl(T.id, it.p)} target="_blank" rel="noopener noreferrer">
              <Github size={15} /> Source on GitHub
            </a>
            <Credit updated={data.updated} />
          </aside>
        </div>
      </article>
    );
  }

  return (
    <>
      <section className="lp-banner">
        <span className="lp-tile lg" aria-hidden="true">
          <Icon size={30} />
        </span>
        <div>
          <h1>
            {data ? fmt(items.length) : "…"} Claude Code {T.label}
          </h1>
          <p>{T.blurb}</p>
          <Credit updated={data?.updated} />
        </div>
      </section>
      <div className="lp-toolbar">
        <label className="lp-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${T.label.toLowerCase()}…`}
            aria-label={`Search ${T.label.toLowerCase()}`}
          />
        </label>
        <select className="lp-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="all">All categories</option>
          {cats.map(([c, n]) => (
            <option key={c} value={c}>
              {c} ({n})
            </option>
          ))}
        </select>
        <div className="lp-seg" role="group" aria-label="Layout">
          <button aria-pressed={layout === "grid"} onClick={() => setLayout("grid")} aria-label="Grid view">
            <LayoutGrid size={16} />
          </button>
          <button aria-pressed={layout === "list"} onClick={() => setLayout("list")} aria-label="List view">
            <List size={16} />
          </button>
        </div>
        <label className="lp-sort">
          <span className="mn-mono">Sort by</span>
          <select className="lp-select" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="popular">Most popular</option>
            <option value="az">A → Z</option>
          </select>
        </label>
      </div>
      <p className="lp-count mn-mono" role="status">
        {data ? `${fmt(shown.length)} components${query.trim() ? ` match “${query.trim()}”` : ""}` : "Loading the catalog…"}
      </p>
      {data && shown.length === 0 && <p className="lp-empty">Nothing matches. Try another word or category.</p>}
      <ul className={`lp-cards ${layout}`}>
        {shown.slice(0, limit).map((x) => (
          <li key={x.p}>
            <a
              className="lp-card"
              href={`#cc/${T.id}/${slugPath(x.p)}`}
              onClick={(e) => {
                e.preventDefault();
                go(`cc/${T.id}/${slugPath(x.p)}`);
              }}
            >
              <span className="lp-tile" aria-hidden="true">
                <Icon size={19} />
              </span>
              <span className="lp-card-t">
                <b className="mn-mono">{title(x.n)}</b>
                <span className="lp-card-d">{x.d}</span>
                <span className="lp-chips">
                  <span className="lp-chip mn-mono">{x.c}</span>
                  <span className="lp-chip lp-chip-meta mn-mono">
                    <ArrowDown size={11} /> {fmt(x.dl)}
                  </span>
                </span>
              </span>
              <ArrowUpRight className="lp-card-go" size={16} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      {shown.length > limit && (
        <div className="cc-more">
          <button className="mn-btn" onClick={() => setLimit((l) => l + 48)}>
            Show more · {fmt(shown.length - limit)} left
          </button>
        </div>
      )}
    </>
  );
}

// ───────────────────────────── trending ─────────────────────────────

type Row = {
  name: string;
  category: string;
  path: string;
  downloadsMonth?: number;
  downloadsTotal: number;
  installersWeek: number;
  installersPrevWeek: number;
  type?: string;
  id?: string;
};
type Trending = {
  lastUpdated: string;
  globalStats: { totalComponents: number; totalDownloads: number; weeklyDownloads: number; totalCountries: number };
  topCountries: { code: string; name: string; flag: string; downloads: number; percentage: number }[];
  trending: Record<string, Row[]>;
  chartData: { dates: string[]; series: Record<string, number[]> };
  clientSplit: { since: string; totals: Record<string, number>; agents: { name: string; downloads: number }[]; entrypoints?: { name: string; downloads: number }[] };
  installers: { asOf: string; total: number; monthly: { month: string; new: number }[]; activeWeek: number; activePrevWeek: number; returningWeek: number; addedThisMonth: number };
  rising: Row[];
};

const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
const signed = (n: number) => `${n > 0 ? "+" : ""}${n}%`;
const typeOf = (r: Row, tab: string) => {
  if (tab !== "all") return tab;
  const pre = (r.id ?? "").split("-")[0];
  return CC_TYPES.find((t) => t.flag === pre)?.id;
};

function Chart({ data }: { data: Trending["chartData"] }) {
  const keys = CC_TYPES.map((t) => t.id).filter((k) => data.series[k]);
  const W = 640;
  const H = 180;
  const max = Math.max(1, ...keys.flatMap((k) => data.series[k]));
  const n = data.dates.length;
  const top = [...keys].sort((a, b) => data.series[b][n - 1] - data.series[a][n - 1]).slice(0, 4);
  const line = (k: string) =>
    data.series[k].map((v, i) => `${i ? "L" : "M"}${((i / (n - 1)) * W).toFixed(1)},${(H - (v / max) * (H - 8)).toFixed(1)}`).join(" ");
  return (
    <figure className="cc-chart">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Downloads over the last 30 days by type">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} className="cc-grid" />
        ))}
        {top.map((k, i) => (
          <path key={k} d={line(k)} className={`cc-line s${i}`} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <figcaption className="mn-mono">
        {top.map((k, i) => (
          <span key={k}>
            <i className={`s${i}`} /> {CC_TYPES.find((t) => t.id === k)?.label} {short(data.series[k][n - 1])}
          </span>
        ))}
        <span className="cc-chart-range">
          {data.dates[0]} → {data.dates[n - 1]} · cumulative downloads
        </span>
      </figcaption>
    </figure>
  );
}

export function TrendingView({ go }: { go: (hash: string) => void }) {
  const { data, error } = useJson<Trending>("trending.json");
  const [tab, setTab] = useState("all");
  const [mode, setMode] = useState<"components" | "clients">("components");
  if (error) return <p className="lp-empty">Couldn't load the trending data. Reload to try again.</p>;
  if (!data) return <p className="lp-empty">Loading trending…</p>;
  const I = data.installers;
  const lastMonth = I.monthly[I.monthly.length - 1];
  const tabs = ["all", ...CC_TYPES.map((t) => t.id).filter((t) => data.trending[t]?.length)];
  const rows = (data.trending[tab] ?? []).filter((r) => typeOf(r, tab));
  const monthName = lastMonth ? new Date(`${lastMonth.month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }) : "";
  const maxRise = Math.max(1, ...data.rising.map((r) => r.installersWeek));
  const totals = data.clientSplit.totals;
  const sumClients = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
  const maxAgent = Math.max(1, ...data.clientSplit.agents.map((a) => a.downloads));
  const open = (r: Row, t: string) => go(`cc/${t}/${r.path}`);

  return (
    <div className="cc-trend">
      <section className="lp-banner">
        <span className="lp-tile lg" aria-hidden="true">
          <TrendingUp size={30} />
        </span>
        <div>
          <h1>Trending components</h1>
          <p>What developers install with Claude Code, and what is growing this week.</p>
          <Credit updated={data.lastUpdated.replace(/Z+$/, "Z").replace("+00:00Z", "Z")} />
        </div>
      </section>

      <div className="cc-wrap">
        <section className="cc-hero">
          <div>
            <b>{fmt(I.total)}</b>
            <span>unique installers since Aug 2025</span>
          </div>
          {lastMonth && (
            <span className="cc-pill mn-mono">
              +{fmt(lastMonth.new)} new in {monthName}
            </span>
          )}
        </section>
        <div className="cc-stats">
          <div>
            <b>{fmt(I.activeWeek)}</b>
            <span>Active installers, last 7 days</span>
            <em className={I.activeWeek >= I.activePrevWeek ? "up" : "down"}>{signed(pct(I.activeWeek, I.activePrevWeek))} vs previous 7 days</em>
          </div>
          <div>
            <b>{I.activeWeek ? Math.round((I.returningWeek / I.activeWeek) * 100) : 0}%</b>
            <span>Came back after an earlier install</span>
          </div>
          <div>
            <b>{short(data.globalStats.weeklyDownloads)}</b>
            <span>Installs this week</span>
          </div>
          <div>
            <b>{fmt(I.addedThisMonth)}</b>
            <span>Components added this month</span>
          </div>
        </div>

        <div className="lp-seg cc-mode" role="tablist" aria-label="View">
          <button role="tab" aria-selected={mode === "components"} aria-pressed={mode === "components"} onClick={() => setMode("components")}>
            Components
          </button>
          <button role="tab" aria-selected={mode === "clients"} aria-pressed={mode === "clients"} onClick={() => setMode("clients")}>
            Agents vs humans
          </button>
        </div>

        {mode === "clients" ? (
          <section className="cc-card">
            <header className="cc-card-h">
              <h2 className="mn-mono">Who installs</h2>
              <span className="mn-mono">since {data.clientSplit.since}</span>
            </header>
            <div className="cc-split" aria-label="Installs by client">
              {Object.entries(totals).map(([k, v]) => (
                <span key={k} className={`cc-split-${k}`} style={{ flexGrow: v }} title={`${k}: ${fmt(v)}`} />
              ))}
            </div>
            <ul className="cc-legend mn-mono">
              {Object.entries(totals).map(([k, v]) => (
                <li key={k}>
                  <i className={`cc-split-${k}`} /> {k === "nonInteractive" ? "non-interactive" : k} · {Math.round((v / sumClients) * 100)}%
                </li>
              ))}
            </ul>
            <h3 className="mn-mono cc-sub">Agents that install</h3>
            <ul className="cc-bars">
              {data.clientSplit.agents.map((a) => (
                <li key={a.name}>
                  <span>{a.name}</span>
                  <span className="cc-bar">
                    <i style={{ width: `${(a.downloads / maxAgent) * 100}%` }} />
                  </span>
                  <b className="mn-mono">{fmt(a.downloads)}</b>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <>
            {data.rising.length > 0 && (
              <section className="cc-card">
                <header className="cc-card-h">
                  <h2 className="mn-mono">Rising this week</h2>
                  <span className="mn-mono">unique installers, last 7 days vs the 7 before</span>
                </header>
                <ul className="cc-rising">
                  {data.rising.map((r) => {
                    const t = r.type ?? "skills";
                    const Icon = CC_TYPES.find((x) => x.id === t)?.icon ?? Boxes;
                    return (
                      <li key={r.path}>
                        <button onClick={() => open(r, t)}>
                          <span className="lp-tile sm" aria-hidden="true">
                            <Icon size={15} />
                          </span>
                          <span className="cc-rising-t">
                            <b>{title(r.name)}</b>
                            <span className="mn-mono">{r.category}</span>
                          </span>
                          <span className="cc-rising-bar">
                            <span className="cc-bar">
                              <i className="prev" style={{ width: `${(r.installersPrevWeek / maxRise) * 100}%` }} />
                              <i style={{ width: `${(r.installersWeek / maxRise) * 100}%` }} />
                            </span>
                            <span className="mn-mono">
                              {r.installersPrevWeek} → {r.installersWeek} installers
                            </span>
                          </span>
                          <span className="cc-pill up mn-mono">{signed(pct(r.installersWeek, r.installersPrevWeek))}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <section className="cc-card">
              <header className="cc-card-h">
                <h2 className="mn-mono">Downloads by type</h2>
              </header>
              <Chart data={data.chartData} />
            </section>

            <section className="cc-card">
              <header className="cc-card-h">
                <h2 className="mn-mono">Top countries</h2>
                <span className="mn-mono">{data.globalStats.totalCountries} countries</span>
              </header>
              <ol className="cc-countries">
                {data.topCountries.map((c, i) => (
                  <li key={c.code}>
                    <span className="cc-rank mn-mono">{i + 1}</span>
                    <span className="cc-flag" aria-hidden="true">
                      {c.flag}
                    </span>
                    <span className="cc-country">
                      <b>{c.name}</b>
                      <span className="mn-mono">{short(c.downloads)} downloads</span>
                    </span>
                    <em className="mn-mono">{c.percentage}%</em>
                  </li>
                ))}
              </ol>
            </section>

            <div className="cc-tabs" role="tablist" aria-label="Component type">
              {tabs.map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} className="pl-chip mn-mono" onClick={() => setTab(t)}>
                  {t === "all" ? "All" : CC_TYPES.find((x) => x.id === t)?.label}
                </button>
              ))}
            </div>
            <div className="cc-table" role="table" aria-label="Most installed this week">
              <div className="cc-tr cc-th mn-mono" role="row">
                <span role="columnheader">Rank</span>
                <span role="columnheader">Component</span>
                <span role="columnheader">Installers 7d</span>
                <span role="columnheader">vs prev 7d</span>
                <span role="columnheader">Month</span>
                <span role="columnheader">Total</span>
              </div>
              {rows.map((r, i) => {
                const t = typeOf(r, tab)!;
                const Icon = CC_TYPES.find((x) => x.id === t)?.icon ?? Boxes;
                const change = pct(r.installersWeek, r.installersPrevWeek);
                const rising = change >= 50 && r.installersWeek >= 20;
                return (
                  <button key={r.id ?? r.path} className="cc-tr" role="row" onClick={() => open(r, t)}>
                    <span role="cell">
                      <span className={`cc-rank mn-mono r${i + 1}`}>{i + 1}</span>
                    </span>
                    <span role="cell" className="cc-comp">
                      <span className="lp-tile sm" aria-hidden="true">
                        <Icon size={15} />
                      </span>
                      <span>
                        <b>
                          {title(r.name)}
                          {rising && <span className="cc-rise mn-mono">↑ rising</span>}
                        </b>
                        <span className="lp-chip mn-mono">{r.category}</span>
                      </span>
                    </span>
                    <span role="cell" className="cc-num">
                      <b>{fmt(r.installersWeek)}</b>
                    </span>
                    <span role="cell" className={`cc-num ${change >= 0 ? "up" : "down"}`}>
                      {signed(change)}
                    </span>
                    <span role="cell" className="cc-num">
                      {short(r.downloadsMonth ?? 0)}
                    </span>
                    <span role="cell" className="cc-num">
                      {short(r.downloadsTotal)}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
