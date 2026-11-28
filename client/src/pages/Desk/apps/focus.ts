import { AREA, C, F, type ScreenApp, type ScreenHooks, type UI } from "./ui";
import { award } from "../achievements";

/**
 * Focus — a Pomodoro-style timer with ambience controls (lo-fi radio + rain).
 * The timer runs on wall-clock time, so it keeps going while the window is
 * hidden or minimized; `tick()` is called every frame by the desktop.
 */

type Mode = "focus" | "short" | "long";
const MODES: Record<Mode, { label: string; min: number; color: string }> = {
  focus: { label: "Focus", min: 25, color: C.red },
  short: { label: "Short break", min: 5, color: C.green },
  long: { label: "Long break", min: 15, color: C.cyan },
};
const ORDER: Mode[] = ["focus", "short", "long"];
const KEY = "desk-focus";

interface Saved {
  date: string;
  sessions: number;
  minutes: number;
  autoLofi: boolean;
}

const today = () => new Date().toLocaleDateString("en-CA");

function load(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null") as Saved | null;
    if (v && typeof v === "object") return v.date === today() ? v : { ...v, date: today(), sessions: 0, minutes: 0 };
  } catch {
    /* ignore */
  }
  return { date: today(), sessions: 0, minutes: 0, autoLofi: true };
}

function save(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export interface FocusDeps {
  hooks: () => ScreenHooks | null;
  notify: (text: string) => void;
}

export class FocusApp implements ScreenApp {
  private mode: Mode = "focus";
  running = false;
  private endsAt = 0;
  private remaining = MODES.focus.min * 60_000;
  private saved = load();
  private deps: FocusDeps;

  constructor(deps: FocusDeps) {
    this.deps = deps;
  }

  private get dur() {
    return MODES[this.mode].min * 60_000;
  }

  left() {
    return this.running ? this.endsAt - Date.now() : this.remaining;
  }

  /** Short label for the panel while a session is in progress. */
  status(): { text: string; color: string } | null {
    if (!this.running && this.remaining >= this.dur) return null;
    return { text: `${this.running ? "◷" : "❚❚"} ${mmss(this.left())}`, color: MODES[this.mode].color };
  }

  fps() {
    return this.running ? 4 : 2;
  }

  /** Called every frame by the desktop (even when hidden). */
  tick() {
    if (this.running && Date.now() >= this.endsAt) this.complete();
  }

  start() {
    if (this.running) return;
    if (this.remaining <= 0) this.remaining = this.dur;
    this.endsAt = Date.now() + this.remaining;
    this.running = true;
    const h = this.deps.hooks();
    if (this.mode === "focus" && this.saved.autoLofi && h && !h.getState().music) h.toggleMusic();
  }

  pause() {
    if (!this.running) return;
    this.remaining = Math.max(0, this.endsAt - Date.now());
    this.running = false;
  }

  reset() {
    this.running = false;
    this.remaining = this.dur;
  }

  setMode(m: Mode) {
    this.mode = m;
    this.reset();
  }

  private complete() {
    this.running = false;
    this.deps.hooks()?.chime();
    if (this.mode === "focus") {
      this.saved = load();
      this.saved.sessions++;
      this.saved.minutes += MODES.focus.min;
      save(this.saved);
      award("focus");
      const long = this.saved.sessions % 4 === 0;
      this.deps.notify(long ? "Focus done — 4 in a row! Take a long break 🌿" : "Focus done — take a 5 minute break ☕");
      this.mode = long ? "long" : "short";
    } else {
      this.deps.notify("Break's over — back to it 🍅");
      this.mode = "focus";
    }
    this.remaining = this.dur;
  }

  key(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (k === " " || k === "enter") {
      if (this.running) this.pause();
      else this.start();
    } else if (k === "r") this.reset();
    else if (k >= "1" && k <= "3") this.setMode(ORDER[Number(k) - 1]);
    else return false;
    return true;
  }

  draw(ui: UI, now: number) {
    const { ctx } = ui;
    const h = this.deps.hooks();
    const st = h?.getState();
    const meta = MODES[this.mode];
    const left = this.left();
    const p = 1 - Math.max(0, left) / this.dur;

    // ── timer (left) ──
    const lw = 1060;
    const cx = AREA.x + lw / 2;
    // mode chips
    const chipW = 230;
    const chipX = cx - (chipW * 3 + 24) / 2;
    ORDER.forEach((m, i) => {
      const x = chipX + i * (chipW + 12);
      const active = m === this.mode;
      ui.button(x, AREA.y + 10, chipW, 62, (hov) => {
        ui.roundRect(x, AREA.y + 10, chipW, 62, 31, active ? "rgba(150,160,230,0.16)" : hov ? "rgba(150,160,230,0.08)" : "transparent", active ? MODES[m].color : C.line);
        ctx.fillStyle = active ? C.ink : C.muted;
        ctx.font = `${active ? 700 : 500} 24px ${F.display}`;
        ctx.textAlign = "center";
        ctx.fillText(`${MODES[m].label} · ${MODES[m].min}`, x + chipW / 2, AREA.y + 50);
        ctx.textAlign = "left";
      }, () => this.setMode(m));
    });

    const cy = AREA.y + 350;
    const r = 220;
    ui.glow(cx, cy, r + 60, `${meta.color}18`);
    ctx.lineCap = "round";
    ctx.lineWidth = 26;
    ctx.strokeStyle = "rgba(150,160,230,0.12)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    if (p > 0.001) {
      ctx.strokeStyle = meta.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
    ctx.textAlign = "center";
    ctx.fillStyle = C.ink;
    ctx.font = `700 124px ${F.display}`;
    ctx.fillText(mmss(left), cx, cy + 40);
    ctx.fillStyle = meta.color;
    ctx.font = `600 26px ${F.mono}`;
    ctx.fillText(this.running ? meta.label.toUpperCase() : left < this.dur ? "PAUSED" : "READY", cx, cy - 78);
    ctx.fillStyle = C.dim;
    ctx.font = `400 22px ${F.body}`;
    ctx.fillText(`session ${this.saved.sessions + (this.mode === "focus" ? 1 : 0)} today`, cx, cy + 100);
    ctx.textAlign = "left";

    // controls
    const by = AREA.y + 610;
    const mainW = 260;
    const resetW = 180;
    const bx = cx - (mainW + resetW + 20) / 2;
    ui.button(bx, by, mainW, 76, (hov) => {
      const g = ctx.createLinearGradient(bx, 0, bx + mainW, 0);
      g.addColorStop(0, meta.color);
      g.addColorStop(1, C.magenta);
      ui.roundRect(bx, by, mainW, 76, 38, g);
      if (hov) ui.roundRect(bx, by, mainW, 76, 38, "rgba(255,255,255,0.14)");
      ctx.fillStyle = "#0a0d1c";
      ctx.font = `700 30px ${F.display}`;
      ctx.textAlign = "center";
      ctx.fillText(this.running ? "Pause" : left < this.dur ? "Resume" : "Start", bx + mainW / 2, by + 49);
      ctx.textAlign = "left";
    }, () => (this.running ? this.pause() : this.start()));
    const rx = bx + mainW + 20;
    ui.button(rx, by, resetW, 76, (hov) => {
      ui.roundRect(rx, by, resetW, 76, 38, hov ? "rgba(150,160,230,0.14)" : "rgba(150,160,230,0.06)", C.lineStrong);
      ctx.fillStyle = C.ink;
      ctx.font = `600 28px ${F.display}`;
      ctx.textAlign = "center";
      ctx.fillText("Reset", rx + resetW / 2, by + 48);
      ctx.textAlign = "left";
    }, () => this.reset());

    // ── ambience (right) ──
    const px = AREA.x + lw + 40;
    const pw = AREA.x + AREA.w - px;
    ui.roundRect(px, AREA.y + 10, pw, 400, 26, C.panel, C.line);
    ctx.fillStyle = C.dim;
    ctx.font = `600 20px ${F.mono}`;
    ctx.fillText("AMBIENCE", px + 32, AREA.y + 54);
    const tileW = (pw - 64 - 20) / 2;
    const tiles = [
      { on: !!st?.music, title: "Lo-fi radio", sub: st?.music ? h?.getTrack().title ?? "" : "6 original tracks", color: C.indigo, icon: "♪", act: () => h?.toggleMusic() },
      { on: !!h?.getRain(), title: "Rain", sub: h?.getRain() ? "pitter-patter…" : "procedural rainfall", color: C.cyan, icon: "☂", act: () => h?.toggleRain() },
    ];
    tiles.forEach((t, i) => {
      const tx = px + 32 + i * (tileW + 20);
      const ty = AREA.y + 80;
      ui.button(tx, ty, tileW, 200, (hov) => {
        ui.roundRect(tx, ty, tileW, 200, 22, t.on ? `${t.color}2a` : hov ? "rgba(150,160,230,0.1)" : "rgba(150,160,230,0.05)", t.on ? t.color : C.line);
        ctx.fillStyle = t.on ? t.color : C.muted;
        ctx.font = `700 54px ${F.display}`;
        ctx.fillText(t.icon, tx + 26, ty + 74);
        // switch
        const sx = tx + tileW - 92;
        ui.roundRect(sx, ty + 28, 66, 36, 18, t.on ? t.color : "rgba(150,160,230,0.2)");
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(t.on ? sx + 48 : sx + 18, ty + 46, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.ink;
        ctx.font = `700 30px ${F.display}`;
        ctx.fillText(t.title, tx + 26, ty + 140);
        ctx.fillStyle = C.muted;
        ctx.font = `400 21px ${F.body}`;
        ui.wrapped(t.sub, tx + 26, ty + 174, tileW - 52, 26, 1);
      }, t.act);
    });
    // auto lo-fi checkbox
    const cbY = AREA.y + 310;
    ui.button(px + 32, cbY, pw - 64, 70, (hov) => {
      ui.roundRect(px + 32, cbY + 18, 34, 34, 9, this.saved.autoLofi ? C.indigo : "transparent", hov ? C.ink : C.lineStrong);
      if (this.saved.autoLofi) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px + 41, cbY + 35);
        ctx.lineTo(px + 47, cbY + 42);
        ctx.lineTo(px + 58, cbY + 28);
        ctx.stroke();
      }
      ctx.fillStyle = C.muted;
      ctx.font = `400 23px ${F.body}`;
      ctx.fillText("Start lo-fi automatically when a focus session begins", px + 84, cbY + 44);
    }, () => {
      this.saved = { ...load(), autoLofi: !this.saved.autoLofi };
      save(this.saved);
    });

    // ── today ──
    const ty = AREA.y + 440;
    ui.roundRect(px, ty, pw, AREA.h - 450, 26, C.panel, C.line);
    ctx.fillStyle = C.dim;
    ctx.font = `600 20px ${F.mono}`;
    ctx.fillText("TODAY", px + 32, ty + 44);
    ctx.fillStyle = C.ink;
    ctx.font = `700 64px ${F.display}`;
    ctx.fillText(String(this.saved.sessions), px + 32, ty + 124);
    const sw = ctx.measureText(String(this.saved.sessions)).width;
    ctx.fillStyle = C.muted;
    ctx.font = `400 23px ${F.body}`;
    ctx.fillText(`session${this.saved.sessions === 1 ? "" : "s"} · ${this.saved.minutes} focused minutes`, px + 48 + sw, ty + 118);
    for (let i = 0; i < 8; i++) {
      const dx = px + 32 + i * 50;
      const done = i < this.saved.sessions;
      ctx.fillStyle = done ? C.red : "rgba(150,160,230,0.14)";
      ctx.beginPath();
      ctx.arc(dx + 18, ty + 176, 17, 0, Math.PI * 2);
      ctx.fill();
      if (done) {
        ctx.fillStyle = C.green;
        ctx.fillRect(dx + 15, ty + 154, 6, 9);
      }
    }
    ctx.fillStyle = C.dim;
    ctx.font = `400 20px ${F.mono}`;
    ctx.fillText("Space start/pause · R reset · 1-3 modes", px + 32, ty + AREA.h - 450 - 28);
    void now;
  }
}
