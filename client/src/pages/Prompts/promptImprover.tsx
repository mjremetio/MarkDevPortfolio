import { useMemo } from "react";
import { Check, X } from "lucide-react";
import { bullets, Field, Multi, OutputPanel, Pick, pick, Step, useSharedState, type Opt } from "./builders";
import "./tools.css";

/**
 * Prompt improver: rewrites a rough prompt into the shape this library uses
 * (task, context with fill-ins, numbered steps, an Output line) using fixed
 * rules in the browser. No AI call, nothing leaves the page.
 */

type Kind = "auto" | "code" | "debug" | "write" | "design" | "data" | "general";

const KINDS: Opt[] = [
  { id: "auto", label: "Detect it", hint: "From your words" },
  { id: "code", label: "Build / code" },
  { id: "debug", label: "Debug / fix" },
  { id: "write", label: "Write / edit" },
  { id: "design", label: "Design / UI" },
  { id: "data", label: "Data / SQL" },
  { id: "general", label: "General" },
];

const FORMATS: Opt[] = [
  { id: "auto", label: "Best fit" },
  { id: "steps", label: "Numbered steps" },
  { id: "table", label: "Table" },
  { id: "code", label: "Code + explanation" },
  { id: "bullets", label: "Short bullets" },
  { id: "json", label: "JSON" },
  { id: "draft", label: "Ready-to-use draft" },
];

const EXTRAS: Opt[] = [
  { id: "ask", label: "Ask questions first if unclear" },
  { id: "assume", label: "State assumptions" },
  { id: "concise", label: "Be concise" },
  { id: "nofacts", label: "No invented facts" },
  { id: "options", label: "Give 2 alternatives" },
  { id: "why", label: "Explain the reasoning briefly" },
];

const KEYWORDS: Record<Exclude<Kind, "auto" | "general">, RegExp> = {
  debug: /\b(error|bug|fix|broken|crash|exception|fail(s|ing|ed)?|not working|doesn'?t work|stack ?trace|undefined|null pointer|500|timeout)\b/i,
  data: /\b(sql|query|queries|database|db|table|csv|spreadsheet|excel|postgres|mysql|data ?set|analy[sz]e|dashboard|metrics?)\b/i,
  design: /\b(design|ui|ux|layout|landing page|logo|colou?rs?|font|typography|figma|mockup|wireframe|style)\b/i,
  write: /\b(write|blog|email|post|copy|article|caption|rewrite|proofread|essay|newsletter|bio|cover letter|linkedin)\b/i,
  code: /\b(build|implement|function|component|api|endpoint|refactor|code|script|app|website|react|python|typescript|javascript|php|laravel|deploy|test)\b/i,
};

function detect(text: string): Exclude<Kind, "auto"> {
  for (const k of ["debug", "data", "design", "write", "code"] as const) if (KEYWORDS[k].test(text)) return k;
  return "general";
}

const ROLE: Record<Exclude<Kind, "auto">, string> = {
  code: "Act as a senior engineer working in my codebase.",
  debug: "Act as a senior engineer helping me debug.",
  write: "Act as an experienced editor and writer.",
  design: "Act as a senior product designer.",
  data: "Act as a senior data engineer.",
  general: "Act as an expert in this topic.",
};

const CONTEXT: Record<Exclude<Kind, "auto">, string[]> = {
  code: ["Stack and versions: [e.g. Next.js 15, TypeScript, Postgres]", "Relevant code: [paste the files or functions involved]", "Constraints: [performance, libraries to use or avoid, style rules]"],
  debug: ["Error message or stack trace: [paste it]", "Expected: [what should happen]", "Actual: [what happens instead]", "What I've tried: [list]", "Environment: [OS, runtime and library versions]"],
  write: ["Audience: [who reads this]", "Goal: [what the reader should do or feel]", "Tone: [e.g. plain and friendly]", "Length: [e.g. 150 words]", "Facts to include: [names, numbers, links]"],
  design: ["Product and users: [what it is, who uses it]", "Platform: [web, iOS, Android; breakpoints]", "Brand: [colours, fonts, existing components]", "Screenshot or current code: [attach or paste]"],
  data: ["Database and version: [e.g. PostgreSQL 16]", "Schema: [paste the CREATE TABLE statements or columns]", "Sample rows: [a few examples]", "Size: [rough row counts]"],
  general: ["Background: [what I already know or have tried]", "Constraints: [time, budget, tools]", "What a good answer looks like: [e.g. a short plan I can act on today]"],
};

const STEPS: Record<Exclude<Kind, "auto">, string[]> = {
  code: [
    "Outline the approach in a few bullets before writing code.",
    "Write complete, runnable code that matches my stack and existing conventions.",
    "Handle errors and edge cases explicitly; list the ones you covered.",
    "Show how to test it (commands or a test file).",
  ],
  debug: [
    "Restate the problem as expected vs actual.",
    "List the most likely causes, most likely first.",
    "Tell me exactly what to check or log to confirm the cause.",
    "Give the smallest fix, showing only the changed code.",
    "Add a test that would have caught it.",
  ],
  write: [
    "Open with a strong first line that earns the next one.",
    "Keep sentences short and words plain; cut clichés and filler.",
    "Stick to the length and tone above.",
    "End with one clear call to action.",
  ],
  design: [
    "Restate the goal and the main user task.",
    "Propose the structure and visual hierarchy, top to bottom.",
    "Give concrete values: spacing, type sizes, colours, radii.",
    "Check accessibility: contrast, focus states, touch targets.",
  ],
  data: [
    "Confirm the tables and columns you're assuming.",
    "Write the query or analysis, with comments on each part.",
    "Flag edge cases: nulls, duplicates, time zones, empty results.",
    "Note indexes or performance concerns for large tables.",
  ],
  general: ["Restate what I'm asking in one sentence.", "Answer step by step, most important first.", "Suggest one concrete next step."],
};

const FORMAT_TEXT: Record<string, string> = {
  steps: "numbered steps",
  table: "a table",
  code: "code first, then a short explanation",
  bullets: "short bullet points",
  json: "valid JSON only",
  draft: "a ready-to-use draft, then 2 short notes on choices you made",
};
const BEST_FORMAT: Record<Exclude<Kind, "auto">, string> = {
  code: "code",
  debug: "steps",
  write: "draft",
  design: "bullets",
  data: "code",
  general: "steps",
};

const FILLER = /^(hey|hi|hello)[,!.\s]+|^(please\s+)?(can|could|would) you( please)?\s+|^(i want you to|i need you to|i would like you to|i'd like you to|pls|please|kindly)\s+/i;

const VAGUE = /\b(better|good|nice|cool|improve it|make it pop|optimi[sz]e it)\b/gi;

/** Tidies the task text and returns the vague words that still need defining. */
function clean(raw: string) {
  let t = raw.replace(/\s+/g, " ").trim();
  for (let i = 0; i < 3; i++) t = t.replace(FILLER, "");
  t = t
    .replace(/\s*,?\s*\b(and|or)\s+(stuff|things|something|whatever|so on)\b/gi, "")
    .replace(/\s*,?\s*\betc\b\.?/gi, "")
    .replace(/\?+(\s|$)/g, ".$1")
    .replace(/\bi\b/g, "I")
    .replace(/\b(dont|cant|wont|doesnt|isnt|didnt|im|ive|youre|thats|whats)\b/gi, (w) =>
      ({ dont: "don't", cant: "can't", wont: "won't", doesnt: "doesn't", isnt: "isn't", didnt: "didn't", im: "I'm", ive: "I've", youre: "you're", thats: "that's", whats: "what's" })[w.toLowerCase()] ?? w,
    )
    .replace(/\bits (slow|not|broken|too|very|really|so|always|still|a|an|the)\b/gi, (m) => m.replace(/its/i, "it's"))
    .replace(/(^|[.!]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
  if (!t) return { task: "", vague: [] as string[] };
  if (!/[.!:]$/.test(t)) t += ".";
  const vague = Array.from(new Set((t.match(VAGUE) ?? []).map((w) => w.toLowerCase())));
  t = t.replace(VAGUE, (w) => `"${w}"`);
  return { task: t, vague };
}

// ── scoring ──

type CheckRow = { id: string; label: string; pass: boolean };

function score(text: string): CheckRow[] {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return [
    { id: "goal", label: "A clear task (6+ words)", pass: words >= 6 },
    { id: "context", label: "Context: stack, audience or background", pass: words > 30 || /\b(my|our|i'?m using|using|for (a|an|my))\b.+/i.test(text) },
    { id: "format", label: "Says what the answer should look like", pass: /\b(table|list|json|bullets?|steps?|code|words|paragraphs?|format|output|markdown)\b/i.test(text) },
    { id: "limits", label: "Constraints or things to avoid", pass: /\b(must|don'?t|do not|avoid|only|under|limit|without|never|at most|max)\b/i.test(text) },
    // quoted words are ones the prompt asks the reader to define
    { id: "specific", label: "No vague words (better, nice, stuff, etc.)", pass: !/\b(better|good|nice|cool|stuff|things?|something|etc|improve it|make it pop)\b/i.test(text.replace(/"[^"]*"/g, "")) },
    { id: "single", label: "One main question, not several", pass: (text.match(/\?/g) ?? []).length <= 1 },
  ];
}

interface ImpState {
  raw: string;
  kind: string;
  format: string;
  extras: string[];
}

const SAMPLE = "can you make my react app faster? its slow and stuff";

const DEFAULTS: ImpState = { raw: SAMPLE, kind: "auto", format: "auto", extras: ["ask", "assume", "concise"] };

function improve(s: ImpState) {
  const kind = s.kind === "auto" ? detect(s.raw) : (s.kind as Exclude<Kind, "auto">);
  const cleaned = clean(s.raw);
  const task = cleaned.task || "[Describe the task in one or two sentences.]";
  const define = cleaned.vague.map((w) => `What "${w}" means here: [be specific, e.g. a number, a metric or an example]`);
  const fmt = FORMAT_TEXT[s.format === "auto" ? BEST_FORMAT[kind] : s.format];
  const steps = [
    s.extras.includes("ask") && "If anything important is missing or unclear, ask me up to 3 short questions before answering.",
    ...STEPS[kind],
    s.extras.includes("assume") && "List any assumptions you made.",
    s.extras.includes("options") && "Offer 2 alternative approaches and when to pick each.",
    s.extras.includes("why") && "Explain the reasoning in a sentence or two, not more.",
  ].filter(Boolean) as string[];
  const rules = [s.extras.includes("concise") && "Be concise; skip preamble and summaries.", s.extras.includes("nofacts") && "Don't invent facts, numbers, quotes or links. Say when you don't know."];
  const ruleText = bullets(rules);
  const text = `${ROLE[kind]}

## Task
${task}

## Context
${bullets([...define, ...CONTEXT[kind]])}

## Please:
${steps.map((x, i) => `${i + 1}. ${x}`).join("\n")}
${ruleText ? `\n## Rules\n${ruleText}\n` : ""}
Output: ${fmt}.`;
  return { kind, text };
}

function ScoreCard({ before, after }: { before: CheckRow[]; after: CheckRow[] }) {
  const pct = (rows: CheckRow[]) => Math.round((rows.filter((r) => r.pass).length / rows.length) * 100);
  const b = pct(before);
  const a = pct(after);
  return (
    <div className="pi-score">
      <div className="pi-bars">
        <div>
          <span className="mn-mono">Before</span>
          <i style={{ ["--w" as string]: `${b}%` }} className={b < 50 ? "low" : ""} />
          <b>{b}</b>
        </div>
        <div>
          <span className="mn-mono">After</span>
          <i style={{ ["--w" as string]: `${a}%` }} />
          <b>{a}</b>
        </div>
      </div>
      <ul>
        {before.map((r) => (
          <li key={r.id} className={r.pass ? "ok" : ""}>
            {r.pass ? <Check size={13} /> : <X size={13} />}
            {r.label}
          </li>
        ))}
      </ul>
      <p className="mn-mono">Fill in the [brackets] before you send it.</p>
    </div>
  );
}

export function PromptImprover() {
  const [s, setS] = useSharedState("improve", DEFAULTS);
  const set = <K extends keyof ImpState>(k: K) => (v: ImpState[K]) => setS((p) => ({ ...p, [k]: v }));
  const { kind, text } = useMemo(() => improve(s), [s]);
  const before = useMemo(() => score(s.raw), [s.raw]);
  const after = useMemo(() => score(text), [text]);
  const kindLabel = pick(KINDS, kind)!.label;

  return (
    <div className="bd">
      <div className="bd-steps">
        <Step n={1} title="Paste your rough prompt" hint="Nothing is sent anywhere; the rewrite happens in your browser.">
          <Field label="Your prompt" area value={s.raw} onChange={set("raw")} placeholder="e.g. fix my login page its broken" />
        </Step>
        <Step n={2} title="What kind of task?" hint={s.kind === "auto" ? `Detected: ${kindLabel}` : undefined}>
          <Pick label="Task" options={KINDS} value={s.kind} onChange={set("kind")} cols={4} />
        </Step>
        <Step n={3} title="Answer format">
          <Pick label="Format" options={FORMATS} value={s.format} onChange={set("format")} cols={4} />
        </Step>
        <Step n={4} title="Extras">
          <Multi label="Extras" options={EXTRAS} value={s.extras} onChange={set("extras")} />
        </Step>
      </div>
      <OutputPanel
        title={`Improved · ${kindLabel}`}
        summary="Task, context to fill in, numbered steps and an Output line."
        preview={<ScoreCard before={before} after={after} />}
        prompt={text}
        file="improved-prompt.md"
        onReset={() => setS(() => DEFAULTS)}
        target="Claude, ChatGPT or Claude Code"
      />
    </div>
  );
}
