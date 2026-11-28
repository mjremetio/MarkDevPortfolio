/**
 * Per-page SEO: title, description and share image for every public route.
 * Used in two places:
 *  - vite.config.ts writes a static HTML file per route at build time, so link
 *    previews (Facebook, LinkedIn, X, Slack) that don't run JavaScript get the
 *    right card;
 *  - usePageMeta keeps the tags in sync while people navigate in the app.
 * Keep this file free of React and CSS so the Vite config can import it.
 */

export const SITE = "https://www.markremetio.com";

export type SeoCounts = {
  codingPrompts: number;
  uiuxPrompts: number;
  imagePrompts: number;
  writingPrompts: number;
  dataPrompts: number;
  automationPrompts: number;
  videoPrompts: number;
  sounds: number;
  repos: number;
};

export type SeoPage = {
  path: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  keywords?: string;
};

export function seoPages(c: SeoCounts): Record<string, SeoPage> {
  const text = c.codingPrompts + c.uiuxPrompts + c.imagePrompts + c.writingPrompts + c.dataPrompts + c.automationPrompts;
  return {
    home: {
      path: "/",
      title: "Mark Remetio — Senior Web Developer & AI Engineer",
      description:
        "Senior web developer and AI engineer with 7+ years building web apps, AI agents, RAG and automation. See projects, experience and a free prompt library.",
      image: "/og/home.jpg",
      imageAlt: "Mark Remetio, senior web developer and AI engineer",
      keywords:
        "Mark Remetio, senior web developer, AI engineer, full-stack developer, React, Laravel, Node.js, AI agents, RAG, automation, Claude Code, Philippines",
    },
    prompts: {
      path: "/prompts",
      title: "Free AI Prompt Library & Builders — Mark Remetio",
      description: `${text} free prompts for coding, UI/UX, image, writing, data and automation, plus builders for CLAUDE.md, landing pages, colour palettes and SVGs. No sign-up.`,
      image: "/og/prompts.jpg",
      imageAlt: "Free AI prompt library and builders by Mark Remetio",
      keywords:
        "AI prompts, free prompt library, Claude prompts, ChatGPT prompts, coding prompts, Midjourney prompts, n8n, CLAUDE.md, AGENTS.md, prompt improver, landing page prompt, colour palette generator",
    },
    learn: {
      path: "/learn",
      title: "Playbook: AI Workflows, Claude Guides & Repos — Mark Remetio",
      description: `Practical guides for AI-assisted work: prompting, Claude Code workflows, agent skills and ${c.repos} hand-picked GitHub repos with use cases.`,
      image: "/og/learn.jpg",
      imageAlt: "Playbook of AI workflows and Claude guides",
    },
    stack: {
      path: "/stack",
      title: "My Stack: Tools I Build With — Mark Remetio",
      description: "The tools Mark Remetio builds with: Claude Code and its plugins, a code-rendered video pipeline, this site's libraries and the automation behind it.",
      image: "/og/stack.jpg",
      imageAlt: "The tools Mark Remetio builds with",
    },
    desk: {
      path: "/desk",
      title: "3D Developer Desk — Mark Remetio",
      description: "An interactive 3D desk you can explore in the browser: click the monitor, laptop and phone to see projects, skills and mini games.",
      image: "/og/desk.jpg",
      imageAlt: "Interactive 3D developer desk",
    },
    hub: {
      path: "/hub",
      title: "Mark Remetio — Full-Stack & AI Engineer",
      description: "Full-stack and AI engineer: agents, RAG, Domain-Driven Design and production web apps. Projects, services and a free prompt library.",
      image: "/og/home.jpg",
      imageAlt: "Mark Remetio, senior web developer and AI engineer",
    },
  };
}
