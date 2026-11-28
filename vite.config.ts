import { defineConfig } from "vite";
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

export default defineConfig({
  define: {
    __SITE_COUNTS__: JSON.stringify(SITE_COUNTS),
  },
  plugins: [
    react(),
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
