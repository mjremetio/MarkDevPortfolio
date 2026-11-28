/**
 * HackerRank-style coding challenges for the side monitor: read the problem,
 * write `solve` in the built-in editor (JavaScript or Python), run the sample
 * cases, then submit against the hidden ones. Code runs in a throwaway Web
 * Worker (Python via Pyodide, loaded on first use) with a time limit.
 */

type Lang = "js" | "py";
interface Test {
  args: unknown[];
  expected: unknown;
  sample?: boolean;
}
interface Challenge {
  id: string;
  title: string;
  level: "Easy" | "Medium";
  points: number;
  prompt: string;
  sig: string;
  starter: Record<Lang, string>;
  tests: Test[];
}

export const CHALLENGES: Challenge[] = [
  {
    id: "two-sum",
    title: "Two Sum",
    level: "Easy",
    points: 100,
    prompt: "Return the indices [i, j] (i < j) of the two numbers in nums that add up to target. Exactly one answer exists.",
    sig: "solve([2, 7, 11, 15], 9) → [0, 1]",
    starter: { js: "function solve(nums, target) {\n  \n}\n", py: "def solve(nums, target):\n    pass\n" },
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1], sample: true },
      { args: [[3, 2, 4], 6], expected: [1, 2], sample: true },
      { args: [[3, 3], 6], expected: [0, 1] },
      { args: [[1, 5, 9, 13], 22], expected: [2, 3] },
      { args: [[-3, 4, 3, 90], 0], expected: [0, 2] },
      { args: [[0, 4, 3, 0], 0], expected: [0, 3] },
    ],
  },
  {
    id: "fizzbuzz",
    title: "FizzBuzz",
    level: "Easy",
    points: 100,
    prompt: 'Return a list of strings for 1..n: "Fizz" for multiples of 3, "Buzz" for multiples of 5, "FizzBuzz" for both, otherwise the number.',
    sig: 'solve(5) → ["1", "2", "Fizz", "4", "Buzz"]',
    starter: { js: "function solve(n) {\n  \n}\n", py: "def solve(n):\n    pass\n" },
    tests: [
      { args: [5], expected: ["1", "2", "Fizz", "4", "Buzz"], sample: true },
      { args: [1], expected: ["1"], sample: true },
      { args: [15], expected: ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"] },
      { args: [0], expected: [] },
    ],
  },
  {
    id: "palindrome",
    title: "Valid Palindrome",
    level: "Easy",
    points: 100,
    prompt: "Return true if s reads the same forwards and backwards, ignoring case and any character that isn't a letter or digit.",
    sig: 'solve("race a car") → false',
    starter: { js: "function solve(s) {\n  \n}\n", py: "def solve(s):\n    pass\n" },
    tests: [
      { args: ["A man, a plan, a canal: Panama"], expected: true, sample: true },
      { args: ["race a car"], expected: false, sample: true },
      { args: [""], expected: true },
      { args: ["No 'x' in Nixon"], expected: true },
      { args: ["ab_a"], expected: true },
      { args: ["0P"], expected: false },
    ],
  },
  {
    id: "reverse-words",
    title: "Reverse Words",
    level: "Easy",
    points: 100,
    prompt: "Reverse the order of the words in s. Words are separated by one or more spaces; return them joined by single spaces with no leading or trailing space.",
    sig: 'solve("  the sky   is blue ") → "blue is sky the"',
    starter: { js: "function solve(s) {\n  \n}\n", py: "def solve(s):\n    pass\n" },
    tests: [
      { args: ["hello world"], expected: "world hello", sample: true },
      { args: ["  the sky   is blue "], expected: "blue is sky the", sample: true },
      { args: ["a"], expected: "a" },
      { args: ["one two three"], expected: "three two one" },
    ],
  },
  {
    id: "parens",
    title: "Balanced Brackets",
    level: "Easy",
    points: 100,
    prompt: "s contains only ()[]{}. Return true if every bracket is closed by the same type, in the right order.",
    sig: 'solve("([{}])") → true',
    starter: { js: "function solve(s) {\n  \n}\n", py: "def solve(s):\n    pass\n" },
    tests: [
      { args: ["()[]{}"], expected: true, sample: true },
      { args: ["(]"], expected: false, sample: true },
      { args: ["([{}])"], expected: true },
      { args: ["(("], expected: false },
      { args: [""], expected: true },
      { args: ["){"], expected: false },
      { args: ["{[]}()"], expected: true },
    ],
  },
  {
    id: "max-subarray",
    title: "Max Subarray",
    level: "Medium",
    points: 200,
    prompt: "Return the largest sum of any contiguous, non-empty run of numbers in nums.",
    sig: "solve([-2, 1, -3, 4, -1, 2, 1, -5, 4]) → 6",
    starter: { js: "function solve(nums) {\n  \n}\n", py: "def solve(nums):\n    pass\n" },
    tests: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6, sample: true },
      { args: [[1]], expected: 1, sample: true },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
      { args: [[-3, -1, -2]], expected: -1 },
      { args: [[2, -1, 2, 3, -9, 4]], expected: 6 },
    ],
  },
  {
    id: "longest-unique",
    title: "Longest Unique Run",
    level: "Medium",
    points: 200,
    prompt: "Return the length of the longest substring of s that has no repeated characters.",
    sig: 'solve("abcabcbb") → 3',
    starter: { js: "function solve(s) {\n  \n}\n", py: "def solve(s):\n    pass\n" },
    tests: [
      { args: ["abcabcbb"], expected: 3, sample: true },
      { args: ["bbbbb"], expected: 1, sample: true },
      { args: ["pwwkew"], expected: 3 },
      { args: [""], expected: 0 },
      { args: ["dvdf"], expected: 3 },
      { args: ["abba"], expected: 2 },
    ],
  },
  {
    id: "merge-intervals",
    title: "Merge Intervals",
    level: "Medium",
    points: 200,
    prompt: "Merge all overlapping [start, end] intervals (touching ones merge too) and return them sorted by start.",
    sig: "solve([[1, 3], [2, 6], [8, 10]]) → [[1, 6], [8, 10]]",
    starter: { js: "function solve(intervals) {\n  \n}\n", py: "def solve(intervals):\n    pass\n" },
    tests: [
      { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]], sample: true },
      { args: [[[1, 4], [4, 5]]], expected: [[1, 5]], sample: true },
      { args: [[[5, 6], [1, 2]]], expected: [[1, 2], [5, 6]] },
      { args: [[[1, 10], [2, 3], [4, 8]]], expected: [[1, 10]] },
      { args: [[[1, 4]]], expected: [[1, 4]] },
    ],
  },
];

// ───────── sandboxed runners ─────────

type RunResult = { ok: true; got: string } | { ok: false; error: string };
interface RunReport {
  fatal?: string;
  results?: RunResult[];
}

const JS_WORKER = `
self.onmessage = (e) => {
  const { code, tests } = e.data;
  const logs = [];
  const console = { log: (...a) => logs.length < 20 && logs.push(a.map(String).join(" ")) };
  let fn;
  try {
    fn = new Function("console", code + "\\n;return typeof solve === 'function' ? solve : undefined;")(console);
  } catch (err) {
    self.postMessage({ fatal: (err && err.name ? err.name + ": " : "") + (err && err.message || err) });
    return;
  }
  if (!fn) { self.postMessage({ fatal: "Define a function named solve" }); return; }
  const results = tests.map((args) => {
    try {
      const got = fn(...args);
      return { ok: true, got: JSON.stringify(got === undefined ? null : got) };
    } catch (err) {
      return { ok: false, error: (err && err.name ? err.name + ": " : "") + (err && err.message || err) };
    }
  });
  self.postMessage({ results });
};`;

const PY_WORKER = `
importScripts("https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js");
const ready = loadPyodide();
self.postMessage({ loading: true });
ready.then(() => self.postMessage({ ready: true }));
self.onmessage = async (e) => {
  const py = await ready;
  const { code, tests } = e.data;
  py.globals.set("__tests_json", JSON.stringify(tests));
  try {
    py.runPython("import json\\n__ns = {}\\nexec(" + JSON.stringify(code) + ", __ns)");
  } catch (err) {
    self.postMessage({ fatal: String(err.message || err).trim().split("\\n").slice(-1)[0] });
    return;
  }
  try {
    py.runPython([
      "__out = []",
      "__solve = __ns.get('solve')",
      "if not callable(__solve):",
      "    __out = None",
      "else:",
      "    for __args in json.loads(__tests_json):",
      "        try:",
      "            __out.append({'ok': True, 'got': json.dumps(__solve(*__args))})",
      "        except Exception as __e:",
      "            __out.append({'ok': False, 'error': type(__e).__name__ + ': ' + str(__e)})",
      "__res = json.dumps(__out)",
    ].join("\\n"));
    const res = JSON.parse(py.globals.get("__res"));
    if (res === null) self.postMessage({ fatal: "Define a function named solve" });
    else self.postMessage({ results: res });
  } catch (err) {
    self.postMessage({ fatal: String(err.message || err).trim().split("\\n").slice(-1)[0] });
  }
};`;

const workerUrl = (src: string) => URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
let jsUrl: string | null = null;
let pyUrl: string | null = null;
let pyWorker: Worker | null = null;
let pyStatus: "idle" | "loading" | "ready" = "idle";

function getPy(onStatus: () => void) {
  if (!pyWorker) {
    pyUrl ??= workerUrl(PY_WORKER);
    pyWorker = new Worker(pyUrl);
    pyStatus = "loading";
    const w = pyWorker;
    w.addEventListener("message", (e) => {
      if (e.data?.ready) {
        pyStatus = "ready";
        onStatus();
      }
    });
  }
  return pyWorker;
}

function runCode(lang: Lang, code: string, tests: unknown[][], onStatus: () => void): Promise<RunReport> {
  return new Promise((resolve) => {
    let worker: Worker;
    if (lang === "js") {
      jsUrl ??= workerUrl(JS_WORKER);
      worker = new Worker(jsUrl);
    } else worker = getPy(onStatus);
    // Python gets extra time for its first load
    const limit = lang === "js" ? 3000 : pyStatus === "ready" ? 5000 : 45000;
    const timer = window.setTimeout(() => {
      worker.terminate();
      if (lang === "py") {
        pyWorker = null;
        pyStatus = "idle";
      }
      resolve({ fatal: lang === "py" && pyStatus !== "ready" ? "Python runtime didn't load (offline?)" : "Time limit exceeded — infinite loop?" });
    }, limit);
    const onMsg = (e: MessageEvent) => {
      if (e.data?.loading || e.data?.ready) return;
      window.clearTimeout(timer);
      worker.removeEventListener("message", onMsg);
      if (lang === "js") worker.terminate();
      resolve(e.data as RunReport);
    };
    worker.addEventListener("message", onMsg);
    worker.addEventListener("error", (err) => {
      window.clearTimeout(timer);
      if (lang === "js") worker.terminate();
      resolve({ fatal: err.message || "Runner crashed" });
    });
    worker.postMessage({ code, tests });
  });
}

const canon = (v: unknown) => JSON.stringify(v);
function same(gotJson: string, expected: unknown) {
  try {
    return canon(JSON.parse(gotJson)) === canon(expected);
  } catch {
    return false;
  }
}

// ───────── storage ─────────

const CODE_KEY = "desk-challenge-code";
const BEST_KEY = "desk-challenge-best";
function readJson<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}
export function challengeBest(): Record<string, number> {
  return readJson<Record<string, number>>(BEST_KEY, {});
}

// ───────── editor + screen ─────────

const COL = {
  bg: "#0a0d1a",
  panel: "#11152a",
  line: "rgba(150,160,230,0.18)",
  ink: "#eef1ff",
  muted: "#a9b2da",
  dim: "#6f789f",
  cyan: "#57ecdd",
  green: "#4ade80",
  red: "#ff6b8a",
  amber: "#ffb86b",
  indigo: "#7d7bff",
  kw: "#c98bff",
  str: "#57ecdd",
  num: "#ffb86b",
  com: "#5d6690",
  fn: "#7da8ff",
};
const MONO = "'Fira Code', ui-monospace, monospace";
const DISPLAY = "'Space Grotesk', 'Inter', system-ui, sans-serif";
const BODY = "'Inter', system-ui, sans-serif";
const KW: Record<Lang, Set<string>> = {
  js: new Set(["function", "return", "const", "let", "var", "if", "else", "for", "while", "of", "in", "new", "true", "false", "null", "undefined", "break", "continue", "Math", "Map", "Set"]),
  py: new Set(["def", "return", "if", "elif", "else", "for", "while", "in", "not", "and", "or", "True", "False", "None", "pass", "break", "continue", "import", "from", "lambda", "len", "range", "set", "dict", "list"]),
};

type Hit = { x: number; y: number; w: number; h: number; act: (p: { x: number; y: number }) => void };
interface CaseView {
  sample: boolean;
  pass: boolean;
  got?: string;
  error?: string;
  args: unknown[];
  expected: unknown;
}

export class ChallengeMode {
  private ch: Challenge | null = null;
  lang: Lang = "js";
  private lines: string[] = [""];
  private cur = { l: 0, c: 0 };
  private scroll = 0;
  private hscroll = 0;
  /** True until the first edit of fresh starter code (typing replaces a placeholder `pass`). */
  private pristine = false;
  private hits: Hit[] = [];
  private hover: { x: number; y: number } | null = null;
  private busy: "" | "run" | "submit" = "";
  private report: { kind: "run" | "submit"; cases: CaseView[]; fatal?: string; score?: number } | null = null;
  private editorBox = { x: 0, y: 0, w: 0, h: 0, gutter: 0, lh: 24, cw: 10 };
  private blinkStart = 0;
  /** Asks the screen to repaint (async results). */
  onChange: () => void = () => {};

  constructor(
    private W: number,
    private H: number,
  ) {}

  get active() {
    return !!this.ch;
  }

  open(id: string) {
    const ch = CHALLENGES.find((c) => c.id === id);
    if (!ch) return;
    this.ch = ch;
    this.loadCode();
    this.report = null;
  }

  close() {
    this.saveCode();
    this.ch = null;
  }

  private codeKey() {
    return `${this.ch?.id}:${this.lang}`;
  }
  private loadCode() {
    const saved = readJson<Record<string, string>>(CODE_KEY, {});
    const src = saved[this.codeKey()] ?? this.ch!.starter[this.lang];
    this.pristine = src === this.ch!.starter[this.lang];
    this.hscroll = 0;
    this.lines = src.split("\n");
    // start inside the function body
    const bodyLine = Math.min(1, this.lines.length - 1);
    this.cur = { l: bodyLine, c: this.lines[bodyLine].length };
    this.scroll = 0;
  }
  private saveCode() {
    if (!this.ch) return;
    const saved = readJson<Record<string, string>>(CODE_KEY, {});
    saved[this.codeKey()] = this.lines.join("\n");
    writeJson(CODE_KEY, saved);
  }

  setLang(l: Lang) {
    if (l === this.lang) return;
    this.saveCode();
    this.lang = l;
    this.loadCode();
    this.report = null;
  }

  private reset() {
    this.lines = this.ch!.starter[this.lang].split("\n");
    this.cur = { l: Math.min(1, this.lines.length - 1), c: this.lines[Math.min(1, this.lines.length - 1)].length };
    this.pristine = true;
    this.hscroll = 0;
    this.report = null;
    this.saveCode();
  }

  // ── execution ──
  private async run(kind: "run" | "submit") {
    if (!this.ch || this.busy) return;
    this.saveCode();
    this.busy = kind;
    this.report = null;
    this.onChange();
    const tests = kind === "run" ? this.ch.tests.filter((t) => t.sample) : this.ch.tests;
    const rep = await runCode(this.lang, this.lines.join("\n"), tests.map((t) => t.args), () => this.onChange());
    this.busy = "";
    if (!this.ch) return;
    if (rep.fatal) {
      this.report = { kind, cases: [], fatal: rep.fatal };
    } else {
      const cases = tests.map((t, i) => {
        const r = rep.results?.[i];
        return {
          sample: !!t.sample,
          pass: !!r && r.ok && same(r.got, t.expected),
          got: r && r.ok ? r.got : undefined,
          error: r && !r.ok ? r.error : undefined,
          args: t.args,
          expected: t.expected,
        };
      });
      let score: number | undefined;
      if (kind === "submit") {
        const passed = cases.filter((c) => c.pass).length;
        score = Math.round((this.ch.points * passed) / cases.length);
        const best = challengeBest();
        const key = `${this.ch.id}`;
        if (score > (best[key] ?? 0)) {
          best[key] = score;
          writeJson(BEST_KEY, best);
        }
      }
      this.report = { kind, cases, score };
    }
    this.onChange();
  }

  // ── editing ──
  private ensureVisible() {
    const rows = Math.max(1, Math.floor(this.editorBox.h / this.editorBox.lh) - 1);
    if (this.cur.l < this.scroll) this.scroll = this.cur.l;
    if (this.cur.l >= this.scroll + rows) this.scroll = this.cur.l - rows + 1;
    this.blinkStart = performance.now();
  }

  /** First edit of untouched starter code: drop the placeholder `pass`. */
  private unpass() {
    if (!this.pristine) return;
    this.pristine = false;
    const line = this.lines[this.cur.l];
    if (line.trim() === "pass") {
      this.lines[this.cur.l] = line.slice(0, line.indexOf("pass"));
      this.cur.c = this.lines[this.cur.l].length;
    }
  }

  insert(text: string) {
    this.unpass();
    const parts = text.replace(/\r/g, "").replace(/\t/g, "  ").split("\n");
    const line = this.lines[this.cur.l];
    const before = line.slice(0, this.cur.c);
    const after = line.slice(this.cur.c);
    if (parts.length === 1) {
      this.lines[this.cur.l] = before + parts[0] + after;
      this.cur.c += parts[0].length;
    } else {
      const last = parts[parts.length - 1];
      this.lines.splice(this.cur.l, 1, before + parts[0], ...parts.slice(1, -1), last + after);
      this.cur.l += parts.length - 1;
      this.cur.c = last.length;
    }
    this.ensureVisible();
  }

  private newline() {
    this.unpass();
    const line = this.lines[this.cur.l];
    const indent = line.match(/^\s*/)![0];
    const before = line.slice(0, this.cur.c);
    const opens = this.lang === "js" ? /[{[(]\s*$/.test(before) : /:\s*$/.test(before);
    const step = this.lang === "js" ? "  " : "    ";
    const after = line.slice(this.cur.c);
    if (this.lang === "js" && opens && /^\s*[}\])]/.test(after)) {
      // between braces: open an indented line and push the closer down
      this.lines.splice(this.cur.l, 1, before, indent + step, indent + after.trimStart());
      this.cur = { l: this.cur.l + 1, c: indent.length + step.length };
    } else this.insert("\n" + indent + (opens ? step : ""));
    this.ensureVisible();
  }

  key(e: KeyboardEvent): boolean {
    if (!this.ch) return false;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === "Enter") {
      void this.run(e.shiftKey ? "submit" : "run");
      return true;
    }
    if (mod) return false; // leave copy/paste/etc. to the browser (paste is wired separately)
    const L = this.lines;
    switch (e.key) {
      case "ArrowLeft":
        if (this.cur.c > 0) this.cur.c--;
        else if (this.cur.l > 0) this.cur = { l: this.cur.l - 1, c: L[this.cur.l - 1].length };
        break;
      case "ArrowRight":
        if (this.cur.c < L[this.cur.l].length) this.cur.c++;
        else if (this.cur.l < L.length - 1) this.cur = { l: this.cur.l + 1, c: 0 };
        break;
      case "ArrowUp":
        if (this.cur.l > 0) this.cur = { l: this.cur.l - 1, c: Math.min(this.cur.c, L[this.cur.l - 1].length) };
        break;
      case "ArrowDown":
        if (this.cur.l < L.length - 1) this.cur = { l: this.cur.l + 1, c: Math.min(this.cur.c, L[this.cur.l + 1].length) };
        break;
      case "Home":
        this.cur.c = L[this.cur.l].match(/^\s*/)![0].length;
        break;
      case "End":
        this.cur.c = L[this.cur.l].length;
        break;
      case "Enter":
        this.newline();
        break;
      case "Tab":
        this.insert(this.lang === "js" ? "  " : "    ");
        break;
      case "Backspace": {
        this.pristine = false;
        const line = L[this.cur.l];
        if (this.cur.c > 0) {
          // delete a whole indent step when in leading whitespace
          const lead = line.slice(0, this.cur.c);
          const n = /^\s+$/.test(lead) ? Math.min(lead.length, ((lead.length - 1) % (this.lang === "js" ? 2 : 4)) + 1) : 1;
          L[this.cur.l] = line.slice(0, this.cur.c - n) + line.slice(this.cur.c);
          this.cur.c -= n;
        } else if (this.cur.l > 0) {
          const prev = L[this.cur.l - 1];
          L.splice(this.cur.l - 1, 2, prev + line);
          this.cur = { l: this.cur.l - 1, c: prev.length };
        }
        break;
      }
      case "Delete": {
        const line = L[this.cur.l];
        if (this.cur.c < line.length) L[this.cur.l] = line.slice(0, this.cur.c) + line.slice(this.cur.c + 1);
        else if (this.cur.l < L.length - 1) L.splice(this.cur.l, 2, line + L[this.cur.l + 1]);
        break;
      }
      default:
        if (e.key.length !== 1) return false;
        {
          const pairs: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
          const line = L[this.cur.l];
          const next = line[this.cur.c];
          if ((e.key === ")" || e.key === "]" || e.key === "}") && next === e.key) this.cur.c++;
          else if (pairs[e.key] && (!next || /[\s)\]},;]/.test(next))) {
            this.insert(e.key + pairs[e.key]);
            this.cur.c--;
          } else this.insert(e.key);
        }
    }
    this.ensureVisible();
    return true;
  }

  wheel(dy: number) {
    const max = Math.max(0, this.lines.length - 3);
    this.scroll = Math.max(0, Math.min(max, this.scroll + Math.sign(dy) * 2));
  }

  // ── pointer ──
  pointer(p: { x: number; y: number } | null) {
    this.hover = p;
    return !!this.hitAt(p);
  }
  click(p: { x: number; y: number }) {
    this.hitAt(p)?.act(p);
  }
  private hitAt(p: { x: number; y: number } | null) {
    if (!p) return null;
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return h;
    }
    return null;
  }
  private btn(x: number, y: number, w: number, h: number, act: (p: { x: number; y: number }) => void) {
    this.hits.push({ x, y, w, h, act });
    return !!this.hover && this.hover.x >= x && this.hover.x <= x + w && this.hover.y >= y && this.hover.y <= y + h;
  }

  // ── drawing ──
  private rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  private wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 99) {
    const words = text.split(" ");
    let line = "";
    let n = 0;
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > maxW && line) {
        if (n === maxLines - 1) break;
        ctx.fillText(line, x, y + n * lh);
        n++;
        line = w;
      } else line = t;
    }
    if (line) ctx.fillText(line, x, y + n++ * lh);
    return n;
  }
  private fit(ctx: CanvasRenderingContext2D, t: string, w: number) {
    if (ctx.measureText(t).width <= w) return t;
    while (t.length > 1 && ctx.measureText(t + "…").width > w) t = t.slice(0, -1);
    return t + "…";
  }

  /** Challenge list (drawn by the quiz menu). Returns the height used. */
  drawList(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, hover: { x: number; y: number } | null, hits: Hit[]) {
    this.hover = hover;
    const best = challengeBest();
    CHALLENGES.forEach((c, i) => {
      const by = y + i * 98;
      hits.push({ x, y: by, w, h: 86, act: () => this.open(c.id) });
      const hov = !!hover && hover.x >= x && hover.x <= x + w && hover.y >= by && hover.y <= by + 86;
      this.rr(ctx, x, by, w, 86, 18, hov ? "#1a2040" : COL.panel, hov ? COL.indigo : COL.line);
      ctx.fillStyle = COL.ink;
      ctx.font = `700 25px ${DISPLAY}`;
      ctx.fillText(c.title, x + 22, by + 38);
      const lc = c.level === "Easy" ? COL.green : COL.amber;
      ctx.font = `600 15px ${MONO}`;
      ctx.fillStyle = lc;
      ctx.fillText(c.level.toUpperCase(), x + 22, by + 66);
      ctx.fillStyle = COL.dim;
      ctx.fillText(`· ${c.points} pts · ${c.tests.length} tests`, x + 22 + ctx.measureText(c.level.toUpperCase()).width + 8, by + 66);
      const b = best[c.id];
      ctx.textAlign = "right";
      ctx.font = `600 20px ${MONO}`;
      ctx.fillStyle = b === c.points ? COL.green : b ? COL.amber : COL.dim;
      ctx.fillText(b === c.points ? "✓ solved" : b ? `${b}/${c.points}` : "—", x + w - 22, by + 52);
      ctx.textAlign = "left";
    });
    return CHALLENGES.length * 98;
  }

  draw(ctx: CanvasRenderingContext2D, now: number, top: number, bottom: number, back: () => void) {
    const ch = this.ch!;
    this.hits = [];
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, top, this.W, bottom - top);
    const x = 28;
    const w = this.W - 56;

    // header: back · title · level · language toggle
    let y = top + 16;
    const hb = this.btn(x, y, 44, 40, () => {
      this.close();
      back();
    });
    this.rr(ctx, x, y, 44, 40, 12, hb ? "#1a2040" : COL.panel, COL.line);
    ctx.fillStyle = COL.ink;
    ctx.font = `700 26px ${BODY}`;
    ctx.textAlign = "center";
    ctx.fillText("‹", x + 22, y + 29);
    ctx.textAlign = "left";
    ctx.font = `700 24px ${DISPLAY}`;
    ctx.fillText(this.fit(ctx, ch.title, 250), x + 58, y + 28);
    // language toggle
    const tw = 74;
    const tx = x + w - tw * 2;
    (["js", "py"] as Lang[]).forEach((l, i) => {
      const bx = tx + i * tw;
      const on = this.lang === l;
      const hov = this.btn(bx, y, tw, 40, () => this.setLang(l));
      this.rr(ctx, bx + 2, y, tw - 4, 40, 12, on ? (l === "js" ? "#f7df1e" : "#3776ab") : hov ? "#1a2040" : COL.panel, on ? undefined : COL.line);
      ctx.fillStyle = on ? (l === "js" ? "#1c1a05" : "#ffd43b") : COL.muted;
      ctx.font = `700 17px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(l === "js" ? "JS" : "PY", bx + tw / 2, y + 26);
      ctx.textAlign = "left";
    });

    // problem statement
    y += 60;
    const lc = ch.level === "Easy" ? COL.green : COL.amber;
    ctx.font = `600 14px ${MONO}`;
    ctx.fillStyle = lc;
    ctx.fillText(`${ch.level.toUpperCase()} · ${ch.points} PTS`, x, y);
    y += 26;
    ctx.fillStyle = COL.muted;
    ctx.font = `400 18px ${BODY}`;
    y += this.wrap(ctx, ch.prompt, x, y, w, 24, 4) * 24;
    ctx.fillStyle = COL.cyan;
    ctx.font = `400 15px ${MONO}`;
    y += this.wrap(ctx, ch.sig, x, y + 4, w, 20, 2) * 20 + 14;

    // editor
    const ebH = Math.max(220, bottom - y - 372);
    const eb = { x, y, w, h: ebH };
    this.rr(ctx, eb.x, eb.y, eb.w, eb.h, 14, "#070912", COL.line);
    ctx.font = `400 17px ${MONO}`;
    const cw = ctx.measureText("M").width;
    const lh = 24;
    const gutter = 44;
    this.editorBox = { ...eb, gutter, lh, cw };
    // horizontal scroll follows the caret
    const maxCols = Math.floor((eb.w - gutter - 14) / cw);
    if (this.cur.c - this.hscroll > maxCols - 2) this.hscroll = this.cur.c - maxCols + 2;
    if (this.cur.c <= maxCols - 2) this.hscroll = 0;
    else if (this.cur.c < this.hscroll) this.hscroll = Math.max(0, this.cur.c - 6);
    const hs = this.hscroll;
    this.btn(eb.x, eb.y, eb.w, eb.h, (p) => {
      this.pristine = false;
      const row = this.scroll + Math.floor((p.y - eb.y - 10) / lh);
      const l = Math.max(0, Math.min(this.lines.length - 1, row));
      const c = Math.max(0, Math.min(this.lines[l].length, hs + Math.round((p.x - eb.x - gutter) / cw)));
      this.cur = { l, c };
      this.blinkStart = performance.now();
    });
    const rows = Math.floor((eb.h - 14) / lh);
    ctx.save();
    ctx.beginPath();
    ctx.rect(eb.x, eb.y, eb.w, eb.h);
    ctx.clip();
    for (let r = 0; r < rows; r++) {
      const li = this.scroll + r;
      if (li >= this.lines.length) break;
      const ly = eb.y + 10 + r * lh + 17;
      if (li === this.cur.l) {
        ctx.fillStyle = "rgba(125,123,255,0.08)";
        ctx.fillRect(eb.x + 2, ly - 18, eb.w - 4, lh);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(eb.x + gutter - 4, eb.y, eb.w - gutter, eb.h);
      ctx.clip();
      ctx.font = `400 17px ${MONO}`;
      this.drawCodeLine(ctx, this.lines[li], eb.x + gutter - hs * cw, ly, cw);
      ctx.restore();
      ctx.fillStyle = li === this.cur.l ? COL.muted : "#3a4166";
      ctx.textAlign = "right";
      ctx.font = `400 14px ${MONO}`;
      ctx.fillText(String(li + 1), eb.x + gutter - 12, ly);
      ctx.textAlign = "left";
    }
    // caret
    const blinkOn = Math.floor((now - this.blinkStart) / 530) % 2 === 0;
    if (blinkOn && this.cur.l >= this.scroll && this.cur.l < this.scroll + rows) {
      ctx.fillStyle = COL.cyan;
      ctx.fillRect(eb.x + gutter + (this.cur.c - hs) * cw - 1, eb.y + 10 + (this.cur.l - this.scroll) * lh + 2, 2.5, lh - 4);
    }
    ctx.restore();
    y = eb.y + eb.h + 14;

    // buttons
    const bw = (w - 24) / 3;
    const buttons: [string, () => void, string][] = [
      [this.busy === "run" ? "Running…" : "Run ▶", () => void this.run("run"), COL.panel],
      [this.busy === "submit" ? "Judging…" : "Submit", () => void this.run("submit"), COL.indigo],
      ["Reset", () => this.reset(), COL.panel],
    ];
    buttons.forEach(([label, act, fill], i) => {
      const bx = x + i * (bw + 12);
      const hov = this.btn(bx, y, bw, 56, act);
      this.rr(ctx, bx, y, bw, 56, 28, hov ? (fill === COL.indigo ? "#8e8cff" : "#1a2040") : fill, fill === COL.indigo ? undefined : COL.line);
      ctx.fillStyle = fill === COL.indigo ? "#fff" : COL.ink;
      ctx.font = `700 20px ${DISPLAY}`;
      ctx.textAlign = "center";
      ctx.fillText(label, bx + bw / 2, y + 36);
      ctx.textAlign = "left";
    });
    y += 74;

    // results
    const rb = { x, y, w, h: bottom - y - 16 };
    this.rr(ctx, rb.x, rb.y, rb.w, rb.h, 14, COL.panel, COL.line);
    ctx.font = `600 14px ${MONO}`;
    ctx.fillStyle = COL.dim;
    ctx.fillText("TEST RESULTS", rb.x + 18, rb.y + 28);
    ctx.fillText("⌘/Ctrl+Enter run · +Shift submit", rb.x + rb.w - 18 - ctx.measureText("⌘/Ctrl+Enter run · +Shift submit").width, rb.y + 28);
    const rep = this.report;
    let ry = rb.y + 62;
    if (this.busy) {
      ctx.fillStyle = COL.muted;
      ctx.font = `500 18px ${BODY}`;
      ctx.fillText(this.lang === "py" && pyStatus !== "ready" ? "Loading the Python runtime (first run only)…" : "Running your code…", rb.x + 18, ry);
    } else if (!rep) {
      ctx.fillStyle = COL.dim;
      ctx.font = `400 17px ${BODY}`;
      this.wrap(ctx, "Write solve(), hit Run to try the samples, then Submit to judge against all hidden test cases.", rb.x + 18, ry, rb.w - 36, 23);
    } else if (rep.fatal) {
      ctx.fillStyle = COL.red;
      ctx.font = `700 19px ${DISPLAY}`;
      ctx.fillText("Error", rb.x + 18, ry);
      ctx.fillStyle = COL.muted;
      ctx.font = `400 16px ${MONO}`;
      this.wrap(ctx, rep.fatal, rb.x + 18, ry + 28, rb.w - 36, 21, 4);
    } else {
      const passed = rep.cases.filter((c) => c.pass).length;
      const all = passed === rep.cases.length;
      ctx.fillStyle = all ? COL.green : COL.red;
      ctx.font = `700 21px ${DISPLAY}`;
      const head = rep.kind === "submit" ? (all ? "Accepted" : "Wrong answer") : all ? "Samples passed" : "Samples failed";
      ctx.fillText(`${head} · ${passed}/${rep.cases.length}`, rb.x + 18, ry);
      if (rep.score !== undefined) {
        ctx.textAlign = "right";
        ctx.fillStyle = all ? COL.green : COL.amber;
        ctx.fillText(`+${rep.score} pts`, rb.x + rb.w - 18, ry);
        ctx.textAlign = "left";
      }
      ry += 16;
      // chips for each case
      rep.cases.forEach((c, i) => {
        const cx = rb.x + 18 + (i % 4) * ((rb.w - 36) / 4);
        const cy = ry + 10 + Math.floor(i / 4) * 40;
        this.rr(ctx, cx, cy, (rb.w - 36) / 4 - 8, 32, 10, c.pass ? "rgba(74,222,128,0.14)" : "rgba(255,107,138,0.14)", c.pass ? COL.green : COL.red);
        ctx.fillStyle = c.pass ? COL.green : COL.red;
        ctx.font = `600 14px ${MONO}`;
        ctx.fillText(`${c.pass ? "✓" : "✗"} ${c.sample ? "Sample" : "Hidden"} ${i + 1}`, cx + 10, cy + 21);
      });
      ry += 10 + Math.ceil(rep.cases.length / 4) * 40 + 18;
      // details for the first failing visible case
      const fail = rep.cases.find((c) => !c.pass && (c.sample || rep.kind === "run"));
      if (fail) {
        ctx.font = `400 15px ${MONO}`;
        const rowsOut: [string, string, string][] = [
          ["Input", fail.args.map((a) => JSON.stringify(a)).join(", "), COL.muted],
          ["Expected", JSON.stringify(fail.expected), COL.green],
          [fail.error ? "Error" : "Output", fail.error ?? fail.got ?? "null", COL.red],
        ];
        rowsOut.forEach(([k, v, col], i) => {
          ctx.fillStyle = COL.dim;
          ctx.fillText(k, rb.x + 18, ry + i * 24);
          ctx.fillStyle = col;
          ctx.fillText(this.fit(ctx, v, rb.w - 140), rb.x + 110, ry + i * 24);
        });
      } else if (!all) {
        ctx.fillStyle = COL.dim;
        ctx.font = `400 16px ${BODY}`;
        ctx.fillText("Hidden cases don't show their inputs. Think about edge cases!", rb.x + 18, ry + 4);
      }
    }
  }

  private drawCodeLine(ctx: CanvasRenderingContext2D, line: string, x: number, y: number, cw: number) {
    const kw = KW[this.lang];
    const comment = this.lang === "js" ? "//" : "#";
    const ci = line.indexOf(comment);
    const code = ci >= 0 ? line.slice(0, ci) : line;
    const re = /("[^"]*"?|'[^']*'?|`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;
    let m: RegExpExecArray | null;
    let col = 0;
    while ((m = re.exec(code))) {
      const t = m[0];
      let c = COL.ink;
      if (m[1]) c = COL.str;
      else if (m[2]) c = COL.num;
      else if (m[3]) c = kw.has(t) ? COL.kw : code[re.lastIndex] === "(" ? COL.fn : COL.ink;
      else if (m[5]) c = "#8e97c2";
      ctx.fillStyle = c;
      ctx.fillText(t, x + col * cw, y);
      col += t.length;
    }
    if (ci >= 0) {
      ctx.fillStyle = COL.com;
      ctx.fillText(line.slice(ci), x + col * cw, y);
    }
  }
}
