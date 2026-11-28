import { AREA, C, F, type ScreenApp, type UI } from "./ui";

/**
 * Paint — a small raster editor on the monitor's desktop. Brush, eraser,
 * line, rectangle, ellipse and fill bucket; four sizes; a 16-colour palette;
 * undo (⌘/Ctrl+Z), clear and PNG export. The drawing is kept on this device.
 *
 * Input: the desktop forwards pointer down / move / up inside the window,
 * already mapped to this app's native layout coords, so every pointer event
 * lands in the stroke (no frame-rate sampling gaps).
 */

type Tool = "brush" | "eraser" | "line" | "rect" | "ellipse" | "fill";
const TOOLS: { id: Tool; label: string; key: string }[] = [
  { id: "brush", label: "Brush", key: "b" },
  { id: "eraser", label: "Eraser", key: "e" },
  { id: "line", label: "Line", key: "l" },
  { id: "rect", label: "Rect", key: "r" },
  { id: "ellipse", label: "Ellipse", key: "o" },
  { id: "fill", label: "Fill", key: "f" },
];
const SIZES = [3, 8, 16, 32];
const PALETTE = [
  "#111318", "#5b6170", "#a7adba", "#ffffff", "#e5484d", "#ff8b3e", "#ffc53d", "#46a758",
  "#12a594", "#3e9cff", "#6e56cf", "#d6409f", "#8d5a3b", "#f5d0a9", "#7d7bff", "#57ecdd",
];
const PAPER = "#ffffff";
const KEY = "desk-paint";

// canvas rect in native layout coords
const CV = { x: AREA.x, y: AREA.y + 96, w: AREA.w, h: AREA.h - 96 };

export class PaintApp implements ScreenApp {
  private tool: Tool = "brush";
  private size = 1;
  private color = PALETTE[10];
  private canvas = document.createElement("canvas");
  private c: CanvasRenderingContext2D;
  private pressed = false;
  private last: { x: number; y: number } | null = null;
  private start: { x: number; y: number } | null = null;
  private cur: { x: number; y: number } | null = null;
  private undo: ImageData[] = [];
  private dirty = false;

  constructor() {
    this.canvas.width = CV.w;
    this.canvas.height = CV.h;
    this.c = this.canvas.getContext("2d", { willReadFrequently: true })!;
    this.c.fillStyle = PAPER;
    this.c.fillRect(0, 0, CV.w, CV.h);
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const img = new Image();
        img.onload = () => this.c.drawImage(img, 0, 0);
        img.src = saved;
      }
    } catch {
      /* storage unavailable */
    }
  }

  fps() {
    return this.pressed ? 60 : 24;
  }

  onHide() {
    this.release();
  }

  /** Pointer went down inside the window's client area (native coords). */
  press(p: { x: number; y: number }) {
    if (!this.inCanvas(p)) return;
    this.pressed = true;
    const q = this.toCanvas(p);
    this.start = this.last = this.cur = q;
    this.pushUndo();
    if (this.tool === "fill") {
      this.flood(q.x, q.y);
      this.dirty = true;
    } else if (this.tool === "brush" || this.tool === "eraser") this.segment(q, q);
  }

  /** Pointer moved while pressed (native coords). */
  move(p: { x: number; y: number }) {
    if (!this.pressed) return;
    const q = this.toCanvas(p);
    q.x = Math.max(0, Math.min(CV.w, q.x));
    q.y = Math.max(0, Math.min(CV.h, q.y));
    this.cur = q;
    if (this.tool === "brush" || this.tool === "eraser") {
      this.segment(this.last ?? q, q);
      this.last = q;
    }
  }

  get drawing() {
    return this.pressed;
  }

  private segment(a: { x: number; y: number }, b: { x: number; y: number }) {
    this.stroke(this.c, this.tool === "eraser" ? PAPER : this.color);
    this.c.beginPath();
    this.c.moveTo(a.x, a.y);
    this.c.lineTo(b.x + (a.x === b.x && a.y === b.y ? 0.01 : 0), b.y);
    this.c.stroke();
    this.dirty = true;
  }

  /** Pointer released (anywhere). Commits shapes and saves. */
  release() {
    if (!this.pressed) return;
    this.pressed = false;
    if (this.start && this.cur && (this.tool === "line" || this.tool === "rect" || this.tool === "ellipse")) {
      this.shape(this.c, this.start, this.cur);
      this.dirty = true;
    }
    this.last = this.start = null;
    if (this.dirty) this.save();
  }

  key(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      this.popUndo();
      return true;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    const k = e.key.toLowerCase();
    const t = TOOLS.find((x) => x.key === k);
    if (t) {
      this.tool = t.id;
      return true;
    }
    if (k === "[") {
      this.size = Math.max(0, this.size - 1);
      return true;
    }
    if (k === "]") {
      this.size = Math.min(SIZES.length - 1, this.size + 1);
      return true;
    }
    return false;
  }

  // ── editing ──
  private toCanvas(p: { x: number; y: number }) {
    return { x: p.x - CV.x, y: p.y - CV.y };
  }

  private inCanvas(p: { x: number; y: number } | null) {
    return !!p && p.x >= CV.x && p.x <= CV.x + CV.w && p.y >= CV.y && p.y <= CV.y + CV.h;
  }

  private pushUndo() {
    this.undo.push(this.c.getImageData(0, 0, CV.w, CV.h));
    if (this.undo.length > 20) this.undo.shift();
  }

  private popUndo() {
    const img = this.undo.pop();
    if (!img) return;
    this.c.putImageData(img, 0, 0);
    this.save();
  }

  private clear() {
    this.pushUndo();
    this.c.fillStyle = PAPER;
    this.c.fillRect(0, 0, CV.w, CV.h);
    this.save();
  }

  private save() {
    this.dirty = false;
    try {
      localStorage.setItem(KEY, this.canvas.toDataURL("image/png"));
    } catch {
      /* storage full or unavailable — the drawing still lives in memory */
    }
  }

  private exportPng() {
    this.canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mark-dev-paint-${Date.now()}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  }

  private stroke(ctx: CanvasRenderingContext2D, color: string) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = SIZES[this.size];
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  private shape(ctx: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }) {
    this.stroke(ctx, this.color);
    ctx.beginPath();
    if (this.tool === "line") {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    } else if (this.tool === "rect") {
      ctx.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    } else {
      ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  /** Scanline flood fill with a small colour tolerance. */
  private flood(px: number, py: number) {
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    if (x0 < 0 || y0 < 0 || x0 >= CV.w || y0 >= CV.h) return;
    const img = this.c.getImageData(0, 0, CV.w, CV.h);
    const d = img.data;
    const W = CV.w;
    const at = (x: number, y: number) => (y * W + x) * 4;
    const i0 = at(x0, y0);
    const tr = d[i0];
    const tg = d[i0 + 1];
    const tb = d[i0 + 2];
    const hex = this.color.slice(1);
    const fr = parseInt(hex.slice(0, 2), 16);
    const fg = parseInt(hex.slice(2, 4), 16);
    const fb = parseInt(hex.slice(4, 6), 16);
    if (Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 6) return;
    const match = (i: number) => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) < 48;
    const seen = new Uint8Array(W * CV.h);
    const stack = [x0, y0];
    while (stack.length) {
      const y = stack.pop()!;
      let x = stack.pop()!;
      while (x > 0 && !seen[y * W + x - 1] && match(at(x - 1, y))) x--;
      let up = false;
      let down = false;
      for (; x < W && !seen[y * W + x] && match(at(x, y)); x++) {
        const i = at(x, y);
        d[i] = fr;
        d[i + 1] = fg;
        d[i + 2] = fb;
        d[i + 3] = 255;
        seen[y * W + x] = 1;
        if (y > 0) {
          const m = !seen[(y - 1) * W + x] && match(at(x, y - 1));
          if (m && !up) stack.push(x, y - 1);
          up = m;
        }
        if (y < CV.h - 1) {
          const m = !seen[(y + 1) * W + x] && match(at(x, y + 1));
          if (m && !down) stack.push(x, y + 1);
          down = m;
        }
      }
    }
    this.c.putImageData(img, 0, 0);
  }

  // ── drawing ──
  draw(ui: UI) {
    const { ctx } = ui;
    const hv = ui.hover;
    const over = this.inCanvas(hv);

    // toolbar
    const ty = AREA.y + 6;
    let x = AREA.x;
    for (const t of TOOLS) {
      const bx = x;
      const active = this.tool === t.id;
      ui.button(bx, ty, 84, 72, (hov) => {
        ui.roundRect(bx, ty, 84, 72, 14, active ? "rgba(125,123,255,0.32)" : hov ? C.panelHi : C.panel, active ? C.indigo : C.line);
        this.toolIcon(ctx, t.id, bx + 42, ty + 30, active ? C.ink : C.muted);
        ctx.fillStyle = active ? C.ink : C.muted;
        ctx.font = `500 15px ${F.body}`;
        ctx.textAlign = "center";
        ctx.fillText(t.label, bx + 42, ty + 63);
        ctx.textAlign = "left";
      }, () => (this.tool = t.id));
      x += 94;
    }
    x += 20;
    SIZES.forEach((s, i) => {
      const bx = x;
      const active = this.size === i;
      ui.button(bx, ty, 64, 72, (hov) => {
        ui.roundRect(bx, ty, 64, 72, 14, active ? "rgba(125,123,255,0.32)" : hov ? C.panelHi : C.panel, active ? C.indigo : C.line);
        ctx.fillStyle = C.ink;
        ctx.beginPath();
        ctx.arc(bx + 32, ty + 36, Math.max(2, s / 2.2), 0, Math.PI * 2);
        ctx.fill();
      }, () => (this.size = i));
      x += 72;
    });
    x += 20;
    // current colour
    ui.roundRect(x, ty, 72, 72, 14, this.color, C.lineStrong);
    x += 86;
    PALETTE.forEach((col, i) => {
      const bx = x + (i % 8) * 40;
      const by = ty + Math.floor(i / 8) * 38;
      ui.button(bx, by, 34, 34, (hov) => {
        ui.roundRect(bx, by, 34, 34, 8, col, this.color === col ? "#ffffff" : hov ? C.lineStrong : "rgba(255,255,255,0.12)");
      }, () => {
        this.color = col;
        if (this.tool === "eraser") this.tool = "brush";
      });
    });
    // actions
    const actions: [string, () => void][] = [
      ["↶ Undo", () => this.popUndo()],
      ["Clear", () => this.clear()],
      ["⤓ Save PNG", () => this.exportPng()],
    ];
    let ax = AREA.x + AREA.w;
    for (let i = actions.length - 1; i >= 0; i--) {
      const [label, act] = actions[i];
      ctx.font = `600 18px ${F.body}`;
      const w = ctx.measureText(label).width + 36;
      ax -= w;
      const bx = ax;
      ui.button(bx, ty + 14, w, 46, (hov) => {
        ui.roundRect(bx, ty + 14, w, 46, 12, hov ? C.panelHi : C.panel, i === 2 ? C.indigo : C.line);
        ctx.fillStyle = C.ink;
        ctx.font = `600 18px ${F.body}`;
        ctx.fillText(label, bx + 18, ty + 44);
      }, act);
      ax -= 12;
    }

    // paper
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = PAPER;
    ctx.fillRect(CV.x, CV.y, CV.w, CV.h);
    ctx.restore();
    ctx.drawImage(this.canvas, CV.x, CV.y);
    // live shape preview
    if (this.pressed && this.start && this.cur && (this.tool === "line" || this.tool === "rect" || this.tool === "ellipse")) {
      ctx.save();
      ctx.translate(CV.x, CV.y);
      ctx.beginPath();
      ctx.rect(0, 0, CV.w, CV.h);
      ctx.clip();
      this.shape(ctx, this.start, this.cur);
      ctx.restore();
    }
    // brush cursor
    if (over && this.tool !== "fill") {
      const r = Math.max(2, SIZES[this.size] / 2);
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hv!.x, hv!.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = C.dim;
    ctx.font = `500 15px ${F.mono}`;
    ctx.fillText("B E L R O F tools · [ ] size · ⌘Z undo · saved on this device", CV.x, CV.y + CV.h + 24);
  }

  private toolIcon(ctx: CanvasRenderingContext2D, t: Tool, cx: number, cy: number, col: string) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (t === "brush") {
      ctx.moveTo(cx - 12, cy + 12);
      ctx.lineTo(cx + 8, cy - 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 12, cy + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (t === "eraser") {
      ctx.translate(cx, cy);
      ctx.rotate(-0.6);
      ctx.strokeRect(-14, -7, 28, 14);
      ctx.fillRect(-14, -7, 10, 14);
    } else if (t === "line") {
      ctx.moveTo(cx - 14, cy + 10);
      ctx.lineTo(cx + 14, cy - 10);
      ctx.stroke();
    } else if (t === "rect") {
      ctx.strokeRect(cx - 14, cy - 10, 28, 20);
    } else if (t === "ellipse") {
      ctx.ellipse(cx, cy, 15, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.moveTo(cx - 10, cy - 4);
      ctx.lineTo(cx, cy - 14);
      ctx.lineTo(cx + 10, cy - 4);
      ctx.lineTo(cx, cy + 6);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 12, cy + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
