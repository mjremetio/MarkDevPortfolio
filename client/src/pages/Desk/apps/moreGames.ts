import { C, F, saveBest, type UI } from "./ui";
import { BOARD, Floaters, banner, gameOver, isGo, type Game, type Pt } from "./arcade";
import { award } from "../achievements";

/**
 * More original Arcade games: Bug Hunt, Pair Up, Packet Dodge, Minefield and
 * Tower. All mouse-first (the monitor is mostly clicked), with keyboard
 * shortcuts where they make sense.
 */

const inBoard = (p: Pt): p is { x: number; y: number } =>
  !!p && p.x >= BOARD.x && p.x <= BOARD.x + BOARD.w && p.y >= BOARD.y && p.y <= BOARD.y + BOARD.h;

function clipBoard(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 24);
  ctx.clip();
}

// ───────────────────────────── Bug Hunt ─────────────────────────────

type Critter = "bug" | "gold" | "feature";

class BugHunt implements Game {
  id = "bugs";
  score = 0;
  over = false;
  status = "Click the bugs · spare the green features";
  private readonly cols = 6;
  private readonly rows = 3;
  private slots: { kind: Critter | null; t: number; life: number; splat: number }[] = [];
  private time = 30;
  private spawnAcc = 0;
  private combo = 0;
  private fx = new Floaters();

  constructor() {
    this.reset();
  }

  private reset() {
    this.slots = Array.from({ length: this.cols * this.rows }, () => ({ kind: null, t: 0, life: 0, splat: -1 }));
    this.score = 0;
    this.over = false;
    this.time = 30;
    this.spawnAcc = 0;
    this.combo = 0;
    this.fx.clear();
    this.status = "Click the bugs · spare the green features";
  }

  private cell(i: number) {
    const cw = BOARD.w / this.cols;
    const ch = (BOARD.h - 80) / this.rows;
    const c = i % this.cols;
    const r = Math.floor(i / this.cols);
    return { x: BOARD.x + c * cw, y: BOARD.y + 80 + r * ch, w: cw, h: ch, cx: BOARD.x + c * cw + cw / 2, cy: BOARD.y + 80 + r * ch + ch / 2 + 10 };
  }

  private get mult() {
    return 1 + Math.floor(this.combo / 5);
  }

  private spawn() {
    const free = this.slots.map((s, i) => (s.kind || s.splat >= 0 ? -1 : i)).filter((i) => i >= 0);
    if (!free.length) return;
    const s = this.slots[free[(Math.random() * free.length) | 0]];
    const r = Math.random();
    const elapsed = 30 - this.time;
    s.kind = r < 0.12 ? "gold" : r < 0.32 ? "feature" : "bug";
    s.t = 0;
    s.life = s.kind === "gold" ? 0.85 : Math.max(0.8, 1.6 - elapsed * 0.027);
  }

  update(dt: number) {
    this.fx.update(dt);
    for (const s of this.slots) if (s.splat >= 0 && (s.splat += dt) > 0.45) s.splat = -1;
    if (this.over) return;
    this.time -= dt;
    if (this.time <= 0) {
      this.time = 0;
      this.over = true;
      this.status = saveBest(this.id, this.score) ? "New best! Click to play again" : "Click / Space to play again";
      return;
    }
    const elapsed = 30 - this.time;
    this.spawnAcc += dt;
    const every = Math.max(0.22, 0.5 - elapsed * 0.01);
    while (this.spawnAcc >= every) {
      this.spawnAcc -= every;
      this.spawn();
    }
    for (const s of this.slots) {
      if (!s.kind) continue;
      s.t += dt;
      if (s.t > s.life) {
        if (s.kind !== "feature") this.combo = 0; // a bug got away
        s.kind = null;
      }
    }
  }

  click(p: Pt) {
    if (this.over) return this.reset();
    if (!inBoard(p)) return;
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      const c = this.cell(i);
      if (!s.kind || Math.hypot(p.x - c.cx, p.y - c.cy) > 92) continue;
      if (s.kind === "feature") {
        this.score = Math.max(0, this.score - 25);
        this.combo = 0;
        this.fx.add(c.cx, c.cy - 60, "−25 that was a feature!", C.red);
      } else {
        this.combo++;
        const pts = (s.kind === "gold" ? 30 : 10) * this.mult;
        this.score += pts;
        this.fx.add(c.cx, c.cy - 60, `+${pts}`, s.kind === "gold" ? C.amber : C.green);
        s.splat = 0;
      }
      s.kind = null;
      return;
    }
    this.combo = 0;
  }

  key(e: KeyboardEvent) {
    if (this.over && isGo(e)) {
      this.reset();
      return true;
    }
    return false;
  }

  draw(ui: UI, now: number) {
    const { ctx } = ui;
    // timer bar + combo
    ui.roundRect(BOARD.x + 40, BOARD.y + 34, BOARD.w - 420, 12, 6, "rgba(150,160,230,0.12)");
    ui.roundRect(BOARD.x + 40, BOARD.y + 34, (BOARD.w - 420) * (this.time / 30), 12, 6, this.time < 6 ? C.red : C.cyan);
    ctx.fillStyle = C.ink;
    ctx.font = `600 30px ${F.mono}`;
    ctx.fillText(`${Math.ceil(this.time)}s`, BOARD.x + BOARD.w - 360, BOARD.y + 50);
    ctx.fillStyle = this.mult > 1 ? C.amber : C.dim;
    ctx.fillText(`combo x${this.mult}`, BOARD.x + BOARD.w - 240, BOARD.y + 50);

    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      const c = this.cell(i);
      // code-editor "hole"
      ui.roundRect(c.x + 14, c.y + 8, c.w - 28, c.h - 16, 20, "rgba(150,160,230,0.04)", C.line);
      ctx.fillStyle = C.dim;
      ctx.font = `500 17px ${F.mono}`;
      ctx.fillText(`L${String(i * 7 + 12).padStart(3, "0")}`, c.x + 32, c.y + 38);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.beginPath();
      ctx.ellipse(c.cx, c.cy + 48, 78, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      if (s.kind) {
        const pop = Math.min(1, s.t / 0.12) * Math.min(1, (s.life - s.t) / 0.12);
        const sc = Math.max(0, pop);
        if (s.kind === "feature") drawFeature(ui, c.cx, c.cy, sc);
        else drawBug(ui, c.cx, c.cy, sc, s.kind === "gold" ? C.amber : C.red, now);
      }
      if (s.splat >= 0) {
        const k = s.splat / 0.45;
        ctx.save();
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = C.green;
        for (let j = 0; j < 7; j++) {
          const a = (j / 7) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(c.cx + Math.cos(a) * 60 * k, c.cy + Math.sin(a) * 40 * k, 9 * (1 - k) + 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    this.fx.draw(ui);
    if (this.over) gameOver(ui, this.score, `${this.score} pts`, "Click / Space to play again", "Time's up");
  }
}

function drawBug(ui: UI, x: number, y: number, s: number, color: string, now: number) {
  if (s <= 0) return;
  const { ctx } = ui;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const wig = Math.sin(now / 60) * 5;
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 20, i * 16);
      ctx.lineTo(side * 48, i * 20 + (i === 0 ? wig : -wig) * side);
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(-8, -42);
  ctx.lineTo(-20, -62);
  ctx.moveTo(8, -42);
  ctx.lineTo(20, -62);
  ctx.stroke();
  ctx.strokeStyle = "#1a1020";
  ui.glow(0, 0, 70, color === C.amber ? "rgba(255,184,107,0.35)" : "rgba(255,107,138,0.25)");
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 4, 30, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a1020";
  ctx.beginPath();
  ctx.arc(0, -36, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.5, -26, 3, 66);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(-6, -38, 4, 0, Math.PI * 2);
  ctx.arc(6, -38, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFeature(ui: UI, x: number, y: number, s: number) {
  if (s <= 0) return;
  const { ctx } = ui;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ui.glow(0, 0, 70, "rgba(74,222,128,0.3)");
  ui.roundRect(-40, -40, 80, 80, 22, C.green);
  ctx.strokeStyle = "#06240f";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-18, 2);
  ctx.lineTo(-4, 16);
  ctx.lineTo(20, -14);
  ctx.stroke();
  ctx.restore();
}

// ───────────────────────────── Pair Up (memory) ─────────────────────────────

const PAIRS: [string, string, string][] = [
  ["JS", "#f7df1e", "#1a1a1a"],
  ["TS", "#3178c6", "#ffffff"],
  ["⚛", "#61dafb", "#0b0e1c"],
  ["Py", "#ffd43b", "#1e3a5f"],
  ["Go", "#00add8", "#ffffff"],
  ["CSS", "#7d7bff", "#ffffff"],
  ["SQL", "#ff9f43", "#1a1a1a"],
  ["Git", "#f05032", "#ffffff"],
  ["λ", "#c98bff", "#ffffff"],
  ["{ }", "#4ade80", "#0b0e1c"],
];

class PairUp implements Game {
  id = "memory";
  score = 0;
  over = false;
  status = "Flip two cards · match the pairs";
  private readonly cols = 5;
  private readonly rows = 4;
  private cards: { g: number; open: boolean; done: boolean; flip: number }[] = [];
  private first = -1;
  private second = -1;
  private hideIn = 0;
  private moves = 0;
  private elapsed = 0;
  private started = false;
  private matched = 0;
  private hover: Pt = null;

  constructor() {
    this.reset();
  }

  private reset() {
    const deck = PAIRS.flatMap((_, i) => [i, i]);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    this.cards = deck.map((g) => ({ g, open: false, done: false, flip: 0 }));
    this.first = this.second = -1;
    this.hideIn = 0;
    this.moves = 0;
    this.elapsed = 0;
    this.started = false;
    this.matched = 0;
    this.score = 0;
    this.over = false;
    this.status = "Flip two cards · match the pairs";
  }

  private rect(i: number) {
    const gap = 22;
    const w = (BOARD.w - 80 - gap * (this.cols - 1)) / this.cols;
    const h = (BOARD.h - 70 - gap * (this.rows - 1)) / this.rows;
    return { x: BOARD.x + 40 + (i % this.cols) * (w + gap), y: BOARD.y + 35 + Math.floor(i / this.cols) * (h + gap), w, h };
  }

  update(dt: number, ui: UI) {
    this.hover = ui.hover;
    if (this.started && !this.over) this.elapsed += dt;
    for (const c of this.cards) {
      const target = c.open || c.done ? 1 : 0;
      c.flip += Math.sign(target - c.flip) * Math.min(Math.abs(target - c.flip), dt * 6);
    }
    if (this.hideIn > 0 && (this.hideIn -= dt) <= 0) {
      this.cards[this.first].open = false;
      this.cards[this.second].open = false;
      this.first = this.second = -1;
    }
    if (!this.over) this.status = this.started ? `${this.moves} move${this.moves === 1 ? "" : "s"} · ${Math.floor(this.elapsed)}s · ${this.matched}/${PAIRS.length} pairs` : "Flip two cards · match the pairs";
  }

  click(p: Pt) {
    if (this.over) return this.reset();
    if (!inBoard(p) || this.second !== -1) return;
    const i = this.cards.findIndex((_, k) => {
      const r = this.rect(k);
      return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    });
    if (i < 0) return;
    const c = this.cards[i];
    if (c.open || c.done) return;
    c.open = true;
    this.started = true;
    if (this.first === -1) {
      this.first = i;
      return;
    }
    this.second = i;
    this.moves++;
    const a = this.cards[this.first];
    if (a.g === c.g) {
      a.done = c.done = true;
      this.matched++;
      this.score = this.matched * 50;
      this.first = this.second = -1;
      if (this.matched === PAIRS.length) {
        this.over = true;
        // fewer moves + less time = more points
        this.score = Math.max(100, 1500 - Math.max(0, this.moves - PAIRS.length) * 30 - Math.floor(this.elapsed) * 4);
        this.status = saveBest(this.id, this.score) ? "New best! Click to play again" : "Click / Space to play again";
      }
    } else this.hideIn = 0.75;
  }

  key(e: KeyboardEvent) {
    if (this.over && isGo(e)) {
      this.reset();
      return true;
    }
    return false;
  }

  draw(ui: UI) {
    const { ctx } = ui;
    this.cards.forEach((c, i) => {
      const r = this.rect(i);
      const sx = Math.abs(Math.cos(c.flip * Math.PI));
      const face = c.flip > 0.5;
      const hov = !face && !!this.hover && this.hover.x >= r.x && this.hover.x <= r.x + r.w && this.hover.y >= r.y && this.hover.y <= r.y + r.h;
      const cx = r.x + r.w / 2;
      ctx.save();
      ctx.translate(cx, r.y + r.h / 2);
      ctx.scale(Math.max(0.02, sx), 1);
      ctx.translate(-cx, -(r.y + r.h / 2));
      if (face) {
        const [label, bg, ink] = PAIRS[c.g];
        ui.roundRect(r.x, r.y, r.w, r.h, 22, c.done ? "rgba(22,27,54,0.6)" : C.panelHi, c.done ? "rgba(74,222,128,0.5)" : bg);
        ui.roundRect(cx - 48, r.y + r.h / 2 - 48, 96, 96, 26, bg);
        ctx.fillStyle = ink;
        ctx.font = `700 ${label.length > 2 ? 34 : 44}px ${F.display}`;
        ctx.textAlign = "center";
        ctx.fillText(label, cx, r.y + r.h / 2 + (label.length > 2 ? 12 : 16));
        ctx.textAlign = "left";
      } else {
        const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
        g.addColorStop(0, hov ? "#3a3f8f" : "#262a5e");
        g.addColorStop(1, hov ? "#1d5f66" : "#123a44");
        ui.roundRect(r.x, r.y, r.w, r.h, 22, g, hov ? C.cyan : C.lineStrong);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.font = `700 40px ${F.display}`;
        ctx.textAlign = "center";
        ctx.fillText("MR", cx, r.y + r.h / 2 + 14);
        ctx.textAlign = "left";
      }
      ctx.restore();
    });
    if (this.over) banner(ui, `Solved · ${this.score} pts`, `${this.moves} moves in ${Math.floor(this.elapsed)}s — click to play again`, C.green);
  }
}

// ───────────────────────────── Packet Dodge ─────────────────────────────

class PacketDodge implements Game {
  id = "dodge";
  score = 0;
  over = false;
  status = "Steer with the mouse (or arrows) · grab green packets";
  private stage: "ready" | "play" | "over" = "ready";
  private player = { x: BOARD.x + BOARD.w / 2, y: BOARD.y + BOARD.h / 2 };
  private target = { ...this.player };
  private hazards: { x: number; y: number; vx: number; vy: number; s: number; rot: number }[] = [];
  private orbs: { x: number; y: number; t: number }[] = [];
  private time = 0;
  private hazAcc = 0;
  private orbAcc = 0;
  private pickups = 0;
  private lastHover = "";
  private fx = new Floaters();

  private reset() {
    this.stage = "ready";
    this.over = false;
    this.hazards = [];
    this.orbs = [];
    this.time = 0;
    this.hazAcc = 0;
    this.orbAcc = 0;
    this.pickups = 0;
    this.score = 0;
    this.fx.clear();
    this.status = "Steer with the mouse (or arrows) · grab green packets";
  }

  private start() {
    if (this.stage === "over") return this.reset();
    if (this.stage === "ready") this.stage = "play";
  }

  update(dt: number, ui: UI) {
    this.fx.update(dt);
    const h = ui.hover;
    const sig = h ? `${h.x}|${h.y}` : "";
    if (inBoard(h) && sig !== this.lastHover) this.target = { x: h.x, y: h.y };
    this.lastHover = sig;
    const m = 30;
    this.target.x = Math.max(BOARD.x + m, Math.min(BOARD.x + BOARD.w - m, this.target.x));
    this.target.y = Math.max(BOARD.y + m, Math.min(BOARD.y + BOARD.h - m, this.target.y));
    if (this.stage === "over") return;
    const k = Math.min(1, dt * 14);
    this.player.x += (this.target.x - this.player.x) * k;
    this.player.y += (this.target.y - this.player.y) * k;
    if (this.stage !== "play") return;

    this.time += dt;
    this.hazAcc += dt;
    const every = Math.max(0.16, 0.65 - this.time * 0.011);
    while (this.hazAcc >= every) {
      this.hazAcc -= every;
      this.spawnHazard();
    }
    this.orbAcc += dt;
    if (this.orbAcc > 2) {
      this.orbAcc = 0;
      this.orbs.push({ x: BOARD.x + 80 + Math.random() * (BOARD.w - 160), y: BOARD.y + 80 + Math.random() * (BOARD.h - 160), t: 0 });
    }
    for (const o of this.hazards) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.rot += dt * 3;
    }
    this.hazards = this.hazards.filter((o) => o.x > BOARD.x - 120 && o.x < BOARD.x + BOARD.w + 120 && o.y > BOARD.y - 120 && o.y < BOARD.y + BOARD.h + 120);
    for (const o of this.orbs) o.t += dt;
    this.orbs = this.orbs.filter((o) => {
      if (Math.hypot(o.x - this.player.x, o.y - this.player.y) < 40) {
        this.pickups++;
        this.fx.add(o.x, o.y - 20, "+50", C.green);
        return false;
      }
      return o.t < 6;
    });
    this.score = Math.floor(this.time * 10) + this.pickups * 50;
    if (this.hazards.some((o) => Math.hypot(o.x - this.player.x, o.y - this.player.y) < o.s * 0.7 + 16)) {
      this.stage = "over";
      this.over = true;
      this.status = saveBest(this.id, this.score) ? "New best! Click to retry" : "Click / Space to retry";
    }
  }

  private spawnHazard() {
    const side = (Math.random() * 4) | 0;
    let x = 0;
    let y = 0;
    if (side === 0) (x = BOARD.x - 40), (y = BOARD.y + Math.random() * BOARD.h);
    else if (side === 1) (x = BOARD.x + BOARD.w + 40), (y = BOARD.y + Math.random() * BOARD.h);
    else if (side === 2) (x = BOARD.x + Math.random() * BOARD.w), (y = BOARD.y - 40);
    else (x = BOARD.x + Math.random() * BOARD.w), (y = BOARD.y + BOARD.h + 40);
    const aim = Math.atan2(this.player.y - y, this.player.x - x) + (Math.random() - 0.5) * 0.5;
    const sp = 280 + this.time * 9 + Math.random() * 80;
    this.hazards.push({ x, y, vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp, s: 22 + Math.random() * 16, rot: Math.random() * 6 });
  }

  click() {
    this.start();
  }

  key(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    const step = 90;
    if (k === "arrowleft" || k === "a") this.target.x -= step;
    else if (k === "arrowright" || k === "d") this.target.x += step;
    else if (k === "arrowup" || k === "w") this.target.y -= step;
    else if (k === "arrowdown" || k === "s") this.target.y += step;
    else if (isGo(e)) this.start();
    else return false;
    if (this.stage === "ready" && !isGo(e)) this.stage = "play";
    return true;
  }

  draw(ui: UI, now: number) {
    const { ctx } = ui;
    ctx.save();
    clipBoard(ctx);
    ctx.strokeStyle = "rgba(150,160,230,0.06)";
    ctx.lineWidth = 1;
    const off = (now / 40) % 64;
    for (let x = BOARD.x - 64 + off; x < BOARD.x + BOARD.w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, BOARD.y);
      ctx.lineTo(x, BOARD.y + BOARD.h);
      ctx.stroke();
    }
    for (let y = BOARD.y; y < BOARD.y + BOARD.h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(BOARD.x, y);
      ctx.lineTo(BOARD.x + BOARD.w, y);
      ctx.stroke();
    }
    for (const o of this.orbs) {
      const a = o.t > 5 ? (Math.sin(now / 50) > 0 ? 1 : 0.3) : 1;
      ctx.globalAlpha = a;
      ui.glow(o.x, o.y, 44, "rgba(74,222,128,0.4)");
      ui.roundRect(o.x - 14, o.y - 14, 28, 28, 8, C.green);
      ctx.globalAlpha = 1;
    }
    for (const o of this.hazards) {
      ui.glow(o.x, o.y, o.s * 2, "rgba(255,107,138,0.3)");
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.rot);
      ui.roundRect(-o.s / 2, -o.s / 2, o.s, o.s, 6, C.red);
      ctx.restore();
    }
    const p = this.player;
    ui.glow(p.x, p.y, 60, "rgba(87,236,221,0.35)");
    ctx.strokeStyle = C.cyan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
    this.fx.draw(ui);
    ctx.fillStyle = C.muted;
    ctx.font = `500 26px ${F.mono}`;
    ctx.fillText(`uptime ${this.time.toFixed(1)}s   packets ${this.pickups}`, BOARD.x + 36, BOARD.y + 48);
    ctx.restore();
    if (this.stage === "ready") banner(ui, "Packet Dodge", "Click to start · dodge the red packets, grab the green ones", C.cyan);
    if (this.stage === "over") gameOver(ui, this.score, `${this.score} pts · ${this.time.toFixed(1)}s`, "Click / Space to retry", "Connection lost");
  }
}

// ───────────────────────────── Minefield ─────────────────────────────

const NUM_COLORS = ["", "#57ecdd", "#4ade80", "#ffb86b", "#c98bff", "#ff6b8a", "#7d7bff", "#f2f4ff", "#a9b2da"];

class Minefield implements Game {
  id = "mines";
  score = 0;
  over = false;
  status = "Click to reveal · F (or ⚑ mode) to flag";
  private readonly cols = 18;
  private readonly rows = 9;
  private readonly mines = 26;
  private grid: { mine: boolean; open: boolean; flag: boolean; n: number }[] = [];
  private generated = false;
  private flagMode = false;
  private elapsed = 0;
  private won = false;
  private boom = -1;
  private hover: Pt = null;
  private readonly size: number;
  private readonly ox: number;
  private readonly oy: number;

  constructor() {
    this.size = Math.floor(Math.min((BOARD.w - 60) / this.cols, (BOARD.h - 100) / this.rows));
    this.ox = BOARD.x + (BOARD.w - this.size * this.cols) / 2;
    this.oy = BOARD.y + 76;
    this.reset();
  }

  get pad() {
    return [{ label: this.flagMode ? "⚑" : "↓", act: () => (this.flagMode = !this.flagMode) }];
  }

  private reset() {
    this.grid = Array.from({ length: this.cols * this.rows }, () => ({ mine: false, open: false, flag: false, n: 0 }));
    this.generated = false;
    this.elapsed = 0;
    this.won = false;
    this.over = false;
    this.boom = -1;
    this.score = 0;
    this.status = "Click to reveal · F (or ⚑ mode) to flag";
  }

  private neighbors(i: number) {
    const x = i % this.cols;
    const y = Math.floor(i / this.cols);
    const out: number[] = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < this.cols && ny < this.rows) out.push(ny * this.cols + nx);
      }
    return out;
  }

  /** Mines are placed on the first click so it's always safe. */
  private generate(safe: number) {
    const keep = new Set([safe, ...this.neighbors(safe)]);
    let placed = 0;
    while (placed < this.mines) {
      const i = (Math.random() * this.grid.length) | 0;
      if (keep.has(i) || this.grid[i].mine) continue;
      this.grid[i].mine = true;
      placed++;
    }
    this.grid.forEach((c, i) => (c.n = this.neighbors(i).filter((j) => this.grid[j].mine).length));
    this.generated = true;
  }

  private idxAt(p: Pt) {
    if (!p) return -1;
    const x = Math.floor((p.x - this.ox) / this.size);
    const y = Math.floor((p.y - this.oy) / this.size);
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows ? y * this.cols + x : -1;
  }

  private reveal(i: number) {
    const c = this.grid[i];
    if (c.open || c.flag) return;
    if (!this.generated) this.generate(i);
    if (c.mine) {
      this.boom = i;
      this.grid.forEach((g) => g.mine && (g.open = true));
      return this.finish(false);
    }
    const stack = [i];
    while (stack.length) {
      const j = stack.pop()!;
      const g = this.grid[j];
      if (g.open || g.flag) continue;
      g.open = true;
      if (g.n === 0) stack.push(...this.neighbors(j));
    }
    const safeOpen = this.grid.filter((g) => g.open && !g.mine).length;
    this.score = safeOpen * 5;
    if (safeOpen === this.grid.length - this.mines) this.finish(true);
  }

  private finish(won: boolean) {
    this.over = true;
    this.won = won;
    if (won) {
      this.score += 500 + Math.max(0, 300 - Math.floor(this.elapsed)) * 2;
      award("sweeper");
    }
    this.status = saveBest(this.id, this.score) ? "New best! Click to play again" : "Click / Space to play again";
  }

  private toggleFlag(i: number) {
    const c = this.grid[i];
    if (!c.open) c.flag = !c.flag;
  }

  update(dt: number, ui: UI) {
    this.hover = ui.hover;
    if (this.generated && !this.over) this.elapsed += dt;
  }

  click(p: Pt) {
    if (this.over) return this.reset();
    const i = this.idxAt(p);
    if (i < 0) return;
    if (this.flagMode) this.toggleFlag(i);
    else this.reveal(i);
  }

  key(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (this.over && isGo(e)) this.reset();
    else if (k === "f") {
      const i = this.idxAt(this.hover);
      if (i >= 0 && !this.over) this.toggleFlag(i);
    } else if (k === " ") this.flagMode = !this.flagMode;
    else return false;
    return true;
  }

  draw(ui: UI) {
    const { ctx } = ui;
    const flags = this.grid.filter((g) => g.flag).length;
    ctx.fillStyle = C.muted;
    ctx.font = `500 28px ${F.mono}`;
    ctx.fillText(`mines ${this.mines - flags}   time ${Math.floor(this.elapsed)}s   mode ${this.flagMode ? "flag ⚑" : "dig"}`, BOARD.x + 36, BOARD.y + 50);
    const hi = this.over ? -1 : this.idxAt(this.hover);
    const s = this.size;
    this.grid.forEach((c, i) => {
      const x = this.ox + (i % this.cols) * s;
      const y = this.oy + Math.floor(i / this.cols) * s;
      if (c.open) {
        ui.roundRect(x + 2, y + 2, s - 4, s - 4, 8, i === this.boom ? "rgba(255,107,138,0.6)" : "rgba(150,160,230,0.05)");
        if (c.mine) {
          ctx.fillStyle = i === this.boom ? "#fff" : C.red;
          ctx.beginPath();
          ctx.arc(x + s / 2, y + s / 2, s * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 4;
          for (let a = 0; a < 4; a++) {
            const r = (a * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(x + s / 2 - Math.cos(r) * s * 0.32, y + s / 2 - Math.sin(r) * s * 0.32);
            ctx.lineTo(x + s / 2 + Math.cos(r) * s * 0.32, y + s / 2 + Math.sin(r) * s * 0.32);
            ctx.stroke();
          }
        } else if (c.n) {
          ctx.fillStyle = NUM_COLORS[c.n];
          ctx.font = `700 ${Math.round(s * 0.48)}px ${F.display}`;
          ctx.textAlign = "center";
          ctx.fillText(String(c.n), x + s / 2, y + s * 0.66);
          ctx.textAlign = "left";
        }
      } else {
        const g = ctx.createLinearGradient(x, y, x, y + s);
        g.addColorStop(0, i === hi ? "#3d4290" : "#2a2f66");
        g.addColorStop(1, i === hi ? "#2c3170" : "#1d2149");
        ui.roundRect(x + 2, y + 2, s - 4, s - 4, 10, g, i === hi ? C.indigo : undefined);
        if (c.flag) {
          ctx.fillStyle = C.ink;
          ctx.fillRect(x + s * 0.42, y + s * 0.22, 4, s * 0.56);
          ctx.fillStyle = this.over && !c.mine ? C.dim : C.amber;
          ctx.beginPath();
          ctx.moveTo(x + s * 0.46, y + s * 0.22);
          ctx.lineTo(x + s * 0.74, y + s * 0.34);
          ctx.lineTo(x + s * 0.46, y + s * 0.47);
          ctx.closePath();
          ctx.fill();
        }
      }
    });
    if (this.over)
      banner(
        ui,
        this.won ? `Cleared · ${this.score} pts` : "Boom 💥",
        this.won ? `${Math.floor(this.elapsed)}s — click to play again` : `${this.score} pts — click to try again`,
        this.won ? C.green : C.red,
      );
  }
}

// ───────────────────────────── Tower ─────────────────────────────

class Tower implements Game {
  id = "tower";
  score = 0;
  over = false;
  status = "Click / Space to drop · line them up";
  private readonly bh = 46;
  private readonly baseW = 520;
  private stack: { x: number; w: number }[] = [];
  private moving = { x: 0, w: 0, dir: 1 };
  private speed = 520;
  private streak = 0;
  private cam = 0;
  private chips: { x: number; y: number; w: number; vy: number; level: number }[] = [];
  private flash = 0;
  pad = [{ label: "▼", act: () => this.drop() }];

  constructor() {
    this.reset();
  }

  private reset() {
    this.stack = [{ x: BOARD.x + (BOARD.w - this.baseW) / 2, w: this.baseW }];
    this.speed = 520;
    this.streak = 0;
    this.cam = 0;
    this.chips = [];
    this.score = 0;
    this.over = false;
    this.status = "Click / Space to drop · line them up";
    this.next();
  }

  private next() {
    const top = this.stack[this.stack.length - 1];
    const fromLeft = this.stack.length % 2 === 1;
    this.moving = { x: fromLeft ? BOARD.x + 20 : BOARD.x + BOARD.w - 20 - top.w, w: top.w, dir: fromLeft ? 1 : -1 };
  }

  private levelY(level: number) {
    return BOARD.y + BOARD.h - 30 - (level + 1) * this.bh + this.cam * this.bh;
  }

  private drop() {
    if (this.over) return this.reset();
    const top = this.stack[this.stack.length - 1];
    const m = this.moving;
    const level = this.stack.length;
    const left = Math.max(m.x, top.x);
    const right = Math.min(m.x + m.w, top.x + top.w);
    const ov = right - left;
    if (ov <= 0) {
      this.chips.push({ x: m.x, y: this.levelY(level), w: m.w, vy: 0, level });
      this.over = true;
      this.status = saveBest(this.id, this.score) ? "New best! Click to rebuild" : "Click / Space to rebuild";
      return;
    }
    if (Math.abs(m.x - top.x) < 9) {
      // perfect — keep the width, and grow it back on a streak
      this.streak++;
      const w = this.streak >= 3 ? Math.min(this.baseW, top.w + 16) : top.w;
      this.stack.push({ x: top.x - (w - top.w) / 2, w });
      this.score += 20;
      this.flash = 1;
    } else {
      this.streak = 0;
      const chipX = m.x < top.x ? m.x : right;
      this.chips.push({ x: chipX, y: this.levelY(level), w: m.w - ov, vy: 0, level });
      this.stack.push({ x: left, w: ov });
    }
    this.score += 10;
    this.speed = Math.min(1250, this.speed + 16);
    this.next();
  }

  update(dt: number) {
    this.flash = Math.max(0, this.flash - dt * 2);
    for (const c of this.chips) {
      c.vy += 2600 * dt;
      c.y += c.vy * dt;
    }
    this.chips = this.chips.filter((c) => c.y < BOARD.y + BOARD.h + 200);
    const want = Math.max(0, this.stack.length - 9);
    this.cam += (want - this.cam) * Math.min(1, dt * 6);
    if (this.over) return;
    const m = this.moving;
    m.x += m.dir * this.speed * dt;
    if (m.x < BOARD.x + 20) (m.x = BOARD.x + 20), (m.dir = 1);
    if (m.x + m.w > BOARD.x + BOARD.w - 20) (m.x = BOARD.x + BOARD.w - 20 - m.w), (m.dir = -1);
  }

  click() {
    this.drop();
  }

  key(e: KeyboardEvent) {
    if (isGo(e) || e.key === "ArrowDown") {
      this.drop();
      return true;
    }
    return false;
  }

  private block(ui: UI, x: number, y: number, w: number, level: number) {
    const hue = (200 + level * 11) % 360;
    ui.roundRect(x, y, w, this.bh - 4, 8, `hsl(${hue}, 72%, 58%)`);
    ui.roundRect(x, y, w, 10, 5, `hsl(${hue}, 85%, 74%)`);
  }

  draw(ui: UI) {
    const { ctx } = ui;
    ctx.save();
    clipBoard(ctx);
    this.stack.forEach((b, i) => this.block(ui, b.x, this.levelY(i), b.w, i));
    if (!this.over) this.block(ui, this.moving.x, this.levelY(this.stack.length), this.moving.w, this.stack.length);
    for (const c of this.chips) {
      ctx.globalAlpha = 0.8;
      this.block(ui, c.x, c.y, c.w, c.level);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.fillStyle = C.ink;
    ctx.font = `700 64px ${F.display}`;
    ctx.fillText(String(this.stack.length - 1), BOARD.x + 40, BOARD.y + 86);
    ctx.fillStyle = C.dim;
    ctx.font = `500 22px ${F.mono}`;
    ctx.fillText("FLOORS", BOARD.x + 44, BOARD.y + 118);
    if (this.flash > 0) {
      ctx.globalAlpha = this.flash;
      ctx.fillStyle = C.amber;
      ctx.font = `700 46px ${F.display}`;
      ctx.textAlign = "center";
      ctx.fillText(this.streak >= 3 ? `Perfect x${this.streak}!` : "Perfect!", BOARD.x + BOARD.w / 2, BOARD.y + 90);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    }
    if (this.over) banner(ui, `${this.stack.length - 1} floors · ${this.score} pts`, "Click / Space to rebuild", C.cyan);
  }
}

export const MORE_GAMES: Record<string, () => Game> = {
  bugs: () => new BugHunt(),
  memory: () => new PairUp(),
  dodge: () => new PacketDodge(),
  mines: () => new Minefield(),
  tower: () => new Tower(),
};
