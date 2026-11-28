// Coding prompts library for the /prompts page.
// Original prompts written for pasting into Claude (Claude Code or chat).
// Placeholders in [square brackets] are meant to be replaced before sending.

export type CodingCategory =
  | "Agents & MCP"
  | "RAG & Retrieval"
  | "LLM Cost & Performance"
  | "Debugging"
  | "Code Review & Refactoring"
  | "Testing"
  | "Frontend & UI"
  | "Backend & APIs"
  | "DevOps & Shipping"
  | "Planning & Specs";

export interface CodingPrompt {
  id: string; // kebab-case, unique
  title: string; // short, sentence case
  category: CodingCategory;
  level: "Beginner" | "Intermediate" | "Advanced";
  summary: string; // one sentence: what it gets you
  tags: string[]; // 2-4 short tags
  prompt: string; // the full prompt, ready to paste
}

export const CODING_CATEGORIES: CodingCategory[] = [
  "Agents & MCP",
  "RAG & Retrieval",
  "LLM Cost & Performance",
  "Debugging",
  "Code Review & Refactoring",
  "Testing",
  "Frontend & UI",
  "Backend & APIs",
  "DevOps & Shipping",
  "Planning & Specs",
];

export const CODING_PROMPTS: CodingPrompt[] = [
  // ---------------------------------------------------------------------------
  // Agents & MCP
  // ---------------------------------------------------------------------------
  {
    id: "design-agent-tool-set",
    title: "Design a clean tool set for an agent",
    category: "Agents & MCP",
    level: "Intermediate",
    summary:
      "Turns a vague list of capabilities into a small, well-named set of tools with schemas an LLM can actually use correctly.",
    tags: ["agents", "tool use", "schemas"],
    prompt: `I'm building an LLM agent and need help designing its tools before I write any code.

What the agent should accomplish: [describe the agent's job in 2-3 sentences]
Systems it can touch: [list APIs, databases, files, services]
Things it must never do: [list hard limits, e.g. delete records, send email without approval]

Please:
1. Propose the smallest set of tools that covers the job. Prefer a few well-scoped tools over many thin wrappers around endpoints.
2. For each tool give: name (verb_noun), a description written for the model (when to use it AND when not to), a JSON Schema for inputs with required fields and enums where possible, and the shape of a successful and a failed result.
3. Make errors useful to the model: say what went wrong and what to try next, not just a status code.
4. Flag any tool that is destructive or irreversible and suggest a confirmation or dry-run pattern for it.
5. Point out overlaps or ambiguities that could make the model pick the wrong tool.

Output: a table summarising the tools, then each tool's full definition as JSON, then a short list of open design questions.`,
  },
  {
    id: "agent-loop-with-stop-conditions",
    title: "Build an agent loop with real stop conditions",
    category: "Agents & MCP",
    level: "Advanced",
    summary:
      "Gets you a production-shaped agent loop with step limits, budget caps, loop detection and a clean final answer path.",
    tags: ["agents", "agent loop", "guardrails"],
    prompt: `Write an agent loop for my project that won't run forever or burn money silently.

Language/runtime: [e.g. TypeScript on Node 22, Python 3.12]
LLM SDK I use: [name it]
Tools already defined: [paste tool definitions or file path]
Task the agent performs: [describe]

Requirements:
1. A loop that sends messages, executes any requested tool calls (in parallel when independent), appends results, and repeats.
2. Stop conditions, each with a distinct exit reason: model returns a final answer, max steps reached, token or cost budget exceeded, wall-clock timeout, the same tool called with identical arguments 3 times in a row, or a tool returns a fatal error.
3. On any non-success exit, ask the model once for a best-effort summary of progress so the user gets something useful.
4. Structured logging per step: step number, tool name, arguments (redacted where sensitive), latency, tokens in/out.
5. Configurable limits via a single options object with sensible defaults.

Output: the complete code in one file, then a short explanation of each stop condition and how to tune it. Don't hard-code model names; take them from config.`,
  },
  {
    id: "human-in-the-loop-approvals",
    title: "Add human approval to risky agent actions",
    category: "Agents & MCP",
    level: "Advanced",
    summary:
      "Designs an approval gate so an agent pauses before destructive or costly actions and resumes cleanly after a human decides.",
    tags: ["agents", "human-in-the-loop", "safety"],
    prompt: `My agent can take actions that need a human to approve first. Help me add an approval gate.

Stack: [describe backend, queue, database, UI]
Agent code: [path/to/agent or paste the loop]
Actions that need approval: [e.g. refunds over a threshold, deleting data, sending external messages]

Design and implement:
1. A risk policy that classifies each tool call as auto-approve, needs-approval, or blocked. Keep it as data, not scattered if-statements.
2. When approval is needed, persist the pending call (tool, arguments, the agent's stated reason, conversation state) and pause the run.
3. A way for a reviewer to approve, reject with a note, or edit the arguments before approving.
4. Resuming: feed the decision back to the model as a tool result so it can continue or change course. Rejections must not be silently retried.
5. Timeouts: what happens if nobody responds within [time window].
6. An audit log of every decision.

Output: a short architecture overview, the data model, the code changes as diffs or full files, and a list of edge cases you handled (double approvals, stale state, server restart mid-pause).`,
  },
  {
    id: "build-mcp-server",
    title: "Build an MCP server for an internal API",
    category: "Agents & MCP",
    level: "Intermediate",
    summary:
      "Scaffolds a working Model Context Protocol server that exposes your API as well-described tools any MCP client can call.",
    tags: ["mcp", "tools", "integration"],
    prompt: `Build a Model Context Protocol (MCP) server that exposes part of my API to Claude and other MCP clients.

Language: [TypeScript or Python]
Transport: [stdio for local use, or Streamable HTTP for remote]
API to wrap: [describe it or paste an OpenAPI excerpt]
Auth: [how the server should authenticate to the API, e.g. token from env var]

Steps:
1. Pick 3-6 tools that map to real user tasks, not one tool per endpoint. Explain your choice.
2. Use the official MCP SDK for the language. Give each tool a clear description and a strict input schema.
3. Return results the model can read easily: trimmed, labelled fields, not raw API dumps. Paginate or truncate large results and say so in the output.
4. Turn API errors into helpful tool errors without leaking secrets.
5. Add read-only resources if they make sense (e.g. a schema or reference doc).
6. Include setup instructions for adding the server to a client config, plus a quick manual test.

Output: project file tree, full source files, a README section, and a list of security considerations (scopes, rate limits, input validation).`,
  },

  // ---------------------------------------------------------------------------
  // RAG & Retrieval
  // ---------------------------------------------------------------------------
  {
    id: "choose-chunking-strategy",
    title: "Pick a chunking strategy for my documents",
    category: "RAG & Retrieval",
    level: "Beginner",
    summary:
      "Recommends chunk size, overlap and splitting rules based on your actual documents instead of copying a default.",
    tags: ["rag", "chunking", "ingestion"],
    prompt: `I'm building a RAG system and need to decide how to chunk my documents.

Document types: [e.g. Markdown docs, PDFs with tables, support tickets, code]
Typical length: [e.g. 2-40 pages]
What users will ask: [paste 5 real example questions]
Sample document: [paste one representative document or a long excerpt]

Please:
1. Look at the structure of the sample (headings, lists, tables, code blocks) and recommend a splitting approach that respects it.
2. Suggest a target chunk size and overlap, and explain the trade-off for my question types (precise lookups vs. broad summaries).
3. Recommend metadata to store with every chunk (source, section path, date, permissions) and explain how each one helps retrieval or citation.
4. Say whether I should prepend context to each chunk (like the document title and section heading) before embedding.
5. Show the sample document split into chunks using your rules so I can sanity-check it.

Output: recommendations as a short list, the chunked sample, then pseudocode or real code for the splitter in [language].`,
  },
  {
    id: "hybrid-search-reranking",
    title: "Add hybrid search and reranking",
    category: "RAG & Retrieval",
    level: "Advanced",
    summary:
      "Upgrades a vector-only retriever to keyword plus vector search with fusion and a reranking step.",
    tags: ["rag", "hybrid search", "reranking"],
    prompt: `My RAG retriever only uses vector similarity and misses exact matches like product codes, names and error strings. Upgrade it to hybrid search with reranking.

Current retrieval code: [path/to/retriever or paste it]
Vector store / database: [e.g. Postgres with pgvector, a hosted vector DB]
Corpus size: [number of chunks]
Latency budget for retrieval: [e.g. 300 ms p95]

Do the following:
1. Add a keyword search path (BM25 or full-text search available in my stack) alongside vector search.
2. Merge results with reciprocal rank fusion. Explain the constant you pick and make it configurable.
3. Rerank the fused top-N with a reranker (cross-encoder or a reranking API) and keep the top-K for the prompt.
4. Add simple query handling: keep quoted phrases and identifiers intact for the keyword path.
5. Return scores from each stage so I can debug why a chunk was or wasn't selected.

Output: the updated code, any schema or index migrations, recommended defaults for N and K, and a short plan for measuring whether this actually improved retrieval.`,
  },
  {
    id: "retrieval-eval-recall-at-k",
    title: "Build a retrieval eval with recall@k",
    category: "RAG & Retrieval",
    level: "Intermediate",
    summary:
      "Creates a small labelled test set and a script that measures recall@k and MRR so retrieval changes are judged by numbers.",
    tags: ["rag", "evals", "metrics"],
    prompt: `I want to stop guessing whether my retrieval changes help. Build me a retrieval evaluation.

Retriever entry point: [path/to/retrieve function and its signature]
Corpus: [describe it; paste a few chunk IDs and texts]
Real user questions, if any: [paste them]

Steps:
1. Help me build a labelled set of 30-50 questions. For each, list the chunk IDs that contain the answer. If I don't have real questions, generate realistic ones from the chunks, and mix in hard cases: paraphrases, multi-hop questions, and questions with no answer in the corpus.
2. Write a script that runs every question through the retriever and computes recall@1, recall@5, recall@10 and MRR.
3. Print a per-question report of misses showing what was retrieved instead.
4. Save results to a JSON file with a timestamp and config label so I can compare runs.
5. Explain how to keep the set honest (don't tune on it endlessly; hold some questions back).

Output: the dataset format, the eval script, an example report, and a one-paragraph guide to interpreting the numbers.`,
  },
  {
    id: "citation-grounded-answers",
    title: "Make answers cite their sources",
    category: "RAG & Retrieval",
    level: "Intermediate",
    summary:
      "Rewrites your RAG prompt and parsing so every claim links to a retrieved chunk and the model admits when it doesn't know.",
    tags: ["rag", "citations", "grounding"],
    prompt: `My RAG app sometimes states things that aren't in the retrieved documents. Make answers grounded and cited.

Current answer prompt: [paste it]
How chunks are passed in: [describe format]
Where answers are shown: [e.g. chat UI with clickable sources]

Please:
1. Rewrite the prompt so each chunk is wrapped with a clear ID and source label, and instructions sit after the documents.
2. Require the model to support each factual sentence with one or more chunk IDs in a consistent inline format.
3. Tell the model exactly what to do when the documents don't contain the answer: say so plainly and suggest what to search for, rather than guessing.
4. Return structured output (answer text plus a list of citations with chunk ID and the supporting quote) so the UI can render it.
5. Write a validation step that drops or flags citations pointing to chunk IDs that weren't provided, or quotes that don't appear in the chunk.

Output: the new prompt, the output schema, the parsing and validation code in [language], and three test cases including one where the answer is not in the documents.`,
  },

  // ---------------------------------------------------------------------------
  // LLM Cost & Performance
  // ---------------------------------------------------------------------------
  {
    id: "prompt-caching-layout",
    title: "Restructure prompts for prompt caching",
    category: "LLM Cost & Performance",
    level: "Intermediate",
    summary:
      "Reorders your prompts so the stable prefix gets cached, cutting cost and latency on repeated calls.",
    tags: ["caching", "cost", "latency"],
    prompt: `Help me restructure my LLM requests so prompt caching actually hits.

How I build requests today: [path/to/prompt builder or paste the code]
Call volume: [requests per hour/day]
What changes per request: [e.g. user message, retrieved docs, timestamp]
What stays the same: [e.g. system prompt, tool definitions, examples, a large reference doc]

Please:
1. Identify everything in the request that is stable across calls and everything that varies.
2. Reorder so stable content comes first (tools, system instructions, examples, shared reference material) and per-request content comes last.
3. Find anything that silently breaks the cache: timestamps or IDs in the system prompt, non-deterministic tool ordering, reformatted whitespace, per-user text near the top.
4. Place cache breakpoints according to my provider's caching rules and explain each placement.
5. Add logging of cached vs. uncached input tokens from the API response so I can verify hit rates.

Output: before/after request structure as an outline, the updated code, and a checklist for keeping the prefix stable as the code evolves. Don't quote prices; explain the savings in relative terms.`,
  },
  {
    id: "model-routing-cascade",
    title: "Set up a cheap-first model cascade",
    category: "LLM Cost & Performance",
    level: "Advanced",
    summary:
      "Builds a router that tries a small model first and escalates to a stronger one only when quality checks fail.",
    tags: ["routing", "cascade", "cost"],
    prompt: `Most of my LLM calls go to a large model even though many are simple. Design a model cascade.

Task: [e.g. classify and answer support tickets]
Current code: [path/to/llm call]
Model tiers available: [small / medium / large, named in my config]
Quality bar: [how I define a good answer]

Design and implement:
1. A router that sends each request to the cheapest tier first.
2. Escalation triggers: failed schema validation, low self-reported confidence, a cheap verifier check, refusal or empty answer, or request features known to be hard (long input, multi-step reasoning, specific categories).
3. A cap on escalations per request and a clear record of which tier produced the final answer.
4. Optional pre-routing: a lightweight classifier that sends obviously hard requests straight to the large tier.
5. Metrics per tier: share of traffic, escalation rate, latency, tokens, and an estimated cost using rates I supply in config.

Output: the router code, the config shape, and an evaluation plan that compares cascade vs. large-only on a labelled sample so I can prove quality didn't drop.`,
  },
  {
    id: "measure-cost-per-task",
    title: "Measure cost per task, not per call",
    category: "LLM Cost & Performance",
    level: "Beginner",
    summary:
      "Instruments your app so you can see what each user-facing task really costs across all of its LLM calls.",
    tags: ["observability", "cost", "metrics"],
    prompt: `I know my monthly LLM bill but not what each feature costs. Help me measure cost per task.

App: [describe the features that use LLMs]
Where LLM calls happen: [list files or a wrapper module]
Logging/metrics stack: [e.g. Postgres table, OpenTelemetry, a hosted observability tool]

Please:
1. Define a "task" for each feature (e.g. one chat turn, one document processed, one agent run) and give each a task ID that flows through every LLM call it triggers, including retries and tool loops.
2. Wrap my LLM client so every call records: task ID, feature, model, input tokens, cached input tokens, output tokens, latency, success/failure, and retry count.
3. Compute cost from token counts using a rates table I keep in config (leave placeholder values).
4. Write queries or a small report showing cost per task (median and p95), cost per feature per day, and the most expensive individual tasks.
5. Suggest 3 alerts worth setting up.

Output: the wrapper code, the storage schema, the report queries, and a short list of the first optimisations to investigate based on what the numbers usually reveal.`,
  },
  {
    id: "retries-timeouts-fallbacks",
    title: "Harden LLM calls with retries and fallbacks",
    category: "LLM Cost & Performance",
    level: "Intermediate",
    summary:
      "Adds timeouts, backoff retries, fallback models and graceful degradation so provider hiccups don't break your app.",
    tags: ["reliability", "retries", "fallbacks"],
    prompt: `My app calls an LLM API directly and fails hard on rate limits, overloads and slow responses. Make it resilient.

Code making the calls: [path/to/file or paste]
Language/SDK: [specify]
User-facing latency budget: [e.g. first token under 3 s]
Fallback options: [e.g. a second model tier, another provider, a cached or canned response]

Implement:
1. Per-request timeouts, with a separate, shorter time-to-first-token timeout for streaming.
2. Retries with exponential backoff and jitter only for retryable errors (rate limits, overload, network, 5xx). Respect retry-after headers. Never retry validation or auth errors.
3. A fallback chain that kicks in after retries are exhausted, with a note in logs of which path served the request.
4. A circuit breaker so a failing provider isn't hammered.
5. Idempotency for requests that trigger side effects.
6. A graceful degraded response for the user when everything fails.

Output: a reusable client wrapper, a config object for all limits, unit tests that simulate each failure type, and a table mapping error types to behaviour.`,
  },

  // ---------------------------------------------------------------------------
  // Debugging
  // ---------------------------------------------------------------------------
  {
    id: "root-cause-from-stack-trace",
    title: "Find the root cause from a stack trace",
    category: "Debugging",
    level: "Beginner",
    summary:
      "Walks from an error message to the actual cause with ranked hypotheses instead of a quick patch on the symptom.",
    tags: ["debugging", "errors", "root cause"],
    prompt: `Help me find the root cause of this error. I want to understand it, not just make it go away.

Error and stack trace:
[paste the full error]

What I was doing: [steps that trigger it]
Expected: [what should happen]
Relevant code: [path/to/file or paste the functions in the trace]
Recent changes: [anything changed before it started]

Please:
1. Explain in plain words what the error actually means.
2. Trace the stack from the top frame down and point to the line in my code (not library code) where things first go wrong.
3. List up to 3 hypotheses for the cause, ranked by likelihood, with the evidence for each.
4. For the top hypothesis, tell me exactly how to confirm it (a log line, a breakpoint, a quick check) before changing anything.
5. Then propose the fix and explain why it addresses the cause rather than hiding the symptom.

Output format: Meaning, Where it breaks, Hypotheses, How to confirm, Fix (as a diff), and How to prevent it next time.`,
  },
  {
    id: "flaky-test-investigation",
    title: "Investigate a flaky test",
    category: "Debugging",
    level: "Intermediate",
    summary:
      "Systematically narrows down why a test passes sometimes and fails other times, then fixes the real cause.",
    tags: ["flaky tests", "debugging", "ci"],
    prompt: `This test fails intermittently and I want to fix it properly instead of adding a retry.

Test file: [path/to/test]
Code under test: [path/to/source]
Failure output from CI: [paste]
How often it fails: [e.g. 1 in 10 runs, only in CI, only when run with the full suite]

Work through it like this:
1. Read the test and code and list every source of non-determinism you can see: time, randomness, async timing, shared state between tests, test ordering, network, file system, environment variables, parallel workers.
2. Rank them by how well they fit the failure output and frequency.
3. For the top candidates, give me commands to reproduce reliably (e.g. loop the test, run in a fixed order, run with a specific seed or in isolation).
4. Once the cause is clear, fix it at the source: fake timers, awaiting the right condition instead of sleeping, resetting shared state, isolating fixtures.
5. Explain how I'll know it's really fixed.

Output: ranked suspects, reproduction commands, the fix as a diff, and a verification plan (e.g. run 200 times locally with no failures).`,
  },
  {
    id: "performance-regression-hunt",
    title: "Track down a performance regression",
    category: "Debugging",
    level: "Advanced",
    summary:
      "Guides a measurement-first hunt for what made an endpoint or page slower, then proposes a targeted fix.",
    tags: ["performance", "profiling", "regression"],
    prompt: `Something got slower and I need to find out what. Help me investigate with measurements, not guesses.

What's slow: [endpoint, page, job, query]
Before vs. now: [e.g. p95 went from 200 ms to 1.4 s around a certain date]
Stack: [language, framework, database, hosting]
Changes in that window: [paste commit list or describe deploys]
Any profiling data: [paste traces, slow query logs, flame graph notes, or say none]

Please:
1. Propose a plan to isolate the slow part: which timings to capture and where to put them.
2. Review the changes in the window and flag the ones most likely to affect performance (new queries, N+1 patterns, missing indexes, bigger payloads, synchronous calls, cache changes).
3. Tell me which profiler or tool to use for my stack and exactly how to run it.
4. Once I share results, help me read them and pinpoint the hotspot.
5. Propose a fix and a way to verify the improvement with before/after numbers.

Start with steps 1-3 and wait for my measurements before suggesting fixes.`,
  },
  {
    id: "explain-unfamiliar-bug-area",
    title: "Debug code I didn't write",
    category: "Debugging",
    level: "Beginner",
    summary:
      "Maps an unfamiliar part of the codebase around a bug so you can fix it without breaking hidden assumptions.",
    tags: ["debugging", "codebase", "onboarding"],
    prompt: `I need to fix a bug in a part of the codebase I don't know. Before touching anything, help me understand it.

Bug description: [what's wrong and how to reproduce it]
Where I think it lives: [path/to/folder or files]
Project type: [e.g. Laravel app, React SPA, Node service]

Please:
1. Read the relevant files and explain the data flow for this feature from entry point to output, in a numbered list.
2. Identify the key functions, their inputs and outputs, and any implicit assumptions (expected formats, ordering, nullability, global state).
3. Point out where the reported behaviour could originate and why.
4. List other callers or features that depend on the same code, so I know what a fix might affect.
5. Propose the smallest safe fix and the tests I should add to lock it in.

Don't change any code yet. Output: a short map of the feature, suspected cause, blast radius, and a proposed fix plan for me to approve.`,
  },

  // ---------------------------------------------------------------------------
  // Code Review & Refactoring
  // ---------------------------------------------------------------------------
  {
    id: "thorough-pr-review",
    title: "Review a pull request like a senior engineer",
    category: "Code Review & Refactoring",
    level: "Intermediate",
    summary:
      "Produces a prioritised review covering correctness, security, performance and readability with concrete suggested changes.",
    tags: ["code review", "quality", "security"],
    prompt: `Review this change as a careful senior engineer would.

Diff or files: [paste the diff, or say "review the current branch against main"]
What the change is supposed to do: [describe the intent or link the ticket]
Project conventions: [anything specific: style guide, patterns we use, things we avoid]

Review for, in this order of priority:
1. Correctness: logic errors, edge cases (empty, null, large inputs, concurrency), broken error handling.
2. Security: injection, missing auth checks, secrets in code, unsafe deserialization, data exposure.
3. Performance: unnecessary queries or loops, missing indexes, blocking calls in hot paths.
4. Design: does it fit the existing architecture, is anything over- or under-engineered.
5. Readability and tests: naming, dead code, missing or weak tests.

Rules: only flag real issues, not taste. Quote the exact lines. For each finding give severity (blocker, should fix, nit), why it matters, and a concrete fix.

Output: a one-paragraph verdict, then findings grouped by severity, then a list of things done well.`,
  },
  {
    id: "safe-refactor-plan",
    title: "Refactor a messy module safely",
    category: "Code Review & Refactoring",
    level: "Advanced",
    summary:
      "Plans and executes a refactor in small, behaviour-preserving steps with tests guarding each one.",
    tags: ["refactoring", "tests", "maintainability"],
    prompt: `This module has grown hard to change. Help me refactor it without changing behaviour.

File(s): [path/to/module]
Pain points: [e.g. 600-line function, duplicated logic, hard to test, mixed concerns]
What must not change: [public API, output formats, performance limits]

Approach:
1. Read the code and summarise what it does and its main responsibilities.
2. Check existing test coverage. If behaviour isn't covered, write characterization tests first that pin down current behaviour, including odd edge cases.
3. Propose a target structure (modules, functions, boundaries) and explain why it's better for my pain points.
4. Break the refactor into small steps where each step keeps all tests green and could be committed on its own. Typical moves: extract function, rename, introduce parameter object, separate I/O from logic.
5. Execute the steps one at a time, running tests after each.

Output: the summary, the plan as a numbered list, then the changes step by step. Stop and ask if you find behaviour that looks like a bug: preserve it unless I say otherwise.`,
  },
  {
    id: "simplify-overengineered-code",
    title: "Simplify over-engineered code",
    category: "Code Review & Refactoring",
    level: "Intermediate",
    summary:
      "Identifies needless abstraction and indirection, then proposes a simpler version that does the same job.",
    tags: ["simplicity", "refactoring", "readability"],
    prompt: `I suspect this code is more complicated than it needs to be. Help me simplify it.

Code: [path/to/files or paste]
What it actually needs to support today: [real requirements]
What we might need later (honestly): [likely future changes, or "unknown"]

Please:
1. List every abstraction layer, interface, factory, config option, or generic type and say whether it's earning its keep. Be blunt.
2. Identify indirection that makes the code hard to follow (e.g. a call bouncing through four files to do one thing).
3. Propose a simpler design that meets today's requirements and still leaves room for the likely future changes without building them now.
4. Show the simplified code.
5. Compare before and after: lines of code, number of files, and how many places a reader must look to understand the main flow.

Constraints: keep public behaviour identical, keep or improve test coverage, and don't replace clarity with clever one-liners.

Output: the assessment, the simplified code, the comparison, and any risks.`,
  },
  {
    id: "legacy-to-modern-migration",
    title: "Modernise a legacy file incrementally",
    category: "Code Review & Refactoring",
    level: "Advanced",
    summary:
      "Plans an incremental upgrade of old code to current language features and patterns without a risky big-bang rewrite.",
    tags: ["migration", "legacy", "modernization"],
    prompt: `I want to modernise some legacy code without a full rewrite.

Code: [path/to/legacy files]
Current state: [e.g. JavaScript with callbacks and jQuery, PHP 7 without types, class components in React]
Target: [e.g. TypeScript with async/await, PHP 8.3 with typed properties and enums, function components with hooks]
Constraints: [must stay deployable at every step, team familiarity, deadlines]

Please:
1. Inventory the outdated patterns in the code and group them by risk and payoff.
2. Recommend an order of changes that delivers value early and keeps the app working after each step.
3. For each step, list the exact changes, how to verify nothing broke, and how to roll back.
4. Identify places where a compatibility shim or adapter lets old and new code coexist during the transition.
5. Convert one representative file fully as a reference example the team can follow.

Output: the inventory table, the step-by-step migration plan, the converted example file, and a short style note for the rest of the migration.`,
  },

  // ---------------------------------------------------------------------------
  // Testing
  // ---------------------------------------------------------------------------
  {
    id: "unit-tests-for-function",
    title: "Write thorough unit tests for a function",
    category: "Testing",
    level: "Beginner",
    summary:
      "Generates focused unit tests that cover normal cases, edge cases and failures, using your existing test setup.",
    tags: ["unit tests", "edge cases", "tdd"],
    prompt: `Write unit tests for this code.

Code under test: [path/to/file and function name, or paste it]
Test framework already in use: [e.g. Vitest, Jest, PHPUnit, Pest, pytest]
Example of an existing test in this repo: [path/to/existing.test or paste one]

Please:
1. Read the function and list its behaviours: normal paths, boundary values, invalid input, error handling, and any side effects.
2. Write one test per behaviour with a descriptive name that reads like a sentence.
3. Follow the arrange-act-assert shape and match the style of the existing test I pointed to.
4. Mock only true external boundaries (network, clock, database), not the code's own helpers.
5. Run the tests. If any fail, tell me whether the test or the code is wrong; don't silently change the code to make tests pass.

Output: the list of behaviours you identified, the test file, the test run result, and any bugs or unclear behaviour you discovered along the way.`,
  },
  {
    id: "tdd-feature-red-green",
    title: "Build a feature test-first",
    category: "Testing",
    level: "Intermediate",
    summary:
      "Runs a real red-green-refactor loop so a new feature arrives with tests that were proven to fail first.",
    tags: ["tdd", "feature", "workflow"],
    prompt: `Implement this feature using strict test-driven development.

Feature: [describe what it should do]
Acceptance criteria:
- [criterion 1]
- [criterion 2]
- [criterion 3]
Where it lives: [path/to/module]
Test command: [e.g. npm test, php artisan test]

Work in this loop and show each step:
1. Write one failing test for the smallest next behaviour. Run it and show it fails for the right reason.
2. Write the minimum code to make it pass. Run the tests.
3. Refactor if needed while keeping everything green.
4. Repeat until every acceptance criterion is covered.

Rules: no production code without a failing test first. Don't write several tests at once. Keep commits small and describe each one in a single line.

Output: a running log of red, green, refactor steps with the test names, then the final code, the final test file, and a list of commit messages.`,
  },
  {
    id: "integration-tests-api",
    title: "Write integration tests for an API endpoint",
    category: "Testing",
    level: "Intermediate",
    summary:
      "Covers an endpoint end to end, including auth, validation, persistence and error responses, against a real test database.",
    tags: ["integration tests", "api", "database"],
    prompt: `Write integration tests for this API endpoint.

Endpoint: [method and path]
Handler code: [path/to/controller or route]
Framework and test tools: [e.g. Laravel with Pest, Express with Supertest and Vitest]
Test database setup: [e.g. SQLite in memory, Postgres in Docker, transactions rolled back per test]

Cover:
1. The happy path, asserting the response status, body shape, and what was written to the database.
2. Authentication and authorization: no token, wrong user, wrong role.
3. Validation: each required field missing, wrong types, boundary lengths.
4. Business rule failures and conflicts (e.g. duplicates, state that doesn't allow the action).
5. Side effects: queued jobs, events, emails, or external calls, faked at the boundary and asserted.

Use factories or fixtures for data, keep tests independent, and avoid asserting on fields that legitimately change (timestamps, generated IDs).

Output: the test file, any factory or helper additions, the run result, and a short coverage summary listing anything not tested and why.`,
  },
  {
    id: "llm-feature-eval-suite",
    title: "Create an eval suite for an LLM feature",
    category: "Testing",
    level: "Advanced",
    summary:
      "Builds a repeatable evaluation harness with test cases, graders and a pass threshold for a prompt or agent.",
    tags: ["evals", "llm", "quality"],
    prompt: `I need a repeatable way to tell whether changes to my LLM feature make it better or worse.

Feature: [what the prompt or agent does]
Code entry point: [path/to/function]
Current failure modes I've seen: [list them]
Example inputs and good outputs: [paste a few]

Build:
1. A dataset of 30-60 cases in JSONL covering typical inputs, edge cases, the failure modes above, and adversarial inputs (prompt injection attempts, off-topic requests). Each case has input, expectations, and tags.
2. Graders, cheapest first: exact or schema checks, rule-based checks (contains, regex, length), then an LLM-as-judge rubric only where needed. Write the judge rubric with explicit scoring criteria and ask for reasoning before the score.
3. A runner that executes cases concurrently, records outputs, scores, latency and tokens, and writes a results file.
4. A comparison report between two runs showing which cases flipped from pass to fail.
5. A pass threshold suitable for gating changes in CI.

Output: file layout, the dataset sample, grader code, runner, and instructions to run it.`,
  },

  // ---------------------------------------------------------------------------
  // Frontend & UI
  // ---------------------------------------------------------------------------
  {
    id: "accessible-react-component",
    title: "Build an accessible React component",
    category: "Frontend & UI",
    level: "Intermediate",
    summary:
      "Produces a typed, keyboard-friendly, screen-reader-correct component instead of a div soup that only works with a mouse.",
    tags: ["react", "accessibility", "components"],
    prompt: `Build this React component with accessibility designed in from the start.

Component: [e.g. combobox, modal dialog, tabs, dropdown menu, date picker]
Requirements: [behaviour, variants, props needed]
Stack: [React version, TypeScript, styling approach such as Tailwind or CSS modules]
Design reference: [describe or link]

Requirements:
1. Use semantic HTML first; add ARIA only where native elements can't express the pattern.
2. Full keyboard support following established patterns for this widget (arrow keys, Home/End, Escape, Tab order), and visible focus styles.
3. Correct focus management: where focus goes on open, close, and after actions.
4. Screen reader announcements for dynamic changes where appropriate.
5. Respect reduced-motion preferences and meet colour contrast requirements.
6. Typed props with sensible defaults, controlled and uncontrolled usage if relevant.

Output: the component file, a usage example, a table of keyboard interactions, and tests (React Testing Library) that query by role and label rather than test IDs.`,
  },
  {
    id: "convert-design-to-responsive-ui",
    title: "Turn a design into responsive UI",
    category: "Frontend & UI",
    level: "Beginner",
    summary:
      "Converts a screenshot or design description into clean, responsive markup that matches your existing styling system.",
    tags: ["responsive", "css", "layout"],
    prompt: `Turn this design into a responsive UI section.

Design: [attach a screenshot or describe the layout, spacing, colours, and typography]
Stack: [e.g. React + Tailwind, Blade templates + CSS, plain HTML/CSS]
Existing design tokens or components to reuse: [path/to/theme or component folder]
Breakpoints that matter: [e.g. 375px phone, 768px tablet, 1280px desktop]

Please:
1. Describe the layout you see in terms of structure (grid, columns, stacking order) before writing code.
2. Build mobile-first, then adapt for larger screens. Explain what changes at each breakpoint.
3. Reuse my existing tokens and components instead of hard-coding new colours or sizes.
4. Use semantic elements (header, nav, section, button vs. link) and make images responsive with proper alt text.
5. Avoid fixed heights and horizontal scrolling at narrow widths.

Output: the layout breakdown, the code, and a short list of places where the design was ambiguous and the choice you made.`,
  },
  {
    id: "react-render-performance",
    title: "Fix slow React rendering",
    category: "Frontend & UI",
    level: "Advanced",
    summary:
      "Finds the components causing wasted renders or janky interactions and applies targeted fixes, not memo everywhere.",
    tags: ["react", "performance", "rendering"],
    prompt: `Part of my React app feels sluggish. Find out why and fix it in a targeted way.

Slow interaction: [e.g. typing in the search box lags, scrolling a 2,000-row table stutters]
Components involved: [path/to/components]
State management: [e.g. useState/context, Redux, Zustand, React Query]
Profiler findings, if any: [paste or say none]

Please:
1. Read the code and identify likely causes: state held too high, context values recreated every render, expensive work during render, large lists without virtualization, effects causing render loops, unstable props.
2. Tell me how to confirm each suspicion with React DevTools Profiler or performance marks.
3. Propose fixes in order of impact, choosing from: moving state down, splitting context, deferring updates (useDeferredValue, transitions), memoizing only proven hot spots, virtualizing lists, moving work out of render.
4. Apply the top fixes and explain the expected effect of each.

Avoid blanket memoization. Output: diagnosis, how to verify, the code changes as diffs, and how to measure the improvement.`,
  },
  {
    id: "form-with-validation",
    title: "Build a form with solid validation",
    category: "Frontend & UI",
    level: "Beginner",
    summary:
      "Creates a form with shared schema validation, clear error messages, loading states and accessible error handling.",
    tags: ["forms", "validation", "ux"],
    prompt: `Build a form for my app with proper validation and good UX.

Form purpose: [e.g. sign-up, checkout address, project settings]
Fields: [list each field with type and rules]
Stack: [e.g. React + TypeScript; libraries I already use such as React Hook Form or Zod]
Submit target: [API endpoint and its error response format]

Requirements:
1. Define validation once as a schema and reuse it for client-side checks; note what the server must still validate.
2. Show errors next to the field, after the user leaves the field or on submit, not on every keystroke.
3. Link errors to inputs for screen readers and move focus to the first invalid field on submit.
4. Handle submit states: disable double submits, show progress, show server errors (field-level and general), and keep entered values on failure.
5. Use the right input types and autocomplete attributes so mobile keyboards and password managers work.

Output: the schema, the form component, a small example of server error mapping, and a checklist of the UX details covered.`,
  },

  // ---------------------------------------------------------------------------
  // Backend & APIs
  // ---------------------------------------------------------------------------
  {
    id: "design-rest-api",
    title: "Design a REST API for a feature",
    category: "Backend & APIs",
    level: "Intermediate",
    summary:
      "Produces a consistent resource design with endpoints, payloads, errors and pagination before any code is written.",
    tags: ["api design", "rest", "openapi"],
    prompt: `Design the API for this feature before I implement it.

Feature: [describe what clients need to do]
Clients: [e.g. React SPA, mobile app, third-party integrators]
Existing API conventions: [paste an example endpoint and response, or describe them]
Data model: [describe entities and relationships]

Please:
1. Identify the resources and their relationships.
2. List endpoints with method, path, purpose, and auth requirement. Keep naming and nesting consistent with my conventions.
3. Define request and response bodies with field types, required fields, and examples.
4. Specify a consistent error format and list the error cases per endpoint with status codes.
5. Cover pagination, filtering, sorting, idempotency for creates and payments, and versioning.
6. Point out anything that should be async (returning 202 and a status resource) instead of blocking.

Output: an endpoint table, an OpenAPI 3.1 YAML snippet for the main endpoints, and a list of open questions for the product owner.`,
  },
  {
    id: "laravel-feature-end-to-end",
    title: "Implement a Laravel feature end to end",
    category: "Backend & APIs",
    level: "Intermediate",
    summary:
      "Builds a complete Laravel feature with migration, model, validation, policy, controller, resource and tests.",
    tags: ["laravel", "php", "feature"],
    prompt: `Implement this feature in my Laravel app following current Laravel conventions.

Feature: [describe it]
Laravel version: [e.g. 12.x]
Related existing models: [list or paths]
API or web: [JSON API with resources, or Blade/Inertia pages]

Deliver:
1. Migration(s) with proper column types, indexes, and foreign keys.
2. Model with fillable or guarded fields, casts, and relationships.
3. A Form Request for validation and a Policy for authorization.
4. A thin controller; move business logic into an action or service class if it's more than a few lines.
5. An API Resource (or page props) that controls exactly which fields are exposed.
6. Routes with middleware.
7. Feature tests with Pest or PHPUnit covering success, validation failures, and authorization.

Check for N+1 queries and use eager loading where needed. Match the style of existing code in [path/to/similar/feature].

Output: each file in full with its path, the artisan commands to run, and a short note on any decisions you made.`,
  },
  {
    id: "background-jobs-queue",
    title: "Move slow work into background jobs",
    category: "Backend & APIs",
    level: "Advanced",
    summary:
      "Refactors a slow request into queued jobs with retries, idempotency, progress tracking and failure handling.",
    tags: ["queues", "jobs", "reliability"],
    prompt: `An endpoint does slow work inside the request and times out. Move that work into background jobs.

Endpoint and code: [path/to/handler]
Slow parts: [e.g. calls an LLM, processes uploads, sends emails, syncs with a third-party API]
Queue system: [e.g. Laravel queues with Redis, BullMQ, SQS, Celery]

Implement:
1. The endpoint validates input, records a job/status row, enqueues work, and returns quickly with a status URL.
2. Job classes that are idempotent: safe to run twice without duplicating side effects. Explain the idempotency key.
3. Retries with backoff for transient failures, no retries for permanent failures, and a sensible max attempts.
4. Timeouts per job and handling for jobs that exceed them.
5. Status tracking (queued, running, succeeded, failed) and an endpoint or event so the client can see progress.
6. A dead-letter or failed-jobs path with enough context to debug and replay.

Output: the new flow as a numbered sequence, the code changes, a migration for the status table, and tests for the retry and idempotency behaviour.`,
  },
  {
    id: "secure-api-audit",
    title: "Security-check an API before launch",
    category: "Backend & APIs",
    level: "Advanced",
    summary:
      "Runs a focused security review of your endpoints for auth gaps, injection, data exposure and abuse risks.",
    tags: ["security", "api", "audit"],
    prompt: `Review my API for security problems before it goes live.

Routes and handlers: [path/to/routes and controllers, or paste them]
Auth method: [e.g. session cookies, bearer tokens, API keys]
Data sensitivity: [e.g. personal data, payments, internal only]

Check for:
1. Broken access control: endpoints missing auth, and object-level checks (can user A read or modify user B's records by changing an ID?).
2. Injection: SQL, command, template, and prompt injection where user input reaches an LLM with tool access.
3. Mass assignment and over-exposed fields in responses.
4. Rate limiting and abuse on login, signup, password reset, and expensive endpoints (including LLM-backed ones).
5. Secrets handling, CORS configuration, security headers, and error messages that leak internals.
6. File upload handling and server-side request forgery if URLs are fetched.

For each finding: severity, the exact location, a realistic attack scenario in one or two sentences, and the fix. Don't pad the list with generic advice.

Output: findings table sorted by severity, then fixes as diffs for the top issues.`,
  },

  // ---------------------------------------------------------------------------
  // DevOps & Shipping
  // ---------------------------------------------------------------------------
  {
    id: "ci-pipeline-github-actions",
    title: "Set up a CI pipeline",
    category: "DevOps & Shipping",
    level: "Beginner",
    summary:
      "Creates a fast GitHub Actions workflow that lints, type-checks, tests and builds on every pull request.",
    tags: ["ci", "github actions", "automation"],
    prompt: `Create a CI pipeline for my project using GitHub Actions.

Project: [e.g. Node/React monorepo, Laravel app, Python service]
Package manager and versions: [e.g. pnpm with Node 22, Composer with PHP 8.3]
Commands: lint [command], typecheck [command], test [command], build [command]
Services needed for tests: [e.g. Postgres, Redis, none]

Requirements:
1. Run on pull requests and pushes to main.
2. Cache dependencies properly for my package manager.
3. Run independent checks in parallel jobs and fail fast on obvious errors.
4. Spin up service containers for tests if needed, with health checks.
5. Cancel outdated runs when new commits are pushed to the same branch.
6. Pin action versions and use least-privilege permissions for the workflow token.
7. Keep secrets out of logs.

Output: the workflow YAML file with comments explaining each section, the expected run time, and a list of optional next steps (coverage reports, preview deploys, required status checks).`,
  },
  {
    id: "dockerize-app",
    title: "Write a production Dockerfile",
    category: "DevOps & Shipping",
    level: "Intermediate",
    summary:
      "Produces a small, secure, multi-stage Docker image with a local compose setup that mirrors production.",
    tags: ["docker", "containers", "deployment"],
    prompt: `Containerise my app for production.

App: [language, framework, how it's started]
Build steps: [e.g. install deps, compile assets, build TypeScript]
Runtime needs: [env vars, ports, writable directories, background workers]
Where it will run: [e.g. a VPS with Docker, a container platform, Kubernetes]

Requirements:
1. Multi-stage build: build tools in one stage, minimal runtime image in the final stage.
2. Order layers so dependency installs are cached separately from source changes.
3. Run as a non-root user, add a .dockerignore, and keep secrets out of the image.
4. Add a health check and handle shutdown signals gracefully.
5. Configure via environment variables only.
6. Provide a docker-compose file for local development with the database and any other services, using volumes for live reload.

Output: Dockerfile, .dockerignore, docker-compose.yml, a short explanation of each stage, the expected image size range, and commands to build, run, and debug the container.`,
  },
  {
    id: "pre-launch-checklist",
    title: "Run a pre-launch checklist",
    category: "DevOps & Shipping",
    level: "Intermediate",
    summary:
      "Audits your project for launch readiness across config, security, performance, monitoring and rollback.",
    tags: ["launch", "checklist", "production"],
    prompt: `I'm about to ship [describe the app or feature] to production. Audit it for launch readiness.

Repo: [path or say "this repo"]
Hosting: [describe]
Expected traffic: [rough numbers]
Launch date: [date]

Go through the codebase and config and check:
1. Configuration: environment variables documented, debug modes off, correct URLs, no secrets committed.
2. Security: auth on every protected route, rate limiting, HTTPS, security headers, dependency vulnerabilities.
3. Data: migrations tested, backups configured and a restore actually tried, seed or test data removed.
4. Performance: obvious N+1 queries, missing indexes, unoptimised images, large bundles, caching.
5. Observability: error tracking, structured logs, uptime checks, alerts that reach a human.
6. Rollback: how to revert a bad deploy or migration quickly.
7. LLM features, if any: spending limits, timeouts, fallbacks, abuse protection.

Output: a checklist with each item marked pass, fail, or unknown, with evidence (file and line) for passes and fails, then the top 5 blockers to fix before launch, in order.`,
  },
  {
    id: "zero-downtime-deploy",
    title: "Plan a zero-downtime deploy with a migration",
    category: "DevOps & Shipping",
    level: "Advanced",
    summary:
      "Splits a risky schema change into safe expand-and-contract steps so you can deploy without downtime or data loss.",
    tags: ["deployment", "migrations", "database"],
    prompt: `I need to ship a change that includes a database migration, without downtime.

Change: [e.g. rename a column, split a table, make a column non-nullable, change a type]
Database: [e.g. Postgres, MySQL] and approximate table size: [rows]
Deployment setup: [e.g. rolling deploys with 2+ instances, single server]
Current migration and code: [paste or path]

Please:
1. Explain why doing this in one step is risky for my setup (locks, old code running against the new schema).
2. Rewrite the plan as expand-and-contract phases: add new structure, dual-write, backfill in batches, switch reads, stop old writes, remove old structure.
3. For each phase: the migration, the code change, how to verify it, and how to roll back.
4. Write the backfill as a resumable batched job that won't lock the table or overload the database.
5. Flag operations that take heavy locks in my database and safer alternatives.

Output: a phase-by-phase runbook, the migration and code snippets per phase, and a go/no-go checklist for each deploy.`,
  },

  // ---------------------------------------------------------------------------
  // Planning & Specs
  // ---------------------------------------------------------------------------
  {
    id: "idea-to-spec",
    title: "Turn a rough idea into a spec",
    category: "Planning & Specs",
    level: "Beginner",
    summary:
      "Interviews you about a feature idea, then writes a clear spec with scope, user stories and acceptance criteria.",
    tags: ["spec", "requirements", "planning"],
    prompt: `I have a rough idea for a feature and want a proper spec before building it.

The idea: [describe it in a few sentences]
Who it's for: [users]
Why now: [the problem or opportunity]

Before writing anything, ask me up to 8 clarifying questions, one batch at a time, about the things that would most change the design: users and their goals, must-have vs. nice-to-have, constraints, existing systems, success metrics, and what's explicitly out of scope.

After I answer, write the spec with these sections:
1. Problem statement (2-3 sentences).
2. Goals and non-goals.
3. User stories in the form "As a ..., I want ..., so that ...".
4. Acceptance criteria for each story, written so they can be tested.
5. UX notes: key screens or flows in plain words.
6. Technical notes: data, integrations, risks.
7. Success metrics.
8. Open questions.

Keep it concise; a developer should be able to read it in five minutes.`,
  },
  {
    id: "break-down-into-tasks",
    title: "Break a feature into small tasks",
    category: "Planning & Specs",
    level: "Intermediate",
    summary:
      "Splits a spec into ordered, independently verifiable tasks sized for a single focused session or pull request.",
    tags: ["planning", "tasks", "estimation"],
    prompt: `Break this feature into an implementation plan of small tasks.

Spec: [paste the spec or describe the feature]
Codebase: [path or say "this repo"; mention relevant folders]
Team or setup: [e.g. solo developer, working with Claude Code]

Please:
1. Read the relevant code first so the plan fits the existing structure.
2. Split the work into tasks that each take roughly 30 minutes to half a day and leave the app in a working state.
3. Order tasks by dependency, and start with a thin end-to-end slice that proves the approach before filling in details.
4. For each task give: title, files likely to change, what "done" means as checkable acceptance criteria, how to test it, and dependencies on earlier tasks.
5. Flag the riskiest task and suggest a quick spike to reduce the risk.
6. Mark tasks that could be done in parallel.

Output: a numbered task list in Markdown with checkboxes, followed by a short risk section.`,
  },
  {
    id: "architecture-decision-record",
    title: "Compare options and write an ADR",
    category: "Planning & Specs",
    level: "Advanced",
    summary:
      "Weighs technical options against your real constraints and records the decision in an architecture decision record.",
    tags: ["architecture", "adr", "trade-offs"],
    prompt: `Help me make and document an architecture decision.

Decision to make: [e.g. which vector store to use, monolith vs. separate service, queue technology, how to host an agent]
Context: [current system, team size, budget, scale expectations]
Options I'm considering: [list them, or ask you to propose 2-4]
Hard constraints: [e.g. must run on our existing Postgres, data must stay in a region, small ops capacity]

Please:
1. Restate the decision and the forces at play in a few sentences.
2. For each option evaluate: fit with constraints, complexity to build and run, cost drivers (without inventing prices), performance at my scale, lock-in, and team familiarity.
3. Present a comparison table.
4. Recommend one option and say clearly what would make you choose differently.
5. Write it up as an ADR with: Title, Status, Context, Decision, Consequences (positive and negative), and Alternatives considered.

Be honest about uncertainty and tell me what to prototype if the call is close.`,
  },
  {
    id: "ai-feature-design-doc",
    title: "Write a design doc for an AI feature",
    category: "Planning & Specs",
    level: "Advanced",
    summary:
      "Produces a design doc for an LLM-powered feature covering architecture, evals, cost, failure modes and rollout.",
    tags: ["design doc", "llm", "ai engineering"],
    prompt: `Write a design doc for an AI-powered feature I'm planning.

Feature: [what it does for users]
Product context: [app, users, current workflow]
Data available: [documents, databases, APIs]
Constraints: [latency target, monthly budget range, privacy rules, required accuracy]

Cover these sections:
1. Summary and user value.
2. Approach: plain prompt, RAG, tool-using agent, or a combination. Justify the simplest approach that works.
3. Architecture: components, data flow, and where the model is called, as a numbered flow.
4. Prompt and context design: what goes into each call and how it stays within a token budget.
5. Quality: how we'll evaluate it before and after launch (datasets, graders, target metrics).
6. Cost and latency: drivers, estimates in terms of tokens per task, and levers like caching, routing, and batching.
7. Failure modes and safety: hallucination, prompt injection, data leakage, and what the user sees when the model fails.
8. Rollout: feature flag, beta group, monitoring, kill switch.
9. Open questions.

Keep each section tight and concrete. Mark assumptions clearly.`,
  },
];
