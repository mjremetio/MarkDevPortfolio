import { award } from "./achievements";
import { ChallengeMode } from "./codeChallenge";

/**
 * Coding Test for the vertical side monitor: pick a language, answer 8
 * timed multiple-choice questions ("what does this print?", "which one…?").
 * Points = (100 + 5 per second left) × streak multiplier. Bests per language
 * are kept in localStorage.
 */

interface Q {
  q: string;
  code?: string;
  options: string[];
  /** index into options of the correct answer */
  a: number;
  why: string;
}

interface Lang {
  id: string;
  name: string;
  short: string;
  color: string;
  ink: string;
  questions: Q[];
}

export const LANGS: Lang[] = [
  {
    id: "js",
    name: "JavaScript",
    short: "JS",
    color: "#f7df1e",
    ink: "#1c1a05",
    questions: [
      { q: "What does this print?", code: "console.log(typeof null);", options: ['"object"', '"null"', '"undefined"', '"number"'], a: 0, why: "A historical quirk: typeof null is \"object\"." },
      { q: "What does this print?", code: "console.log(0.1 + 0.2 === 0.3);", options: ["true", "false", "NaN", "TypeError"], a: 1, why: "Floating point: 0.1 + 0.2 is 0.30000000000000004." },
      { q: "What does this print?", code: "console.log(\n  [1, 2, 3]\n    .map((n) => n * 2)\n    .filter((n) => n > 2)\n);", options: ["[2, 4, 6]", "[4, 6]", "[1, 2, 3]", "[6]"], a: 1, why: "map gives [2, 4, 6]; filter keeps values > 2." },
      { q: "What does this print?", code: 'console.log("5" + 3, "5" - 3);', options: ["8 2", "53 2", "53 NaN", "8 8"], a: 1, why: "+ concatenates strings; - coerces to numbers." },
      { q: "What does this print?", code: "const a = [1, 2, 3];\nconst b = a;\nb.push(4);\nconsole.log(a.length);", options: ["3", "4", "undefined", "TypeError"], a: 1, why: "a and b reference the same array." },
      { q: "What gets logged?", code: "for (var i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i));\n}", options: ["0 1 2", "3 3 3", "2 2 2", "undefined ×3"], a: 1, why: "var is function-scoped; the loop ends at 3 first." },
      { q: "Which method returns a new array without mutating the original?", options: ["push", "splice", "sort", "slice"], a: 3, why: "slice copies; the others change the array in place." },
      { q: "What does this print?", code: 'console.log([..."hey"].reverse().join(""));', options: ['"hey"', '"yeh"', '"h,e,y"', '["y","e","h"]'], a: 1, why: "Spread splits the string into characters." },
      { q: "What does this print?", code: "console.log(NaN === NaN);", options: ["true", "false", "NaN", "undefined"], a: 1, why: "NaN is never equal to itself. Use Number.isNaN." },
      { q: "What does this print?", code: "const { a = 1, b = 2 } = { a: 5 };\nconsole.log(a + b);", options: ["3", "6", "7", "NaN"], a: 2, why: "a comes from the object (5); b uses its default (2)." },
    ],
  },
  {
    id: "ts",
    name: "TypeScript",
    short: "TS",
    color: "#3178c6",
    ink: "#ffffff",
    questions: [
      { q: "What is the inferred type of xs?", code: 'const xs = [1, "a"];', options: ["any[]", "[number, string]", "(string | number)[]", "unknown[]"], a: 2, why: "Array literals infer a union element type, not a tuple." },
      { q: "What is T?", code: "type T = keyof {\n  id: number;\n  name: string;\n};", options: ['"id" | "name"', "number | string", "string", "never"], a: 0, why: "keyof gives a union of the property names." },
      { q: "Which utility type makes every property optional?", options: ["Required<T>", "Partial<T>", "Readonly<T>", "Pick<T, K>"], a: 1, why: "Partial<T> adds ? to each property." },
      { q: "What happens here?", code: 'let v: unknown = "hi";\nv.toUpperCase();', options: ['Returns "HI"', "Compile error", "Runtime error", "Returns undefined"], a: 1, why: "unknown must be narrowed before you use it." },
      { q: "What is the type of c?", code: 'let c = "red" as const;', options: ["string", '"red"', "const", "unknown"], a: 1, why: "as const keeps the literal type, even with let." },
      { q: "Which operator narrows a union by checking that a property exists?", options: ["typeof", "in", "keyof", "satisfies"], a: 1, why: '"prop" in obj narrows to the members that have it.' },
      { q: "What is the result?", code: "interface A { x: number }\ninterface A { y: string }", options: ["Duplicate error", "A has x and y", "Only y survives", "Only x survives"], a: 1, why: "Interfaces with the same name merge their members." },
      { q: "What is R?", code: "type R = ReturnType<\n  () => Promise<string>\n>;", options: ["string", "Promise<string>", "() => string", "unknown"], a: 1, why: "ReturnType doesn't unwrap promises. Awaited<> does." },
      { q: "What is U?", code: 'type U = Exclude<"a" | "b" | "c", "a">;', options: ['"a"', '"b" | "c"', '"a" | "b" | "c"', "never"], a: 1, why: "Exclude removes the matching members from the union." },
    ],
  },
  {
    id: "py",
    name: "Python",
    short: "PY",
    color: "#3776ab",
    ink: "#ffd43b",
    questions: [
      { q: "What does this print?", code: "print(3 // 2, 3 / 2)", options: ["1 1.5", "1.5 1.5", "1 1", "2 1.5"], a: 0, why: "// is floor division; / always returns a float." },
      { q: "What does this print?", code: "print([i * i for i in range(4)])", options: ["[1, 4, 9, 16]", "[0, 1, 4, 9]", "[0, 1, 2, 3]", "[0, 2, 4, 6]"], a: 1, why: "range(4) is 0..3, squared." },
      { q: "What does this print?", code: 'print("abc"[::-1])', options: ["abc", "cba", "c", "IndexError"], a: 1, why: "A step of -1 walks the string backwards." },
      { q: "What does this print?", code: "x = [1, 2]\ny = x\ny += [3]\nprint(x)", options: ["[1, 2]", "[1, 2, 3]", "[3]", "TypeError"], a: 1, why: "+= on a list mutates it in place, and x is y." },
      { q: "What does this print?", code: "print(bool([]), bool([0]))", options: ["False False", "True True", "False True", "True False"], a: 2, why: "Empty containers are falsy; [0] has one item." },
      { q: "What does the last line print?", code: "def f(a, items=[]):\n    items.append(a)\n    return items\n\nf(1)\nprint(f(2))", options: ["[2]", "[1, 2]", "[1]", "None"], a: 1, why: "Default values are created once and shared." },
      { q: "What does this print?", code: 'print(len({"a": 1, "a": 2}))', options: ["1", "2", "0", "KeyError"], a: 0, why: "Duplicate keys collapse; the last value wins." },
      { q: "What does this print?", code: "print(2 ** 3 ** 2)", options: ["64", "512", "36", "18"], a: 1, why: "** is right-associative: 2 ** 9." },
      { q: "What does this print?", code: "print(sorted([3, 1, 2], reverse=True))", options: ["[1, 2, 3]", "[3, 2, 1]", "[2, 1, 3]", "None"], a: 1, why: "sorted returns a new list, here descending." },
    ],
  },
  {
    id: "java",
    name: "Java",
    short: "JV",
    color: "#e76f00",
    ink: "#ffffff",
    questions: [
      { q: "What does this print?", code: "System.out.println(10 / 4);", options: ["2.5", "2", "3", "2.0"], a: 1, why: "int / int is integer division." },
      { q: "What does this print?", code: 'String a = "hi";\nString b = new String("hi");\nSystem.out.println(a == b);', options: ["true", "false", "Compile error", "NullPointerException"], a: 1, why: "== compares references. Use equals() for content." },
      { q: "What does this print?", code: 'System.out.println(1 + 2 + "3" + 4 + 5);', options: ["15", "12345", "3345", "339"], a: 2, why: "Left to right: 3, then string \"33\", \"334\", \"3345\"." },
      { q: "What does this print?", code: "int[] arr = new int[3];\nSystem.out.println(arr[1]);", options: ["null", "0", "undefined", "ArrayIndexOutOfBounds"], a: 1, why: "int arrays default to 0." },
      { q: "What does this print?", code: "char c = 'A';\nc++;\nSystem.out.println(c);", options: ["A", "B", "66", "Compile error"], a: 1, why: "char is numeric under the hood; A+1 is B." },
      { q: "Which collection keeps insertion order and rejects duplicates?", options: ["HashSet", "TreeSet", "LinkedHashSet", "ArrayList"], a: 2, why: "LinkedHashSet = a hash set + insertion order." },
      { q: "What does this print?", code: "Integer x = 127, y = 127;\nSystem.out.println(x == y);", options: ["true", "false", "Compile error", "NullPointerException"], a: 0, why: "Integers -128..127 are cached, so same object." },
      { q: "What does this print?", code: 'String s = null;\nSystem.out.println(s + "!");', options: ["!", "null!", "NullPointerException", "Compile error"], a: 1, why: 'String concatenation turns null into "null".' },
      { q: "Which keyword stops a method from being overridden?", options: ["static", "final", "sealed", "private"], a: 1, why: "final methods can't be overridden." },
    ],
  },
  {
    id: "cs",
    name: "C#",
    short: "C#",
    color: "#7b3fbf",
    ink: "#ffffff",
    questions: [
      { q: "What does this print?", code: "string s = null;\nConsole.WriteLine(s?.Length ?? -1);", options: ["0", "-1", "null", "NullReferenceException"], a: 1, why: "?. yields null; ?? falls back to -1." },
      { q: "What does this print?", code: "var xs = new List<int> { 1, 2, 3 };\nConsole.WriteLine(\n  xs.Where(x => x > 1).Sum());", options: ["6", "5", "3", "2"], a: 1, why: "2 + 3 = 5." },
      { q: "Which of these is a value type?", options: ["class", "struct", "interface", "delegate"], a: 1, why: "structs are copied by value." },
      { q: "What does this print?", code: "int x = 5;\nint y = x++ + ++x;\nConsole.WriteLine(y);", options: ["10", "11", "12", "13"], a: 2, why: "x++ gives 5 (x→6), ++x gives 7: 5 + 7." },
      { q: "An async method with no result should usually return…", options: ["void", "Task", "Thread", "object"], a: 1, why: "Return Task so callers can await it (void is for events)." },
      { q: "What does this print?", code: 'Console.WriteLine(\n  string.IsNullOrEmpty(""));', options: ["True", "False", "null", "Compile error"], a: 0, why: "An empty string counts as empty." },
      { q: "What does this print?", code: 'Console.WriteLine($"{1 + 1}{"a"}");', options: ["1 + 1a", "2a", "{2}{a}", "11a"], a: 1, why: "Interpolation evaluates each {expression}." },
      { q: "Which keyword makes a field assignable only in the constructor?", options: ["const", "readonly", "sealed", "static"], a: 1, why: "readonly fields are set at declaration or in a constructor." },
    ],
  },
  {
    id: "php",
    name: "PHP",
    short: "PHP",
    color: "#777bb4",
    ink: "#ffffff",
    questions: [
      { q: "What does this print?", code: 'echo "5" + "5";', options: ["55", "10", "Error", '"5""5"'], a: 1, why: "+ is numeric addition in PHP." },
      { q: "What does this print?", code: 'echo "5" . "5";', options: ["55", "10", "5.5", "Error"], a: 0, why: ". is the string concatenation operator." },
      { q: "What does this print?", code: "$a = [3 => 'x'];\n$a[] = 'y';\necho array_key_last($a);", options: ["1", "3", "4", "y"], a: 2, why: "[] appends at the highest integer key + 1." },
      { q: "In PHP 8, what does this output?", code: 'var_dump(0 == "a");', options: ["bool(true)", "bool(false)", "NULL", "TypeError"], a: 1, why: "PHP 8 compares a number and a non-numeric string as strings." },
      { q: "What does this print?", code: 'echo strlen("héllo");', options: ["5", "6", "4", "Error"], a: 1, why: "strlen counts bytes; é is 2 bytes in UTF-8." },
      { q: "What does this print?", code: '$x = null;\necho $x ?? "default";', options: ["(nothing)", "null", "default", "Warning"], a: 2, why: "?? returns the right side when the left is null." },
      { q: "What does this print?", code: "echo intdiv(7, 2);", options: ["3.5", "3", "4", "Error"], a: 1, why: "intdiv does integer division." },
      { q: "What does this print?", code: "function add(int ...$n) {\n  return array_sum($n);\n}\necho add(1, 2, 3);", options: ["1", "6", "123", "Error"], a: 1, why: "...$n collects all the arguments into an array." },
    ],
  },
  {
    id: "sql",
    name: "SQL",
    short: "SQL",
    color: "#00a6a6",
    ink: "#ffffff",
    questions: [
      { q: "Which one counts every row, including rows with NULLs?", options: ["COUNT(col)", "COUNT(*)", "SUM(1) OVER ()", "COUNT(DISTINCT col)"], a: 1, why: "COUNT(col) skips NULLs; COUNT(*) counts rows." },
      { q: "Which clause filters groups after GROUP BY?", options: ["WHERE", "HAVING", "FILTER", "ORDER BY"], a: 1, why: "WHERE filters rows; HAVING filters groups." },
      { q: "What does this return?", code: "SELECT NULL = NULL;", options: ["TRUE", "FALSE", "NULL", "Error"], a: 2, why: "Comparing with NULL is unknown. Use IS NULL." },
      { q: "Which JOIN keeps every row from the left table?", options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "CROSS JOIN"], a: 1, why: "Unmatched left rows get NULLs on the right." },
      { q: "Logically, which clause is evaluated first?", options: ["SELECT", "WHERE", "FROM", "ORDER BY"], a: 2, why: "FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY." },
      { q: "What does this return?", code: "SELECT COALESCE(NULL, NULL, 'x', 'y');", options: ["NULL", "'x'", "'y'", "'xy'"], a: 1, why: "COALESCE returns the first non-NULL argument." },
      { q: "Which keyword removes duplicate rows from a result?", options: ["UNIQUE", "DISTINCT", "GROUP", "SINGLE"], a: 1, why: "SELECT DISTINCT dedupes the result rows." },
      { q: "Which statement empties a table but keeps its structure?", options: ["DELETE TABLE", "DROP", "TRUNCATE", "REMOVE"], a: 2, why: "TRUNCATE removes all rows; DROP removes the table." },
    ],
  },
  {
    id: "swift",
    name: "Swift",
    short: "SW",
    color: "#f05138",
    ink: "#ffffff",
    questions: [
      { q: "What does this print?", code: "let a = [1, 2, 3]\nprint(a.map { $0 * 2 })", options: ["[1, 2, 3]", "[2, 4, 6]", "[2, 3, 4]", "6"], a: 1, why: "$0 is the closure's first argument." },
      { q: "What does this print?", code: 'var s: String? = nil\nprint(s ?? "none")', options: ["nil", "none", "Optional(nil)", "crash"], a: 1, why: "?? unwraps or falls back to the default." },
      { q: "Which of these is a value type?", options: ["class", "struct", "actor", "closure"], a: 1, why: "structs (and enums) are value types." },
      { q: "What does this print?", code: "let x = 7 / 2\nprint(x)", options: ["3.5", "3", "4", "3.0"], a: 1, why: "Int / Int is integer division." },
      { q: "What does this print?", code: "print((1...3).reduce(0, +))", options: ["3", "6", "123", "0"], a: 1, why: "0 + 1 + 2 + 3." },
      { q: "What does this print?", code: "var arr = [1, 2]\nvar copy = arr\ncopy.append(3)\nprint(arr.count)", options: ["2", "3", "1", "crash"], a: 0, why: "Arrays are value types (copy-on-write)." },
      { q: "Which syntax safely unwraps an optional?", options: ["if let", "try!", "as!", "lazy var"], a: 0, why: "if let binds the value only when it isn't nil." },
      { q: "What does this print?", code: 'print("Swift".count)', options: ["4", "5", "6", "Error"], a: 1, why: "count is the number of characters." },
    ],
  },
];

const RUN = 8;
const TIME = 20;
const BEST_KEY = "desk-codetest-best";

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
};
const MONO = "'Fira Code', ui-monospace, monospace";
const DISPLAY = "'Space Grotesk', 'Inter', system-ui, sans-serif";
const BODY = "'Inter', system-ui, sans-serif";

function loadBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
  } catch {
    return {};
  }
}

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Hit = { x: number; y: number; w: number; h: number; act: () => void };

interface Run {
  lang: Lang;
  qs: Q[];
  i: number;
  score: number;
  streak: number;
  bestStreak: number;
  marks: boolean[];
  /** ms left on the current question (while paused) */
  left: number;
  deadline: number;
  picked: number | null;
  answeredAt: number;
  gained: number;
}

export class CodeQuiz {
  private screen: "menu" | "question" | "result" = "menu";
  private run: Run | null = null;
  private hits: Hit[] = [];
  private hover: { x: number; y: number } | null = null;
  private paused = true;
  private newBest = false;
  private tab: "quiz" | "challenges" = "quiz";
  private challenge: ChallengeMode;

  constructor(
    private W: number,
    private H: number,
  ) {
    this.challenge = new ChallengeMode(W, H);
  }

  /** Text pasted while seated (goes to the challenge editor). */
  paste(text: string) {
    if (this.paused || !this.challenge.active) return false;
    this.challenge.insert(text);
    return true;
  }

  wheel(dy: number) {
    if (this.challenge.active) this.challenge.wheel(dy);
  }

  /** Called when the player sits down / stands up. */
  setActive(on: boolean) {
    if (on === !this.paused) return;
    this.paused = !on;
    const r = this.run;
    if (!r || this.screen !== "question" || r.picked !== null) return;
    if (on) r.deadline = performance.now() + r.left;
    else r.left = Math.max(0, r.deadline - performance.now());
  }

  /** Advance timers; returns true when a repaint is needed. */
  tick(now: number) {
    if (!this.paused && this.challenge.active) return true; // caret blink + async results
    const r = this.run;
    if (this.paused || this.screen !== "question" || !r) return false;
    if (r.picked === null && now >= r.deadline) this.answer(-1, now);
    if (r.picked !== null && now - r.answeredAt > (r.marks[r.marks.length - 1] ? 1500 : 2600)) this.next();
    return true;
  }

  pointer(nx: number | null, ny: number | null) {
    this.hover = nx === null || ny === null ? null : { x: nx * this.W, y: ny * this.H };
    if (this.challenge.active) return this.challenge.pointer(this.hover);
    return !!this.hitAt(this.hover);
  }

  click(nx: number, ny: number) {
    const p = { x: nx * this.W, y: ny * this.H };
    if (this.challenge.active) this.challenge.click(p);
    else this.hitAt(p)?.act();
  }

  key(e: KeyboardEvent): boolean {
    if (this.challenge.active) return this.challenge.key(e);
    const k = e.key.toLowerCase();
    if (this.screen === "menu") {
      if (k === "tab" || k === "arrowright" || k === "arrowleft") {
        this.tab = this.tab === "quiz" ? "challenges" : "quiz";
        return true;
      }
      if (this.tab === "challenges") return false;
      const n = Number(k);
      if (n >= 1 && n <= LANGS.length) {
        this.start(LANGS[n - 1]);
        return true;
      }
      return false;
    }
    if (this.screen === "question" && this.run) {
      const idx = "abcd".indexOf(k) >= 0 ? "abcd".indexOf(k) : ["1", "2", "3", "4"].indexOf(k);
      if (idx >= 0 && this.run.picked === null) {
        this.answer(idx, performance.now());
        return true;
      }
      if ((k === "enter" || k === " ") && this.run.picked !== null) {
        this.next();
        return true;
      }
      if (k === "backspace") {
        this.screen = "menu";
        this.run = null;
        return true;
      }
      return false;
    }
    if (this.screen === "result") {
      if (k === "enter" || k === " " || k === "r") {
        if (this.run) this.start(this.run.lang);
        return true;
      }
      if (k === "backspace" || k === "m") {
        this.screen = "menu";
        return true;
      }
    }
    return false;
  }

  private start(lang: Lang) {
    const qs = shuffle(lang.questions)
      .slice(0, RUN)
      .map((q) => {
        const order = shuffle(q.options.map((_, i) => i));
        return { ...q, options: order.map((i) => q.options[i]), a: order.indexOf(q.a) };
      });
    this.run = { lang, qs, i: 0, score: 0, streak: 0, bestStreak: 0, marks: [], left: TIME * 1000, deadline: performance.now() + TIME * 1000, picked: null, answeredAt: 0, gained: 0 };
    this.screen = "question";
  }

  private answer(idx: number, now: number) {
    const r = this.run!;
    const q = r.qs[r.i];
    r.picked = idx;
    r.answeredAt = now;
    const ok = idx === q.a;
    r.marks.push(ok);
    if (ok) {
      r.streak++;
      r.bestStreak = Math.max(r.bestStreak, r.streak);
      const secs = Math.max(0, Math.ceil((r.deadline - now) / 1000));
      r.gained = Math.round((100 + secs * 5) * (1 + 0.1 * Math.min(r.streak - 1, 5)));
      r.score += r.gained;
    } else {
      r.streak = 0;
      r.gained = 0;
    }
  }

  private next() {
    const r = this.run!;
    if (r.picked === null) return;
    if (r.i < r.qs.length - 1) {
      r.i++;
      r.picked = null;
      r.deadline = performance.now() + TIME * 1000;
      r.left = TIME * 1000;
      return;
    }
    const best = loadBest();
    this.newBest = r.score > (best[r.lang.id] ?? 0);
    if (this.newBest) {
      best[r.lang.id] = r.score;
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(best));
      } catch {
        /* storage unavailable */
      }
    }
    if (r.marks.every(Boolean)) award("coder");
    this.screen = "result";
  }

  // ───────── drawing ─────────

  private hitAt(p: { x: number; y: number } | null) {
    if (!p) return null;
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return h;
    }
    return null;
  }

  private btn(x: number, y: number, w: number, h: number, act: () => void) {
    this.hits.push({ x, y, w, h, act });
    return !!this.hover && this.hover.x >= x && this.hover.x <= x + w && this.hover.y >= y && this.hover.y <= y + h;
  }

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

  private wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
    const words = text.split(" ");
    let line = "";
    let n = 0;
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > maxW && line) {
        ctx.fillText(line, x, y + n * lh);
        n++;
        line = w;
      } else line = t;
    }
    if (line) ctx.fillText(line, x, y + n++ * lh);
    return n;
  }

  private badge(ctx: CanvasRenderingContext2D, lang: Lang, x: number, y: number, s: number) {
    this.rr(ctx, x, y, s, s, s * 0.24, lang.color);
    ctx.fillStyle = lang.ink;
    ctx.font = `700 ${Math.round(s * (lang.short.length > 2 ? 0.3 : 0.38))}px ${MONO}`;
    ctx.textAlign = "center";
    ctx.fillText(lang.short, x + s / 2, y + s * 0.63);
    ctx.textAlign = "left";
  }

  /** Paint into the area below the editor tab bar. */
  draw(ctx: CanvasRenderingContext2D, now: number, top: number, bottom: number) {
    this.hits = [];
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, top, this.W, bottom - top);
    if (this.challenge.active) {
      this.challenge.draw(ctx, now, top, bottom, () => (this.screen = "menu"));
      return;
    }
    if (this.screen === "menu" || !this.run) this.drawMenu(ctx, top);
    else if (this.screen === "question") this.drawQuestion(ctx, now, top, bottom);
    else this.drawResult(ctx, top);
  }

  private drawMenu(ctx: CanvasRenderingContext2D, top: number) {
    const best = loadBest();
    const x = 40;
    const w = this.W - 80;
    ctx.fillStyle = COL.ink;
    ctx.font = `700 42px ${DISPLAY}`;
    ctx.fillText("Coding Test", x, top + 66);
    ctx.fillStyle = COL.muted;
    ctx.font = `400 19px ${BODY}`;
    ctx.fillText(
      this.tab === "quiz" ? `Pick a language · ${RUN} questions · ${TIME}s each` : "Write real code · hidden test cases · JS or Python",
      x,
      top + 100,
    );
    // Quiz | Challenges
    const segW = w / 2;
    this.rr(ctx, x, top + 120, w, 50, 16, COL.panel, COL.line);
    (["quiz", "challenges"] as const).forEach((t, i) => {
      const sx = x + i * segW;
      const on = this.tab === t;
      const hov = this.btn(sx, top + 120, segW, 50, () => (this.tab = t));
      if (on) this.rr(ctx, sx + 4, top + 124, segW - 8, 42, 12, COL.indigo);
      else if (hov) this.rr(ctx, sx + 4, top + 124, segW - 8, 42, 12, "#1a2040");
      ctx.fillStyle = on ? "#fff" : COL.muted;
      ctx.font = `700 20px ${DISPLAY}`;
      ctx.textAlign = "center";
      ctx.fillText(t === "quiz" ? "Quiz" : "Challenges ⌨", sx + segW / 2, top + 152);
      ctx.textAlign = "left";
    });

    const listY = top + 194;
    if (this.tab === "challenges") {
      this.challenge.drawList(ctx, x, listY, w, this.hover, this.hits);
      return;
    }
    LANGS.forEach((l, i) => {
      const y = listY + i * 92;
      const hov = this.btn(x, y, w, 82, () => this.start(l));
      this.rr(ctx, x, y, w, 82, 18, hov ? "#1a2040" : COL.panel, hov ? l.color : COL.line);
      this.badge(ctx, l, x + 16, y + 14, 54);
      ctx.fillStyle = COL.ink;
      ctx.font = `700 25px ${DISPLAY}`;
      ctx.fillText(l.name, x + 90, y + 38);
      ctx.fillStyle = COL.dim;
      ctx.font = `400 16px ${BODY}`;
      ctx.fillText(`${l.questions.length} questions · key ${i + 1}`, x + 90, y + 63);
      ctx.textAlign = "right";
      const b = best[l.id];
      ctx.fillStyle = b ? COL.cyan : COL.dim;
      ctx.font = `600 20px ${MONO}`;
      ctx.fillText(b ? `best ${b}` : "—", x + w - 22, y + 49);
      ctx.textAlign = "left";
    });
    ctx.fillStyle = COL.dim;
    ctx.font = `400 16px ${BODY}`;
    ctx.fillText("Faster answers score more · streaks multiply 🔥", x, listY + LANGS.length * 92 + 22);
  }

  private drawQuestion(ctx: CanvasRenderingContext2D, now: number, top: number, bottom: number) {
    const r = this.run!;
    const q = r.qs[r.i];
    const x = 40;
    const w = this.W - 80;

    // header
    this.badge(ctx, r.lang, x, top + 22, 40);
    ctx.fillStyle = COL.ink;
    ctx.font = `700 22px ${DISPLAY}`;
    ctx.fillText(r.lang.name, x + 52, top + 49);
    ctx.textAlign = "right";
    ctx.fillStyle = COL.muted;
    ctx.font = `600 20px ${MONO}`;
    ctx.fillText(`Q ${r.i + 1}/${r.qs.length}`, x + w, top + 49);
    ctx.textAlign = "left";

    ctx.fillStyle = COL.dim;
    ctx.font = `500 15px ${MONO}`;
    ctx.fillText("SCORE", x, top + 92);
    ctx.fillText("STREAK", x + 200, top + 92);
    ctx.fillStyle = COL.ink;
    ctx.font = `700 30px ${DISPLAY}`;
    ctx.fillText(String(r.score), x, top + 124);
    ctx.fillStyle = r.streak > 1 ? COL.amber : COL.ink;
    ctx.fillText(r.streak > 1 ? `🔥 ×${r.streak}` : String(r.streak), x + 200, top + 124);
    if (r.picked !== null && r.gained) {
      ctx.fillStyle = COL.green;
      ctx.font = `700 26px ${DISPLAY}`;
      ctx.textAlign = "right";
      ctx.fillText(`+${r.gained}`, x + w, top + 124);
      ctx.textAlign = "left";
    }

    // timer
    const left = r.picked !== null ? Math.max(0, r.deadline - r.answeredAt) : this.paused ? r.left : Math.max(0, r.deadline - now);
    const frac = left / (TIME * 1000);
    this.rr(ctx, x, top + 146, w, 10, 5, "rgba(150,160,230,0.14)");
    if (frac > 0) this.rr(ctx, x, top + 146, Math.max(10, w * frac), 10, 5, frac < 0.25 ? COL.red : frac < 0.5 ? COL.amber : COL.cyan);

    // prompt
    let y = top + 202;
    ctx.fillStyle = COL.ink;
    ctx.font = `600 25px ${BODY}`;
    y += this.wrap(ctx, q.q, x, y, w, 33) * 33;

    // code block
    if (q.code) {
      const lines = q.code.split("\n");
      const longest = Math.max(...lines.map((l) => l.length));
      const size = Math.min(20, Math.floor((w - 40) / (longest * 0.61)));
      const lh = Math.round(size * 1.5);
      const bh = lines.length * lh + 30;
      this.rr(ctx, x, y, w, bh, 14, "#070912", COL.line);
      ctx.font = `400 ${size}px ${MONO}`;
      lines.forEach((l, i) => {
        ctx.fillStyle = /^\s*(\/\/|#|--)/.test(l) ? COL.dim : "#d7dcf5";
        ctx.fillText(l, x + 20, y + 15 + size + i * lh);
      });
      y += bh + 18;
    } else y += 10;

    // feedback
    if (r.picked !== null) {
      const ok = r.marks[r.marks.length - 1];
      ctx.fillStyle = ok ? COL.green : COL.red;
      ctx.font = `700 21px ${DISPLAY}`;
      ctx.fillText(ok ? "Correct!" : r.picked < 0 ? "Time's up" : "Not quite", x, y + 22);
      ctx.fillStyle = COL.muted;
      ctx.font = `400 18px ${BODY}`;
      this.wrap(ctx, q.why, x, y + 50, w, 24);
    }

    // options (bottom-anchored)
    const oh = 78;
    const og = 12;
    const oy = bottom - 24 - q.options.length * (oh + og) + og;
    q.options.forEach((o, i) => {
      const by = oy + i * (oh + og);
      const hov = r.picked === null && this.btn(x, by, w, oh, () => this.answer(i, performance.now()));
      if (r.picked !== null) this.btn(x, by, w, oh, () => this.next());
      let fill = hov ? "#1a2040" : COL.panel;
      let stroke = hov ? COL.indigo : COL.line;
      if (r.picked !== null) {
        if (i === q.a) {
          fill = "rgba(74,222,128,0.16)";
          stroke = COL.green;
        } else if (i === r.picked) {
          fill = "rgba(255,107,138,0.16)";
          stroke = COL.red;
        }
      }
      this.rr(ctx, x, by, w, oh, 16, fill, stroke);
      this.rr(ctx, x + 16, by + 19, 40, 40, 10, "rgba(150,160,230,0.14)");
      ctx.fillStyle = COL.muted;
      ctx.font = `700 20px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText("ABCD"[i], x + 36, by + 46);
      ctx.textAlign = "left";
      ctx.fillStyle = COL.ink;
      let size = 22;
      ctx.font = `500 ${size}px ${MONO}`;
      while (size > 14 && ctx.measureText(o).width > w - 96) {
        size--;
        ctx.font = `500 ${size}px ${MONO}`;
      }
      ctx.fillText(o, x + 74, by + oh / 2 + size * 0.36);
    });
  }

  private drawResult(ctx: CanvasRenderingContext2D, top: number) {
    const r = this.run!;
    const x = 40;
    const w = this.W - 80;
    const correct = r.marks.filter(Boolean).length;
    const acc = correct / r.marks.length;
    const grade = acc === 1 ? "S" : acc >= 0.85 ? "A" : acc >= 0.7 ? "B" : acc >= 0.5 ? "C" : "D";
    const gradeCol = grade === "S" ? COL.amber : grade === "A" ? COL.green : grade === "B" ? COL.cyan : grade === "C" ? COL.indigo : COL.red;

    this.badge(ctx, r.lang, x, top + 30, 44);
    ctx.fillStyle = COL.muted;
    ctx.font = `600 22px ${DISPLAY}`;
    ctx.fillText(`${r.lang.name} · results`, x + 58, top + 60);

    ctx.textAlign = "center";
    const cx = this.W / 2;
    ctx.fillStyle = gradeCol;
    ctx.font = `700 190px ${DISPLAY}`;
    ctx.fillText(grade, cx, top + 290);
    ctx.fillStyle = COL.ink;
    ctx.font = `700 64px ${DISPLAY}`;
    ctx.fillText(String(r.score), cx, top + 380);
    ctx.fillStyle = COL.dim;
    ctx.font = `500 18px ${MONO}`;
    ctx.fillText("POINTS", cx, top + 410);
    if (this.newBest) {
      this.rr(ctx, cx - 90, top + 430, 180, 40, 20, "rgba(255,184,107,0.16)", COL.amber);
      ctx.fillStyle = COL.amber;
      ctx.font = `700 19px ${DISPLAY}`;
      ctx.fillText("★ New best", cx, top + 457);
    }
    ctx.textAlign = "left";

    // stats
    const sy = top + 510;
    const cols: [string, string][] = [
      ["CORRECT", `${correct}/${r.marks.length}`],
      ["ACCURACY", `${Math.round(acc * 100)}%`],
      ["BEST STREAK", String(r.bestStreak)],
    ];
    const cw = w / 3;
    cols.forEach(([k, v], i) => {
      ctx.fillStyle = COL.dim;
      ctx.font = `500 15px ${MONO}`;
      ctx.fillText(k, x + i * cw, sy);
      ctx.fillStyle = COL.ink;
      ctx.font = `700 34px ${DISPLAY}`;
      ctx.fillText(v, x + i * cw, sy + 42);
    });
    // per-question dots
    r.marks.forEach((m, i) => {
      ctx.fillStyle = m ? COL.green : COL.red;
      ctx.beginPath();
      ctx.arc(x + 14 + i * 40, sy + 92, 12, 0, Math.PI * 2);
      ctx.fill();
    });

    // buttons
    const by = sy + 150;
    const bw = (w - 16) / 2;
    const h1 = this.btn(x, by, bw, 76, () => this.start(r.lang));
    this.rr(ctx, x, by, bw, 76, 38, h1 ? "#8e8cff" : COL.indigo);
    const h2 = this.btn(x + bw + 16, by, bw, 76, () => (this.screen = "menu"));
    this.rr(ctx, x + bw + 16, by, bw, 76, 38, h2 ? "#1a2040" : COL.panel, COL.line);
    ctx.textAlign = "center";
    ctx.font = `700 24px ${DISPLAY}`;
    ctx.fillStyle = "#fff";
    ctx.fillText("Retry  ↵", x + bw / 2, by + 47);
    ctx.fillStyle = COL.ink;
    ctx.fillText("Languages", x + bw + 16 + bw / 2, by + 47);
    ctx.textAlign = "left";
    ctx.fillStyle = COL.dim;
    ctx.font = `400 17px ${BODY}`;
    ctx.fillText(grade === "S" ? "Flawless. Ship it. 🚀" : "Every question has a quick explainer — try again!", x, by + 130);
  }
}
