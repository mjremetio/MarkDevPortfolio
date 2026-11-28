/**
 * Push targeted content changes from data/content.json into the production
 * content_sections table (Supabase Postgres), without overwriting other admin
 * edits. Dry run by default; pass --apply to write.
 *
 *   node scripts/sync-content.mjs            # preview
 *   node scripts/sync-content.mjs --apply    # write
 *
 * Reads DATABASE_URL from .env.local (or the environment) without printing it.
 */
import fs from "node:fs";
import pg from "pg";

const APPLY = process.argv.includes("--apply");
const root = new URL("../", import.meta.url);

const envFile = new URL(".env.local", root);
const envLine = fs.existsSync(envFile)
  ? fs.readFileSync(envFile, "utf8").split("\n").find((l) => l.startsWith("DATABASE_URL="))
  : undefined;
const url = (envLine ? envLine.slice("DATABASE_URL=".length) : process.env.DATABASE_URL ?? "")
  .trim()
  .replace(/^["']|["']$/g, "");
if (!url) {
  console.error("DATABASE_URL not found in .env.local or the environment.");
  process.exit(1);
}

const local = JSON.parse(fs.readFileSync(new URL("data/content.json", root), "utf8"));
const clone = (v) => JSON.parse(JSON.stringify(v));
const AI_TITLES = ["AI Engineering & LLMs", "Agentic Systems", "RAG & Retrieval", "LLMOps & Cost Optimization"];
const DDD_SKILLS = ["Domain-Driven Design (DDD)", "Clean / Hexagonal Architecture"];
const REMOVED_PROJECTS = ["Online Ordering and Inventory Management System", "AIDEA LMS", "DTI COMPASS"];
const ADDED_PROJECTS = ["Prompts & Builders", "3D Developer Desk", "FarmForward"];

/** Each patch takes the live payload and returns [newPayload, list of change notes]. */
const PATCHES = {
  about(live) {
    const next = clone(live);
    next.description = local.about.description;
    return [next, ["about.description → new AI + DDD copy"]];
  },
  skills(live) {
    const next = clone(live);
    const notes = [];
    const cats = next.categories ?? [];
    const localCats = local.skills.categories;
    // Swap the old single AI card for the four AI categories (keep position).
    const oldIdx = cats.findIndex((c) => c.title === "AI & Automation");
    const missing = AI_TITLES.filter((t) => !cats.some((c) => c.title === t));
    if (missing.length) {
      const add = localCats.filter((c) => missing.includes(c.title));
      const at = oldIdx >= 0 ? oldIdx : Math.min(3, cats.length);
      cats.splice(at, oldIdx >= 0 ? 1 : 0, ...add);
      notes.push(`${oldIdx >= 0 ? "replace 'AI & Automation' with" : "insert"}: ${missing.join(", ")}`);
    }
    // Add DDD skills to Backend Development.
    const be = cats.find((c) => c.title === "Backend Development");
    const localBe = localCats.find((c) => c.title === "Backend Development");
    if (be && localBe) {
      for (const name of DDD_SKILLS) {
        if (be.skills.some((s) => (s.name ?? s) === name)) continue;
        const skill = localBe.skills.find((s) => s.name === name);
        const after = be.skills.findIndex((s) => /REST API/i.test(s.name ?? s));
        be.skills.splice(after >= 0 ? after + 1 : be.skills.length, 0, skill);
        notes.push(`Backend Development += ${name}`);
      }
    }
    next.categories = cats;
    return [next, notes];
  },
  projects(live) {
    const next = clone(live);
    const list = next.projects ?? [];
    const gone = list.filter((p) => REMOVED_PROJECTS.includes(p.title)).map((p) => p.title);
    next.projects = list.filter((p) => !REMOVED_PROJECTS.includes(p.title));
    const notes = gone.map((t) => `remove project: ${t}`);
    for (const title of ADDED_PROJECTS.slice().reverse()) {
      if (next.projects.some((p) => p.title === title)) continue;
      next.projects.unshift(clone(local.projects.projects.find((p) => p.title === title)));
      notes.push(`add project: ${title}`);
    }
    return [next, notes];
  },
  contact(live) {
    const next = clone(live);
    const isPlaceholder = (u) => /^https?:\/\/(www\.)?(github|twitter|x|dribbble)\.com\/?$/.test(u ?? "");
    const before = (next.socialLinks ?? []).map((s) => s.url);
    next.socialLinks = (next.socialLinks ?? [])
      .map((s) => (s.name === "GitHub" && isPlaceholder(s.url) ? { ...s, url: "https://github.com/mjremetio" } : s))
      .filter((s) => !isPlaceholder(s.url));
    const after = next.socialLinks.map((s) => s.url);
    return [next, JSON.stringify(before) === JSON.stringify(after) ? [] : [`socialLinks: ${before.join(", ")} → ${after.join(", ")}`]];
  },
};

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  let pending = 0;
  for (const [section, patch] of Object.entries(PATCHES)) {
    const r = await client.query("select payload, updated_at from content_sections where section = $1", [section]);
    if (!r.rows[0]) {
      console.log(`\n[${section}] not in DB, skipped (site falls back to data/content.json)`);
      continue;
    }
    const live = r.rows[0].payload;
    const [next, notes] = patch(live);
    const changed = JSON.stringify(live) !== JSON.stringify(next);
    console.log(`\n[${section}] last updated ${new Date(r.rows[0].updated_at).toISOString()}`);
    if (!changed) {
      console.log("  already up to date");
      continue;
    }
    pending++;
    notes.forEach((n) => console.log("  • " + n));
    if (APPLY) {
      await client.query("update content_sections set payload = $2::jsonb, updated_at = now() where section = $1", [
        section,
        JSON.stringify(next),
      ]);
      console.log("  ✓ written");
    }
  }
  console.log(APPLY ? "\nDone." : `\nDry run: ${pending} section(s) would change. Re-run with --apply to write.`);
} finally {
  await client.end();
}
