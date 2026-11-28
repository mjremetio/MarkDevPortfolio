import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Github,
  Home,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Moon,
  Rocket,
  Search,
  Sparkles,
  Sun,
  TrendingUp,
  Wand2,
  Wrench,
  type LucideIcon,
  Coffee,
} from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { usePageMeta } from "@/hooks/usePageMeta";
import { PaletteButton } from "@/components/CommandPalette";
import { NavMenus, SUPPORT_URL, SupportButton } from "@/components/SiteNav";
import { CC_TYPES, CatalogView, TrendingView, useCatalogMeta } from "./learnCatalog";
import "./Home/minimal.css";
import "./learn.css";

type BodyBlock =
  | string
  | { h: string; items: string[] }
  | { code: string }
  | { links: { label: string; href: string }[] }
  | { repos: { repo: string; use: string }[] };

interface Guide {
  title: string;
  summary: string;
  body: BodyBlock[];
}
interface DocCategory {
  id: string;
  label: string;
  tag: string;
  time?: string;
  blurb: string;
  guides: Guide[];
}

const CATEGORIES: DocCategory[] = [
  {
    id: "basics",
    label: "Start Here",
    tag: "The basics",
    blurb: "Get oriented and productive with Claude from zero.",
    guides: [
      {
        title: "The Basics of Claude",
        summary: "What Claude is, and how to get useful results on day one.",
        body: [
          "Claude is an AI assistant you work with in plain conversation — ask a question, paste in text or files, and it responds with writing, analysis, code, or answers. There's no syntax to learn; the whole skill is in how clearly you ask.",
          { h: "Getting started", items: [
            "Open a new chat and describe what you want in a sentence or two — the more specific, the better.",
            "Attach files (PDFs, docs, images, spreadsheets) directly and ask questions about them.",
            "Treat it as a conversation: read the reply, then refine with 'shorter', 'more formal', or 'add examples'.",
            "Start a fresh chat for a new, unrelated task so the context stays clean.",
          ] },
          "Rule of thumb: give Claude the same context you'd give a capable new teammate — the goal, the audience, and any constraints — and the output improves immediately.",
        ],
      },
      {
        title: "Prompt Better",
        summary: "Simple habits that dramatically improve your results.",
        body: [
          "Most weak results come from vague asks, not model limits. A good prompt gives Claude enough to work with.",
          { h: "The core moves", items: [
            "State the goal and the audience: 'Write X for Y so they can Z'.",
            "Give context — background, constraints, tone, and length.",
            "Show an example of the output you want whenever possible.",
            "Ask for a specific format: bullets, a table, JSON, numbered steps.",
            "Iterate: critique the draft and ask for a revision instead of starting over.",
          ] },
          "For hard reasoning, ask it to think step by step. For ambiguous tasks, tell it to ask you clarifying questions before answering.",
        ],
      },
      {
        title: "Use Projects",
        summary: "Persistent context so you stop re-explaining yourself.",
        body: [
          "A Project is a workspace that remembers. Instead of re-pasting the same background into every chat, you set it once and every conversation in the Project inherits it.",
          { h: "What to put in a Project", items: [
            "Custom instructions: who you are, your goals, your preferred tone and format.",
            "Knowledge files: reference docs, brand guidelines, past work, specs.",
            "Related chats: keep every conversation for one initiative together.",
          ] },
          "Use Projects for anything ongoing — a client, a product, your writing, a course. The payoff compounds: the more context you add, the more tailored every answer becomes.",
        ],
      },
      {
        title: "Get Certified",
        summary: "Prove your Claude skills with free training.",
        body: [
          "Anthropic publishes free courses and learning resources that teach how to use Claude well — prompting, tool use, and building with the API.",
          { h: "How to approach it", items: [
            "Work through the official material at your own pace.",
            "Practice each concept in a real chat as you learn it.",
            "Keep a personal 'prompt library' of what actually works for your tasks.",
          ] },
          "The value isn't the badge — it's building the mental model for getting consistent, high-quality output.",
        ],
      },
    ],
  },
  {
    id: "head-start",
    label: "Head Start",
    tag: "Real work",
    time: "~30 min",
    blurb: "Put Claude to work on real tasks — slides, skills, and more.",
    guides: [
      {
        title: "Interface Tour",
        summary: "Find your way around the workspace.",
        body: [
          "The interface is built around the chat, with a few power features worth knowing.",
          { h: "Worth finding", items: [
            "Attachments: drop files and images straight into the message box.",
            "Projects: switch into a workspace with saved context.",
            "Artifacts: longer outputs (documents, code, apps) open in a side panel you can edit and iterate on.",
            "Model picker & settings: choose the model and manage account/usage.",
          ] },
          "Spend five minutes clicking around — knowing where things live removes most day-to-day friction.",
        ],
      },
      {
        title: "Create Slides with AI",
        summary: "Go from outline to a presentation fast.",
        body: [
          "Claude can draft the structure, copy, and speaker notes for a deck, and produce slide content you drop into PowerPoint, Google Slides, or Keynote.",
          { h: "A reliable workflow", items: [
            "Give it the topic, audience, length, and the single takeaway you want.",
            "Ask for a slide-by-slide outline first; approve or tweak it.",
            "Then request per-slide content: a headline, 3-4 bullets, and a speaker note.",
            "Keep a consistent structure so it's easy to paste in.",
            "Ask for a strong title slide and a clear closing call-to-action.",
          ] },
          "Tip: hand it your rough notes and let it organize them — editing a draft is faster than starting from blank.",
        ],
      },
      {
        title: "Your First Skill",
        summary: "Package a repeatable task so Claude just does it.",
        body: [
          "A Skill is a reusable set of instructions (and optionally files) that teaches Claude to do a specific job your way — so you never re-explain the process.",
          { h: "Build one", items: [
            "Pick a task you do often with a consistent process (e.g. 'turn meeting notes into action items').",
            "Write the steps and rules exactly as you'd brief a teammate.",
            "Include one example input and the ideal output.",
            "Save it, reuse it, and refine the instructions whenever the output drifts.",
          ] },
          "Start with one boring, repetitive task — the first Skill you build usually pays for itself within a week.",
        ],
      },
      {
        title: "Make Claude Challenge You",
        summary: "Turn it into a sparring partner, not a yes-man.",
        body: [
          "By default an assistant tends to agree. For better thinking, explicitly ask it to push back.",
          { h: "Prompts that sharpen you", items: [
            "'Argue the strongest case against this.'",
            "'What am I missing? Where is this weakest?'",
            "'Play devil's advocate and stress-test my plan.'",
            "'Rate this honestly 1-10 and tell me why it isn't higher.'",
          ] },
          "Used well, Claude becomes a tireless critic that finds the holes before your audience does — you still own the final call.",
        ],
      },
    ],
  },
  {
    id: "go-deeper",
    label: "Go Deeper",
    tag: "The pro moves",
    time: "~45 min",
    blurb: "Level up: agentic work, teams, your voice, and building with code.",
    guides: [
      {
        title: "Agentic Cowork",
        summary: "Hand off multi-step work to a more autonomous Claude.",
        body: [
          "In its more agentic modes, Claude can take a goal and carry out multi-step work — reading, drafting, and iterating across a task rather than answering one message at a time.",
          { h: "Get value from it", items: [
            "Give it a clear objective and the context or files it needs.",
            "Let it work through the steps, then review the output.",
            "Course-correct with feedback instead of micro-managing each step.",
            "Use it for research, drafting, and repetitive multi-part tasks.",
          ] },
          "Think of it as delegating a project to a capable assistant: the clearer the brief and the definition of 'done', the better the result.",
        ],
      },
      {
        title: "Set Up Your Team",
        summary: "Roll Claude out so a whole team benefits.",
        body: [
          "Team and Enterprise plans add shared Projects, centralized billing, admin controls, and higher usage — so a team works from the same context and standards.",
          { h: "A good rollout", items: [
            "Create shared Projects per function, each with agreed instructions and knowledge.",
            "Write a short internal 'how we use Claude' guide with example prompts.",
            "Set clear norms for sensitive data and review.",
            "Share wins — people adopt fastest when they see a teammate save real time.",
          ] },
          "The multiplier isn't one power user; it's everyone having the same well-briefed assistant.",
        ],
      },
      {
        title: "Train Your Voice",
        summary: "Make Claude write like you, not like 'AI'.",
        body: [
          "Claude can match your voice if you show it what your voice is. The trick is samples, not adjectives.",
          { h: "How to do it", items: [
            "Paste 2-3 pieces of your best writing and ask Claude to describe your style.",
            "Save that style description (and the samples) in a Project.",
            "Give it a short do/don't list: words you use, words you never use, sentence rhythm.",
            "Always edit the first outputs and feed the corrections back.",
          ] },
          "Over time you build a personal style guide that turns Claude into a ghostwriter that actually sounds like you.",
        ],
      },
      {
        title: "Build with Code",
        summary: "Build real software by describing what you want.",
        body: [
          "With coding tools like Claude Code, you can build and modify software by describing the outcome — Claude writes, runs, and fixes the code while you steer.",
          { h: "Make it work", items: [
            "Describe the feature and the user, not the implementation.",
            "Work in small steps: build, run, look at the result, then ask for the next change.",
            "Ask Claude to explain what it changed and why.",
            "Let it write tests and fix its own errors — then review before shipping.",
          ] },
          "You don't need to know every language to build — but staying in the loop (reading, testing, reviewing) is what separates a working product from a demo.",
        ],
      },
    ],
  },
  {
    id: "extras",
    label: "Extras",
    tag: "Stop sounding like a robot",
    blurb: "Finishing touches — sound human, dodge limits, connect your tools.",
    guides: [
      {
        title: "Sound Less AI",
        summary: "Edit out the tells that scream 'a bot wrote this'.",
        body: [
          "AI writing has patterns readers now recognize. A quick editing pass fixes most of them.",
          { h: "Tells to cut", items: [
            "Formulaic contrasts like 'it's not just X, it's Y'.",
            "Over-hedging and filler: 'it's important to note', 'in today's world'.",
            "Uniform sentence length and tidy lists of exactly three.",
            "Grandiose wrap-up conclusions.",
          ] },
          { h: "Fixes", items: [
            "Give Claude your voice first (see 'Train your voice'), then read the draft aloud.",
            "Vary sentence length, cut adverbs, keep one concrete detail per paragraph.",
            "Tell it explicitly: 'no clichés, no filler, plain and direct.'",
          ] },
        ],
      },
      {
        title: "Avoid Usage Limits",
        summary: "Get more done before you hit the caps.",
        body: [
          "Every plan has usage limits, and long chats get slower and heavier as they grow. A little hygiene goes a long way.",
          { h: "Stretch your usage", items: [
            "Start a new chat for a new task instead of one endless thread.",
            "Put stable context in a Project instead of re-pasting it every message.",
            "Be concise — trim giant pastes down to the parts that matter.",
            "Summarize a long conversation and continue from the summary.",
            "Ask for the output length you actually need.",
          ] },
          "Shorter, well-scoped chats tend to be higher quality anyway — the limit nudges you toward better habits.",
        ],
      },
      {
        title: "Connectors",
        summary: "Connect Claude to your tools and data.",
        body: [
          "Connectors (built on the Model Context Protocol) let Claude securely reach other apps and data sources — so it acts on your real information instead of only what you paste.",
          { h: "What they unlock", items: [
            "Pull context from tools you already use: docs, drives, tickets, calendars.",
            "Take actions in connected apps where supported.",
            "Keep data access scoped and permissioned.",
          ] },
          "Start with one connector that removes a copy-paste step you do every day — that's where the time savings show up first.",
        ],
      },
      {
        title: "Claude for Spreadsheets",
        summary: "Make spreadsheets without fighting formulas.",
        body: [
          "Claude is strong with tabular data: upload a spreadsheet and it can analyze it, write formulas, clean data, and explain what's going on.",
          { h: "Practical uses", items: [
            "Describe the formula you want in words and get the exact syntax.",
            "Upload a sheet and ask for summaries, pivots, or anomalies.",
            "Clean messy data: standardize formats, split columns, flag errors.",
            "Ask it to explain an inherited spreadsheet you didn't build.",
          ] },
          "Always sanity-check numbers on important work — treat Claude as a fast analyst whose output you verify, not a black box.",
        ],
      },
    ],
  },
  {
    id: "skills",
    label: "Agent Skills",
    tag: "Matt Pocock's skill set",
    blurb: "Install a battle-tested set of agent skills and run the idea-to-ship flow with them.",
    guides: [
      {
        title: "What Agent Skills Are",
        summary: "Reusable instructions your coding agent loads only when it needs them.",
        body: [
          "A skill is a folder with a SKILL.md file: a short name and description up top, then the instructions the agent follows. The agent only sees the description until the skill is relevant, so you can install dozens without bloating every conversation.",
          { h: "Two ways a skill runs", items: [
            "You call it: type /skill-name in Claude Code. Skills marked disable-model-invocation only ever run this way, which suits workflows you want to start deliberately (/grill-me, /to-spec).",
            "The agent picks it: when your request matches the description (\"diagnose this bug\", \"set up pre-commit\"), the agent loads it on its own.",
          ] },
          { h: "Where they live", items: [
            "Project skills sit in the repo (for example .claude/skills/ or .agents/skills/) and travel with the code.",
            "Personal skills sit in your home directory and apply to every project.",
            "Plugins bundle skills so a whole team installs and updates them in one step.",
          ] },
          "Why it matters: skills turn your best prompts into a repeatable process. Instead of re-typing 'interview me before you build', you type /grill-me.",
        ],
      },
      {
        title: "Install the Skill Set",
        summary: "Two commands to get Matt Pocock's skills into your agent.",
        body: [
          "Matt Pocock publishes his own working skills as an open-source repo (mattpocock/skills, MIT licence). The recommended install uses the skills CLI, which copies them into your project:",
          { code: "npx skills@latest add mattpocock/skills\n\n# later, to pull new versions\nnpx skills update" },
          "Prefer automatic updates? Install it as a Claude Code plugin instead. It's managed and read-only, so you get fixes without touching the files:",
          { code: "claude plugins install mattpocock-skills" },
          { h: "First run", items: [
            "Run /setup-matt-pocock-skills once per repo. It records which issue tracker you use (GitHub, Linear or local files), the triage label names, and where domain docs live, so the other skills know where to read and write.",
            "Not sure which skill fits? /ask-matt is a router: describe your situation and it points you at the right skill or flow.",
          ] },
        ],
      },
      {
        title: "The Main Flow: Idea to Shipped",
        summary: "Interview, spec, tickets, build test-first, review, PR, retro.",
        body: [
          "The skills are designed to chain. Each step leaves an artifact (a spec, tickets, tests, a PR) that the next step reads, so context survives between agent sessions.",
          { h: "The sequence", items: [
            "/grill-me: a relentless interview that pokes holes in your plan before any code exists. /grill-with-docs does the same while writing ADRs and a GLOSSARY.md as decisions land.",
            "/to-spec: turns the conversation into a spec and publishes it to your tracker. No new interview, just synthesis. (Older guides call this /to-prd.)",
            "/to-tickets: breaks the spec into thin, tracer-bullet tickets, each stating what blocks it. (Formerly /to-issues.)",
            "/implement or /implement-spec: works through the tickets, with /tdd for red-green-refactor, test-first changes.",
            "/code-review: reviews the branch on two axes in parallel, against your repo's standards and against what the spec asked for.",
            "/pr: writes the pull-request description.",
            "/retro: a retrospective on the session, so the next run goes better.",
          ] },
          "Too big for one session? /wayfinder plans a large piece of work as a map of decision tickets and resolves them one at a time.",
        ],
      },
      {
        title: "Shaping: Think Before You Build",
        summary: "Skills that settle an open question and feed a decision back into the flow.",
        body: [
          "Shaping skills don't produce features. They produce clarity, which is what the main flow consumes.",
          { h: "When to reach for each", items: [
            "/grill-me (or the auto-triggered grilling skill): stress-test any plan, decision or idea.",
            "/prototype: build a throwaway version to check whether a state model or a UI actually feels right.",
            "/research: investigate a question against primary sources and save the findings as a Markdown file in the repo.",
            "/to-questionnaire: turn a decision you can't answer alone into questions for a stakeholder to fill in.",
            "/teach: learn a new concept inside your own workspace, using your code as the examples.",
          ] },
        ],
      },
      {
        title: "Engineering Upkeep",
        summary: "Keep the codebase and backlog healthy, and generate work for the flow.",
        body: [
          { h: "The upkeep skills", items: [
            "/triage: moves issues and outside PRs through triage states, categorises and verifies them, and writes agent-ready briefs.",
            "diagnosing-bugs: a disciplined diagnosis loop for hard bugs and performance regressions. It triggers when you say \"debug this\".",
            "/improve-codebase-architecture: scans for places a module could be made deeper, shows them in an HTML report, then grills you on the one you pick.",
            "codebase-design: the shared vocabulary for deep modules, seams and testable interfaces that the other skills use.",
            "domain-modeling: builds and sharpens the project's glossary and ADRs so humans and agents use the same words.",
          ] },
          "Pair this with your own CLAUDE.md: the skills work best in a codebase with clear modules, good names and fast tests, which is what agents navigate well.",
        ],
      },
      {
        title: "Productivity & Handoffs",
        summary: "Human-facing skills for long sessions, unclear answers and writing for agents.",
        body: [
          { h: "Day-to-day helpers", items: [
            "/handoff: compacts the conversation into a handoff document, so a fresh session can continue without the clutter.",
            "/wait-what: when the last answer didn't land, makes the agent stop and explain it again a different way.",
            "writing-for-agents: guidance for writing skills, AGENTS.md and CLAUDE.md that agents actually follow.",
            "wizard: generates an interactive script that walks a person through steps only they can do, such as dashboard clicks, credentials or a one-off cutover.",
          ] },
        ],
      },
      {
        title: "Guardrails & Setup Extras",
        summary: "One-time setup skills that make the agent safer and the repo stricter.",
        body: [
          { h: "Worth running once", items: [
            "git-guardrails-claude-code: adds Claude Code hooks that block destructive git commands (push, reset --hard, clean, branch -D) before they run.",
            "setup-pre-commit: Husky plus lint-staged with Prettier, type checking and tests on every commit.",
            "migrate-to-shoehorn: replaces 'as' casts in tests with @total-typescript/shoehorn for safer partial test data.",
          ] },
          "Rule of thumb: let the agent move fast, but put the brakes in hooks and pre-commit checks. Code enforces rules more reliably than instructions do.",
        ],
      },
      {
        title: "Sources & Further Reading",
        summary: "The official docs, the repo and Matt's write-ups.",
        body: [
          "This section summarises Matt Pocock's open-source skill set in my own words. Skill names and behaviour follow the repo as of late 2026; check the official pages for the latest changes.",
          { links: [
            { label: "AI Skills for Real Engineers (aihero.dev)", href: "https://www.aihero.dev/skills" },
            { label: "mattpocock/skills on GitHub (MIT)", href: "https://github.com/mattpocock/skills" },
            { label: "5 agent skills I use every day", href: "https://www.aihero.dev/5-agent-skills-i-use-every-day" },
            { label: "Make codebases AI agents love", href: "https://www.aihero.dev/how-to-make-codebases-ai-agents-love" },
            { label: "Skills changelog (RSS)", href: "https://www.aihero.dev/skills/rss.xml" },
          ] },
        ],
      },
    ],
  },
  {
    id: "repos",
    label: "GitHub Repos",
    tag: "Useful open source",
    blurb: "Repos worth bookmarking, grouped by job, each with what it's actually for. Includes this season's fast risers on GitHub; newer projects move fast, so check recent activity before you depend on one.",
    guides: [
      {
        title: "Official Anthropic repos",
        summary: "The source of truth: Claude Code, skills, plugins, recipes and the prompting tutorial.",
        body: [
          "Start here before reaching for community repos. These are maintained by Anthropic and track the product.",
          { repos: [
              { repo: "anthropics/claude-code", use: "Report bugs, read the changelog and find example hooks, settings and plugins." },
              { repo: "anthropics/skills", use: "Example Agent Skills (Word, PDF, slides, spreadsheets and more) to install or copy as a template for your own." },
              { repo: "anthropics/claude-plugins-official", use: "Browse vetted Claude Code plugins before installing random ones from the internet." },
              { repo: "anthropics/claude-cookbooks", use: "Copy-paste recipes for tool use, RAG, prompt caching, vision and evals." },
              { repo: "anthropics/claude-quickstarts", use: "Fork a working starter app (support agent, data analyst, computer-use demo) instead of starting from zero." },
              { repo: "anthropics/prompt-eng-interactive-tutorial", use: "Learn prompting step by step with exercises you run yourself." },
          ] },
        ],
      },
      {
        title: "Build agents & apps",
        summary: "SDKs and plumbing for putting Claude inside your own product.",
        body: [
          "Use these when you're writing code that calls Claude, not just chatting with it.",
          { repos: [
              { repo: "anthropics/claude-agent-sdk-python", use: "Build your own agent in Python on the same loop Claude Code uses: tools, permissions, sessions." },
              { repo: "anthropics/claude-agent-sdk-typescript", use: "The same Agent SDK for Node and TypeScript apps." },
              { repo: "anthropics/anthropic-sdk-python", use: "Call the Claude API directly from a Python backend or script." },
              { repo: "anthropics/anthropic-sdk-typescript", use: "Call the Claude API from Node, Next.js or edge functions." },
              { repo: "anthropics/claude-code-action", use: "Let Claude review pull requests and fix issues from GitHub Actions when you mention it." },
              { repo: "BerriAI/litellm", use: "One gateway in front of many model providers, with fallbacks, budgets and cost tracking." },
          ] },
        ],
      },
      {
        title: "MCP servers & tooling",
        summary: "Connect Claude to your tools, browser, docs and data.",
        body: [
          "MCP (Model Context Protocol) servers give Claude new tools. Check the list before writing your own.",
          { repos: [
              { repo: "modelcontextprotocol/servers", use: "Reference servers (filesystem, git, fetch, memory) to run as-is or learn from." },
              { repo: "modelcontextprotocol/python-sdk", use: "Write an MCP server for your own API or database in Python." },
              { repo: "modelcontextprotocol/typescript-sdk", use: "The same in TypeScript." },
              { repo: "modelcontextprotocol/inspector", use: "Test and debug an MCP server before connecting it to Claude." },
              { repo: "github/github-mcp-server", use: "Work with issues, pull requests and code search from inside Claude." },
              { repo: "microsoft/playwright-mcp", use: "Let an agent drive a real browser: click through flows, fill forms, take screenshots." },
              { repo: "upstash/context7", use: "Feed the agent current library docs so it stops using outdated APIs." },
              { repo: "punkpeye/awesome-mcp-servers", use: "Find an existing server for almost any service." },
              { repo: "Ryze-AI-Adgent/open-seo-mcp-skills", use: "Free SEO MCP server and skills: keyword research, rank tracking, site audits and backlinks from inside Claude." },
          ] },
        ],
      },
      {
        title: "Skills, subagents & workflows",
        summary: "Ready-made ways of working you can drop into Claude Code.",
        body: [
          "Skills and subagents turn one-off prompts into repeatable workflows. Read a skill before installing it: it's instructions the agent will follow.",
          { repos: [
              { repo: "obra/superpowers", use: "Skills for brainstorming, planning, TDD and debugging so the agent works in small, checked steps." },
              { repo: "mattpocock/skills", use: "Engineering skills for planning, TDD and refactoring (see section 05)." },
              { repo: "wshobson/agents", use: "A large set of subagents, commands and plugins across languages and domains." },
              { repo: "hesreallyhim/awesome-claude-code", use: "Curated list of commands, hooks, workflows and tools for Claude Code." },
              { repo: "Panniantong/Agent-Reach", use: "Give your agent search and read access to X, Reddit, YouTube, GitHub and more from one CLI, with no API fees. Some sites use your own login; respect their terms." },
              { repo: "Aider-AI/aider", use: "A terminal pair programmer that works with many models; handy for comparing approaches." },
              { repo: "addyosmani/agent-skills", use: "Engineering workflow skills from spec to ship: planning, building, testing, review and release checks the agent follows every time." },
              { repo: "google/elephant-goldfish-model", use: "Draft a spec with full project context, then have fresh-eyes reviewers check it without the earlier chat to catch hidden assumptions." },
              { repo: "DietrichGebert/ponytail", use: "Pushes the agent to write less code: smaller diffs and fewer tokens, while risky logic still ships with a test." },
              { repo: "JuliusBrussee/caveman", use: "Shorter answers and smaller context to cut token use, as a skill plus a local proxy." },
              { repo: "QingYunA/answer-me-with-html", use: "Makes the agent answer hard questions as a readable one-page HTML document instead of a wall of chat." },
              { repo: "janestreet/agent_skills", use: "A Socratic tutor skill: it maps what you already know and teaches a new topic one question at a time." },
              { repo: "erkamyaman/rust-anything", use: "Rewrite an app in Rust piece by piece, checking each part against the original as you go." },
          ] },
        ],
      },
      {
        title: "Design & UI",
        summary: "Skills and libraries that stop agent-built interfaces looking generic.",
        body: [
          "Agents default to the same safe layouts. These give them taste, references and solid UI behaviour to build on.",
          { repos: [
              { repo: "Leonxlnx/taste-skill", use: "Gives coding agents art direction: reference images and a browser check instead of generic UI." },
              { repo: "heydamir/unslop", use: "Turns vibe-coded, AI-looking UI into a designed interface." },
              { repo: "nextlevelbuilder/ui-ux-pro-max-skill", use: "Design intelligence for UI work: styles, palettes, font pairings and stack-specific guidance." },
              { repo: "vercel-labs/ui", use: "Accessible UI behaviours (focus, keyboard, popups, drag and drop) for React, Vue, Svelte and Solid, with a skill so agents use them. In beta." },
              { repo: "kaankiziltug/logo-design-skill", use: "Logo design principles, process and SVG output for Claude and other agents." },
              { repo: "shader-effects-inc/shaders", use: "WebGPU shader components for React, Vue, Svelte, Solid and plain JS." },
          ] },
        ],
      },
      {
        title: "Memory, context & cost",
        summary: "Help agents remember, understand big codebases and spend fewer tokens.",
        body: [
          "Most agent mistakes come from missing context. These keep the right context around without paying for all of it every turn.",
          { repos: [
              { repo: "thedotmack/claude-mem", use: "Keeps context across sessions: records what the agent did and brings the relevant parts back next time." },
              { repo: "Graphify-Labs/graphify", use: "Turns a codebase, with its docs, SQL schemas and configs, into a queryable knowledge graph for agents and people." },
              { repo: "microsoft/TokenEconomizer", use: "A Microsoft Research project that learns from past runs in your repos to cut coding-agent cost without changing the agent." },
          ] },
        ],
      },
      {
        title: "Run agents at work",
        summary: "Orchestrate agents, hand them tickets and let them use the web.",
        body: [
          "For when one chat isn't enough: agents picking up issues, working in the background and reporting back.",
          { repos: [
              { repo: "paperclipai/paperclip", use: "Open-source dashboard for a team of AI agents: assign goals, track work, permissions and costs in one place." },
              { repo: "stablyai/orca", use: "Ask a bot in Slack, Linear or GitHub to fix a bug and get back a tested pull request, running on your own Claude Code or Codex." },
              { repo: "NousResearch/hermes-agent", use: "A self-hosted agent that writes skills from experience and remembers across sessions; works with any model." },
              { repo: "browser-use/browser-use", use: "Let an agent use websites: fill forms, pull data and run multi-step tasks in a real browser." },
          ] },
        ],
      },
      {
        title: "Creative: video, 3D & visuals",
        summary: "Code-first kits for motion, video and 3D that an agent can drive.",
        body: [
          "These work well with Claude Code because the output is code you can review and re-render.",
          { repos: [
              { repo: "remotion-dev/remotion", use: "Make videos with React; an agent writes the compositions and renders MP4s. Check the licence for company use." },
              { repo: "sloemo01/diorama", use: "A playbook and Three.js kit for detailed 3D dioramas (pixel art, toon or both) that an agent follows step by step." },
              { repo: "kajisho5/ffmpeg-skill", use: "Local video editing for coding agents: 42 FFmpeg tools with a machine-readable contract and an MCP server." },
              { repo: "openfilm/openfilm", use: "Turns a coding agent into a video agent, with editors to change anything it makes." },
              { repo: "wheresryan22/anatomy", use: "A skill for detailed, interactive isometric illustrations of machines and complex systems." },
              { repo: "patch-gg/pixelfx", use: "244 pixel-art effects, each a small piece of code, plus a skill for making your own." },
              { repo: "Leonxlnx/earshot", use: "Sound effects for coding agents: describe a sound in plain words and it's rendered in code, no audio files." },
          ] },
        ],
      },
      {
        title: "Prompting, evals & observability",
        summary: "Know whether a prompt or agent is actually good before you ship it.",
        body: [
          "Write test cases once, then rerun them every time you change a prompt, model or tool.",
          { repos: [
              { repo: "promptfoo/promptfoo", use: "Test prompts and agents against cases, compare models and red-team before release." },
              { repo: "langfuse/langfuse", use: "Trace agent runs in production: see each step, cost and latency, and score outputs." },
              { repo: "dair-ai/Prompt-Engineering-Guide", use: "A reference for prompting and context-engineering techniques with papers and examples." },
          ] },
        ],
      },
    ],
  },
];

/** Plain text of a guide, for search. */
const guideText = (g: Guide) =>
  [
    g.title,
    g.summary,
    ...g.body.map((b) =>
      typeof b === "string"
        ? b
        : "code" in b
          ? b.code
          : "links" in b
            ? b.links.map((l) => l.label).join(" ")
            : "repos" in b
              ? b.repos.map((r) => `${r.repo} ${r.use}`).join(" ")
              : `${b.h} ${b.items.join(" ")}`,
    ),
  ]
    .join(" ")
    .toLowerCase();

const ICONS: Record<string, LucideIcon> = {
  basics: Compass,
  "head-start": Rocket,
  "go-deeper": Layers,
  extras: Sparkles,
  skills: Wand2,
  repos: Github,
};
const slug = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Every guide flattened, with its section and a stable slug for the URL. */
const ALL = CATEGORIES.flatMap((c, ci) =>
  c.guides.map((g, gi) => {
    const text = guideText(g);
    const repos = g.body.reduce((n, b) => n + (typeof b === "object" && "repos" in b ? b.repos.length : 0), 0);
    return {
      key: `${c.id}/${slug(g.title)}`,
      cat: c,
      ci,
      gi,
      g,
      text,
      repos,
      mins: Math.max(1, Math.round(text.split(/\s+/).length / 200)),
    };
  }),
);
type Entry = (typeof ALL)[number];

/**
 * #repos filters to a section, #repos/mcp-servers-tooling opens a guide,
 * #cc/skills lists a catalog type, #cc/skills/development/x opens one, #trending.
 */
function readHash() {
  const h = decodeURIComponent(window.location.hash.slice(1));
  if (h === "trending") return { cat: "", open: "", cc: "", item: "", trending: true };
  const m = h.match(/^cc\/([a-z]+)(?:\/(.+))?$/);
  if (m && CC_TYPES.some((t) => t.id === m[1])) return { cat: "", open: "", cc: m[1], item: m[2] ?? "", trending: false };
  const entry = ALL.find((e) => e.key === h);
  if (entry) return { cat: entry.cat.id, open: entry.key, cc: "", item: "", trending: false };
  return { cat: CATEGORIES.some((c) => c.id === h) ? h : "all", open: "", cc: "", item: "", trending: false };
}

const Learn = () => {
  const { theme, toggleTheme } = useTheme();
  const [{ cat, open, cc, item, trending }, setRoute] = useState(readHash);
  const meta = useCatalogMeta();
  const [query, setQuery] = useState("");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState<"order" | "az" | "short">("order");
  const [copied, setCopied] = useState(false);
  usePageMeta(
    "Playbook — Mark Remetio",
    "Practical guides and resources for AI-assisted work: prompting, Claude workflows, agent skills and categorised GitHub repos with use cases.",
  );

  useEffect(() => {
    document.body.classList.add("mn-body");
    return () => document.body.classList.remove("mn-body");
  }, []);
  useEffect(() => {
    const onHash = () => setRoute(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(t);
  }, [copied]);

  const go = (hash: string) => {
    history.pushState(null, "", hash ? `#${hash}` : window.location.pathname);
    setRoute(readHash());
    window.scrollTo({ top: 0 });
  };

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => {
    const words = q.split(/\s+/).filter(Boolean);
    const list = ALL.filter((e) => (cat === "all" || e.cat.id === cat) && words.every((w) => e.text.includes(w)));
    if (sort === "az") return [...list].sort((a, b) => a.g.title.localeCompare(b.g.title));
    if (sort === "short") return [...list].sort((a, b) => a.mins - b.mins);
    return list;
  }, [q, cat, sort]);

  const entry = ALL.find((e) => e.key === open);
  const current = CATEGORIES.find((c) => c.id === cat);
  const CurIcon = current ? ICONS[current.id] ?? BookOpen : BookOpen;

  const renderBlock = (block: BodyBlock, i: number) => {
    if (typeof block === "string") return <p key={i}>{block}</p>;
    if ("code" in block)
      return (
        <pre key={i} className="lp-code">
          <code>{block.code}</code>
        </pre>
      );
    if ("links" in block)
      return (
        <ul key={i} className="lp-links">
          {block.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label} <ArrowUpRight size={14} />
              </a>
            </li>
          ))}
        </ul>
      );
    if ("repos" in block)
      return (
        <ul key={i} className="lp-repos">
          {block.repos.map((r) => {
            const [owner, name] = r.repo.split("/");
            return (
              <li key={r.repo}>
                <a href={`https://github.com/${r.repo}`} target="_blank" rel="noopener noreferrer">
                  <span className="lp-repo-ic" aria-hidden="true">
                    <Github size={16} />
                  </span>
                  <span className="lp-repo-t">
                    <span className="mn-mono lp-repo">
                      <span>{owner}/</span>
                      {name}
                    </span>
                    <span className="lp-use">{r.use}</span>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      );
    return (
      <div key={i} className="lp-list">
        <h4 className="mn-mono">{block.h}</h4>
        <ul>
          {block.items.map((it, j) => (
            <li key={j}>{it}</li>
          ))}
        </ul>
      </div>
    );
  };

  const Chips = ({ e }: { e: Entry }) => (
    <span className="lp-chips">
      <span className="lp-chip mn-mono">{slug(e.cat.label)}</span>
      <span className="lp-chip lp-chip-meta mn-mono">{e.repos ? `${e.repos} repos` : `${e.mins} min read`}</span>
    </span>
  );

  const detail = entry && (() => {
    const Icon = ICONS[entry.cat.id] ?? BookOpen;
    const idx = ALL.indexOf(entry);
    const prev = ALL[idx - 1];
    const next = ALL[idx + 1];
    return (
      <article className="lp-detail">
        <nav className="lp-crumbs mn-mono" aria-label="Breadcrumb">
          <button onClick={() => go("")}>playbook</button>
          <span>/</span>
          <button onClick={() => go(entry.cat.id)}>{slug(entry.cat.label)}</button>
          <span>/</span>
          <b>{entry.g.title}</b>
        </nav>
        <div className="lp-detail-grid">
          <div className="lp-detail-main">
            <header className="lp-detail-head">
              <span className="lp-tile" aria-hidden="true">
                <Icon size={22} />
              </span>
              <div>
                <h1>{entry.g.title}</h1>
                <p>{entry.g.summary}</p>
              </div>
            </header>
            <div className="lp-body">{entry.g.body.map(renderBlock)}</div>
            <div className="lp-pager">
              {prev ? (
                <button onClick={() => go(prev.key)}>
                  <span className="mn-mono">
                    <ArrowLeft size={13} /> Previous
                  </span>
                  <b>{prev.g.title}</b>
                </button>
              ) : (
                <span />
              )}
              {next && (
                <button className="next" onClick={() => go(next.key)}>
                  <span className="mn-mono">
                    Next <ArrowRight size={13} />
                  </span>
                  <b>{next.g.title}</b>
                </button>
              )}
            </div>
          </div>
          <aside className="lp-about">
            <h2 className="mn-mono">About</h2>
            <p>{entry.cat.blurb}</p>
            <dl>
              <div>
                <dt>Section</dt>
                <dd>
                  <button onClick={() => go(entry.cat.id)}>{entry.cat.label}</button>
                </dd>
              </div>
              <div>
                <dt>{entry.repos ? "Repos" : "Reading time"}</dt>
                <dd>{entry.repos ? entry.repos : `${entry.mins} min`}</dd>
              </div>
              <div>
                <dt>Guide</dt>
                <dd>
                  {entry.gi + 1} of {entry.cat.guides.length}
                </dd>
              </div>
            </dl>
            <button
              className="lp-copy"
              onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true), () => {})}
            >
              {copied ? <Check size={15} /> : <Link2 size={15} />} {copied ? "Link copied" : "Copy link"}
            </button>
            <p className="lp-about-note mn-mono">Written in my own words · not affiliated with any vendor</p>
          </aside>
        </div>
      </article>
    );
  })();

  return (
    <div className="mn ready lp">
      <aside className="lp-side" aria-label="Playbook">
        <a className="mn-brand lp-brand" href="/">
          <i aria-hidden="true" />
          Mark Remetio
        </a>
        <p className="lp-side-k mn-mono">Guides</p>
        <nav className="lp-side-nav" aria-label="Sections">
          <button className={`lp-side-link${cat === "all" && !entry ? " on" : ""}`} onClick={() => go("")}>
            <BookOpen size={17} aria-hidden="true" />
            <span>All guides</span>
            <em className="mn-mono">{ALL.length}</em>
          </button>
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c.id] ?? BookOpen;
            return (
              <button
                key={c.id}
                className={`lp-side-link${cat === c.id ? " on" : ""}`}
                aria-current={cat === c.id ? "true" : undefined}
                onClick={() => go(c.id)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{c.label}</span>
                <em className="mn-mono">{c.guides.length}</em>
              </button>
            );
          })}
        </nav>
        <p className="lp-side-k mn-mono">Claude Code catalog</p>
        <nav className="lp-side-nav" aria-label="Claude Code catalog">
          {CC_TYPES.map((t) => (
            <button
              key={t.id}
              className={`lp-side-link${cc === t.id ? " on" : ""}`}
              aria-current={cc === t.id ? "true" : undefined}
              onClick={() => go(`cc/${t.id}`)}
            >
              <t.icon size={17} aria-hidden="true" />
              <span>{t.label}</span>
              {meta?.counts[t.id] !== undefined && <em className="mn-mono">{meta.counts[t.id]}</em>}
            </button>
          ))}
          <button className={`lp-side-link${trending ? " on" : ""}`} aria-current={trending ? "true" : undefined} onClick={() => go("trending")}>
            <TrendingUp size={17} aria-hidden="true" />
            <span>Trending</span>
          </button>
        </nav>
        <p className="lp-side-k mn-mono">Resources</p>
        <nav className="lp-side-nav lp-side-res" aria-label="More">
          <a className="lp-side-link" href="/prompts">
            <Sparkles size={17} aria-hidden="true" />
            <span>Prompt library</span>
          </a>
          <a className="lp-side-link" href="/stack">
            <Wrench size={17} aria-hidden="true" />
            <span>Tools I use</span>
          </a>
          <a className="lp-side-link" href="/">
            <Home size={17} aria-hidden="true" />
            <span>Portfolio</span>
          </a>
          {SUPPORT_URL && (
            <a className="lp-side-link" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">
              <Coffee size={17} aria-hidden="true" />
              <span>Buy me a coffee</span>
            </a>
          )}
        </nav>
      </aside>

      <div className="lp-shell">
        <header className="lp-top">
          <label className="lp-top-search">
            <span className="mn-mono" aria-hidden="true">
              &gt;
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (entry) go(cat === "all" ? "" : cat);
                else if (cc && item) go(`cc/${cc}`);
                else if (trending) go("cc/skills");
              }}
              placeholder={cc || trending ? "Search components…" : "Search the playbook…"}
              aria-label={cc || trending ? "Search components" : "Search the playbook"}
            />
          </label>
          <nav className="mn-nav lp-top-nav" aria-label="Primary">
            <a href="/">Home</a>
            <NavMenus current="playbook" />
          </nav>
          <div className="lp-top-tools">
            <SupportButton />
            <PaletteButton />
            <button
              className="mn-icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        {trending ? (
          <TrendingView go={go} />
        ) : cc ? (
          <CatalogView key={cc} type={cc} item={item} go={go} query={query} setQuery={setQuery} />
        ) : detail ?? (
          <>
            <section className="lp-banner">
              <span className="lp-tile lg" aria-hidden="true">
                <CurIcon size={30} />
              </span>
              <div>
                <h1>
                  {current ? `${current.guides.length} ${current.label}` : `${ALL.length} guides & resources`}
                  {current && <span className="lp-banner-tag"> {current.tag}</span>}
                </h1>
                <p>
                  {current
                    ? current.blurb
                    : "My working reference for AI-assisted work: prompting, Claude workflows, agent skills and the open-source repos worth bookmarking, grouped so you can jump to what you need."}
                </p>
              </div>
            </section>

            <div className="lp-toolbar">
              <label className="lp-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search guides…"
                  aria-label="Search guides"
                />
              </label>
              <select className="lp-select" value={cat} onChange={(e) => go(e.target.value === "all" ? "" : e.target.value)} aria-label="Section">
                <option value="all">All sections</option>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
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
                  <option value="order">Playbook order</option>
                  <option value="az">A → Z</option>
                  <option value="short">Quickest read</option>
                </select>
              </label>
            </div>

            <p className="lp-count mn-mono" role="status">
              {shown.length} {shown.length === 1 ? "guide" : "guides"}
              {q && ` match “${query.trim()}”`}
            </p>

            {shown.length ? (
              <ul className={`lp-cards ${layout}`}>
                {shown.map((e) => {
                  const Icon = ICONS[e.cat.id] ?? BookOpen;
                  return (
                    <li key={e.key}>
                      <a
                        className="lp-card"
                        href={`#${e.key}`}
                        onClick={(ev) => {
                          ev.preventDefault();
                          go(e.key);
                        }}
                      >
                        <span className="lp-tile" aria-hidden="true">
                          <Icon size={19} />
                        </span>
                        <span className="lp-card-t">
                          <b className="mn-mono">{e.g.title}</b>
                          <span className="lp-card-d">{e.g.summary}</span>
                          <Chips e={e} />
                        </span>
                        <ArrowUpRight className="lp-card-go" size={16} aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="lp-empty">No guides match that search. Try “projects”, “mcp” or “prompt”.</p>
            )}
          </>
        )}

        <footer className="lp-foot mn-mono">
          <span>© {new Date().getFullYear()} Mark Remetio · Personal notes, not affiliated with any vendor</span>
          <span>
            <a href="/">Home</a> · <a href="/prompts">Prompts</a> · <a href="/stack">Tools</a>
          </span>
        </footer>
      </div>
    </div>
  );
};

export default Learn;
