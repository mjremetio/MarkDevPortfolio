import { useMemo } from "react";
import { Field, Multi, OutputPanel, Pick, pick, Step, useSharedState, type Opt } from "./builders";
import "./tools.css";

/**
 * CLAUDE.md / AGENTS.md builder: pick a stack, commands, conventions and the
 * rules an agent should follow, and get a short, specific project-instructions
 * file. Kept deliberately brief: agents follow a tight file better than a long one.
 */

const KIND: Opt[] = [
  { id: "claude", label: "CLAUDE.md", hint: "Claude Code" },
  { id: "agents", label: "AGENTS.md", hint: "Codex, Cursor, Copilot, others" },
  { id: "both", label: "Both", hint: "AGENTS.md + a CLAUDE.md that imports it" },
];

type StackDef = Opt & {
  lang: "js" | "py" | "php" | "go" | "rust" | "swift" | "dart";
  layout: string[];
  notes: string[];
  cmds?: Partial<Record<CmdKey, string>>;
};
type CmdKey = "install" | "dev" | "test" | "lint" | "typecheck" | "build";

const STACKS: StackDef[] = [
  {
    id: "next",
    label: "Next.js",
    hint: "React, TypeScript, App Router",
    lang: "js",
    layout: ["app/: routes, layouts and server components", "components/: shared UI", "lib/: server and client utilities"],
    notes: ["Default to Server Components; add \"use client\" only for interactivity or browser APIs.", "Fetch data on the server; never expose secrets to client components."],
  },
  {
    id: "vite",
    label: "React + Vite",
    hint: "SPA, TypeScript",
    lang: "js",
    layout: ["src/pages/: one folder per route", "src/components/: shared UI", "src/lib/: utilities and API clients"],
    notes: ["Keep components small; lift state only as far as needed.", "Data fetching goes through the existing API client, not ad-hoc fetch calls."],
  },
  {
    id: "node",
    label: "Node API",
    hint: "Express / Fastify, TypeScript",
    lang: "js",
    layout: ["src/routes/: HTTP handlers (thin)", "src/services/: business logic", "src/db/: queries and migrations"],
    notes: ["Validate every request body at the edge (zod or the existing validator).", "Handlers stay thin; logic lives in services so it can be tested without HTTP."],
  },
  {
    id: "monorepo",
    label: "Monorepo",
    hint: "pnpm workspaces / Turborepo",
    lang: "js",
    layout: ["apps/: deployable apps", "packages/: shared libraries and config"],
    notes: ["Run commands from the repo root with filters, e.g. pnpm --filter <pkg> test.", "Shared code goes in packages/, never copied between apps."],
  },
  {
    id: "fastapi",
    label: "Python FastAPI",
    hint: "uv, pytest, ruff",
    lang: "py",
    layout: ["app/api/: routers", "app/services/: business logic", "app/models/: Pydantic and ORM models", "tests/: pytest"],
    notes: ["Type-hint everything; Pydantic models for every request and response.", "Use dependency injection for DB sessions and auth."],
    cmds: { install: "uv sync", dev: "uv run fastapi dev app/main.py", test: "uv run pytest", lint: "uv run ruff check . && uv run ruff format --check .", typecheck: "uv run mypy app" },
  },
  {
    id: "django",
    label: "Django",
    hint: "Python, pytest",
    lang: "py",
    layout: ["<project>/: settings and urls", "<app>/: models, views, templates per app", "tests/ or <app>/tests/"],
    notes: ["Keep views thin; put logic in models or services.", "Every model change needs a migration: makemigrations, then review the file."],
    cmds: { install: "uv sync", dev: "uv run python manage.py runserver", test: "uv run pytest", lint: "uv run ruff check .", build: "uv run python manage.py check --deploy" },
  },
  {
    id: "laravel",
    label: "Laravel",
    hint: "PHP, Pest / PHPUnit",
    lang: "php",
    layout: ["app/Http/: controllers and requests", "app/Models/: Eloquent models", "app/Services/: business logic", "database/migrations/", "tests/Feature and tests/Unit"],
    notes: ["Validate with Form Requests; authorise with policies.", "Eager-load relations to avoid N+1 queries.", "Never edit a migration that has run in production; add a new one."],
    cmds: { install: "composer install && npm install", dev: "composer run dev", test: "php artisan test", lint: "./vendor/bin/pint --test", typecheck: "./vendor/bin/phpstan analyse" },
  },
  {
    id: "go",
    label: "Go",
    hint: "Modules, go test",
    lang: "go",
    layout: ["cmd/: entry points", "internal/: private packages", "pkg/: public packages (if any)"],
    notes: ["Return errors, wrap them with context (fmt.Errorf with %w); no panics in library code.", "Accept interfaces, return structs; keep packages small."],
    cmds: { install: "go mod download", dev: "go run ./cmd/...", test: "go test ./...", lint: "golangci-lint run", build: "go build ./..." },
  },
  {
    id: "rust",
    label: "Rust",
    hint: "Cargo",
    lang: "rust",
    layout: ["src/: crate source", "tests/: integration tests"],
    notes: ["No unwrap() or expect() outside tests and main; use ? with proper error types.", "Run clippy and fix warnings rather than allowing them."],
    cmds: { install: "cargo fetch", dev: "cargo run", test: "cargo test", lint: "cargo clippy -- -D warnings && cargo fmt --check", build: "cargo build --release" },
  },
  {
    id: "swift",
    label: "Swift iOS",
    hint: "SwiftUI, Xcode",
    lang: "swift",
    layout: ["<App>/Views/: SwiftUI views", "<App>/Models/: data and state", "<App>Tests/: XCTest / Swift Testing"],
    notes: ["SwiftUI first; keep views small and previewable.", "Use async/await and @MainActor for UI updates; no force unwraps."],
    cmds: { dev: "open <App>.xcodeproj", test: "xcodebuild test -scheme <App> -destination 'platform=iOS Simulator,name=iPhone 16'", lint: "swiftlint", build: "xcodebuild build -scheme <App>" },
  },
  {
    id: "flutter",
    label: "Flutter",
    hint: "Dart",
    lang: "dart",
    layout: ["lib/features/: one folder per feature", "lib/shared/: widgets and utilities", "test/"],
    notes: ["Prefer const widgets; keep build methods small.", "State management follows the existing pattern; don't introduce a second one."],
    cmds: { install: "flutter pub get", dev: "flutter run", test: "flutter test", lint: "flutter analyze", build: "flutter build apk" },
  },
];

const PM: Opt[] = [
  { id: "npm", label: "npm" },
  { id: "pnpm", label: "pnpm" },
  { id: "yarn", label: "yarn" },
  { id: "bun", label: "bun" },
];

function jsCmds(pm: string): Record<CmdKey, string> {
  const run = pm === "npm" ? "npm run" : pm;
  return {
    install: `${pm} install`,
    dev: `${run} dev`,
    test: pm === "npm" ? "npm test" : `${pm} test`,
    lint: `${run} lint`,
    typecheck: `${run} typecheck`,
    build: `${run} build`,
  };
}

const CONVENTIONS: Opt[] = [
  { id: "strict", label: "Strict types, no any" },
  { id: "small", label: "Small, focused functions" },
  { id: "named", label: "Named exports" },
  { id: "colocate", label: "Tests next to code" },
  { id: "minimal", label: "Minimal diffs" },
  { id: "existing", label: "Reuse existing helpers" },
  { id: "comments", label: "Comments explain why" },
  { id: "errors", label: "Handle errors explicitly" },
  { id: "a11y", label: "Accessible UI (AA)" },
  { id: "commits", label: "Conventional commits" },
];
const CONVENTION_TEXT: Record<string, string> = {
  strict: "Strict typing everywhere. No any (or untyped equivalents); narrow unknown values instead.",
  small: "Prefer small functions with one job. Split a file when it passes ~300 lines.",
  named: "Use named exports, not default exports.",
  colocate: "Put tests next to the code they test (foo.ts and foo.test.ts).",
  minimal: "Keep diffs minimal: change what the task needs, don't reformat or rename unrelated code.",
  existing: "Search for an existing helper or component before writing a new one.",
  comments: "Comments explain why, not what. Delete commented-out code.",
  errors: "Handle errors explicitly; never swallow them silently. Show users a useful message.",
  a11y: "UI must be keyboard accessible with visible focus, labelled controls and AA contrast.",
  commits: "Commit messages follow Conventional Commits (feat:, fix:, chore: …).",
};

const WORKFLOW: Opt[] = [
  { id: "plan", label: "Plan before multi-file changes" },
  { id: "verify", label: "Run checks before saying done" },
  { id: "tdd", label: "Failing test first for bugs" },
  { id: "deps", label: "Ask before adding dependencies" },
  { id: "secrets", label: "Never touch secrets / .env" },
  { id: "danger", label: "Ask before migrations, deploys, deletes" },
  { id: "docs", label: "Update docs with behaviour changes" },
  { id: "branch", label: "Work on a branch, never main" },
  { id: "ask", label: "Ask when requirements are unclear" },
];
const WORKFLOW_TEXT: Record<string, string> = {
  plan: "For changes touching more than two files, write a short plan first and confirm it before coding.",
  verify: "Before saying a task is done, run the test, lint and type-check commands above and fix what fails. Report anything you could not run.",
  tdd: "For a bug: reproduce it with a failing test first, then fix it, then show the test passing.",
  deps: "Ask before adding a dependency. Prefer the standard library or what is already installed.",
  secrets: "Never read, print or commit .env files, keys or tokens. Use the existing config loader.",
  danger: "Ask before running migrations, deploys, force pushes or anything that deletes data.",
  docs: "When behaviour or setup changes, update the README or the relevant doc in the same change.",
  branch: "Never commit directly to main. Work on a branch and keep commits focused.",
  ask: "If the request is ambiguous, ask one clear question instead of guessing.",
};

interface MdState {
  kind: string;
  name: string;
  about: string;
  stack: string;
  pm: string;
  install: string;
  dev: string;
  test: string;
  lint: string;
  typecheck: string;
  build: string;
  layout: string;
  conventions: string[];
  workflow: string[];
  avoid: string;
  notes: string;
}

const DEFAULTS: MdState = {
  kind: "claude",
  name: "",
  about: "",
  stack: "next",
  pm: "pnpm",
  install: "",
  dev: "",
  test: "",
  lint: "",
  typecheck: "",
  build: "",
  layout: "",
  conventions: ["strict", "minimal", "existing", "errors"],
  workflow: ["plan", "verify", "deps", "secrets", "danger"],
  avoid: "",
  notes: "",
};

const CMD_KEYS: { k: CmdKey; label: string }[] = [
  { k: "install", label: "Install" },
  { k: "dev", label: "Dev server" },
  { k: "test", label: "Test" },
  { k: "lint", label: "Lint / format" },
  { k: "typecheck", label: "Type-check" },
  { k: "build", label: "Build" },
];

function defaultCmds(stack: StackDef, pm: string): Partial<Record<CmdKey, string>> {
  return stack.lang === "js" ? { ...jsCmds(pm), ...stack.cmds } : (stack.cmds ?? {});
}

function buildFile(s: MdState) {
  const stack = STACKS.find((x) => x.id === s.stack) ?? STACKS[0];
  const defs = defaultCmds(stack, s.pm);
  const cmds = CMD_KEYS.map(({ k, label }) => [label, (s[k] || defs[k] || "").trim()] as const).filter(([, v]) => v);
  const layout = s.layout.trim()
    ? s.layout
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : stack.layout;
  const avoid = s.avoid
    .split("\n")
    .map((l) => l.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
  const name = s.name.trim() || "[Project name]";
  const about = s.about.trim() || "[One or two sentences: what this project is and who uses it.]";

  const lines = [
    `# ${name}`,
    "",
    about,
    "",
    `Stack: ${stack.label}${stack.hint ? ` (${stack.hint})` : ""}${stack.lang === "js" ? `, ${s.pm}` : ""}.`,
    "",
    "## Commands",
    "",
    ...cmds.map(([label, v]) => `- ${label}: \`${v}\``),
    "",
    "## Layout",
    "",
    ...layout.map((l) => `- ${l.replace(/^[-*]\s*/, "")}`),
    "",
    "## Conventions",
    "",
    ...stack.notes.map((n) => `- ${n}`),
    ...s.conventions.map((c) => CONVENTION_TEXT[c]).filter(Boolean).map((t) => `- ${t}`),
    "",
    "## How to work here",
    "",
    ...s.workflow.map((w) => WORKFLOW_TEXT[w]).filter(Boolean).map((t) => `- ${t}`),
  ];
  if (avoid.length) lines.push("", "## Don't", "", ...avoid.map((a) => `- ${a}`));
  if (s.notes.trim()) lines.push("", "## Notes", "", s.notes.trim());
  const body = lines.join("\n").replace(/\n{3,}/g, "\n\n");

  if (s.kind === "both") {
    return `<!-- AGENTS.md -->\n${body}\n\n<!-- CLAUDE.md (a separate file next to AGENTS.md) -->\n@AGENTS.md\n\n## Claude Code\n\n- Use plan mode for anything touching more than two files.\n- Prefer the commands above over ad-hoc scripts; ask before installing global tools.`;
  }
  return body;
}

function FilePreview({ text, kind }: { text: string; kind: string }) {
  const heads = text.split("\n").filter((l) => l.startsWith("#"));
  const fileName = kind === "agents" ? "AGENTS.md" : kind === "both" ? "AGENTS.md + CLAUDE.md" : "CLAUDE.md";
  return (
    <div className="cm-prev" aria-hidden="true">
      <div className="cm-tab mn-mono">{fileName}</div>
      <div className="cm-body">
        {heads.map((h, i) => (
          <div key={i} className={h.startsWith("## ") ? "h2" : "h1"}>
            {h.replace(/^#+\s*/, "")}
          </div>
        ))}
        <div className="cm-lines mn-mono">{text.split("\n").length} lines</div>
      </div>
    </div>
  );
}

export function ClaudeMdBuilder() {
  const [s, setS] = useSharedState("claude-md", DEFAULTS);
  const set = <K extends keyof MdState>(k: K) => (v: MdState[K]) => setS((p) => ({ ...p, [k]: v }));
  const stack = STACKS.find((x) => x.id === s.stack) ?? STACKS[0];
  const defs = defaultCmds(stack, s.pm);
  const text = useMemo(() => buildFile(s), [s]);
  const kind = pick(KIND, s.kind)!;

  return (
    <div className="bd">
      <div className="bd-steps">
        <Step n={1} title="Which file?" hint="Claude Code reads CLAUDE.md; most other agents read AGENTS.md.">
          <Pick label="File" options={KIND} value={s.kind} onChange={set("kind")} cols={3} />
        </Step>
        <Step n={2} title="The project">
          <div className="bd-row">
            <Field label="Name" value={s.name} onChange={set("name")} placeholder="Acme Dashboard" />
            <Field label="What it is" value={s.about} onChange={set("about")} placeholder="Internal dashboard for support agents to triage tickets." />
          </div>
        </Step>
        <Step n={3} title="Stack">
          <Pick label="Stack" options={STACKS} value={s.stack} onChange={set("stack")} cols={3} />
          {stack.lang === "js" && <Pick label="Package manager" options={PM} value={s.pm} onChange={set("pm")} cols={4} />}
        </Step>
        <Step n={4} title="Commands" hint="Pre-filled for your stack. Edit any that differ in your repo.">
          <div className="bd-row cm-cmds">
            {CMD_KEYS.map(({ k, label }) => (
              <Field key={k} label={label} value={s[k]} onChange={set(k)} placeholder={defs[k] ?? "(none)"} />
            ))}
          </div>
        </Step>
        <Step n={5} title="Layout" hint="One folder per line. Leave empty to use the stack's usual layout.">
          <Field label="Key folders" area value={s.layout} onChange={set("layout")} placeholder={stack.layout.join("\n")} />
        </Step>
        <Step n={6} title="Conventions">
          <Multi label="Conventions" options={CONVENTIONS} value={s.conventions} onChange={set("conventions")} />
        </Step>
        <Step n={7} title="How the agent should work">
          <Multi label="Workflow" options={WORKFLOW} value={s.workflow} onChange={set("workflow")} />
        </Step>
        <Step n={8} title="Things to avoid">
          <Field
            label="Don't (one per line)"
            area
            value={s.avoid}
            onChange={set("avoid")}
            placeholder={"Don't edit generated files in src/gen/\nDon't use moment.js; use date-fns\nDon't change the public API without asking"}
          />
          <Field label="Anything else" area value={s.notes} onChange={set("notes")} placeholder="Gotchas, environments, who to ask…" />
        </Step>
      </div>
      <OutputPanel
        title={`${kind.label} · ${stack.label}`}
        summary={`${text.split("\n").length} lines. Short on purpose: agents follow a tight file better than a long one.`}
        preview={<FilePreview text={text} kind={s.kind} />}
        prompt={text}
        file={s.kind === "agents" || s.kind === "both" ? "AGENTS.md" : "CLAUDE.md"}
        onReset={() => setS(() => DEFAULTS)}
        target="a file of that name at your repo root"
      />
    </div>
  );
}
