import * as THREE from "three";
import type { DeskContent } from "./content";
import { CodeQuiz } from "./codeQuiz";
import { SUPERSAMPLE } from "./apps/ui";

/**
 * The vertical side monitor: an editor that "types" a TypeScript file built
 * from the portfolio content, then runs a fake build in a terminal pane and
 * loops. onKeystroke fires per typed character so the 3D keyboard can follow.
 */

type Seg = { t: string; c: string };

const COL = {
  bg: "#0a0d1a",
  gutter: "#3a4166",
  text: "#d7dcf5",
  kw: "#c98bff",
  str: "#57ecdd",
  num: "#ffb86b",
  com: "#5d6690",
  fn: "#7da8ff",
  type: "#ffd479",
  punc: "#8e97c2",
};

const KEYWORDS = new Set(["import", "from", "export", "const", "function", "return", "true", "false", "new", "type"]);

function tokenize(line: string): Seg[] {
  if (line.trimStart().startsWith("//")) return [{ t: line, c: COL.com }];
  const out: Seg[] = [];
  const re = /("[^"]*")|(\b\d+\b|Infinity)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m[1]) out.push({ t: m[1], c: COL.str });
    else if (m[2]) out.push({ t: m[2], c: COL.num });
    else if (m[3]) {
      const w = m[3];
      const next = line[re.lastIndex];
      if (KEYWORDS.has(w)) out.push({ t: w, c: COL.kw });
      else if (/^[A-Z]/.test(w)) out.push({ t: w, c: COL.type });
      else if (next === "(") out.push({ t: w, c: COL.fn });
      else out.push({ t: w, c: COL.text });
    } else if (m[4]) out.push({ t: m[4], c: COL.text });
    else out.push({ t: m[5], c: COL.punc });
  }
  return out;
}

function buildSource(c: DeskContent): string[] {
  const h = c.hero;
  const tech = (c.skills.technologies ?? []).map((t) => t.name).slice(0, 6);
  const stack = tech.length ? tech : ["React", "TypeScript", "Node.js", "Three.js"];
  const exp = h.stats?.find((s) => /year/i.test(s.label))?.value ?? "7+";
  const shipped = parseInt(h.stats?.find((s) => /project/i.test(s.label))?.value ?? "30", 10) || 30;
  const stackLines: string[] = [];
  for (let i = 0; i < stack.length; i += 3) {
    stackLines.push("    " + stack.slice(i, i + 3).map((s) => `"${s}"`).join(", ") + ",");
  }
  return [
    "// mark.config.ts",
    'import { Developer } from "@/universe";',
    "",
    "export const mark: Developer = {",
    `  name: "${h.name}",`,
    `  role: "${h.title}",`,
    `  experience: "${exp} years",`,
    "  stack: [",
    ...stackLines,
    "  ],",
    `  shipped: ${shipped},`,
    "  coffee: Infinity,",
    "  available: true,",
    "};",
    "",
    "export function build(idea: Idea) {",
    "  return mark",
    "    .design(idea)",
    "    .then(ship)",
    "    .then(celebrate);",
    "}",
  ];
}

const TERMINAL = [
  { t: "$ npm run build", c: COL.text },
  { t: "vite v5 building for production…", c: COL.punc },
  { t: "✓ 1,284 modules transformed", c: COL.str },
  { t: "✓ built in 2.41s", c: COL.str },
  { t: "$ deploy --prod", c: COL.text },
  { t: "▲ live → mark.dev", c: COL.kw },
];

export class CodeScreen {
  readonly W = 640;
  readonly H = 1120;
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;
  private lines: Seg[][] = [];
  private total = 0;
  private typed = 0;
  private phase: "typing" | "terminal" | "pause" = "typing";
  private phaseStart = 0;
  private lastStep = 0;
  private lastBlink = false;
  onKeystroke: (() => void) | null = null;
  /** "code" = the idle typing animation; "quiz" = the Coding Test (when seated). */
  view: "code" | "quiz" = "code";
  private quiz: CodeQuiz;
  private lastQuizDraw = 0;

  constructor(content: DeskContent) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round(this.W * SUPERSAMPLE);
    this.canvas.height = Math.round(this.H * SUPERSAMPLE);
    this.ctx = this.canvas.getContext("2d")!;
    this.ctx.scale(SUPERSAMPLE, SUPERSAMPLE);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.quiz = new CodeQuiz(this.W, this.H);
    this.setContent(content);
  }

  setContent(content: DeskContent) {
    this.lines = buildSource(content).map(tokenize);
    this.total = this.lines.reduce((n, l) => n + l.reduce((m, s) => m + s.t.length, 0) + 1, 0);
    this.typed = 0;
    this.phase = "typing";
    this.draw(0);
  }

  setView(v: "code" | "quiz") {
    if (this.view === v) return;
    this.view = v;
    this.quiz.setActive(v === "quiz");
    this.draw(performance.now());
  }

  pointer(nx: number | null, ny: number | null) {
    if (this.view !== "quiz") return false;
    const over = this.quiz.pointer(nx, ny);
    this.draw(performance.now());
    return over;
  }

  click(nx: number, ny: number) {
    if (this.view !== "quiz") return;
    // tab bar: switch back to the code view
    if (ny * this.H < 64 && nx * this.W > 110 && nx * this.W < 330) {
      this.setView("code");
      return;
    }
    this.quiz.click(nx, ny);
    this.draw(performance.now());
  }

  paste(text: string) {
    if (this.view !== "quiz") return false;
    const used = this.quiz.paste(text);
    if (used) this.draw(performance.now());
    return used;
  }

  wheel(dy: number) {
    if (this.view !== "quiz") return;
    this.quiz.wheel(dy);
    this.draw(performance.now());
  }

  key(e: KeyboardEvent) {
    if (this.view !== "quiz") return false;
    const used = this.quiz.key(e);
    if (used) this.draw(performance.now());
    return used;
  }

  tick(now: number, reducedMotion: boolean) {
    if (this.view === "quiz") {
      if (this.quiz.tick(now) && now - this.lastQuizDraw > 90) this.draw(now);
      return;
    }
    if (reducedMotion) {
      if (this.typed < this.total) {
        this.typed = this.total;
        this.phase = "pause";
        this.draw(now);
      }
      return;
    }
    let dirty = false;
    if (this.phase === "typing" && now - this.lastStep > 42) {
      this.lastStep = now;
      // type faster through whitespace so indentation doesn't drag
      let n = 1;
      while (n < 4 && this.charAt(this.typed + n - 1) === " ") n++;
      this.typed = Math.min(this.total, this.typed + n);
      if (this.charAt(this.typed - 1) !== " ") this.onKeystroke?.();
      dirty = true;
      if (this.typed >= this.total) {
        this.phase = "terminal";
        this.phaseStart = now;
      }
    } else if (this.phase === "terminal" && now - this.phaseStart > TERMINAL.length * 520 + 2600) {
      this.phase = "pause";
      this.phaseStart = now;
    } else if (this.phase === "pause" && now - this.phaseStart > 900) {
      this.typed = 0;
      this.phase = "typing";
    }
    const blink = Math.floor(now / 530) % 2 === 0;
    if (blink !== this.lastBlink || this.phase === "terminal") {
      this.lastBlink = blink;
      dirty = true;
    }
    if (dirty) this.draw(now);
  }

  private charAt(index: number): string {
    let i = index;
    for (const l of this.lines) {
      const len = l.reduce((m, s) => m + s.t.length, 0);
      if (i < len) {
        for (const s of l) {
          if (i < s.t.length) return s.t[i];
          i -= s.t.length;
        }
      }
      if (i === len) return "\n";
      i -= len + 1;
    }
    return "";
  }

  private draw(now: number) {
    const { ctx, W, H } = this;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, W, H);

    // title bar
    ctx.fillStyle = "#0f1326";
    ctx.fillRect(0, 0, W, 64);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(32 + i * 26, 32, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    // editor tabs: mark.config.ts | code-test
    const quiz = this.view === "quiz";
    ctx.fillStyle = quiz ? "#0f1326" : "#1a1f3a";
    ctx.fillRect(110, 14, 220, 50);
    ctx.fillStyle = quiz ? "#1a1f3a" : "#0f1326";
    ctx.fillRect(334, 14, 200, 50);
    ctx.font = "500 20px 'Fira Code', ui-monospace, monospace";
    ctx.fillStyle = quiz ? COL.punc : COL.text;
    ctx.fillText("mark.config.ts", 128, 46);
    ctx.fillStyle = quiz ? COL.text : COL.punc;
    ctx.fillText("▶ code-test", 352, 46);

    if (quiz) {
      this.lastQuizDraw = now;
      this.quiz.draw(ctx, now, 64, H - 34);
      ctx.fillStyle = "#6f6cf7";
      ctx.fillRect(0, H - 34, W, 34);
      ctx.fillStyle = "#fff";
      ctx.font = "500 17px 'Fira Code', ui-monospace, monospace";
      ctx.fillText("⎇ main   Coding Test   Tab: Quiz ⇄ Challenges", 20, H - 11);
      this.texture.needsUpdate = true;
      return;
    }

    // code
    const top = 104;
    const lh = 32;
    ctx.font = "400 21px 'Fira Code', ui-monospace, monospace";
    let remaining = this.typed;
    let cursorX = 70;
    let cursorY = top;
    for (let li = 0; li < this.lines.length; li++) {
      const y = top + li * lh;
      ctx.fillStyle = COL.gutter;
      ctx.textAlign = "right";
      ctx.fillText(String(li + 1), 46, y);
      ctx.textAlign = "left";
      if (remaining <= 0) continue;
      let x = 70;
      for (const s of this.lines[li]) {
        if (remaining <= 0) break;
        const part = s.t.slice(0, remaining);
        remaining -= part.length;
        ctx.fillStyle = s.c;
        ctx.fillText(part, x, y);
        x += ctx.measureText(part).width;
      }
      cursorX = x;
      cursorY = y;
      remaining -= 1; // newline
    }
    if (this.phase === "typing" && this.lastBlink) {
      ctx.fillStyle = "#57ecdd";
      ctx.fillRect(cursorX + 1, cursorY - 20, 11, 26);
    }

    // terminal pane
    const ty = H - 300;
    ctx.fillStyle = "#070912";
    ctx.fillRect(0, ty, W, 300);
    ctx.fillStyle = "rgba(150,160,230,0.2)";
    ctx.fillRect(0, ty, W, 2);
    ctx.fillStyle = COL.punc;
    ctx.font = "500 18px 'Fira Code', ui-monospace, monospace";
    ctx.fillText("TERMINAL", 28, ty + 36);
    if (this.phase !== "typing") {
      const shown = this.phase === "pause" ? TERMINAL.length : Math.min(TERMINAL.length, Math.floor((now - this.phaseStart) / 520) + 1);
      ctx.font = "400 20px 'Fira Code', ui-monospace, monospace";
      TERMINAL.slice(0, shown).forEach((l, i) => {
        ctx.fillStyle = l.c;
        ctx.fillText(l.t, 28, ty + 78 + i * 34);
      });
    } else {
      ctx.fillStyle = COL.text;
      ctx.font = "400 20px 'Fira Code', ui-monospace, monospace";
      ctx.fillText("$ ", 28, ty + 78);
    }
    ctx.fillStyle = COL.str;
    ctx.font = "500 18px 'Fira Code', ui-monospace, monospace";
    ctx.fillText("▶ click this screen for the Coding Test", 28, ty + 250);

    // status bar
    ctx.fillStyle = "#6f6cf7";
    ctx.fillRect(0, H - 34, W, 34);
    ctx.fillStyle = "#fff";
    ctx.font = "500 17px 'Fira Code', ui-monospace, monospace";
    ctx.fillText("⎇ main   TypeScript   UTF-8", 20, H - 11);
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
  }
}
