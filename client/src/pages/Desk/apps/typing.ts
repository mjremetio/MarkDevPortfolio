import type { DeskContent } from "../content";
import { AREA, C, F, type ScreenApp, type UI } from "./ui";
import { award } from "../achievements";

/**
 * Typing Test: 15/30/60-second runs on dev vocabulary, live WPM + accuracy,
 * a per-second WPM chart, local history, and export as a PNG score card,
 * CSV history, or a copy-to-clipboard summary.
 */

interface Result {
  date: string;
  duration: number;
  wpm: number;
  raw: number;
  acc: number;
  correct: number;
  incorrect: number;
  samples: number[];
}

const HISTORY_KEY = "desk-typing-history";
const DURATIONS = [15, 30, 60];
const BASE_WORDS =
  "react typescript deploy commit branch merge render state props hook async await promise node server client query cache build ship design pixel layout grid flex shader vector component module bundle debug refactor api route token schema database index cloud docker script function return const export import".split(
    " ",
  );

function loadHistory(): Result[] {
  try {
    const v = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function saveHistory(list: Result[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(-50)));
  } catch {
    /* storage unavailable — history just won't persist */
  }
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const pad2 = (n: number) => String(n).padStart(2, "0");
/** Local-time filename stamp, e.g. 2026-11-18-2128. */
const stamp = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;

export class TypingApp implements ScreenApp {
  private pool: string[] = BASE_WORDS;
  private words: string[] = [];
  private idx = 0;
  private typed = "";
  private marks: boolean[] = [];
  private start = 0;
  private duration = 30;
  private correctChars = 0;
  private typedChars = 0;
  private keystrokes = 0;
  private errors = 0;
  private samples: number[] = [];
  private result: Result | null = null;
  private history: Result[] = loadHistory();
  private toast = "";
  private toastUntil = 0;
  private hostName: string;

  constructor(content: () => DeskContent, hostName = "mark.dev") {
    this.hostName = hostName;
    this.setPool(content());
    this.reset();
  }

  setPool(c: DeskContent) {
    const extra = [...(c.skills.technologies ?? []).map((t) => t.name), ...(c.projects.projects ?? []).flatMap((p) => p.technologies ?? [])]
      .flatMap((w) => w.toLowerCase().split(/[^a-z0-9.+#]+/))
      .filter((w) => w.length >= 2 && w.length <= 11);
    this.pool = Array.from(new Set([...BASE_WORDS, ...extra]));
  }

  fps() {
    return this.start && !this.result ? 20 : 3;
  }

  private reset() {
    this.words = Array.from({ length: 220 }, () => this.pool[(Math.random() * this.pool.length) | 0]);
    this.idx = 0;
    this.typed = "";
    this.marks = [];
    this.start = 0;
    this.correctChars = 0;
    this.typedChars = 0;
    this.keystrokes = 0;
    this.errors = 0;
    this.samples = [];
    this.result = null;
  }

  private setDuration(d: number) {
    this.duration = d;
    this.reset();
  }

  private elapsed() {
    return this.start ? Math.min(this.duration, (performance.now() - this.start) / 1000) : 0;
  }

  private wpm(chars = this.correctChars) {
    const mins = Math.max(this.elapsed(), 1) / 60;
    return Math.round(chars / 5 / mins);
  }

  private accuracy() {
    return this.keystrokes ? Math.round(((this.keystrokes - this.errors) / this.keystrokes) * 100) : 100;
  }

  private flash(msg: string) {
    this.toast = msg;
    this.toastUntil = performance.now() + 2600;
  }

  // ───────── input ─────────

  key(e: KeyboardEvent): boolean {
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    if (e.key === "Tab") {
      this.reset();
      return true;
    }
    if (this.result) {
      if (e.key === "Enter" || e.key === " ") {
        this.reset();
        return true;
      }
      return false;
    }
    if (e.key === "Backspace") {
      this.typed = this.typed.slice(0, -1);
      return true;
    }
    if (e.key === " " || e.key === "Enter") {
      if (!this.typed) return true;
      const target = this.words[this.idx];
      const ok = this.typed === target;
      this.marks.push(ok);
      this.typedChars += this.typed.length + 1;
      if (ok) this.correctChars += target.length + 1;
      this.idx++;
      this.typed = "";
      return true;
    }
    if (e.key.length !== 1) return false;
    if (!this.start) this.start = performance.now();
    this.keystrokes++;
    if (this.words[this.idx][this.typed.length] !== e.key) this.errors++;
    if (this.typed.length < 24) this.typed += e.key;
    return true;
  }

  private tick() {
    if (!this.start || this.result) return;
    const el = this.elapsed();
    while (this.samples.length < Math.floor(el)) this.samples.push(this.wpm());
    if (el >= this.duration) this.finish();
  }

  private finish() {
    // count a correctly-typed partial last word
    const tail = this.words[this.idx].startsWith(this.typed) ? this.typed.length : 0;
    const r: Result = {
      date: new Date().toISOString(),
      duration: this.duration,
      wpm: this.wpm(this.correctChars + tail),
      raw: this.wpm(this.typedChars + this.typed.length),
      acc: this.accuracy(),
      correct: this.marks.filter(Boolean).length,
      incorrect: this.marks.filter((m) => !m).length,
      samples: this.samples.slice(0, this.duration),
    };
    this.result = r;
    if (r.wpm >= 60) award("typist");
    this.history.push(r);
    saveHistory(this.history);
  }

  best(duration?: number) {
    return this.history.filter((h) => !duration || h.duration === duration).reduce((m, h) => Math.max(m, h.wpm), 0);
  }

  // ───────── export ─────────

  private exportPng(r: Result) {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 630;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 1200, 630);
    g.addColorStop(0, "#0b0e20");
    g.addColorStop(1, "#151a3a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1200, 630);
    const glow = ctx.createRadialGradient(950, 120, 0, 950, 120, 520);
    glow.addColorStop(0, "rgba(87,236,221,0.25)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.fillStyle = C.cyan;
    ctx.font = `500 28px ${F.mono}`;
    ctx.fillText(`// ${this.hostName} · typing test`, 70, 96);
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 190px ${F.display}`;
    ctx.fillText(String(r.wpm), 64, 300);
    const w = ctx.measureText(String(r.wpm)).width;
    ctx.fillStyle = C.muted;
    ctx.font = `600 54px ${F.display}`;
    ctx.fillText("WPM", 90 + w, 300);

    const stat = (label: string, value: string, x: number) => {
      ctx.fillStyle = C.dim;
      ctx.font = `500 22px ${F.mono}`;
      ctx.fillText(label, x, 380);
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 52px ${F.display}`;
      ctx.fillText(value, x, 440);
    };
    stat("ACCURACY", `${r.acc}%`, 70);
    stat("RAW", `${r.raw}`, 330);
    stat("WORDS", `${r.correct}/${r.correct + r.incorrect}`, 520);
    stat("TIME", `${r.duration}s`, 760);

    // chart
    if (r.samples.length > 1) {
      const max = Math.max(...r.samples, 10);
      ctx.beginPath();
      r.samples.forEach((v, i) => {
        const x = 70 + (i / (r.samples.length - 1)) * 1060;
        const y = 560 - (v / max) * 70;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.fillStyle = C.dim;
    ctx.font = `400 22px ${F.body}`;
    ctx.textAlign = "right";
    ctx.fillText(new Date(r.date).toLocaleString(), 1130, 96);
    ctx.fillText(`Take the test → ${window.location.host}/desk`, 1130, 610);
    ctx.textAlign = "left";
    c.toBlob((blob) => {
      if (!blob) return this.flash("Couldn't render the score card");
      download(blob, `typing-score-${stamp(new Date(r.date))}.png`);
      this.flash("Score card saved as PNG");
    }, "image/png");
  }

  private exportCsv() {
    if (!this.history.length) return this.flash("No results yet");
    const rows = [
      "date,duration_s,wpm,raw_wpm,accuracy_pct,correct_words,incorrect_words",
      ...this.history.map((h) => [h.date, h.duration, h.wpm, h.raw, h.acc, h.correct, h.incorrect].join(",")),
    ];
    download(new Blob([rows.join("\n") + "\n"], { type: "text/csv" }), `typing-history-${stamp(new Date())}.csv`);
    this.flash(`Exported ${this.history.length} result${this.history.length === 1 ? "" : "s"} to CSV`);
  }

  private copy(r: Result) {
    const text = `I typed ${r.wpm} WPM (${r.acc}% accuracy, ${r.duration}s) on the ${this.hostName} typing test → ${window.location.origin}/desk`;
    if (!navigator.clipboard) return this.flash("Clipboard not available here");
    navigator.clipboard.writeText(text).then(
      () => this.flash("Result copied to clipboard"),
      () => this.flash("Copy was blocked by the browser"),
    );
  }

  // ───────── drawing ─────────

  draw(ui: UI, now: number) {
    this.tick();
    const { ctx } = ui;
    const { x, y, w } = AREA;
    ctx.fillStyle = C.cyan;
    ctx.font = `500 26px ${F.mono}`;
    ctx.fillText("// how fast are your hands?", x, y + 46);
    ctx.fillStyle = C.ink;
    ctx.font = `700 64px ${F.display}`;
    ctx.fillText("Typing Test", x, y + 120);

    // duration chips + restart
    let cx = x + w - 470;
    for (const d of DURATIONS) {
      const bx = cx;
      const active = d === this.duration;
      ui.button(bx, y + 70, 100, 60, (hov) => {
        ui.roundRect(bx, y + 70, 100, 60, 30, active ? "rgba(87,236,221,0.2)" : hov ? "rgba(150,160,230,0.14)" : "rgba(150,160,230,0.06)", active ? C.cyan : C.line);
        ctx.fillStyle = active ? C.ink : C.muted;
        ctx.font = `600 26px ${F.mono}`;
        ctx.textAlign = "center";
        ctx.fillText(`${d}s`, bx + 50, y + 110);
        ctx.textAlign = "left";
      }, () => this.setDuration(d));
      cx += 112;
    }
    ui.button(cx + 8, y + 70, 120, 60, (hov) => {
      ui.roundRect(cx + 8, y + 70, 120, 60, 30, hov ? "rgba(125,123,255,0.3)" : "rgba(150,160,230,0.06)", C.lineStrong);
      ctx.fillStyle = C.ink;
      ctx.font = `600 24px ${F.display}`;
      ctx.textAlign = "center";
      ctx.fillText("↻ Reset", cx + 68, y + 109);
      ctx.textAlign = "left";
    }, () => this.reset());

    if (this.result) this.drawResults(ui, this.result);
    else this.drawRun(ui, now);

    if (this.toast && now < this.toastUntil) {
      ctx.font = `500 24px ${F.body}`;
      const tw = ctx.measureText(this.toast).width + 56;
      ui.roundRect(x + w / 2 - tw / 2, y + 74, tw, 52, 26, "rgba(74,222,128,0.18)", "rgba(74,222,128,0.5)");
      ctx.fillStyle = "#bbf7d0";
      ctx.textAlign = "center";
      ctx.fillText(this.toast, x + w / 2, y + 108);
      ctx.textAlign = "left";
    }
  }

  private drawRun(ui: UI, now: number) {
    const { ctx } = ui;
    const { x, y, w, h } = AREA;
    const left = this.duration - this.elapsed();
    // live stats
    const stats: [string, string, string][] = [
      ["TIME", `${Math.ceil(left)}s`, C.cyan],
      ["WPM", this.start ? String(this.wpm()) : "—", C.ink],
      ["ACCURACY", this.start ? `${this.accuracy()}%` : "—", C.green],
      ["BEST", String(this.best(this.duration) || "—"), C.magenta],
    ];
    stats.forEach(([label, value, col], i) => {
      const sx = x + i * 240;
      ctx.fillStyle = C.dim;
      ctx.font = `500 20px ${F.mono}`;
      ctx.fillText(label, sx, y + 196);
      ctx.fillStyle = col;
      ctx.font = `700 48px ${F.display}`;
      ctx.fillText(value, sx, y + 248);
    });
    const p = this.start ? this.elapsed() / this.duration : 0;
    ui.roundRect(x, y + 274, w, 8, 4, "rgba(150,160,230,0.12)");
    if (p > 0) ui.roundRect(x, y + 274, w * (1 - p), 8, 4, C.cyan);

    // words
    ctx.font = `500 46px ${F.mono}`;
    const space = ctx.measureText(" ").width;
    const x0 = x + 10;
    const maxX = x + w - 10;
    const lines: { i: number; x: number }[][] = [[]];
    let lx = x0;
    for (let i = 0; i < this.words.length; i++) {
      const ww = ctx.measureText(this.words[i]).width;
      if (lx + ww > maxX) {
        if (lines.length > 40) break;
        lines.push([]);
        lx = x0;
      }
      lines[lines.length - 1].push({ i, x: lx });
      lx += ww + space;
    }
    const cur = Math.max(0, lines.findIndex((l) => l.some((q) => q.i === this.idx)));
    const first = Math.max(0, cur - 1);
    lines.slice(first, first + 4).forEach((line, li) => {
      const ly = y + 370 + li * 82;
      for (const { i, x: wx } of line) {
        const word = this.words[i];
        if (i < this.idx) {
          ctx.fillStyle = this.marks[i] ? "rgba(74,222,128,0.7)" : "rgba(255,107,138,0.85)";
          ctx.fillText(word, wx, ly);
        } else if (i === this.idx) {
          let cxx = wx;
          const shown = Math.max(word.length, this.typed.length);
          for (let k = 0; k < shown; k++) {
            const ch = word[k] ?? this.typed[k];
            const t = this.typed[k];
            ctx.fillStyle = t === undefined ? C.ink : t === word[k] ? C.cyan : C.red;
            ctx.fillText(ch, cxx, ly);
            cxx += ctx.measureText(ch).width;
          }
          const caretX = wx + ctx.measureText((word + this.typed.slice(word.length)).slice(0, this.typed.length)).width;
          if (this.typed || Math.floor(now / 500) % 2 === 0) {
            ctx.fillStyle = C.cyan;
            ctx.fillRect(caretX, ly - 40, 3, 52);
          }
        } else {
          ctx.fillStyle = C.dim;
          ctx.fillText(word, wx, ly);
        }
      }
    });
    ctx.fillStyle = C.dim;
    ctx.font = `400 22px ${F.body}`;
    ctx.fillText(
      this.start ? "Space to submit a word · Tab to restart" : "Start typing to begin — needs a physical keyboard. Tab restarts anytime.",
      x,
      y + h - 12,
    );
  }

  private drawResults(ui: UI, r: Result) {
    const { ctx } = ui;
    const { x, y, w } = AREA;
    const pb = r.wpm >= this.best(r.duration) && this.history.filter((hh) => hh.duration === r.duration).length > 1;

    // headline
    ctx.fillStyle = C.ink;
    ctx.font = `700 150px ${F.display}`;
    ctx.fillText(String(r.wpm), x, y + 360);
    const nw = ctx.measureText(String(r.wpm)).width;
    ctx.fillStyle = C.muted;
    ctx.font = `600 44px ${F.display}`;
    ctx.fillText("WPM", x + nw + 20, y + 360);
    if (pb) {
      ui.roundRect(x + nw + 20, y + 250, 210, 46, 23, "rgba(201,139,255,0.22)", C.magenta);
      ctx.fillStyle = "#f0dcff";
      ctx.font = `600 22px ${F.display}`;
      ctx.fillText("★ Personal best", x + nw + 40, y + 281);
    }
    const stats: [string, string][] = [
      ["ACCURACY", `${r.acc}%`],
      ["RAW", String(r.raw)],
      ["WORDS", `${r.correct}/${r.correct + r.incorrect}`],
      ["TIME", `${r.duration}s`],
    ];
    stats.forEach(([label, value], i) => {
      const sx = x + i * 170;
      ctx.fillStyle = C.dim;
      ctx.font = `500 19px ${F.mono}`;
      ctx.fillText(label, sx, y + 420);
      ctx.fillStyle = C.ink;
      ctx.font = `700 40px ${F.display}`;
      ctx.fillText(value, sx, y + 466);
    });

    // chart
    const chX = x + 720;
    const chY = y + 220;
    const chW = 620;
    const chH = 250;
    ui.roundRect(chX, chY, chW, chH, 22, C.panel, C.line);
    ctx.fillStyle = C.dim;
    ctx.font = `500 19px ${F.mono}`;
    ctx.fillText("WPM OVER TIME", chX + 24, chY + 36);
    if (r.samples.length > 1) {
      const max = Math.max(...r.samples, 10);
      const px = (i: number) => chX + 24 + (i / (r.samples.length - 1)) * (chW - 48);
      const py = (v: number) => chY + chH - 24 - (v / max) * (chH - 80);
      ctx.beginPath();
      r.samples.forEach((v, i) => (i === 0 ? ctx.moveTo(px(i), py(v)) : ctx.lineTo(px(i), py(v))));
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineTo(px(r.samples.length - 1), chY + chH - 24);
      ctx.lineTo(px(0), chY + chH - 24);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, chY, 0, chY + chH);
      g.addColorStop(0, "rgba(87,236,221,0.25)");
      g.addColorStop(1, "rgba(87,236,221,0)");
      ctx.fillStyle = g;
      ctx.fill();
    }

    // history
    const hx = chX + chW + 28;
    const hw = x + w - hx;
    ui.roundRect(hx, chY, hw, chH, 22, C.panel, C.line);
    ctx.fillStyle = C.dim;
    ctx.font = `500 19px ${F.mono}`;
    ctx.fillText(`HISTORY · best ${this.best() || 0}`, hx + 24, chY + 36);
    this.history
      .slice(-6)
      .reverse()
      .forEach((hh, i) => {
        const ry = chY + 74 + i * 30;
        ctx.fillStyle = i === 0 ? C.ink : C.muted;
        ctx.font = `500 20px ${F.mono}`;
        ctx.fillText(`${String(hh.wpm).padStart(3)} wpm`, hx + 24, ry);
        ctx.fillStyle = C.dim;
        ctx.fillText(`${hh.acc}% · ${hh.duration}s`, hx + 170, ry);
      });

    // actions
    const actions: { label: string; act: () => void; primary?: boolean }[] = [
      { label: "↻ Try again", act: () => this.reset(), primary: true },
      { label: "⬇ Score card (PNG)", act: () => this.exportPng(r) },
      { label: "⬇ History (CSV)", act: () => this.exportCsv() },
      { label: "⧉ Copy result", act: () => this.copy(r) },
    ];
    let ax = x;
    const ay = y + 520;
    ctx.font = `600 26px ${F.display}`;
    for (const a of actions) {
      const bw = ctx.measureText(a.label).width + 64;
      const bx = ax;
      ui.button(bx, ay, bw, 72, (hov) => {
        if (a.primary) {
          const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
          g.addColorStop(0, C.indigo);
          g.addColorStop(1, "#9b88ff");
          ui.roundRect(bx, ay, bw, 72, 36, g, hov ? "#ffffff" : undefined);
        } else ui.roundRect(bx, ay, bw, 72, 36, hov ? "rgba(87,236,221,0.16)" : "rgba(150,160,230,0.06)", hov ? C.cyan : C.lineStrong);
        ctx.fillStyle = "#ffffff";
        ctx.font = `600 26px ${F.display}`;
        ctx.fillText(a.label, bx + 32, ay + 46);
      }, a.act);
      ax += bw + 18;
    }
    ctx.fillStyle = C.dim;
    ctx.font = `400 21px ${F.body}`;
    ctx.fillText("Enter to try again · results are stored only in this browser", x, ay + 128);
  }
}
