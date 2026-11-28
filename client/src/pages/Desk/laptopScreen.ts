import * as THREE from "three";
import type { DeskContent } from "./content";
import { CATALOG } from "./apps/games";
import { SUPERSAMPLE, loadBest } from "./apps/ui";
import { ACHIEVEMENTS, unlocked } from "./achievements";

/**
 * The laptop's display: a bright, minimal companion app with three pages —
 * a design-system board (palette from the current RGB theme, type, buttons,
 * a tiny portfolio card), the project gallery, and desk stats (arcade bests,
 * typing history, achievements). Click it on the desk to use it.
 * Repaints at most once a second, or when its inputs or hover change.
 */

export interface LaptopInfo {
  stops: string[];
  themeLabel: string;
  track: string;
  playing: boolean;
  name: string;
  title: string;
  projects: DeskContent["projects"]["projects"];
}

export type LaptopPage = "design" | "projects" | "stats";
export const LAPTOP_PAGES: { id: LaptopPage; label: string }[] = [
  { id: "design", label: "Design" },
  { id: "projects", label: "Projects" },
  { id: "stats", label: "Stats" },
];

const FONT = "'Inter', system-ui, sans-serif";
const DISPLAY = "'Space Grotesk', 'Inter', system-ui, sans-serif";
const MONO = "'Fira Code', ui-monospace, monospace";
const W = 1280;
const H = 832;
const INK = "#1c1f2b";
const SUB = "#5b6075";
const MUTE = "#8a8fa3";
const LINE = "#e2e5ee";
const PER_PAGE = 4;

type Hit = { x: number; y: number; w: number; h: number; act: () => void; tip?: string };

function typingHistory(): { wpm: number; duration: number }[] {
  try {
    const v = JSON.parse(localStorage.getItem("desk-typing-history") || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export class LaptopScreen {
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  page: LaptopPage = "design";
  private ctx: CanvasRenderingContext2D;
  private last = 0;
  private sig = "";
  private dirty = true;
  private info: LaptopInfo | null = null;
  private hover: { x: number; y: number } | null = null;
  private hits: Hit[] = [];
  private tip = "";
  private projPage = 0;
  private open: (url: string) => void;

  constructor(open: (url: string) => void) {
    this.open = open;
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round(W * SUPERSAMPLE);
    this.canvas.height = Math.round(H * SUPERSAMPLE);
    this.ctx = this.canvas.getContext("2d")!;
    this.ctx.scale(SUPERSAMPLE, SUPERSAMPLE);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
  }

  tick(now: number, info: LaptopInfo) {
    const sig = `${info.stops.join()}|${info.track}|${info.playing}|${info.name}|${info.title}|${info.projects.length}`;
    if (!this.dirty && now - this.last < 1000 && sig === this.sig) return;
    this.last = now;
    this.sig = sig;
    this.dirty = false;
    this.info = info;
    this.draw(info);
    this.texture.needsUpdate = true;
  }

  setPage(p: LaptopPage) {
    if (this.page === p) return;
    this.page = p;
    this.dirty = true;
  }

  private step(d: number) {
    const i = LAPTOP_PAGES.findIndex((p) => p.id === this.page);
    this.setPage(LAPTOP_PAGES[(i + d + LAPTOP_PAGES.length) % LAPTOP_PAGES.length].id);
  }

  /** Pointer at normalized coords (0..1, y down). Returns true over something clickable. */
  pointer(nx: number | null, ny: number | null): boolean {
    const next = nx === null || ny === null ? null : { x: nx * W, y: ny * H };
    const prevHit = this.hitAt(this.hover);
    this.hover = next;
    const hit = this.hitAt(next);
    if (hit !== prevHit) this.dirty = true;
    return !!hit;
  }

  click(nx: number, ny: number) {
    const hit = this.hitAt({ x: nx * W, y: ny * H });
    if (hit) {
      hit.act();
      this.dirty = true;
    }
  }

  key(e: KeyboardEvent): boolean {
    if (e.key === "ArrowRight") this.step(1);
    else if (e.key === "ArrowLeft") this.step(-1);
    else if (e.key >= "1" && e.key <= String(LAPTOP_PAGES.length)) this.setPage(LAPTOP_PAGES[Number(e.key) - 1].id);
    else if (this.page === "projects" && (e.key === "ArrowDown" || e.key === "PageDown")) this.pageProjects(1);
    else if (this.page === "projects" && (e.key === "ArrowUp" || e.key === "PageUp")) this.pageProjects(-1);
    else return false;
    return true;
  }

  private pageProjects(d: number) {
    const pages = Math.max(1, Math.ceil((this.info?.projects.length ?? 0) / PER_PAGE));
    this.projPage = (this.projPage + d + pages) % pages;
    this.dirty = true;
  }

  private hitAt(p: { x: number; y: number } | null) {
    if (!p) return null;
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return h;
    }
    return null;
  }

  private button(x: number, y: number, w: number, h: number, act: () => void, tip?: string) {
    this.hits.push({ x, y, w, h, act, tip });
    const hov = !!this.hover && this.hover.x >= x && this.hover.x <= x + w && this.hover.y >= y && this.hover.y <= y + h;
    if (hov && tip) this.tip = tip;
    return hov;
  }

  private rr(x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient, stroke?: string) {
    const { ctx } = this;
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

  private fit(text: string, maxW: number) {
    const { ctx } = this;
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return t.trimEnd() + "…";
  }

  private wrap(text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
    const { ctx } = this;
    const words = text.split(/\s+/);
    let line = "";
    let n = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        if (n === maxLines - 1) {
          ctx.fillText(this.fit(`${line} ${words.slice(i).join(" ")}`, maxW), x, y + n * lh);
          return n + 1;
        }
        ctx.fillText(line, x, y + n * lh);
        n++;
        line = words[i];
      } else line = test;
    }
    if (line) ctx.fillText(line, x, y + n++ * lh);
    return n;
  }

  private draw(info: LaptopInfo) {
    const { ctx } = this;
    this.hits = [];
    this.tip = "";
    const swatches = info.stops.filter((c, i, a) => c !== "#000000" && a.indexOf(c) === i).slice(0, 4);
    const accent = swatches[0] ?? "#6f6cf7";
    const accent2 = swatches[1] ?? "#45e6d6";

    // soft pastel wallpaper
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#eef0f7");
    bg.addColorStop(1, "#e3e8f2");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const blob = (x: number, y: number, r: number, c: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c + "66");
      g.addColorStop(1, c + "00");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    blob(200, 700, 520, accent);
    blob(1100, 120, 480, accent2);

    // menu bar
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(0, 0, W, 40);
    ctx.fillStyle = INK;
    ctx.font = `700 19px ${DISPLAY}`;
    ctx.fillText("mark.dev", 22, 27);
    ctx.font = `500 18px ${FONT}`;
    ctx.fillStyle = "#3a3f52";
    ["File", "Edit", "View", "Window"].forEach((m, i) => ctx.fillText(m, 130 + i * 70, 27));
    ctx.textAlign = "right";
    ctx.fillText(new Date().toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" }), W - 22, 27);
    ctx.textAlign = "left";

    // window
    const wx = 70;
    const wy = 84;
    const ww = W - 140;
    const wh = H - 168;
    ctx.save();
    ctx.shadowColor = "rgba(20,24,48,0.22)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 18;
    this.rr(wx, wy, ww, wh, 22, "#ffffff");
    ctx.restore();
    ctx.fillStyle = "#f4f5f9";
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, 54, [22, 22, 0, 0]);
    ctx.fill();
    ctx.fillStyle = LINE;
    ctx.fillRect(wx, wy + 54, ww, 1.5);
    ["#ff6b6b", "#ffc145", "#3ccf6a"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(wx + 30 + i * 24, wy + 27, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // segmented page switcher in the title bar
    const segW = 140;
    const sx0 = wx + ww / 2 - (segW * LAPTOP_PAGES.length) / 2;
    this.rr(sx0 - 4, wy + 9, segW * LAPTOP_PAGES.length + 8, 36, 12, "#e7e9f1");
    LAPTOP_PAGES.forEach((p, i) => {
      const x = sx0 + i * segW;
      const hov = this.button(x, wy + 9, segW, 36, () => this.setPage(p.id), `${p.label} · key ${i + 1}`);
      const active = this.page === p.id;
      if (active) {
        ctx.save();
        ctx.shadowColor = "rgba(20,24,48,0.12)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        this.rr(x, wy + 13, segW, 28, 9, "#ffffff");
        ctx.restore();
      } else if (hov) this.rr(x, wy + 13, segW, 28, 9, "rgba(255,255,255,0.55)");
      ctx.fillStyle = active ? INK : SUB;
      ctx.font = `${active ? 700 : 500} 17px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(p.label, x + segW / 2, wy + 33);
      ctx.textAlign = "left";
    });

    const area = { x: wx + 44, y: wy + 80, w: ww - 88, bottom: wy + wh - 60 };
    if (this.page === "design") this.drawDesign(info, area, accent, accent2, swatches);
    else if (this.page === "projects") this.drawProjects(info, area, accent, accent2);
    else this.drawStats(area, accent);

    // status strip
    ctx.fillStyle = LINE;
    ctx.fillRect(wx, wy + wh - 52, ww, 1.5);
    ctx.fillStyle = MUTE;
    ctx.font = `500 17px ${FONT}`;
    const status = this.tip || (info.playing ? `♪  Now playing · ${info.track}` : "Saved · all changes synced");
    ctx.fillText(this.fit(status, ww - 420), area.x, wy + wh - 20);
    ctx.textAlign = "right";
    ctx.fillText("← → switch pages", wx + ww - 44, wy + wh - 20);
    ctx.textAlign = "left";
  }

  private label(t: string, x: number, y: number) {
    const { ctx } = this;
    ctx.fillStyle = MUTE;
    ctx.font = `600 15px ${MONO}`;
    ctx.fillText(t.toUpperCase(), x, y);
  }

  private gradient(x: number, w: number, a: string, b: string) {
    const g = this.ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }

  // ───────── pages ─────────

  private drawDesign(info: LaptopInfo, area: { x: number; y: number; w: number }, accent: string, accent2: string, swatches: string[]) {
    const { ctx } = this;
    const cx = area.x;
    let y = area.y + 24;

    this.label(`Colors · ${info.themeLabel}`, cx, y);
    const sw = [...swatches, INK, "#f2f4ff"];
    sw.forEach((c, i) => {
      const sx = cx + i * 104;
      this.rr(sx, y + 18, 88, 88, 18, c, c === "#f2f4ff" ? "#dfe2ec" : undefined);
      ctx.fillStyle = SUB;
      ctx.font = `500 14px ${MONO}`;
      ctx.fillText(c.toUpperCase(), sx + 4, y + 128);
    });

    y += 178;
    this.label("Typography", cx, y);
    ctx.fillStyle = INK;
    ctx.font = `700 92px ${DISPLAY}`;
    ctx.fillText("Aa", cx, y + 100);
    ctx.font = `700 30px ${DISPLAY}`;
    ctx.fillText("Space Grotesk", cx + 150, y + 54);
    ctx.fillStyle = SUB;
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText("Inter · Fira Code for code", cx + 150, y + 90);

    y += 150;
    this.label("Buttons", cx, y);
    const grad = this.gradient(cx, 220, accent, accent2);
    const h1 = this.button(cx, y + 20, 220, 60, () => this.setPage("projects"), "Open the project gallery");
    this.rr(cx, y + 20, 220, 60, 30, grad);
    if (h1) this.rr(cx, y + 20, 220, 60, 30, "rgba(255,255,255,0.16)");
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 21px ${DISPLAY}`;
    ctx.fillText("View Projects →", cx + 30, y + 57);
    const h2 = this.button(cx + 240, y + 20, 190, 60, () => this.setPage("stats"), "See desk stats & achievements");
    this.rr(cx + 240, y + 20, 190, 60, 30, h2 ? "#f4f5f9" : "#ffffff", "#d5d8e2");
    ctx.fillStyle = INK;
    ctx.fillText("Desk stats", cx + 274, y + 57);

    // preview card (right column)
    const px = area.x + area.w - 430;
    const py = area.y + 6;
    this.rr(px, py, 430, 470, 22, "#0b0e1c");
    const pg = ctx.createRadialGradient(px + 330, py + 80, 0, px + 330, py + 80, 300);
    pg.addColorStop(0, accent + "88");
    pg.addColorStop(1, accent + "00");
    ctx.fillStyle = pg;
    ctx.fillRect(px, py, 430, 470);
    ctx.fillStyle = accent2;
    ctx.font = `500 16px ${MONO}`;
    ctx.fillText("> hello, I'm", px + 32, py + 60);
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 46px ${DISPLAY}`;
    ctx.fillText(info.name.split(" ")[0] ?? info.name, px + 30, py + 116);
    ctx.fillText(info.name.split(" ").slice(1).join(" "), px + 30, py + 166);
    ctx.fillStyle = "#a9b2da";
    ctx.font = `500 22px ${FONT}`;
    ctx.fillText(this.fit(info.title, 366), px + 32, py + 212);
    for (let i = 0; i < 3; i++) this.rr(px + 32, py + 250 + i * 34, 366 - i * 70, 14, 7, "rgba(169,178,218,0.25)");
    this.rr(px + 32, py + 372, 170, 52, 26, this.gradient(px + 32, 170, accent, accent2));
    this.rr(px + 216, py + 372, 150, 52, 26, undefined, "rgba(169,178,218,0.5)");
  }

  private drawProjects(info: LaptopInfo, area: { x: number; y: number; w: number; bottom: number }, accent: string, accent2: string) {
    const { ctx } = this;
    const list = info.projects;
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    this.projPage = Math.min(this.projPage, pages - 1);
    const shown = list.slice(this.projPage * PER_PAGE, this.projPage * PER_PAGE + PER_PAGE);

    this.label(`Projects · ${list.length}`, area.x, area.y + 18);
    if (pages > 1) {
      const nx = area.x + area.w - 150;
      ctx.fillStyle = SUB;
      ctx.font = `600 16px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText(`${this.projPage + 1} / ${pages}`, nx + 75, area.y + 18);
      ctx.textAlign = "left";
      [
        { x: nx, glyph: "‹", d: -1 },
        { x: nx + 116, glyph: "›", d: 1 },
      ].forEach((b) => {
        const hov = this.button(b.x, area.y - 6, 34, 34, () => this.pageProjects(b.d), b.d > 0 ? "Next page" : "Previous page");
        this.rr(b.x, area.y - 6, 34, 34, 10, hov ? "#e7e9f1" : "#f4f5f9", LINE);
        ctx.fillStyle = INK;
        ctx.font = `700 24px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(b.glyph, b.x + 17, area.y + 19);
        ctx.textAlign = "left";
      });
    }
    if (!shown.length) {
      ctx.fillStyle = SUB;
      ctx.font = `500 22px ${FONT}`;
      ctx.fillText("Projects are loading…", area.x, area.y + 80);
      return;
    }

    const gap = 26;
    const cw = (area.w - gap) / 2;
    const top = area.y + 40;
    const ch = (area.bottom - top - gap - 8) / 2;
    shown.forEach((p, i) => {
      const x = area.x + (i % 2) * (cw + gap);
      const y = top + Math.floor(i / 2) * (ch + gap);
      const link = p.liveLink || p.githubLink || (p as { appStoreLink?: string }).appStoreLink;
      const hov = this.button(x, y, cw, ch, () => link && this.open(link), link ? `Open ${link.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗` : p.title);
      ctx.save();
      if (hov) {
        ctx.shadowColor = "rgba(20,24,48,0.16)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;
      }
      this.rr(x, y, cw, ch, 20, "#ffffff", hov ? accent : LINE);
      ctx.restore();
      // accent rail + index
      this.rr(x + 22, y + 24, 6, 44, 3, this.gradient(x, 6, accent, accent2));
      ctx.fillStyle = MUTE;
      ctx.font = `600 14px ${MONO}`;
      ctx.fillText(String(this.projPage * PER_PAGE + i + 1).padStart(2, "0"), x + 42, y + 40);
      ctx.fillStyle = INK;
      ctx.font = `700 25px ${DISPLAY}`;
      ctx.fillText(this.fit(p.title, cw - 70), x + 42, y + 68);
      ctx.fillStyle = SUB;
      ctx.font = `400 17px ${FONT}`;
      this.wrap(p.description ?? "", x + 24, y + 104, cw - 48, 25, 3);
      // tech chips
      let tx = x + 24;
      ctx.font = `500 14px ${MONO}`;
      for (const t of (p.technologies ?? []).slice(0, 4)) {
        const tw = ctx.measureText(t).width + 22;
        if (tx + tw > x + cw - 110) break;
        this.rr(tx, y + ch - 46, tw, 28, 14, "#f2f3f8");
        ctx.fillStyle = SUB;
        ctx.fillText(t, tx + 11, y + ch - 27);
        tx += tw + 8;
      }
      if (link) {
        ctx.fillStyle = hov ? accent : MUTE;
        ctx.font = `600 16px ${FONT}`;
        ctx.textAlign = "right";
        ctx.fillText("Open ↗", x + cw - 24, y + ch - 27);
        ctx.textAlign = "left";
      }
    });
  }

  private drawStats(area: { x: number; y: number; w: number; bottom: number }, accent: string) {
    const { ctx } = this;
    const best = loadBest();
    const hist = typingHistory();
    const typingBest = hist.reduce((m, h) => Math.max(m, h.wpm), 0);
    const got = unlocked();

    const panel = (x: number, y: number, w: number, h: number, title: string) => {
      this.rr(x, y, w, h, 18, "#fafbfd", LINE);
      this.label(title, x + 22, y + 32);
    };

    // arcade bests
    const top = area.y;
    const ph = 260;
    const aw = 500;
    panel(area.x, top, aw, ph, "Arcade bests");
    CATALOG.forEach((g, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = area.x + 22 + col * 238;
      const y = top + 70 + row * 50;
      const score = g.id === "type" ? typingBest : best[g.id] ?? 0;
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(x + 6, y - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.font = `600 17px ${FONT}`;
      ctx.fillText(this.fit(g.name, 120), x + 20, y);
      ctx.fillStyle = score ? INK : "#b9bdca";
      ctx.font = `600 17px ${MONO}`;
      ctx.textAlign = "right";
      ctx.fillText(score ? `${score}${g.unit === "wpm" ? " wpm" : ""}` : "—", x + 214, y);
      ctx.textAlign = "left";
    });

    // typing WPM history
    const tx = area.x + aw + 24;
    const tw = area.w - aw - 24;
    panel(tx, top, tw, ph, "Typing · last runs");
    const runs = hist.slice(-14);
    if (!runs.length) {
      ctx.fillStyle = MUTE;
      ctx.font = `500 18px ${FONT}`;
      ctx.fillText("No runs yet — try the Typing Test on the monitor.", tx + 22, top + 140);
    } else {
      const avg = Math.round(runs.reduce((s, r) => s + r.wpm, 0) / runs.length);
      ctx.fillStyle = INK;
      ctx.font = `700 34px ${DISPLAY}`;
      ctx.textAlign = "right";
      ctx.fillText(`${typingBest}`, tx + tw - 110, top + 40);
      ctx.fillText(`${avg}`, tx + tw - 22, top + 40);
      ctx.fillStyle = MUTE;
      ctx.font = `500 13px ${MONO}`;
      ctx.fillText("BEST", tx + tw - 110, top + 60);
      ctx.fillText("AVG", tx + tw - 22, top + 60);
      ctx.textAlign = "left";
      const max = Math.max(40, ...runs.map((r) => r.wpm));
      const bx = tx + 22;
      const bw = tw - 44;
      const base = top + ph - 26;
      const bh = 150;
      const slot = bw / 14;
      runs.forEach((r, i) => {
        const h = Math.max(4, (r.wpm / max) * bh);
        const isBest = r.wpm === typingBest;
        this.rr(bx + i * slot + 4, base - h, slot - 8, h, 6, isBest ? accent : "#d7dbe8");
        if (this.button(bx + i * slot, base - bh, slot, bh, () => {}, `${r.wpm} WPM · ${r.duration}s run`)) {
          this.rr(bx + i * slot + 4, base - h, slot - 8, h, 6, "rgba(28,31,43,0.18)");
        }
      });
    }

    // achievements
    const ay = top + ph + 22;
    const n = Object.keys(got).filter((k) => ACHIEVEMENTS.some((a) => a.id === k)).length;
    panel(area.x, ay, area.w, area.bottom - ay - 6, `Achievements · ${n}/${ACHIEVEMENTS.length}`);
    // progress bar
    const pbx = area.x + area.w - 262;
    this.rr(pbx, ay + 20, 240, 12, 6, "#e7e9f1");
    if (n) this.rr(pbx, ay + 20, Math.max(12, (240 * n) / ACHIEVEMENTS.length), 12, 6, accent);
    const cols = 6;
    const gap = 10;
    const tileW = (area.w - 44 - gap * (cols - 1)) / cols;
    const tileH = 50;
    ACHIEVEMENTS.forEach((a, i) => {
      const x = area.x + 22 + (i % cols) * (tileW + gap);
      const y = ay + 46 + Math.floor(i / cols) * (tileH + gap);
      const has = !!got[a.id];
      const hov = this.button(x, y, tileW, tileH, () => {}, has ? `${a.title} — ${a.desc} · unlocked ${new Date(got[a.id]).toLocaleDateString()}` : `Locked — ${a.desc}`);
      this.rr(x, y, tileW, tileH, 12, has ? "#ffffff" : "#f1f2f6", hov ? accent : has ? LINE : undefined);
      ctx.save();
      if (!has) ctx.globalAlpha = 0.35;
      ctx.font = `24px ${FONT}`;
      ctx.fillText(has ? a.icon : "🔒", x + 12, y + 34);
      ctx.restore();
      ctx.fillStyle = has ? INK : MUTE;
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText(this.fit(a.title, tileW - 58), x + 48, y + 31);
    });
  }

  dispose() {
    this.texture.dispose();
  }
}
