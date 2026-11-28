/**
 * Build the SVG studio's Brands data from the simple-icons package (CC0):
 *   client/public/data/brands.json   small index: slug, title, hex, guidelines
 *   client/public/brands/<slug>.svg  one file per brand, loaded on demand
 *
 *   node scripts/sync-brand-icons.mjs
 *
 * Logos stay trademarks of their owners. simple-icons removes brands whose
 * owners ask, so re-running this after an upgrade keeps that list honoured
 * (stale files are deleted).
 */
import fs from "node:fs";
import * as si from "simple-icons";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(fs.readFileSync(new URL("node_modules/simple-icons/package.json", root), "utf8"));
const outDir = new URL("client/public/brands/", root);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const icons = Object.entries(si)
  .filter(([k, v]) => k.startsWith("si") && v && typeof v === "object" && v.path)
  .map(([, v]) => v)
  .sort((a, b) => a.title.localeCompare(b.title));

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
for (const v of icons) {
  fs.writeFileSync(
    new URL(`${v.slug}.svg`, outDir),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img"><title>${esc(v.title)}</title><path d="${v.path}"/></svg>`,
  );
}

const index = icons.map((v) => (v.guidelines ? { s: v.slug, t: v.title, h: v.hex, g: v.guidelines } : { s: v.slug, t: v.title, h: v.hex }));
const out = { source: "https://simpleicons.org", license: "CC0-1.0", version: pkg.version, count: index.length, icons: index };
const file = new URL("client/public/data/brands.json", root);
fs.writeFileSync(file, JSON.stringify(out));
console.log(`wrote ${index.length} brand icons (simple-icons ${pkg.version}); index ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
