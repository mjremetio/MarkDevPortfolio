import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import themePlugin from "@replit/vite-plugin-shadcn-theme-json";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
import fs from "fs";
import { CODING_PROMPTS } from "./client/src/pages/Prompts/codingPrompts";
import { FIX_PROMPTS } from "./client/src/pages/Prompts/fixPrompts";
import { TEMPLATES } from "./client/src/pages/Prompts/svgTemplates";
import { UIUX_PROMPTS } from "./client/src/pages/Prompts/uiuxPrompts";
import { MOTIONS } from "./client/src/pages/Prompts/motionData";
import { IMAGE_PROMPTS } from "./client/src/pages/Prompts/imagePrompts";
import { WRITING_PROMPTS } from "./client/src/pages/Prompts/writingPrompts";
import { DATA_PROMPTS } from "./client/src/pages/Prompts/dataPrompts";
import { AUTOMATION_PROMPTS } from "./client/src/pages/Prompts/automationPrompts";
import { SITE, seoPages } from "./client/src/seo";

// Counts shown on the site (Home stats, Prompts header), read from the real
// sources at build time so they never drift from the content.
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, rel), "utf8"));
const catalog = readJson("client/public/data/aitmpl/meta.json").counts as Record<string, number>;
const SITE_COUNTS = {
  codingPrompts: CODING_PROMPTS.length,
  fixPrompts: FIX_PROMPTS.length,
  uiuxPrompts: UIUX_PROMPTS.length,
  motions: MOTIONS.length,
  imagePrompts: IMAGE_PROMPTS.length,
  writingPrompts: WRITING_PROMPTS.length,
  dataPrompts: DATA_PROMPTS.length,
  automationPrompts: AUTOMATION_PROMPTS.length,
  videoPrompts: readJson("client/public/data/video-prompts.json").videos.length as number,
  svgTemplates: TEMPLATES.length,
  brandIcons: readJson("client/public/data/brands.json").count as number,
  sounds: (readJson("client/public/data/sounds.json") as unknown[]).length,
  repos: (fs.readFileSync(path.resolve(import.meta.dirname, "client/src/pages/Learn.tsx"), "utf8").match(/\brepo: "/g) ?? []).length,
  catalog: Object.values(catalog).reduce((a, b) => a + b, 0),
};

// Writes <route>.html next to index.html for every page in seo.ts, with that
// page's title, description, canonical and share tags baked in. Link previews
// don't run JavaScript, so without this every shared link shows the homepage.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function seoHtml(): Plugin {
  let outDir = "";
  return {
    name: "seo-pages",
    apply: "build",
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const base = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
      for (const [key, p] of Object.entries(seoPages(SITE_COUNTS))) {
        if (key === "home") continue;
        const url = SITE + p.path;
        const img = SITE + p.image;
        const tag = (re: RegExp, val: string) => (html: string) => {
          if (!re.test(html)) throw new Error(`seo-pages: ${re} not found in index.html`);
          return html.replace(re, (_m, a: string) => `${a}${esc(val)}"`);
        };
        const steps = [
          (h: string) => h.replace(/<title>[^<]*<\/title>/, `<title>${esc(p.title)}</title>`),
          tag(/(<meta name="description" content=")[^"]*"/, p.description),
          tag(/(<link rel="canonical" href=")[^"]*"/, url),
          tag(/(<meta property="og:title" content=")[^"]*"/, p.title),
          tag(/(<meta property="og:description" content=")[^"]*"/, p.description),
          tag(/(<meta property="og:url" content=")[^"]*"/, url),
          tag(/(<meta property="og:image" content=")[^"]*"/, img),
          tag(/(<meta property="og:image:alt" content=")[^"]*"/, p.imageAlt),
          tag(/(<meta name="twitter:title" content=")[^"]*"/, p.title),
          tag(/(<meta name="twitter:description" content=")[^"]*"/, p.description),
          tag(/(<meta name="twitter:image" content=")[^"]*"/, img),
          tag(/(<meta name="twitter:image:alt" content=")[^"]*"/, p.imageAlt),
          ...(p.keywords ? [tag(/(<meta name="keywords" content=")[^"]*"/, p.keywords)] : []),
        ];
        fs.writeFileSync(path.join(outDir, `${key}.html`), steps.reduce((h, f) => f(h), base));
      }
    },
  };
}

export default defineConfig({
  define: {
    __SITE_COUNTS__: JSON.stringify(SITE_COUNTS),
  },
  plugins: [
    react(),
    seoHtml(),
    runtimeErrorOverlay(),
    themePlugin(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Split heavy libraries into cacheable vendor chunks so the initial
        // parse is lighter and updates don't bust the whole bundle.
        manualChunks: {
          three: ["three"],
          motion: ["framer-motion"],
          "react-vendor": ["react", "react-dom", "wouter"],
        },
      },
    },
  },
});
