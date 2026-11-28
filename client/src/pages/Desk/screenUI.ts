import * as THREE from "three";
import type { DeskContent } from "./content";
import { C, F, SUPERSAMPLE, type ScreenApp, type ScreenHooks, type UI } from "./apps/ui";
import { TerminalApp } from "./apps/terminal";
import { GamesApp, GAME_IDS } from "./apps/games";
import { TypingApp } from "./apps/typing";
import { FocusApp } from "./apps/focus";
import { PaintApp } from "./apps/paint";
import { collect } from "./achievements";
import { SysMon, clockWidget, nowPlayingWidget, sysmonWidget } from "./apps/widgets";

/**
 * The monitor's operating system: a Linux-style desktop drawn on a 2D canvas
 * that textures the curved ultrawide. Top panel (Applications menu, clock,
 * tray), a left dock, desktop icons, conky-style widgets, and real windows
 * you can drag, minimize, maximize and close. Each window renders one app
 * (portfolio pages, Terminal, Arcade, Typing Test) at its native layout,
 * scaled into the window, with hit-testing mapped through the transform.
 */

export type Tab = "home" | "about" | "projects" | "skills" | "contact" | "terminal" | "games" | "typing" | "focus" | "paint";
export const TABS: { id: Tab; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
  { id: "terminal", label: "Terminal" },
  { id: "games", label: "Games" },
  { id: "typing", label: "Typing" },
  { id: "focus", label: "Focus" },
];

interface Win {
  id: Tab;
  x: number;
  y: number;
  w: number;
  h: number;
  min: boolean;
  max: boolean;
  prev?: { x: number; y: number; w: number; h: number };
}

interface Hit {
  x: number;
  y: number;
  w: number;
  h: number;
  action: () => void;
  win?: Win;
  keepMenu?: boolean;
}

const PROJECTS_PER_PAGE = 6;
const SKILLS_PER_PAGE = 3;

const PANEL_H = 54;
const DOCK_W = 96;
const TITLE_H = 46;
/** Region of an app's native layout that a window shows. */
const SRC = { x: 0, y: 100, w: 2048, h: 764 };
const DESK = { x: DOCK_W + 8, y: PANEL_H, w: 2048 - DOCK_W - 8, h: 864 - PANEL_H };

const APP_META: Record<Tab, { title: string; name: string; glyph: string; from: string; to: string; ink?: string }> = {
  home: { title: "Welcome — mark.dev", name: "Welcome", glyph: "MR", from: "#7d7bff", to: "#45e6d6" },
  terminal: { title: "mark@desk: ~", name: "Terminal", glyph: ">_", from: "#1a1f33", to: "#0b0e1a", ink: "#4ade80" },
  projects: { title: "~/projects — Files", name: "Files", glyph: "▦", from: "#ffb86b", to: "#ff7a59" },
  about: { title: "about.txt — Text Editor", name: "About", glyph: "i", from: "#57ecdd", to: "#2a9fd6" },
  skills: { title: "skills.json — Viewer", name: "Skills", glyph: "◆", from: "#c98bff", to: "#7d7bff" },
  contact: { title: "contact.md — Mail", name: "Contact", glyph: "@", from: "#ff6fb5", to: "#c98bff" },
  games: { title: "Arcade", name: "Arcade", glyph: "▶", from: "#4ade80", to: "#0fbf6a" },
  typing: { title: "Typing Test", name: "Typing Test", glyph: "Aa", from: "#ffd479", to: "#ffb86b", ink: "#2a1a05" },
  focus: { title: "Focus — Pomodoro", name: "Focus", glyph: "◷", from: "#ff6b8a", to: "#ff9f6b" },
  paint: { title: "untitled.png — Paint", name: "Paint", glyph: "✎", from: "#ffd479", to: "#ff6fb5", ink: "#2a1030" },
};
const DOCK_APPS: Tab[] = ["home", "terminal", "projects", "about", "skills", "contact", "games", "typing", "paint", "focus"];
/** Vertical pitch of dock items (10 apps + the app grid fit the panel). */
const DOCK_STEP = 70;

const BOOT_LINES = [
  "Booting mark.dev OS 2.0 (kernel 6.9.0-portfolio)",
  "[  OK  ] Mounted /home/mark/projects",
  "[  OK  ] Started Journal Service",
  "[  OK  ] Reached target Creativity",
  "[  OK  ] Started react-renderer.service",
  "[  OK  ] Started lofi-radio.service (paused)",
  "[  OK  ] Started RGB Lighting Daemon",
  "[  OK  ] Started Portfolio Display Manager",
  "",
  "mark.dev OS 2.0 desk tty1 — logging in as mark…",
];
const BOOT_MS = 1900;

export class PortfolioScreen implements UI {
  readonly W = 2048;
  readonly H = 864;
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  readonly ctx: CanvasRenderingContext2D;
  hooks: ScreenHooks | null = null;
  /** Pointer in the coordinate space of whatever is being drawn right now. */
  hover: { x: number; y: number } | null = null;
  private rawHover: { x: number; y: number } | null = null;
  private content: DeskContent;
  private terminal: TerminalApp;
  private games: GamesApp;
  private typing: TypingApp;
  private focus: FocusApp;
  private paint = new PaintApp();
  private sysmon = new SysMon();
  private wins: Win[] = [];
  private projectPage = 0;
  private skillPage = 0;
  private hits: Hit[] = [];
  private hoverIndex = -1;
  private bootStart = performance.now();
  private booted = false;
  private lastDraw = 0;
  private lastClock = "";
  private menuOpen = false;
  private drag: { w: Win; dx: number; dy: number } | null = null;
  private notice: { text: string; until: number } | null = null;
  private dockHover: Tab | "menu" | null = null;
  private openUrl: (url: string) => void;
  private hitClip: { x: number; y: number; w: number; h: number } | null = null;

  constructor(content: DeskContent, openUrl: (url: string) => void) {
    this.content = content;
    this.openUrl = openUrl;
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round(this.W * SUPERSAMPLE);
    this.canvas.height = Math.round(this.H * SUPERSAMPLE);
    this.ctx = this.canvas.getContext("2d")!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.typing = new TypingApp(() => this.content);
    this.focus = new FocusApp({ hooks: () => this.hooks, notify: (t) => this.notify(t) });
    this.games = new GamesApp(
      () => this.openApp("typing"),
      () => this.typing.best(),
    );
    this.terminal = new TerminalApp({
      content: () => this.content,
      hooks: () => this.hooks,
      openUrl: (u) => this.openUrl(u),
      goTab: (t) => this.openApp(t as Tab),
      startGame: (id) => {
        if (id === "type") {
          this.openApp("typing");
          return true;
        }
        if (!this.games.start(id)) return false;
        this.openApp("games");
        return true;
      },
      gameIds: GAME_IDS,
    });
    this.draw();
  }

  // ───────────────────────────── public API ─────────────────────────────

  setContent(content: DeskContent) {
    this.content = content;
    this.typing.setPool(content);
    this.projectPage = 0;
    this.skillPage = 0;
    this.draw();
  }

  /** Open (or focus) an app window — used by the overlay, terminal and scene. */
  setTab(tab: Tab) {
    this.openApp(tab);
  }

  /** Desktop notification (top-right). */
  notify(text: string) {
    this.notice = { text, until: performance.now() + 3400 };
    if (this.booted) this.draw();
  }

  /** Key-up for apps that track held keys (the FPS). */
  keyUp(e: KeyboardEvent) {
    if (this.topWin()?.id === "games") this.games.keyUp(e);
  }

  key(e: KeyboardEvent): boolean {
    if (!this.booted) return false;
    if (e.key === "Escape" && this.menuOpen) {
      this.menuOpen = false;
      this.draw();
      return true;
    }
    const top = this.topWin();
    let used = false;
    if (top?.id === "terminal") used = this.terminal.key(e);
    else if (top?.id === "games") used = this.games.key(e);
    else if (top?.id === "typing") used = this.typing.key(e);
    else if (top?.id === "focus") used = this.focus.key(e);
    else if (top?.id === "paint") used = this.paint.key(e);
    if (!used && e.key === "`") {
      this.openApp("terminal");
      used = true;
    }
    if (used) this.draw();
    return used;
  }

  wheel(dy: number) {
    if (this.topWin()?.id === "terminal") {
      this.terminal.wheel(dy);
      this.draw();
    }
  }

  /** Pointer at normalized canvas coords (0..1, y down). Returns true when over something clickable. */
  pointer(nx: number | null, ny: number | null): boolean {
    if (nx === null || ny === null) {
      this.rawHover = null;
      if (this.hoverIndex !== -1 || this.dockHover) {
        this.hoverIndex = -1;
        this.dockHover = null;
        this.draw();
      }
      return false;
    }
    const p = { x: nx * this.W, y: ny * this.H };
    this.rawHover = p;
    if (this.paint.drawing) {
      const pw = this.wins.find((w) => w.id === "paint");
      if (pw) this.paint.move(this.clientPoint(pw, p.x, p.y));
      this.draw();
      return true;
    }
    if (this.drag) {
      const { w, dx, dy } = this.drag;
      w.x = Math.max(DESK.x - w.w + 160, Math.min(this.W - 160, p.x - dx));
      w.y = Math.max(PANEL_H, Math.min(this.H - TITLE_H, p.y - dy));
      this.draw();
      return true;
    }
    const idx = this.hitIndexAt(p.x, p.y);
    const dock = this.dockItemAt(p.x, p.y);
    if (idx !== this.hoverIndex || dock !== this.dockHover) {
      this.hoverIndex = idx;
      this.dockHover = dock;
      this.draw();
    }
    return idx !== -1;
  }

  down(nx: number, ny: number) {
    if (!this.booted) return;
    const px = nx * this.W;
    const py = ny * this.H;
    if (py < PANEL_H || px < DOCK_W) return;
    const w = this.winAt(px, py);
    if (!w) return;
    this.focusWin(w);
    const inTitle = py < w.y + TITLE_H && px < w.x + w.w - 140;
    if (inTitle && !w.max) this.drag = { w, dx: px - w.x, dy: py - w.y };
    else if (w.id === "paint" && py >= w.y + TITLE_H) this.paint.press(this.clientPoint(w, px, py));
  }

  /** Map a desktop point into a window's native app layout (inverse of drawWindow). */
  private clientPoint(w: Win, px: number, py: number) {
    const cx = w.x + 1;
    const cy = w.y + TITLE_H;
    const cw = w.w - 2;
    const ch = w.h - TITLE_H - 1;
    const s = Math.min(cw / SRC.w, ch / SRC.h);
    const ox = cx + (cw - SRC.w * s) / 2;
    const oy = cy + (ch - SRC.h * s) / 2;
    return { x: (px - ox) / s + SRC.x, y: (py - oy) / s + SRC.y };
  }

  /** Double-click on a title bar toggles maximize. */
  dblclick(nx: number, ny: number) {
    if (!this.booted) return;
    const px = nx * this.W;
    const py = ny * this.H;
    const w = this.winAt(px, py);
    if (w && py < w.y + TITLE_H && px < w.x + w.w - 140) {
      this.toggleMax(w);
      this.draw();
    }
  }

  up() {
    this.drag = null;
    if (this.paint.drawing) {
      this.paint.release();
      this.draw();
    }
  }

  click(nx: number, ny: number) {
    if (!this.booted) return;
    const idx = this.hitIndexAt(nx * this.W, ny * this.H);
    const hit = idx === -1 ? null : this.hits[idx];
    if (!hit?.keepMenu) this.menuOpen = false;
    if (hit?.win) this.focusWin(hit.win);
    hit?.action();
    this.draw();
  }

  /** Called every frame; repaints at the rate the visible apps need. */
  tick(now: number) {
    this.focus.tick();
    if (!this.booted) {
      if (now - this.bootStart > BOOT_MS) {
        this.booted = true;
        if (!this.wins.length) this.openApp("home");
      }
      this.draw();
      return;
    }
    const fps = this.targetFps();
    if (now - this.lastDraw >= 1000 / fps - 2 || this.clockText() !== this.lastClock) this.draw();
  }

  // ───────────────────────────── window manager ─────────────────────────────

  private appFor(id: Tab): ScreenApp | null {
    return id === "terminal" ? this.terminal : id === "games" ? this.games : id === "typing" ? this.typing : id === "focus" ? this.focus : id === "paint" ? this.paint : null;
  }

  private topWin(): Win | null {
    for (let i = this.wins.length - 1; i >= 0; i--) if (!this.wins[i].min) return this.wins[i];
    return null;
  }

  private winAt(px: number, py: number): Win | null {
    for (let i = this.wins.length - 1; i >= 0; i--) {
      const w = this.wins[i];
      if (!w.min && px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h) return w;
    }
    return null;
  }

  private focusWin(w: Win) {
    w.min = false;
    const i = this.wins.indexOf(w);
    if (i !== -1 && i !== this.wins.length - 1) {
      this.wins.splice(i, 1);
      this.wins.push(w);
    }
    this.appFor(w.id)?.onShow?.();
  }

  openApp(id: Tab) {
    if (["home", "about", "projects", "skills", "contact"].includes(id)) collect("sections", id, 5, "explorer");
    const existing = this.wins.find((w) => w.id === id);
    if (existing) {
      this.focusWin(existing);
    } else {
      // windows open beside the desktop icons and cascade a little
      const n = this.wins.length % 4;
      const win = { x: 418 + n * 30, y: 72 + n * 30, w: 1206, h: 560 };
      this.wins.push({ id, ...win, min: false, max: false });
      this.appFor(id)?.onShow?.();
    }
    this.menuOpen = false;
    this.draw();
  }

  private closeWin(w: Win) {
    this.wins = this.wins.filter((x) => x !== w);
    this.appFor(w.id)?.onHide?.();
  }

  private minimize(w: Win) {
    w.min = true;
    this.appFor(w.id)?.onHide?.();
  }

  private toggleMax(w: Win) {
    if (w.max && w.prev) {
      Object.assign(w, w.prev);
      w.max = false;
    } else {
      w.prev = { x: w.x, y: w.y, w: w.w, h: w.h };
      Object.assign(w, { x: DESK.x, y: DESK.y, w: DESK.w, h: DESK.h, max: true });
    }
  }

  private targetFps() {
    let fps = 8; // clock + system widgets (+ the panel's focus countdown)
    const top = this.topWin();
    for (const w of this.wins) {
      if (w.min) continue;
      const app = this.appFor(w.id);
      if (!app) continue;
      if (w.id === "games" && w !== top) continue;
      fps = Math.max(fps, app.fps());
    }
    return fps;
  }

  private dockItemAt(px: number, py: number): Tab | "menu" | null {
    if (px > DOCK_W || py < PANEL_H) return null;
    const i = Math.floor((py - PANEL_H - 14) / DOCK_STEP);
    if (i >= 0 && i < DOCK_APPS.length) return DOCK_APPS[i];
    if (py > this.H - 92) return "menu";
    return null;
  }

  // ───────────────────────────── drawing ─────────────────────────────

  draw() {
    const { ctx } = this;
    const now = performance.now();
    this.lastDraw = now;
    this.hits = [];
    ctx.save();
    ctx.setTransform(SUPERSAMPLE, 0, 0, SUPERSAMPLE, 0, 0);
    this.drawWallpaper();
    if (!this.booted) {
      this.drawBoot(now);
      ctx.restore();
      this.texture.needsUpdate = true;
      return;
    }

    // who owns the pointer: chrome (panel/dock/menu), a window, or the desktop
    const raw = this.rawHover;
    const overChrome = !!raw && (raw.y < PANEL_H || raw.x < DOCK_W || (this.menuOpen && raw.x < 470 && raw.y < 760));
    const owner = raw && !overChrome ? this.winAt(raw.x, raw.y) : null;

    this.hover = raw && !overChrome && !owner ? raw : null;
    this.drawDesktopIcons();
    this.drawConky(now);

    const top = this.topWin();
    for (const w of this.wins) if (!w.min) this.drawWindow(w, w === owner, w === top, now);

    this.hover = raw;
    this.drawDock();
    this.drawPanel();
    if (this.menuOpen) this.drawMenu();
    this.drawNotice(now);
    ctx.restore();
    this.texture.needsUpdate = true;
  }

  private drawWallpaper() {
    const { ctx, W, H } = this;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#070a18");
    g.addColorStop(0.55, "#0e1130");
    g.addColorStop(1, "#071a22");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    this.glow(W * 0.3, H * 0.3, 640, "rgba(111,108,247,0.22)");
    this.glow(W * 0.78, H * 0.85, 620, "rgba(69,230,214,0.13)");
    this.glow(W * 0.62, H * 0.08, 420, "rgba(196,123,255,0.12)");
    // monogram + orbit rings
    const cx = W * 0.47;
    const cy = H * 0.52;
    ctx.strokeStyle = "rgba(150,160,230,0.07)";
    ctx.lineWidth = 2;
    for (const r of [170, 250, 340]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(150,160,230,0.07)";
    ctx.font = `700 210px ${F.display}`;
    ctx.textAlign = "center";
    ctx.fillText("MR", cx, cy + 74);
    ctx.textAlign = "left";
  }

  private drawBoot(now: number) {
    const { ctx, W, H } = this;
    ctx.fillStyle = "#03040a";
    ctx.fillRect(0, 0, W, H);
    const t = now - this.bootStart;
    const shown = Math.min(BOOT_LINES.length, Math.floor(t / (BOOT_MS / (BOOT_LINES.length + 1))) + 1);
    ctx.font = `400 28px ${F.mono}`;
    BOOT_LINES.slice(0, shown).forEach((line, i) => {
      const y = 90 + i * 44;
      if (line.startsWith("[  OK  ]")) {
        ctx.fillStyle = C.ink;
        ctx.fillText("[", 70, y);
        ctx.fillStyle = C.green;
        ctx.fillText("  OK  ", 70 + ctx.measureText("[").width, y);
        ctx.fillStyle = C.ink;
        ctx.fillText("] " + line.slice(9), 70 + ctx.measureText("[  OK  ").width, y);
      } else {
        ctx.fillStyle = i === 0 ? C.cyan : C.muted;
        ctx.fillText(line, 70, y);
      }
    });
    if (Math.floor(now / 400) % 2 === 0) {
      ctx.fillStyle = C.ink;
      ctx.fillRect(70, 90 + shown * 44 - 26, 16, 30);
    }
  }

  private drawPanel() {
    const { ctx, W } = this;
    ctx.fillStyle = "rgba(5, 7, 16, 0.88)";
    ctx.fillRect(0, 0, W, PANEL_H);
    ctx.fillStyle = C.line;
    ctx.fillRect(0, PANEL_H - 1, W, 1);

    // Applications menu
    this.button(10, 7, 270, 40, (hov) => {
      if (hov || this.menuOpen) this.roundRect(10, 7, 270, 40, 20, "rgba(150,160,230,0.14)");
      const lg = ctx.createLinearGradient(20, 12, 50, 42);
      lg.addColorStop(0, C.indigo);
      lg.addColorStop(1, C.cyan);
      this.roundRect(20, 12, 30, 30, 9, lg);
      ctx.fillStyle = "#fff";
      ctx.font = `700 14px ${F.display}`;
      ctx.textAlign = "center";
      ctx.fillText("MR", 35, 32);
      ctx.textAlign = "left";
      ctx.fillStyle = C.ink;
      ctx.font = `600 22px ${F.body}`;
      ctx.fillText("Applications  ▾", 62, 34);
    }, () => (this.menuOpen = !this.menuOpen));
    this.hits[this.hits.length - 1].keepMenu = true;

    // focused window name
    const top = this.topWin();
    if (top) {
      ctx.fillStyle = C.muted;
      ctx.font = `500 21px ${F.body}`;
      ctx.fillText(APP_META[top.id].name, 300, 34);
    }

    // clock
    const d = new Date();
    const clock = this.clockText();
    this.lastClock = clock;
    ctx.fillStyle = C.ink;
    ctx.font = `600 23px ${F.display}`;
    ctx.textAlign = "center";
    ctx.fillText(`${d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}   ${clock}`, W / 2, 35);
    ctx.textAlign = "left";

    // tray (right → left)
    const st = this.hooks?.getState();
    let x = W - 18;
    const tray = (w: number, draw: (x: number, hov: boolean) => void, act?: () => void) => {
      x -= w;
      const bx = x;
      if (act) this.button(bx, 7, w, 40, (hov) => {
        if (hov) this.roundRect(bx, 7, w, 40, 20, "rgba(150,160,230,0.14)");
        draw(bx, hov);
      }, act);
      else draw(bx, false);
      x -= 6;
    };
    // power
    tray(46, (bx) => {
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx + 23, 28, 10, -Math.PI / 2 + 0.6, Math.PI * 1.5 - 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 23, 13);
      ctx.lineTo(bx + 23, 26);
      ctx.stroke();
    }, () => this.hooks?.exit());
    // battery
    tray(92, (bx) => {
      ctx.strokeStyle = C.muted;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 6, 18, 30, 17);
      ctx.fillStyle = C.muted;
      ctx.fillRect(bx + 36, 23, 3, 7);
      ctx.fillStyle = C.green;
      ctx.fillRect(bx + 9, 21, 24, 11);
      ctx.fillStyle = C.muted;
      ctx.font = `500 18px ${F.body}`;
      ctx.fillText("100%", bx + 44, 33);
    });
    // wifi
    tray(44, (bx) => {
      ctx.strokeStyle = C.muted;
      ctx.lineWidth = 2.5;
      for (const r of [6, 12, 18]) {
        ctx.beginPath();
        ctx.arc(bx + 22, 38, r, -Math.PI * 0.75, -Math.PI * 0.25);
        ctx.stroke();
      }
    });
    // volume / lo-fi
    tray(44, (bx) => {
      const on = !!st?.music;
      ctx.fillStyle = on ? C.cyan : C.muted;
      ctx.beginPath();
      ctx.moveTo(bx + 9, 23);
      ctx.lineTo(bx + 15, 23);
      ctx.lineTo(bx + 22, 16);
      ctx.lineTo(bx + 22, 39);
      ctx.lineTo(bx + 15, 32);
      ctx.lineTo(bx + 9, 32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = on ? C.cyan : C.dim;
      ctx.lineWidth = 2.5;
      if (on) {
        ctx.beginPath();
        ctx.arc(bx + 23, 27.5, 7, -0.9, 0.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx + 23, 27.5, 13, -0.9, 0.9);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(bx + 28, 22);
        ctx.lineTo(bx + 37, 33);
        ctx.moveTo(bx + 37, 22);
        ctx.lineTo(bx + 28, 33);
        ctx.stroke();
      }
    }, () => this.hooks?.toggleMusic());
    // room lights (day / night)
    tray(44, (bx) => {
      const on = !!st?.room;
      ctx.fillStyle = on ? C.amber : C.muted;
      ctx.strokeStyle = ctx.fillStyle;
      if (on) {
        ctx.beginPath();
        ctx.arc(bx + 22, 27, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(bx + 22 + Math.cos(a) * 11, 27 + Math.sin(a) * 11);
          ctx.lineTo(bx + 22 + Math.cos(a) * 15, 27 + Math.sin(a) * 15);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(bx + 22, 27, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(5, 7, 16, 1)";
        ctx.beginPath();
        ctx.arc(bx + 28, 22, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }, () => this.hooks?.toggleRoom());
    // desk light
    tray(44, (bx) => {
      const on = !!st?.lights;
      ctx.fillStyle = on ? "#ffe2a8" : C.muted;
      ctx.beginPath();
      ctx.arc(bx + 22, 24, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(bx + 17, 32, 10, 7);
      if (on) this.glow(bx + 22, 24, 22, "rgba(255,226,168,0.35)");
    }, () => this.hooks?.toggleLights());
    // RGB theme
    tray(64, (bx) => {
      const g = ctx.createLinearGradient(bx + 8, 0, bx + 56, 0);
      const stops = st?.theme === "off" ? ["#3a3f5a", "#3a3f5a"] : st?.theme === "synthwave" ? ["#ff2bd6", "#ffd23f"] : st?.theme === "matrix" ? ["#00ff88", "#a6ff00"] : st?.theme === "arctic" ? ["#7df9ff", "#ffffff"] : ["#6f6cf7", "#c47bff"];
      g.addColorStop(0, stops[0]);
      g.addColorStop(1, stops[1]);
      this.roundRect(bx + 8, 17, 48, 20, 10, g);
      ctx.fillStyle = "#05070f";
      ctx.font = `700 12px ${F.mono}`;
      ctx.textAlign = "center";
      ctx.fillText("RGB", bx + 32, 32);
      ctx.textAlign = "left";
    }, () => this.hooks?.cycleTheme());
    // running focus timer
    const fs = this.focus.status();
    if (fs) {
      tray(128, (bx, hov) => {
        this.roundRect(bx + 4, 11, 120, 32, 16, hov ? "rgba(255,107,138,0.22)" : "rgba(255,107,138,0.12)");
        ctx.fillStyle = fs.color;
        ctx.font = `600 20px ${F.mono}`;
        ctx.textAlign = "center";
        ctx.fillText(fs.text, bx + 64, 34);
        ctx.textAlign = "left";
      }, () => this.openApp("focus"));
    }
  }

  private drawDock() {
    const { ctx, H } = this;
    ctx.fillStyle = "rgba(6, 8, 20, 0.78)";
    ctx.fillRect(0, PANEL_H, DOCK_W, H - PANEL_H);
    ctx.fillStyle = C.line;
    ctx.fillRect(DOCK_W - 1, PANEL_H, 1, H - PANEL_H);
    const top = this.topWin();
    DOCK_APPS.forEach((id, i) => {
      const y = PANEL_H + 14 + i * DOCK_STEP;
      const open = this.wins.find((w) => w.id === id);
      this.button(10, y, 76, DOCK_STEP - 4, (hov) => {
        if (hov) this.roundRect(10, y, 76, DOCK_STEP - 4, 18, "rgba(150,160,230,0.14)");
        this.appIcon(id, 21, y + 6, 54);
        if (open) {
          ctx.fillStyle = open === top ? C.cyan : C.muted;
          this.roundRect(2, y + (open === top ? 17 : 29), 5, open === top ? 32 : 8, 3, ctx.fillStyle as string);
        }
      }, () => {
        if (open && open === top) this.minimize(open);
        else this.openApp(id);
      });
    });
    // app grid → menu
    const gy = H - 86;
    this.button(10, gy, 76, 72, (hov) => {
      if (hov || this.menuOpen) this.roundRect(10, gy, 76, 72, 18, "rgba(150,160,230,0.14)");
      ctx.fillStyle = C.muted;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.fillRect(30 + c * 14, gy + 20 + r * 14, 8, 8);
    }, () => (this.menuOpen = !this.menuOpen));
    this.hits[this.hits.length - 1].keepMenu = true;

    // tooltip
    if (this.dockHover && this.dockHover !== "menu") {
      const i = DOCK_APPS.indexOf(this.dockHover);
      const label = APP_META[this.dockHover].name;
      const y = PANEL_H + 14 + i * DOCK_STEP + 16;
      ctx.font = `500 21px ${F.body}`;
      const tw = ctx.measureText(label).width + 30;
      this.roundRect(DOCK_W + 10, y, tw, 36, 10, "rgba(12,15,32,0.95)", C.line);
      ctx.fillStyle = C.ink;
      ctx.fillText(label, DOCK_W + 25, y + 25);
    }
  }

  private appIcon(id: Tab, x: number, y: number, s: number) {
    const { ctx } = this;
    const m = APP_META[id];
    const g = ctx.createLinearGradient(x, y, x + s, y + s);
    g.addColorStop(0, m.from);
    g.addColorStop(1, m.to);
    this.roundRect(x, y, s, s, s * 0.26, g, id === "terminal" ? "rgba(150,160,230,0.3)" : undefined);
    if (id === "projects") {
      // folder
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      this.roundRect(x + s * 0.2, y + s * 0.3, s * 0.28, s * 0.14, 3, "rgba(255,255,255,0.75)");
      this.roundRect(x + s * 0.2, y + s * 0.38, s * 0.6, s * 0.36, 5, "rgba(255,255,255,0.92)");
      return;
    }
    ctx.fillStyle = m.ink ?? "#ffffff";
    ctx.font = `700 ${Math.round(s * (m.glyph.length > 1 ? 0.36 : 0.46))}px ${id === "terminal" ? F.mono : F.display}`;
    ctx.textAlign = "center";
    ctx.fillText(m.glyph, x + s / 2, y + s * 0.65);
    ctx.textAlign = "left";
  }

  private drawMenu() {
    const { ctx } = this;
    const x = 10;
    const y = PANEL_H + 6;
    const items: { label: string; sub: string; id?: Tab; act: () => void }[] = [
      ...DOCK_APPS.map((id) => ({ label: APP_META[id].name, sub: APP_META[id].title, id, act: () => this.openApp(id) })),
      { label: "Lo-fi radio", sub: this.hooks?.getState().music ? `Playing · ${this.hooks?.getTrack().title}` : "Paused", act: () => this.hooks?.toggleMusic() },
      { label: "Log out", sub: "Stand up from the desk", act: () => this.hooks?.exit() },
    ];
    const ROW = 56;
    const h = 64 + items.length * ROW;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 40;
    this.roundRect(x, y, 450, h, 20, "rgba(10,13,28,0.97)", C.lineStrong);
    ctx.restore();
    ctx.fillStyle = C.dim;
    ctx.font = `500 18px ${F.mono}`;
    ctx.fillText("MARK.DEV OS · APPLICATIONS", x + 24, y + 38);
    items.forEach((it, i) => {
      const iy = y + 56 + i * ROW;
      this.button(x + 8, iy, 434, ROW - 4, (hov) => {
        if (hov) this.roundRect(x + 8, iy, 434, ROW - 4, 14, "rgba(125,123,255,0.2)");
        if (it.id) this.appIcon(it.id, x + 20, iy + 6, 40);
        else {
          this.roundRect(x + 20, iy + 6, 40, 40, 12, "rgba(150,160,230,0.12)");
          ctx.fillStyle = C.muted;
          ctx.font = `600 22px ${F.display}`;
          ctx.textAlign = "center";
          ctx.fillText(it.label === "Log out" ? "⏻" : "♪", x + 40, iy + 34);
          ctx.textAlign = "left";
        }
        ctx.fillStyle = C.ink;
        ctx.font = `600 21px ${F.body}`;
        ctx.fillText(it.label, x + 76, iy + 23);
        ctx.fillStyle = C.dim;
        ctx.font = `400 16px ${F.body}`;
        ctx.fillText(it.sub.length > 40 ? it.sub.slice(0, 39) + "…" : it.sub, x + 76, iy + 44);
      }, it.act);
    });
    // clicks anywhere inside the menu panel shouldn't fall through
    this.hits.splice(this.hits.length - items.length, 0, { x, y, w: 450, h, action: () => {}, keepMenu: true });
  }

  private drawDesktopIcons() {
    const { ctx } = this;
    const icons: { label: string; kind: "file" | "folder" | "trash"; ext?: string; color?: string; act: () => void }[] = [
      { label: "README.md", kind: "file", ext: "MD", color: C.cyan, act: () => this.openApp("home") },
      { label: "projects", kind: "folder", act: () => this.openApp("projects") },
      { label: "about.txt", kind: "file", ext: "TXT", color: C.muted, act: () => this.openApp("about") },
      { label: "skills.json", kind: "file", ext: "JSON", color: C.amber, act: () => this.openApp("skills") },
      { label: "contact.md", kind: "file", ext: "MD", color: C.magenta, act: () => this.openApp("contact") },
      { label: "games", kind: "folder", act: () => this.openApp("games") },
      { label: "resume.pdf", kind: "file", ext: "PDF", color: C.red, act: () => {
        this.notify("Downloading resume.pdf…");
        this.openUrl("/api/download-resume");
      } },
      { label: "Trash", kind: "trash", act: () => this.notify("Trash is empty — nothing shipped gets deleted") },
    ];
    icons.forEach((ic, i) => {
      const x = DESK.x + 26 + Math.floor(i / 4) * 150;
      const y = PANEL_H + 26 + (i % 4) * 150;
      this.button(x, y, 130, 136, (hov) => {
        if (hov) this.roundRect(x, y, 130, 136, 16, "rgba(125,123,255,0.18)", "rgba(125,123,255,0.4)");
        const cx = x + 65;
        if (ic.kind === "folder") {
          this.roundRect(cx - 40, y + 18, 34, 14, 4, "#c9a14a");
          this.roundRect(cx - 40, y + 26, 80, 58, 8, "#ffcf6b");
          this.roundRect(cx - 40, y + 36, 80, 48, 8, "#ffd98a");
        } else if (ic.kind === "trash") {
          this.roundRect(cx - 28, y + 28, 56, 60, 8, "rgba(150,160,230,0.35)");
          this.roundRect(cx - 34, y + 18, 68, 10, 4, "rgba(150,160,230,0.55)");
          ctx.fillStyle = "rgba(10,13,28,0.5)";
          for (const dx of [-12, 0, 12]) ctx.fillRect(cx + dx - 2, y + 38, 4, 40);
        } else {
          ctx.fillStyle = "#e9ecff";
          ctx.beginPath();
          ctx.moveTo(cx - 30, y + 12);
          ctx.lineTo(cx + 14, y + 12);
          ctx.lineTo(cx + 30, y + 28);
          ctx.lineTo(cx + 30, y + 88);
          ctx.lineTo(cx - 30, y + 88);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#b9bfdf";
          ctx.beginPath();
          ctx.moveTo(cx + 14, y + 12);
          ctx.lineTo(cx + 14, y + 28);
          ctx.lineTo(cx + 30, y + 28);
          ctx.closePath();
          ctx.fill();
          this.roundRect(cx - 26, y + 56, 52, 22, 5, ic.color ?? C.indigo);
          ctx.fillStyle = "#05070f";
          ctx.font = `700 13px ${F.mono}`;
          ctx.textAlign = "center";
          ctx.fillText(ic.ext ?? "", cx, y + 72);
          ctx.textAlign = "left";
        }
        ctx.fillStyle = C.ink;
        ctx.font = `500 19px ${F.body}`;
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 6;
        ctx.fillText(ic.label, cx, y + 118);
        ctx.shadowBlur = 0;
        ctx.textAlign = "left";
      }, ic.act);
    });
  }

  private drawConky(now: number) {
    const x = this.W - 24 - 370;
    const w = 370;
    clockWidget(this, { x, y: PANEL_H + 20, w, h: 226 });
    this.sysmon.sample(now, !!this.hooks?.getState().music);
    sysmonWidget(this, { x, y: PANEL_H + 262, w, h: 226 }, this.sysmon, this.hooks?.getFps() ?? 60);
    nowPlayingWidget(this, { x, y: PANEL_H + 504, w, h: 226 }, this.hooks, now);
  }

  private drawWindow(w: Win, hot: boolean, focused: boolean, now: number) {
    const { ctx } = this;
    const raw = this.rawHover;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = focused ? 50 : 28;
    ctx.shadowOffsetY = 14;
    this.roundRect(w.x, w.y, w.w, w.h, w.max ? 0 : 16, "#090c1b");
    ctx.restore();
    this.roundRect(w.x, w.y, w.w, w.h, w.max ? 0 : 16, undefined, focused ? "rgba(125,123,255,0.6)" : C.line);

    // blocker: any click inside the window focuses it and never falls through
    this.hits.push({ x: w.x, y: w.y, w: w.w, h: w.h, action: () => {}, win: w });

    // title bar
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(w.x, w.y, w.w, TITLE_H, w.max ? 0 : [16, 16, 0, 0]);
    ctx.fillStyle = focused ? "#171c3a" : "#10142a";
    ctx.fill();
    ctx.restore();
    this.appIcon(w.id, w.x + 14, w.y + 9, 28);
    ctx.fillStyle = focused ? C.ink : C.muted;
    ctx.font = `600 21px ${F.body}`;
    ctx.textAlign = "center";
    ctx.fillText(APP_META[w.id].title, w.x + w.w / 2, w.y + 30);
    ctx.textAlign = "left";

    this.hover = hot ? raw : null;
    const btn = (i: number, kind: "min" | "max" | "close", act: () => void) => {
      const bx = w.x + w.w - 40 - i * 42;
      const by = w.y + 9;
      this.button(bx, by, 30, 28, (hov) => {
        ctx.fillStyle = kind === "close" ? (hov ? "#ff5f57" : "rgba(255,95,87,0.75)") : hov ? "rgba(150,160,230,0.35)" : "rgba(150,160,230,0.16)";
        ctx.beginPath();
        ctx.arc(bx + 15, by + 14, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = kind === "close" ? "#2a0805" : C.ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (kind === "close") {
          ctx.moveTo(bx + 10, by + 9);
          ctx.lineTo(bx + 20, by + 19);
          ctx.moveTo(bx + 20, by + 9);
          ctx.lineTo(bx + 10, by + 19);
        } else if (kind === "min") {
          ctx.moveTo(bx + 9, by + 15);
          ctx.lineTo(bx + 21, by + 15);
        } else ctx.rect(bx + 9.5, by + 8.5, 11, 11);
        ctx.stroke();
      }, act);
      this.hits[this.hits.length - 1].win = w;
    };
    btn(0, "close", () => this.closeWin(w));
    btn(1, "max", () => this.toggleMax(w));
    btn(2, "min", () => this.minimize(w));

    // client area: the app's native layout, scaled to fit
    const cx = w.x + 1;
    const cy = w.y + TITLE_H;
    const cw = w.w - 2;
    const ch = w.h - TITLE_H - 1;
    const s = Math.min(cw / SRC.w, ch / SRC.h);
    const ox = cx + (cw - SRC.w * s) / 2;
    const oy = cy + (ch - SRC.h * s) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, w.max ? 0 : [0, 0, 15, 15]);
    ctx.clip();
    const bg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
    bg.addColorStop(0, C.bg0);
    bg.addColorStop(1, C.bg1);
    ctx.fillStyle = bg;
    ctx.fillRect(cx, cy, cw, ch);
    ctx.translate(ox, oy);
    ctx.scale(s, s);
    ctx.translate(-SRC.x, -SRC.y);
    const inClient = hot && raw && raw.x >= cx && raw.x <= cx + cw && raw.y >= cy && raw.y <= cy + ch;
    this.hover = inClient ? { x: (raw.x - ox) / s + SRC.x, y: (raw.y - oy) / s + SRC.y } : null;
    const first = this.hits.length;
    this.hitClip = { x: cx, y: cy, w: cw, h: ch };
    if (w.id === "games") {
      if (focused) this.games.onShow();
      else this.games.onHide();
    }
    this.drawApp(w.id, now);
    this.hitClip = null;
    for (let i = first; i < this.hits.length; i++) this.hits[i].win = w;
    ctx.restore();
  }

  private drawApp(id: Tab, now: number) {
    switch (id) {
      case "home":
        return this.drawWelcome();
      case "about":
        return this.drawAbout();
      case "projects":
        return this.drawProjects();
      case "skills":
        return this.drawSkills();
      case "contact":
        return this.drawContact();
      case "terminal":
        return this.terminal.draw(this, now);
      case "games":
        return this.games.draw(this, now);
      case "typing":
        return this.typing.draw(this, now);
      case "focus":
        return this.focus.draw(this, now);
      case "paint":
        return this.paint.draw(this);
    }
  }

  private drawNotice(now: number) {
    if (!this.notice || now > this.notice.until) return;
    const { ctx, W } = this;
    const fade = Math.min(1, (this.notice.until - now) / 400);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.font = `500 21px ${F.body}`;
    const w = Math.max(360, ctx.measureText(this.notice.text).width + 110);
    const x = W - 24 - w;
    const y = PANEL_H + 14;
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 30;
    this.roundRect(x, y, w, 76, 18, "rgba(14,18,38,0.97)", C.lineStrong);
    ctx.shadowBlur = 0;
    this.roundRect(x + 16, y + 16, 44, 44, 12, "rgba(125,123,255,0.3)");
    ctx.fillStyle = C.ink;
    ctx.textAlign = "center";
    ctx.font = `600 22px ${F.display}`;
    ctx.fillText("✦", x + 38, y + 46);
    ctx.textAlign = "left";
    ctx.font = `500 21px ${F.body}`;
    ctx.fillText(this.notice.text, x + 76, y + 46);
    ctx.restore();
  }

  /** Welcome / README window content (native layout coords). */
  private drawWelcome() {
    const { ctx } = this;
    const h = this.content.hero;
    const x = 96;
    ctx.fillStyle = C.cyan;
    ctx.font = `500 30px ${F.mono}`;
    ctx.fillText(`> ${h.greeting ?? "Hello, I'm"}`, x, 196);
    ctx.font = `700 112px ${F.display}`;
    const ng = ctx.createLinearGradient(x, 0, x + 900, 0);
    ng.addColorStop(0, "#ffffff");
    ng.addColorStop(0.6, "#c9c7ff");
    ng.addColorStop(1, C.cyan);
    ctx.fillStyle = ng;
    ctx.fillText(h.name, x - 4, 312);
    ctx.fillStyle = C.ink;
    ctx.font = `500 44px ${F.display}`;
    ctx.fillText(h.title, x, 380);
    ctx.fillStyle = C.muted;
    ctx.font = `400 28px ${F.body}`;
    this.wrapped(h.shortDescription ?? "", x, 438, 920, 40, 2);

    this.button(x, 512, 300, 76, (hov) => {
      const bg = ctx.createLinearGradient(x, 0, x + 300, 0);
      bg.addColorStop(0, C.indigo);
      bg.addColorStop(1, "#9b88ff");
      this.roundRect(x, 512, 300, 76, 38, bg, hov ? "#ffffff" : undefined);
      ctx.fillStyle = "#fff";
      ctx.font = `600 29px ${F.display}`;
      ctx.fillText("View Projects  →", x + 40, 560);
    }, () => this.openApp("projects"));
    this.button(x + 322, 512, 260, 76, (hov) => {
      this.roundRect(x + 322, 512, 260, 76, 38, hov ? "rgba(150,160,230,0.14)" : "rgba(150,160,230,0.05)", C.lineStrong);
      ctx.fillStyle = C.ink;
      ctx.font = `600 29px ${F.display}`;
      ctx.fillText("Get in touch", x + 364, 560);
    }, () => this.openApp("contact"));

    (h.stats ?? []).slice(0, 3).forEach((st, i) => {
      const sx = x + i * 320;
      this.roundRect(sx, 640, 296, 170, 24, C.panel, C.line);
      ctx.fillStyle = [C.indigo, C.cyan, C.magenta][i % 3];
      ctx.font = `700 64px ${F.display}`;
      ctx.fillText(st.value, sx + 30, 728);
      ctx.fillStyle = C.muted;
      ctx.font = `500 22px ${F.body}`;
      ctx.fillText(st.label, sx + 30, 772);
    });

    // getting started
    const gx = 1140;
    const gw = 2048 - 96 - gx;
    this.roundRect(gx, 150, gw, 660, 28, C.panel, C.line);
    ctx.fillStyle = C.cyan;
    ctx.font = `500 22px ${F.mono}`;
    ctx.fillText("// README.md", gx + 40, 206);
    ctx.fillStyle = C.ink;
    ctx.font = `700 46px ${F.display}`;
    ctx.fillText("Welcome to mark.dev OS", gx + 40, 266);
    const tips = [
      ["▦", "Open apps from the dock, desktop icons or Applications."],
      ["⇱", "Drag windows by the title bar · double-click to maximize."],
      [">_", "Press ` for a terminal — try neofetch or music list."],
      ["Aa", "Take the Typing Test and export your score card."],
      ["♪", "Tray: RGB theme · desk light · lo-fi radio · power."],
    ];
    tips.forEach(([g, t], i) => {
      const ty = 330 + i * 62;
      this.roundRect(gx + 40, ty - 34, 48, 48, 14, "rgba(125,123,255,0.18)");
      ctx.fillStyle = C.indigo;
      ctx.font = `700 20px ${F.mono}`;
      ctx.textAlign = "center";
      ctx.fillText(g, gx + 64, ty - 2);
      ctx.textAlign = "left";
      ctx.fillStyle = C.muted;
      ctx.font = `400 23px ${F.body}`;
      this.wrapped(t, gx + 106, ty - 2, gw - 150, 28, 1);
    });
    const quick: [Tab, string][] = [
      ["terminal", "Terminal"],
      ["typing", "Typing Test"],
      ["games", "Arcade"],
      ["focus", "Focus"],
    ];
    let qx = gx + 40;
    quick.forEach(([id, label]) => {
      ctx.font = `600 22px ${F.display}`;
      const bw = ctx.measureText(label).width + 90;
      const bx = qx;
      this.button(bx, 700, bw, 66, (hov) => {
        this.roundRect(bx, 700, bw, 66, 33, hov ? "rgba(87,236,221,0.16)" : "rgba(150,160,230,0.06)", hov ? C.cyan : C.lineStrong);
        this.appIcon(id, bx + 12, 711, 44);
        ctx.fillStyle = C.ink;
        ctx.font = `600 22px ${F.display}`;
        ctx.fillText(label, bx + 66, 741);
      }, () => this.openApp(id));
      qx += bw + 14;
    });
  }

  private drawAbout() {
    const { ctx } = this;
    const a = this.content.about;
    const x = 96;
    this.heading(a.subtitle ?? "About", a.title ?? "About me", x, 170);

    ctx.fillStyle = C.muted;
    ctx.font = `400 28px ${F.body}`;
    let y = 300;
    for (const para of (a.description ?? []).slice(0, 2)) {
      y = this.wrapped(para, x, y, 980, 40, 6) + 26;
    }

    const stats = a.statItems ?? [];
    stats.slice(0, 3).forEach((s, i) => {
      const sx = x + i * 330;
      ctx.fillStyle = [C.indigo, C.cyan, C.magenta][i % 3];
      ctx.font = `700 58px ${F.display}`;
      ctx.fillText(s.value, sx, 790);
      ctx.fillStyle = C.dim;
      ctx.font = `500 24px ${F.body}`;
      ctx.fillText(s.label, sx, 826);
    });

    const feats = (a.features ?? []).slice(0, 4);
    feats.forEach((f, i) => {
      const fx = 1170 + (i % 2) * 412;
      const fy = 150 + Math.floor(i / 2) * 336;
      this.roundRect(fx, fy, 392, 316, 26, C.panel, C.line);
      this.roundRect(fx + 32, fy + 32, 56, 56, 16, ["rgba(125,123,255,0.25)", "rgba(87,236,221,0.2)", "rgba(201,139,255,0.22)", "rgba(74,222,128,0.18)"][i]);
      ctx.fillStyle = [C.indigo, C.cyan, C.magenta, C.green][i];
      ctx.font = `600 30px ${F.mono}`;
      ctx.fillText(["</>", "{ }", "◆", "⚙"][i], fx + 40 + (i === 2 ? 6 : 0), fy + 71);
      ctx.fillStyle = C.ink;
      ctx.font = `600 32px ${F.display}`;
      this.wrapped(f.title, fx + 32, fy + 142, 330, 38, 2);
      ctx.fillStyle = C.muted;
      ctx.font = `400 24px ${F.body}`;
      this.wrapped(f.description, fx + 32, fy + 222, 330, 32, 3);
    });
  }

  private drawProjects() {
    const { ctx, W } = this;
    const list = this.content.projects.projects ?? [];
    const pages = Math.max(1, Math.ceil(list.length / PROJECTS_PER_PAGE));
    this.projectPage = Math.min(this.projectPage, pages - 1);
    const x = 96;
    this.heading("Selected work", "Projects", x, 170);
    this.pager(this.projectPage, pages, (p) => {
      this.projectPage = p;
      this.draw();
    });

    const cols = 3;
    const gap = 32;
    const cw = (W - x * 2 - gap * (cols - 1)) / cols;
    const ch = 258;
    const start = this.projectPage * PROJECTS_PER_PAGE;
    list.slice(start, start + PROJECTS_PER_PAGE).forEach((p, i) => {
      const cx = x + (i % cols) * (cw + gap);
      const cy = 262 + Math.floor(i / cols) * (ch + 28);
      const link = p.liveLink || p.githubLink;
      const draw = (hov: boolean) => {
        this.roundRect(cx, cy, cw, ch, 24, hov ? C.panelHi : C.panel, hov ? C.cyan : C.line);
        ctx.fillStyle = C.dim;
        ctx.font = `500 22px ${F.mono}`;
        ctx.fillText(String(start + i + 1).padStart(2, "0"), cx + 30, cy + 46);
        if (link) {
          ctx.textAlign = "right";
          ctx.fillStyle = hov ? C.cyan : C.dim;
          ctx.fillText("open ↗", cx + cw - 30, cy + 46);
          ctx.textAlign = "left";
        }
        ctx.fillStyle = C.ink;
        ctx.font = `600 31px ${F.display}`;
        this.wrapped(p.title, cx + 30, cy + 92, cw - 60, 36, 1);
        ctx.fillStyle = C.muted;
        ctx.font = `400 22px ${F.body}`;
        this.wrapped(p.description, cx + 30, cy + 134, cw - 60, 30, 2);
        let tx = cx + 30;
        ctx.font = `500 20px ${F.mono}`;
        for (const t of (p.technologies ?? []).slice(0, 4)) {
          const tw = ctx.measureText(t).width + 28;
          if (tx + tw > cx + cw - 30) break;
          this.roundRect(tx, cy + ch - 66, tw, 40, 20, "rgba(125,123,255,0.14)");
          ctx.fillStyle = "#c9c7ff";
          ctx.fillText(t, tx + 14, cy + ch - 39);
          tx += tw + 10;
        }
      };
      if (link) this.button(cx, cy, cw, ch, draw, () => this.openUrl(link));
      else draw(false);
    });
  }

  private drawSkills() {
    const { ctx, W } = this;
    const cats = this.content.skills.categories ?? [];
    const pages = Math.max(1, Math.ceil(cats.length / SKILLS_PER_PAGE));
    this.skillPage = Math.min(this.skillPage, pages - 1);
    const x = 96;
    this.heading("Toolbox", "Skills", x, 170);
    this.pager(this.skillPage, pages, (p) => {
      this.skillPage = p;
      this.draw();
    });

    const gap = 36;
    const cw = (W - x * 2 - gap * 2) / 3;
    const start = this.skillPage * SKILLS_PER_PAGE;
    cats.slice(start, start + SKILLS_PER_PAGE).forEach((cat, i) => {
      const cx = x + i * (cw + gap);
      const cy = 262;
      this.roundRect(cx, cy, cw, 560, 26, C.panel, C.line);
      ctx.fillStyle = [C.indigo, C.cyan, C.magenta][i % 3];
      ctx.font = `600 32px ${F.display}`;
      this.wrapped(cat.title, cx + 34, cy + 62, cw - 68, 36, 1);
      cat.skills.slice(0, 7).forEach((s, j) => {
        const sy = cy + 128 + j * 62;
        ctx.fillStyle = C.ink;
        ctx.font = `500 23px ${F.body}`;
        this.wrapped(s.name, cx + 34, sy, cw - 150, 26, 1);
        ctx.textAlign = "right";
        ctx.fillStyle = C.muted;
        ctx.font = `500 22px ${F.mono}`;
        ctx.fillText(`${s.percentage}%`, cx + cw - 34, sy);
        ctx.textAlign = "left";
        this.roundRect(cx + 34, sy + 14, cw - 68, 10, 5, "rgba(150,160,230,0.12)");
        const bg = ctx.createLinearGradient(cx + 34, 0, cx + cw - 34, 0);
        bg.addColorStop(0, C.indigo);
        bg.addColorStop(1, C.cyan);
        this.roundRect(cx + 34, sy + 14, ((cw - 68) * s.percentage) / 100, 10, 5, bg);
      });
    });
  }

  private drawContact() {
    const { ctx } = this;
    const c = this.content.contact;
    const x = 96;
    this.heading("Contact", "Let's build something.", x, 170);
    ctx.fillStyle = C.muted;
    ctx.font = `400 30px ${F.body}`;
    this.wrapped(c.description ?? "", x, 300, 1100, 44, 2);

    const email = c.email;
    if (email) {
      this.button(x, 400, 860, 110, (hov) => {
        this.roundRect(x, 400, 860, 110, 28, hov ? C.panelHi : C.panel, hov ? C.cyan : C.lineStrong);
        ctx.fillStyle = C.cyan;
        ctx.font = `500 26px ${F.mono}`;
        ctx.fillText("email", x + 40, 446);
        ctx.fillStyle = C.ink;
        ctx.font = `600 36px ${F.display}`;
        ctx.fillText(email + "  ↗", x + 40, 488);
      }, () => this.openUrl(`mailto:${email}`));
    }

    let sx = x;
    for (const s of (c.socialLinks ?? []).slice(0, 4)) {
      ctx.font = `600 28px ${F.display}`;
      const w = ctx.measureText(s.name).width + 80;
      const bx = sx;
      this.button(bx, 548, w, 76, (hov) => {
        this.roundRect(bx, 548, w, 76, 38, hov ? "rgba(125,123,255,0.25)" : "rgba(150,160,230,0.06)", hov ? C.indigo : C.line);
        ctx.fillStyle = C.ink;
        ctx.font = `600 28px ${F.display}`;
        ctx.fillText(s.name, bx + 40, 596);
      }, () => this.openUrl(s.url));
      sx += w + 18;
    }

    ctx.fillStyle = C.dim;
    ctx.font = `500 24px ${F.mono}`;
    ctx.fillText("AVAILABLE FOR", x, 700);
    let ax = x;
    ctx.font = `500 26px ${F.body}`;
    for (const a of c.availableFor ?? []) {
      const w = ctx.measureText(a.type).width + 48;
      this.roundRect(ax, 724, w, 58, 29, "rgba(74,222,128,0.12)", "rgba(74,222,128,0.35)");
      ctx.fillStyle = "#86efac";
      ctx.fillText(a.type, ax + 24, 763);
      ax += w + 14;
    }

    // info card
    const ix = 1290;
    this.roundRect(ix, 400, 662, 382, 28, C.panel, C.line);
    (c.contactInfo ?? []).slice(0, 3).forEach((info, i) => {
      const iy = 470 + i * 110;
      ctx.fillStyle = C.dim;
      ctx.font = `500 22px ${F.mono}`;
      ctx.fillText(info.type.toUpperCase(), ix + 44, iy);
      ctx.fillStyle = C.ink;
      ctx.font = `500 28px ${F.body}`;
      this.wrapped(info.value, ix + 44, iy + 42, 580, 32, 1);
    });
  }

  // ───────────────────────────── page helpers ─────────────────────────────

  private heading(kicker: string, title: string, x: number, y: number) {
    const { ctx } = this;
    ctx.fillStyle = C.cyan;
    ctx.font = `500 26px ${F.mono}`;
    ctx.fillText(`// ${kicker.toLowerCase()}`, x, y);
    ctx.fillStyle = C.ink;
    ctx.font = `700 64px ${F.display}`;
    ctx.fillText(title, x, y + 74);
  }

  private pager(page: number, pages: number, go: (p: number) => void) {
    if (pages <= 1) return;
    const { ctx, W } = this;
    const right = W - 96;
    ctx.textAlign = "right";
    ctx.fillStyle = C.muted;
    ctx.font = `500 28px ${F.mono}`;
    ctx.fillText(`${page + 1} / ${pages}`, right - 196, 228);
    ctx.textAlign = "left";
    const btn = (bx: number, label: string, enabled: boolean, target: number) => {
      const draw = (hov: boolean) => {
        this.roundRect(bx, 178, 80, 70, 22, hov ? "rgba(125,123,255,0.3)" : "rgba(150,160,230,0.07)", enabled ? C.lineStrong : C.line);
        ctx.fillStyle = enabled ? C.ink : C.dim;
        ctx.font = `600 34px ${F.display}`;
        ctx.textAlign = "center";
        ctx.fillText(label, bx + 40, 226);
        ctx.textAlign = "left";
      };
      if (enabled) this.button(bx, 178, 80, 70, draw, () => go(target));
      else draw(false);
    };
    btn(right - 172, "←", page > 0, page - 1);
    btn(right - 80, "→", page < pages - 1, page + 1);
  }

  /**
   * Immediate-mode button. Hit rects are stored in canvas pixels, mapped
   * through the current transform (windows scale their app's native layout)
   * and clipped to the window's client area.
   */
  button(x: number, y: number, w: number, h: number, draw: (hovered: boolean) => void, action: () => void) {
    const hov = !!this.hover && this.hover.x >= x && this.hover.x <= x + w && this.hover.y >= y && this.hover.y <= y + h;
    draw(hov);
    // hits live in logical screen px, so divide out the backing-store scale
    const m = this.ctx.getTransform();
    const k = 1 / SUPERSAMPLE;
    let x0 = (m.a * x + m.e) * k;
    let y0 = (m.d * y + m.f) * k;
    let x1 = x0 + m.a * w * k;
    let y1 = y0 + m.d * h * k;
    const c = this.hitClip;
    if (c) {
      x0 = Math.max(x0, c.x);
      y0 = Math.max(y0, c.y);
      x1 = Math.min(x1, c.x + c.w);
      y1 = Math.min(y1, c.y + c.h);
      if (x1 <= x0 || y1 <= y0) return;
    }
    this.hits.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, action });
  }

  private hitIndexAt(px: number, py: number) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const r = this.hits[i];
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
    }
    return -1;
  }

  roundRect(x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient, stroke?: string) {
    const { ctx } = this;
    if (w <= 0) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(r, h / 2, w / 2));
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

  glow(x: number, y: number, r: number, color: string) {
    const g = this.ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    this.ctx.fillStyle = g;
    this.ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /** Word-wrap text with ellipsis on the last allowed line. Returns the y after the last line. */
  wrapped(text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
    const { ctx } = this;
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    if (line) lines.push(line);
    const shown = lines.slice(0, maxLines);
    if (lines.length > maxLines) {
      let last = shown[maxLines - 1];
      while (ctx.measureText(last + "…").width > maxW && last.length) last = last.slice(0, -1);
      shown[maxLines - 1] = last.trimEnd() + "…";
    }
    shown.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
    return y + Math.max(0, shown.length - 1) * lh;
  }

  private clockText() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  dispose() {
    this.texture.dispose();
  }
}
