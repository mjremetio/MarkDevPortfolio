/**
 * Pulls the Claude Code Templates catalog (aitmpl.com, MIT,
 * github.com/davila7/claude-code-templates) and its daily trending numbers from
 * GitHub, and writes slim copies the Playbook serves as static files:
 *
 *   client/public/data/aitmpl/catalog.json   name, category, description, downloads, path per component
 *   client/public/data/aitmpl/trending.json  the upstream trending-data.json, unchanged
 *   client/public/data/aitmpl/meta.json      counts per type + last update, for the sidebar
 *
 *   node scripts/sync-aitmpl.mjs
 *
 * Runs daily in .github/workflows/sync-aitmpl.yml after upstream's own refresh
 * (~03:10 UTC). Only metadata is copied, never the component files themselves.
 */
import fs from "node:fs";

const RAW = "https://raw.githubusercontent.com/davila7/claude-code-templates/main/docs";
const TYPES = ["skills", "agents", "commands", "settings", "hooks", "mcps", "mods", "plugins"];
const out = new URL("../client/public/data/aitmpl/", import.meta.url);

async function get(file) {
  const res = await fetch(`${RAW}/${file}`, { headers: { "User-Agent": "portfolio-catalog-sync" } });
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.json();
}

/** Cut at a word boundary so cards and search stay light. */
const clip = (s, n) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), n - 20)).replace(/[,.;:\s]+$/, "")}…`;
};

const [components, trending] = await Promise.all([get("components.json"), get("trending-data.json")]);

const catalog = { source: "https://www.aitmpl.com", repo: "https://github.com/davila7/claude-code-templates", license: "MIT", types: {} };
for (const t of TYPES) {
  const list = Array.isArray(components[t]) ? components[t] : [];
  catalog.types[t] = list
    .filter((c) => c && c.name && c.path)
    .map((c) => ({
      n: String(c.name),
      c: String(c.category || "other"),
      d: clip(c.description, 260),
      dl: Number.parseInt(c.downloads, 10) || 0,
      p: String(c.path),
    }))
    .sort((a, b) => b.dl - a.dl);
}
if (Object.values(catalog.types).reduce((n, l) => n + l.length, 0) < 100) throw new Error("Catalog looks empty; not overwriting.");
if (!trending || !trending.trending || !trending.installers) throw new Error("Trending data has an unexpected shape; not overwriting.");

catalog.updated = String(trending.lastUpdated || new Date().toISOString()).replace(/Z+$/, "Z").replace("+00:00Z", "Z");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(new URL("catalog.json", out), JSON.stringify(catalog));
fs.writeFileSync(new URL("trending.json", out), JSON.stringify(trending));
fs.writeFileSync(
  new URL("meta.json", out),
  JSON.stringify({ updated: catalog.updated, counts: Object.fromEntries(TYPES.map((t) => [t, catalog.types[t].length])) }),
);
console.log(
  `catalog: ${TYPES.map((t) => `${t} ${catalog.types[t].length}`).join(", ")} · trending as of ${trending.installers.asOf}`,
);
