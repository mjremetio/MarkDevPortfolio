/**
 * The tools behind Mark's work. Format inspired by Elron Naranja's stack page
 * (credited on the page); the list and wording are Mark's own.
 * Hosting and payment providers are left out on purpose.
 */

export type Kind = "Service" | "Open source" | "Plugin" | "Skill" | "Library" | "Connector";

export interface Tool {
  name: string;
  by?: string;
  does: string;
  use: string;
  kind: Kind;
  url?: string;
}

export interface StackGroup {
  id: string;
  title: string;
  blurb: string;
  tools: Tool[];
}

export const PRINCIPLES = [
  {
    title: "Official before clever",
    body: "Agents reach my tools through official connectors and APIs, not by clicking around a browser with my logins.",
  },
  {
    title: "Read before install",
    body: "Plugins and skills are code that runs with my permissions. I read what a skill tells the agent to do, and what it installs, before it goes in.",
  },
  {
    title: "Audit the libraries",
    body: "npm audit on every project, dependency updates in their own small commits so a break is easy to trace.",
  },
  {
    title: "Earn the slot",
    body: "If a free or built-in option does the job, it wins. A paid tool stays only while it saves more time than it costs.",
  },
];

export const STACK: StackGroup[] = [
  {
    id: "core",
    title: "The core",
    blurb: "What every project starts in.",
    tools: [
      {
        name: "Claude Code",
        by: "Anthropic",
        does: "AI coding agent in the terminal, desktop and IDE.",
        use: "Daily driver for building, refactoring, reviews and multi-agent work.",
        kind: "Service",
        url: "https://claude.com/claude-code",
      },
      {
        name: "Claude in Chrome",
        by: "Anthropic",
        does: "Lets Claude drive a real browser tab.",
        use: "Checking pages I build, reading console errors, end-to-end clicks.",
        kind: "Service",
      },
      {
        name: "GitHub + gh CLI",
        does: "Code hosting and GitHub from the terminal.",
        use: "Repos, pull requests, reviews and CI.",
        kind: "Open source",
        url: "https://cli.github.com",
      },
      {
        name: "Figma",
        does: "Design tool.",
        use: "UI, design systems and handoff; the Figma plugin lets Claude read and write designs.",
        kind: "Service",
        url: "https://figma.com",
      },
      {
        name: "Supabase",
        does: "Postgres with auth, storage and APIs.",
        use: "The database behind this site's CMS and most client apps.",
        kind: "Service",
        url: "https://supabase.com",
      },
    ],
  },
  {
    id: "addons",
    title: "Claude Code add-ons",
    blurb: "Plugins and skills I keep installed.",
    tools: [
      {
        name: "superpowers",
        does: "Brainstorm, plan, test first, debug systematically, verify before done.",
        use: "The default workflow for any non-trivial change.",
        kind: "Plugin",
      },
      {
        name: "agent-protocols",
        does: "Spec, plan, build, test, review and ship commands plus specialist agents.",
        use: "Security, performance and accessibility reviews before release.",
        kind: "Plugin",
      },
      {
        name: "megapowers",
        does: "Long-running autonomous runs, independent reviews, safe side effects.",
        use: "Multi-step jobs that outlive one context window.",
        kind: "Plugin",
      },
      {
        name: "Matt Pocock's skills",
        by: "mattpocock/skills, MIT",
        does: "Grill-me, spec, tickets, TDD, diagnose and more.",
        use: "Turning fuzzy ideas into specs and small tickets. Guides on the Playbook.",
        kind: "Skill",
        url: "/learn#skills",
      },
      {
        name: "ui-ux-pro-max",
        does: "Searchable styles, palettes, font pairings and UX rules.",
        use: "First pass on layout, type and colour for new pages.",
        kind: "Skill",
      },
      {
        name: "omniout",
        does: "Adds retries, timeouts and model fallback to LLM calls.",
        use: "Hardening AI features before they meet real traffic.",
        kind: "Plugin",
      },
      {
        name: "Claude Platform docs",
        does: "Official API and SDK docs inside the agent.",
        use: "Current model IDs, pricing and API details, never from memory.",
        kind: "Plugin",
      },
    ],
  },
  {
    id: "video",
    title: "Video & media",
    blurb: "Code-rendered video, from script to MP4.",
    tools: [
      {
        name: "HyperFrames",
        by: "HeyGen",
        does: "Renders HTML, CSS and GSAP animation to video.",
        use: "Explainers, launch clips and motion graphics written as code.",
        kind: "Open source",
      },
      {
        name: "Explainer skills",
        does: "Talking-explainer, spatial-film and explainer-kit skills on top of HyperFrames.",
        use: "Narrated explainers with a presenter and 3D camera moves.",
        kind: "Skill",
      },
      {
        name: "GSAP",
        does: "Animation library for the web.",
        use: "Timelines in video renders and motion on sites.",
        kind: "Library",
        url: "https://gsap.com",
      },
      {
        name: "three.js",
        does: "3D in the browser.",
        use: "The 3D desk on this site and 3D scenes in videos.",
        kind: "Library",
        url: "https://threejs.org",
      },
      {
        name: "Higgsfield",
        does: "AI image, video and audio generation.",
        use: "Generated shots, sound effects and b-roll, through its connector.",
        kind: "Connector",
      },
      {
        name: "FFmpeg",
        does: "Command-line video and audio tool.",
        use: "Cuts, encodes, loudness and thumbnails.",
        kind: "Open source",
        url: "https://ffmpeg.org",
      },
    ],
  },
  {
    id: "site",
    title: "This website",
    blurb: "What this site runs on, including this page.",
    tools: [
      { name: "React", does: "UI library.", use: "Every page.", kind: "Library", url: "https://react.dev" },
      { name: "Vite", does: "Build tool and dev server.", use: "Builds and local preview.", kind: "Library", url: "https://vite.dev" },
      { name: "TypeScript", does: "JavaScript with types.", use: "All site and server code.", kind: "Library" },
      { name: "Tailwind CSS", does: "Utility CSS.", use: "Admin dashboard and shared UI.", kind: "Library" },
      { name: "wouter", does: "Tiny router for React.", use: "Routes and lazy-loaded pages.", kind: "Library" },
      { name: "TanStack Query", does: "Data fetching and caching.", use: "Loading CMS content.", kind: "Library" },
      { name: "Express", does: "Node web server.", use: "Content API, uploads and admin.", kind: "Library" },
      { name: "Framer Motion", does: "Animation for React.", use: "Admin and UI transitions.", kind: "Library" },
      { name: "Radix UI", does: "Accessible UI primitives.", use: "Dialogs, menus and form controls.", kind: "Library" },
      { name: "Zod", does: "Schema validation.", use: "Validating API input.", kind: "Library" },
      { name: "Lucide", does: "Icon set.", use: "Every icon on the site.", kind: "Library" },
    ],
  },
  {
    id: "work",
    title: "Automation & work tools",
    blurb: "Reached through official connectors or APIs.",
    tools: [
      {
        name: "n8n",
        does: "Workflow automation.",
        use: "Webhooks, forms and agent workflows between tools.",
        kind: "Open source",
        url: "https://n8n.io",
      },
      {
        name: "Google Workspace",
        by: "Gmail, Drive, Calendar",
        does: "Email, files and calendar.",
        use: "Inbox triage, drafts and scheduling, through connectors.",
        kind: "Connector",
      },
      {
        name: "Microsoft 365",
        by: "Outlook, Teams, SharePoint",
        does: "Email, chat and files.",
        use: "Client work that lives in Microsoft tenants.",
        kind: "Connector",
      },
      {
        name: "Dropbox",
        does: "File storage.",
        use: "Finding and sharing project files.",
        kind: "Connector",
      },
      {
        name: "GoHighLevel",
        does: "CRM and site builder for agencies.",
        use: "Client funnels and restaurant sites, with a custom build skill.",
        kind: "Service",
      },
    ],
  },
];
