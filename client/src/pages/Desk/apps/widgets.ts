import { C, F, type ScreenHooks, type UI } from "./ui";

/** Desktop widgets for the monitor's home screen. */

type Rect = { x: number; y: number; w: number; h: number };

function card(ui: UI, r: Rect, title: string, accent: string) {
  ui.roundRect(r.x, r.y, r.w, r.h, 26, C.panel, C.line);
  ui.ctx.fillStyle = accent;
  ui.ctx.font = `500 19px ${F.mono}`;
  ui.ctx.fillText(title.toUpperCase(), r.x + 28, r.y + 40);
}

export function clockWidget(ui: UI, r: Rect) {
  const { ctx } = ui;
  const now = new Date();
  card(ui, r, "local time", C.cyan);
  const hh = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  ctx.fillStyle = C.ink;
  ctx.font = `700 92px ${F.display}`;
  ctx.fillText(hh, r.x + 26, r.y + 138);
  const tw = ctx.measureText(hh).width;
  ctx.fillStyle = C.cyan;
  ctx.font = `500 34px ${F.mono}`;
  ctx.fillText(String(now.getSeconds()).padStart(2, "0"), r.x + 36 + tw, r.y + 138);
  ctx.fillStyle = C.muted;
  ctx.font = `500 24px ${F.body}`;
  ctx.fillText(now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" }), r.x + 28, r.y + 180);
  const h = now.getHours();
  ctx.fillStyle = C.dim;
  ctx.font = `400 20px ${F.body}`;
  ctx.fillText(h < 12 ? "Good morning ☀" : h < 18 ? "Good afternoon" : "Good evening ☾", r.x + 28, r.y + 210);
}

export function calendarWidget(ui: UI, r: Rect) {
  const { ctx } = ui;
  const now = new Date();
  card(ui, r, now.toLocaleDateString([], { month: "long", year: "numeric" }), C.indigo);
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const cw = (r.w - 48) / 7;
  const top = r.y + 70;
  ctx.font = `600 16px ${F.mono}`;
  ctx.textAlign = "center";
  "SMTWTFS".split("").forEach((d, i) => {
    ctx.fillStyle = C.dim;
    ctx.fillText(d, r.x + 24 + cw * i + cw / 2, top);
  });
  const rowH = (r.h - 96) / 6;
  ctx.font = `500 18px ${F.body}`;
  for (let d = 1; d <= days; d++) {
    const slot = first + d - 1;
    const cx = r.x + 24 + (slot % 7) * cw + cw / 2;
    const cy = top + 26 + Math.floor(slot / 7) * rowH;
    if (d === now.getDate()) {
      ctx.fillStyle = C.indigo;
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
    } else ctx.fillStyle = slot % 7 === 0 || slot % 7 === 6 ? C.dim : C.muted;
    ctx.fillText(String(d), cx, cy);
  }
  ctx.textAlign = "left";
}

/** Smoothed fake telemetry + the scene's real frame rate. */
export class SysMon {
  cpu = 24;
  gpu = 41;
  ram = 58;
  temp = 52;
  hist: number[] = Array(40).fill(30);
  private last = 0;

  sample(now: number, music: boolean) {
    if (now - this.last < 120) return;
    this.last = now;
    const drift = (v: number, target: number, jitter: number) => Math.max(3, Math.min(99, v + (target - v) * 0.15 + (Math.random() - 0.5) * jitter));
    this.cpu = drift(this.cpu, music ? 34 : 22, 10);
    this.gpu = drift(this.gpu, 46, 8);
    this.ram = drift(this.ram, 61, 1.5);
    this.temp = drift(this.temp, 48 + this.gpu * 0.2, 1);
    this.hist.push(this.cpu);
    this.hist.shift();
  }
}

export function sysmonWidget(ui: UI, r: Rect, mon: SysMon, fps: number) {
  const { ctx } = ui;
  card(ui, r, "system", C.green);
  ctx.fillStyle = C.green;
  ctx.font = `600 20px ${F.mono}`;
  ctx.textAlign = "right";
  ctx.fillText(`${Math.round(fps)} fps`, r.x + r.w - 28, r.y + 40);
  ctx.textAlign = "left";
  // CPU sparkline
  const sx = r.x + 28;
  const sy = r.y + 60;
  const sw = r.w - 56;
  const sh = 52;
  ctx.beginPath();
  mon.hist.forEach((v, i) => {
    const px = sx + (i / (mon.hist.length - 1)) * sw;
    const py = sy + sh - (v / 100) * sh;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = C.green;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.lineTo(sx + sw, sy + sh);
  ctx.lineTo(sx, sy + sh);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, sy, 0, sy + sh);
  g.addColorStop(0, "rgba(74,222,128,0.28)");
  g.addColorStop(1, "rgba(74,222,128,0)");
  ctx.fillStyle = g;
  ctx.fill();

  const rows: [string, number, string, string][] = [
    ["CPU", mon.cpu, C.green, `${Math.round(mon.cpu)}%`],
    ["GPU", mon.gpu, C.cyan, `${Math.round(mon.gpu)}%`],
    ["RAM", mon.ram, C.indigo, `${((mon.ram / 100) * 32).toFixed(1)} GB`],
    ["TEMP", mon.temp, C.amber, `${Math.round(mon.temp)}°C`],
  ];
  rows.forEach(([label, v, col, text], i) => {
    const y = r.y + 140 + i * 22;
    ctx.fillStyle = C.dim;
    ctx.font = `500 15px ${F.mono}`;
    ctx.fillText(label, sx, y);
    ui.roundRect(sx + 56, y - 10, sw - 160, 8, 4, "rgba(150,160,230,0.12)");
    ui.roundRect(sx + 56, y - 10, ((sw - 160) * Math.min(100, v)) / 100, 8, 4, col);
    ctx.fillStyle = C.muted;
    ctx.textAlign = "right";
    ctx.fillText(text, sx + sw, y);
    ctx.textAlign = "left";
  });
}

export function nowPlayingWidget(ui: UI, r: Rect, hooks: ScreenHooks | null, now: number) {
  const { ctx } = ui;
  const playing = !!hooks?.getState().music;
  const track = hooks?.getTrack() ?? { index: 0, title: "lo-fi radio" };
  const total = hooks?.tracks().length ?? 1;
  card(ui, r, "now playing", C.magenta);
  // cover art (hue shifts per track)
  const ax = r.x + 28;
  const ay = r.y + 60;
  const g = ctx.createLinearGradient(ax, ay, ax + 84, ay + 84);
  g.addColorStop(0, `hsl(${285 + track.index * 37}, 80%, 66%)`);
  g.addColorStop(1, C.indigo);
  ui.roundRect(ax, ay, 84, 84, 18, g);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `700 38px ${F.display}`;
  ctx.textAlign = "center";
  ctx.fillText("♪", ax + 42, ay + 57);
  ctx.textAlign = "left";
  const tx = ax + 102;
  const maxW = r.x + r.w - 24 - tx;
  ctx.fillStyle = C.ink;
  ctx.font = `600 23px ${F.display}`;
  let title = track.title;
  while (ctx.measureText(title).width > maxW && title.length > 3) title = title.slice(0, -2);
  ctx.fillText(title === track.title ? title : title + "…", tx, ay + 28);
  ctx.fillStyle = C.muted;
  ctx.font = `400 18px ${F.body}`;
  ctx.fillText(`mark.fm · ${track.index + 1}/${total}`, tx, ay + 54);
  ctx.fillStyle = playing ? C.green : C.dim;
  ctx.font = `500 15px ${F.mono}`;
  ctx.fillText(playing ? "● LIVE" : "○ paused", tx, ay + 80);

  // controls: prev / play / next
  const size = 60;
  const py = r.y + r.h - 22 - size;
  const nx = r.x + r.w - 24 - 44;
  const px = nx - 10 - size;
  const bx = px - 10 - 44;
  const small = (x: number, dir: 1 | -1, act: () => void) =>
    ui.button(x, py + 8, 44, 44, (hov) => {
      ui.roundRect(x, py + 8, 44, 44, 22, hov ? "rgba(201,139,255,0.3)" : "rgba(150,160,230,0.1)");
      ctx.fillStyle = C.ink;
      const cx = x + 22;
      const cy = py + 30;
      ctx.beginPath();
      ctx.moveTo(cx - 8 * dir, cy - 9);
      ctx.lineTo(cx + 6 * dir, cy);
      ctx.lineTo(cx - 8 * dir, cy + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(dir === 1 ? cx + 7 : cx - 10, cy - 9, 3, 18);
    }, act);
  small(bx, -1, () => hooks?.prevTrack());
  ui.button(px, py, size, size, (hov) => {
    ctx.fillStyle = hov ? "#ffffff" : C.ink;
    ctx.beginPath();
    ctx.arc(px + size / 2, py + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b0e1c";
    if (playing) {
      ctx.fillRect(px + 21, py + 18, 7, 24);
      ctx.fillRect(px + 33, py + 18, 7, 24);
    } else {
      ctx.beginPath();
      ctx.moveTo(px + 24, py + 17);
      ctx.lineTo(px + 45, py + 30);
      ctx.lineTo(px + 24, py + 43);
      ctx.closePath();
      ctx.fill();
    }
  }, () => hooks?.toggleMusic());
  small(nx, 1, () => hooks?.nextTrack());

  // visualizer
  const beat = hooks?.getBeat() ?? 0;
  const vx = ax;
  const vy = r.y + r.h - 24;
  const vw = bx - 16 - vx;
  const n = Math.max(6, Math.floor(vw / 12));
  const bw = vw / n;
  for (let i = 0; i < n; i++) {
    const v = playing ? 0.18 + 0.5 * Math.abs(Math.sin(now / 260 + i * 0.9)) * (0.6 + beat) + 0.25 * Math.abs(Math.sin(now / 110 + i * 2.3)) : 0.06;
    const h = Math.min(1, v) * 46;
    ui.roundRect(vx + i * bw, vy - h, bw - 4, h, 2, i % 2 ? C.magenta : C.indigo);
  }
}

export function statsWidget(ui: UI, r: Rect, stats: { value: string; label: string }[]) {
  const { ctx } = ui;
  card(ui, r, "track record", C.amber);
  const items = stats.slice(0, 3);
  const cw = (r.w - 56) / Math.max(1, items.length);
  items.forEach((s, i) => {
    const x = r.x + 28 + i * cw;
    ctx.fillStyle = [C.indigo, C.cyan, C.magenta][i % 3];
    ctx.font = `700 64px ${F.display}`;
    ctx.fillText(s.value, x, r.y + 122);
    ctx.fillStyle = C.muted;
    ctx.font = `500 21px ${F.body}`;
    ctx.fillText(s.label, x, r.y + 160);
  });
}
