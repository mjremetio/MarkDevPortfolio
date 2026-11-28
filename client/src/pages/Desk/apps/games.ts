import { AREA, C, F, loadBest, saveBest, type ScreenApp, type UI } from "./ui";
import { Shooter } from "./shooter";
import { BOARD, HUD, gameOver, type Game, type Pt } from "./arcade";
import { MORE_GAMES } from "./moreGames";
import { collect } from "../achievements";

/**
 * The Arcade: Snake and Bricks live here; Bug Hunt, Pair Up, Packet Dodge,
 * Minefield and Tower are in moreGames.ts. Each draws into the board rect on
 * the left; the right column is a shared HUD with score, best and on-screen
 * controls (mouse/touch friendly).
 */

// ───────────────────────────── Snake ─────────────────────────────

class Snake implements Game {
  id = "snake";
  score = 0;
  over = false;
  status = "Arrows / WASD to steer";
  private cell = 36;
  private cols = Math.floor(BOARD.w / 36);
  private rows = Math.floor(BOARD.h / 36);
  private body: { x: number; y: number }[] = [];
  private dir = { x: 1, y: 0 };
  private queue: { x: number; y: number }[] = [];
  private food = { x: 0, y: 0 };
  private acc = 0;
  private stepMs = 120;
  pad = [
    { label: "↑", act: () => this.turn(0, -1) },
    { label: "←", act: () => this.turn(-1, 0) },
    { label: "↓", act: () => this.turn(0, 1) },
    { label: "→", act: () => this.turn(1, 0) },
  ];

  constructor() {
    this.reset();
  }

  private reset() {
    const cy = Math.floor(this.rows / 2);
    this.body = [{ x: 8, y: cy }, { x: 7, y: cy }, { x: 6, y: cy }];
    this.dir = { x: 1, y: 0 };
    this.queue = [];
    this.score = 0;
    this.over = false;
    this.stepMs = 120;
    this.placeFood();
  }

  private placeFood() {
    do {
      this.food = { x: (Math.random() * this.cols) | 0, y: (Math.random() * this.rows) | 0 };
    } while (this.body.some((b) => b.x === this.food.x && b.y === this.food.y));
  }

  private turn(x: number, y: number) {
    if (this.over) return;
    const last = this.queue[this.queue.length - 1] ?? this.dir;
    if (last.x === -x && last.y === -y) return;
    if (last.x === x && last.y === y) return;
    if (this.queue.length < 3) this.queue.push({ x, y });
  }

  key(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (k === "arrowup" || k === "w") this.turn(0, -1);
    else if (k === "arrowdown" || k === "s") this.turn(0, 1);
    else if (k === "arrowleft" || k === "a") this.turn(-1, 0);
    else if (k === "arrowright" || k === "d") this.turn(1, 0);
    else if ((k === " " || k === "enter") && this.over) this.reset();
    else return false;
    return true;
  }

  click() {
    if (this.over) this.reset();
  }

  update(dt: number) {
    if (this.over) return;
    this.acc += dt * 1000;
    while (this.acc >= this.stepMs) {
      this.acc -= this.stepMs;
      if (this.queue.length) this.dir = this.queue.shift()!;
      const head = { x: this.body[0].x + this.dir.x, y: this.body[0].y + this.dir.y };
      const hitWall = head.x < 0 || head.y < 0 || head.x >= this.cols || head.y >= this.rows;
      if (hitWall || this.body.some((b) => b.x === head.x && b.y === head.y)) {
        this.over = true;
        this.status = saveBest(this.id, this.score) ? "New best! Space to retry" : "Space / click to retry";
        return;
      }
      this.body.unshift(head);
      if (head.x === this.food.x && head.y === this.food.y) {
        this.score += 10;
        this.stepMs = Math.max(62, this.stepMs - 2.5);
        this.placeFood();
      } else this.body.pop();
      this.status = "Arrows / WASD to steer";
    }
  }

  draw(ui: UI, now: number) {
    const { ctx } = ui;
    const ox = BOARD.x + (BOARD.w - this.cols * this.cell) / 2;
    const oy = BOARD.y + (BOARD.h - this.rows * this.cell) / 2;
    ctx.fillStyle = "rgba(150,160,230,0.05)";
    for (let x = 0; x < this.cols; x++) for (let y = 0; y < this.rows; y++) if ((x + y) % 2 === 0) ctx.fillRect(ox + x * this.cell, oy + y * this.cell, this.cell, this.cell);
    // food
    const pulse = 0.8 + 0.2 * Math.sin(now / 160);
    const fx = ox + this.food.x * this.cell + this.cell / 2;
    const fy = oy + this.food.y * this.cell + this.cell / 2;
    ui.glow(fx, fy, 50, "rgba(201,139,255,0.35)");
    ctx.fillStyle = C.magenta;
    ctx.beginPath();
    ctx.arc(fx, fy, (this.cell / 2 - 6) * pulse, 0, Math.PI * 2);
    ctx.fill();
    // snake
    const n = this.body.length;
    this.body.forEach((b, i) => {
      const t = i / Math.max(1, n - 1);
      ui.roundRect(ox + b.x * this.cell + 3, oy + b.y * this.cell + 3, this.cell - 6, this.cell - 6, i === 0 ? 12 : 8, `hsl(${245 - t * 75}, 85%, ${68 - t * 10}%)`);
    });
    const h = this.body[0];
    ctx.fillStyle = "#0b0e1c";
    const ex = ox + h.x * this.cell + this.cell / 2 + this.dir.x * 6;
    const ey = oy + h.y * this.cell + this.cell / 2 + this.dir.y * 6;
    ctx.beginPath();
    ctx.arc(ex - this.dir.y * 7, ey - this.dir.x * 7, 4, 0, Math.PI * 2);
    ctx.arc(ex + this.dir.y * 7, ey + this.dir.x * 7, 4, 0, Math.PI * 2);
    ctx.fill();
    if (this.over) gameOver(ui, this.score);
  }
}

// ───────────────────────────── Bricks ─────────────────────────────

class Bricks implements Game {
  id = "bricks";
  score = 0;
  over = false;
  status = "Move the mouse · click to launch";
  private lives = 3;
  private level = 1;
  private paddle = { x: BOARD.x + BOARD.w / 2, w: 200 };
  private ball = { x: 0, y: 0, vx: 0, vy: 0, r: 13, stuck: true };
  private bricks: { x: number; y: number; w: number; h: number; hp: number; color: string }[] = [];
  private keys = { left: false, right: false };
  private readonly py = BOARD.y + BOARD.h - 54;
  private lastHoverX = -1;
  pad = [
    { label: "◀", act: () => (this.paddle.x -= 120) },
    { label: "●", act: () => this.click() },
    { label: "▶", act: () => (this.paddle.x += 120) },
  ];

  constructor() {
    this.build();
  }

  private build() {
    const cols = 12;
    const rows = 6;
    const gap = 10;
    const bw = (BOARD.w - 80 - gap * (cols - 1)) / cols;
    const colors = [C.magenta, "#a48bff", C.indigo, "#4aa8ff", C.cyan, C.green];
    this.bricks = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        this.bricks.push({ x: BOARD.x + 40 + c * (bw + gap), y: BOARD.y + 60 + r * 40, w: bw, h: 30, hp: r < 2 && this.level > 1 ? 2 : 1, color: colors[r] });
    this.ball.stuck = true;
  }

  key(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") this.keys.left = true;
    else if (k === "arrowright" || k === "d") this.keys.right = true;
    else if (k === " " || k === "enter" || k === "arrowup") this.click();
    else return false;
    window.setTimeout(() => (this.keys.left = this.keys.right = false), 140);
    return true;
  }

  click() {
    if (this.over) {
      this.score = 0;
      this.lives = 3;
      this.level = 1;
      this.over = false;
      this.build();
      return;
    }
    if (this.ball.stuck) {
      const sp = 760 + this.level * 70;
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6;
      this.ball.vx = Math.cos(a) * sp;
      this.ball.vy = Math.sin(a) * sp;
      this.ball.stuck = false;
    }
  }

  update(dt: number, ui: UI) {
    if (this.over) return;
    // follow the mouse only when it actually moves, so arrow keys still work
    if (ui.hover && ui.hover.x !== this.lastHoverX && ui.hover.y > BOARD.y && ui.hover.x < BOARD.x + BOARD.w) {
      this.lastHoverX = ui.hover.x;
      this.paddle.x = ui.hover.x;
    }
    if (this.keys.left) this.paddle.x -= 1100 * dt;
    if (this.keys.right) this.paddle.x += 1100 * dt;
    const half = this.paddle.w / 2;
    this.paddle.x = Math.max(BOARD.x + half, Math.min(BOARD.x + BOARD.w - half, this.paddle.x));
    const b = this.ball;
    if (b.stuck) {
      b.x = this.paddle.x;
      b.y = this.py - b.r - 2;
      return;
    }
    // sub-step so a fast ball can't tunnel through a brick
    const steps = Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 10);
    for (let s = 0; s < steps; s++) this.step(dt / steps);
  }

  private step(dt: number) {
    const b = this.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < BOARD.x + b.r) (b.x = BOARD.x + b.r), (b.vx = Math.abs(b.vx));
    if (b.x > BOARD.x + BOARD.w - b.r) (b.x = BOARD.x + BOARD.w - b.r), (b.vx = -Math.abs(b.vx));
    if (b.y < BOARD.y + b.r) (b.y = BOARD.y + b.r), (b.vy = Math.abs(b.vy));
    // paddle
    if (b.vy > 0 && b.y + b.r >= this.py && b.y + b.r <= this.py + 24 && Math.abs(b.x - this.paddle.x) <= this.paddle.w / 2 + b.r) {
      const off = (b.x - this.paddle.x) / (this.paddle.w / 2);
      const sp = Math.hypot(b.vx, b.vy) * 1.01;
      const a = -Math.PI / 2 + off * 1.05;
      b.vx = Math.cos(a) * sp;
      b.vy = Math.sin(a) * sp;
      b.y = this.py - b.r;
    }
    // bricks
    for (const br of this.bricks) {
      if (br.hp <= 0) continue;
      const nx = Math.max(br.x, Math.min(b.x, br.x + br.w));
      const ny = Math.max(br.y, Math.min(b.y, br.y + br.h));
      if ((b.x - nx) ** 2 + (b.y - ny) ** 2 > b.r * b.r) continue;
      const overlapX = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
      const overlapY = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
      if (overlapX < overlapY) b.vx = -b.vx;
      else b.vy = -b.vy;
      br.hp--;
      this.score += br.hp <= 0 ? 10 * this.level : 5;
      break;
    }
    if (this.bricks.every((br) => br.hp <= 0)) {
      this.level++;
      this.status = `Level ${this.level}!`;
      this.build();
    }
    // missed
    if (b.y > BOARD.y + BOARD.h + 30) {
      this.lives--;
      b.stuck = true;
      if (this.lives <= 0) {
        this.over = true;
        this.status = saveBest(this.id, this.score) ? "New best! Click to retry" : "Click / Space to retry";
      } else this.status = `${this.lives} ${this.lives === 1 ? "life" : "lives"} left · click to launch`;
    }
  }

  draw(ui: UI) {
    const { ctx } = ui;
    for (const br of this.bricks) {
      if (br.hp <= 0) continue;
      ui.roundRect(br.x, br.y, br.w, br.h, 8, br.color);
      if (br.hp > 1) ui.roundRect(br.x + 4, br.y + 4, br.w - 8, br.h - 8, 6, undefined, "rgba(255,255,255,0.7)");
    }
    const pg = ctx.createLinearGradient(this.paddle.x - this.paddle.w / 2, 0, this.paddle.x + this.paddle.w / 2, 0);
    pg.addColorStop(0, C.indigo);
    pg.addColorStop(1, C.cyan);
    ui.roundRect(this.paddle.x - this.paddle.w / 2, this.py, this.paddle.w, 20, 10, pg);
    ui.glow(this.ball.x, this.ball.y, 46, "rgba(87,236,221,0.3)");
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.muted;
    ctx.font = `500 24px ${F.mono}`;
    ctx.fillText(`${"♥ ".repeat(Math.max(0, this.lives))}  level ${this.level}`, BOARD.x + 40, BOARD.y + 38);
    if (this.over) gameOver(ui, this.score);
  }
}

// ───────────────────────────── launcher ─────────────────────────────

export const CATALOG = [
  { id: "fps", name: "Breach 3D", blurb: "Tactical FPS: clear the outpost, round by round.", controls: "WASD · mouse · R", unit: "pts", color: "#e8a24a" },
  { id: "snake", name: "Snake", blurb: "Eat, grow, don't bite yourself.", controls: "Arrows / WASD", unit: "pts", color: C.green },
  { id: "bricks", name: "Bricks", blurb: "Bounce the ball, clear the wall.", controls: "Mouse · click", unit: "pts", color: C.indigo },
  { id: "bugs", name: "Bug Hunt", blurb: "Squash bugs, spare the features. 30s.", controls: "Mouse", unit: "pts", color: C.red },
  { id: "memory", name: "Pair Up", blurb: "Match the tech logos in few moves.", controls: "Mouse", unit: "pts", color: C.magenta },
  { id: "dodge", name: "Packet Dodge", blurb: "Dodge red packets, grab green ones.", controls: "Mouse / arrows", unit: "pts", color: C.cyan },
  { id: "mines", name: "Minefield", blurb: "Clear the grid without a boom.", controls: "Mouse · F flags", unit: "pts", color: C.amber },
  { id: "tower", name: "Tower", blurb: "Stack the floors. Perfect drops grow.", controls: "Click / Space", unit: "pts", color: "#4aa8ff" },
  { id: "type", name: "Typing Test", blurb: "15/30/60s runs. Export your score.", controls: "Keyboard · app", unit: "wpm", color: "#ffd479" },
];

export const GAME_IDS = CATALOG.map((g) => g.id);

export class GamesApp implements ScreenApp {
  private game: Game | null = null;
  private paused = false;
  private openTyping: () => void;
  private typingBest: () => number;

  constructor(openTyping: () => void, typingBest: () => number) {
    this.openTyping = openTyping;
    this.typingBest = typingBest;
  }

  fps() {
    return this.game && !this.paused ? (this.game.fps ?? 40) : 2;
  }

  onShow() {
    this.paused = false;
  }

  onHide() {
    this.paused = true;
    this.game?.release?.();
  }

  keyUp(e: KeyboardEvent) {
    this.game?.keyUp?.(e);
  }

  start(id: string) {
    if (CATALOG.some((g) => g.id === id)) collect("games", id, CATALOG.length, "arcade");
    this.game?.release?.();
    if (id === "fps") this.game = new Shooter();
    else if (id === "snake") this.game = new Snake();
    else if (id === "bricks") this.game = new Bricks();
    else if (MORE_GAMES[id]) this.game = MORE_GAMES[id]();
    else if (id === "type") {
      this.openTyping();
      return true;
    } else return false;
    this.paused = false;
    return true;
  }

  key(e: KeyboardEvent) {
    if (!this.game) {
      const n = e.key === "0" ? 10 : parseInt(e.key, 10);
      if (n >= 1 && n <= CATALOG.length) {
        this.start(CATALOG[n - 1].id);
        return true;
      }
      return false;
    }
    if (e.key === "Escape") {
      this.game.release?.();
      this.game = null;
      return true;
    }
    return this.game.key(e);
  }

  private last = 0;
  /** Last pointer position in native coords — click actions run after drawing. */
  private mouse: Pt = null;
  draw(ui: UI, now: number) {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    if (ui.hover) this.mouse = { ...ui.hover };
    if (!this.game) return this.drawMenu(ui);
    const g = this.game;
    if (!this.paused) g.update(dt, ui);

    ui.roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 24, "rgba(6, 8, 18, 0.85)", C.line);
    ui.button(BOARD.x, BOARD.y, BOARD.w, BOARD.h, () => {}, () => g.click(this.mouse));
    g.draw(ui, now);
    this.drawHud(ui, g);
  }

  private drawHud(ui: UI, g: Game) {
    const { ctx } = ui;
    const meta = CATALOG.find((c) => c.id === g.id)!;
    const best = loadBest()[g.id] ?? 0;
    ui.roundRect(HUD.x, HUD.y, HUD.w, HUD.h, 24, C.panel, C.line);
    const x = HUD.x + 36;
    ctx.fillStyle = meta.color;
    ctx.font = `500 22px ${F.mono}`;
    ctx.fillText("// now playing", x, HUD.y + 56);
    ctx.fillStyle = C.ink;
    ctx.font = `700 52px ${F.display}`;
    ctx.fillText(meta.name, x, HUD.y + 118);

    const stat = (label: string, value: string, sx: number, y: number, color: string) => {
      ctx.fillStyle = C.dim;
      ctx.font = `500 20px ${F.mono}`;
      ctx.fillText(label, sx, y);
      ctx.fillStyle = color;
      ctx.font = `700 52px ${F.display}`;
      ctx.fillText(value, sx, y + 54);
    };
    const unit = meta.unit === "wpm" ? " (WPM)" : "";
    stat(`SCORE${unit}`, String(g.score), x, HUD.y + 180, C.ink);
    stat(`BEST${unit}`, String(Math.max(best, g.over ? g.score : 0)), x + (HUD.w - 72) / 2, HUD.y + 180, meta.color);
    ctx.fillStyle = C.muted;
    ctx.font = `400 22px ${F.body}`;
    ui.wrapped(g.status, x, HUD.y + 288, HUD.w - 72, 30, 2);

    // on-screen pad
    if (g.pad) {
      const size = 84;
      const gap = 12;
      const py = HUD.y + 380;
      if (g.pad.length === 4) {
        const cx = HUD.x + HUD.w / 2;
        const spots = [
          [cx - size / 2, py],
          [cx - size * 1.5 - gap, py + size + gap],
          [cx - size / 2, py + size + gap],
          [cx + size / 2 + gap, py + size + gap],
        ];
        g.pad.forEach((b, i) => this.padBtn(ui, spots[i][0], spots[i][1], size, b));
      } else {
        const total = g.pad.length * size + (g.pad.length - 1) * gap;
        g.pad.forEach((b, i) => this.padBtn(ui, HUD.x + (HUD.w - total) / 2 + i * (size + gap), py + 40, size, b));
      }
    }
    ui.button(x, HUD.y + HUD.h - 76, HUD.w - 72, 52, (hov) => {
      ui.roundRect(x, HUD.y + HUD.h - 76, HUD.w - 72, 52, 26, hov ? "rgba(150,160,230,0.16)" : "rgba(150,160,230,0.06)", C.line);
      ctx.fillStyle = C.ink;
      ctx.font = `600 22px ${F.display}`;
      ctx.textAlign = "center";
      ctx.fillText("← All games  (Esc)", HUD.x + HUD.w / 2, HUD.y + HUD.h - 42);
      ctx.textAlign = "left";
    }, () => (this.game = null));
  }

  private padBtn(ui: UI, x: number, y: number, s: number, b: { label: string; act: () => void }) {
    const { ctx } = ui;
    ui.button(x, y, s, s, (hov) => {
      ui.roundRect(x, y, s, s, 20, hov ? "rgba(125,123,255,0.35)" : "rgba(150,160,230,0.08)", hov ? C.indigo : C.line);
      ctx.fillStyle = C.ink;
      ctx.font = `600 36px ${F.display}`;
      ctx.textAlign = "center";
      ctx.fillText(b.label, x + s / 2, y + s / 2 + 13);
      ctx.textAlign = "left";
    }, b.act);
  }

  private drawMenu(ui: UI) {
    const { ctx } = ui;
    const x = AREA.x;
    ctx.fillStyle = C.cyan;
    ctx.font = `500 26px ${F.mono}`;
    ctx.fillText("// arcade", x, AREA.y + 46);
    ctx.fillStyle = C.ink;
    ctx.font = `700 64px ${F.display}`;
    ctx.fillText("Games", x, AREA.y + 120);
    ctx.fillStyle = C.dim;
    ctx.font = `400 24px ${F.body}`;
    ctx.fillText(`Pick one — or press 1–9 / 0. Best scores are saved on this device.`, x + 230, AREA.y + 116);

    const best = loadBest();
    const cols = CATALOG.length > 8 ? 5 : 4;
    const rows = Math.ceil(CATALOG.length / cols);
    const gap = 24;
    const cw = (AREA.w - gap * (cols - 1)) / cols;
    const top = AREA.y + 160;
    const ch = (AREA.y + AREA.h - top - gap * (rows - 1)) / rows;
    CATALOG.forEach((g, i) => {
      const cx = x + (i % cols) * (cw + gap);
      const cy = top + Math.floor(i / cols) * (ch + gap);
      ui.button(cx, cy, cw, ch, (hov) => {
        ui.roundRect(cx, cy, cw, ch, 24, hov ? C.panelHi : C.panel, hov ? g.color : C.line);
        drawPreview(ui, g.id, cx + 20, cy + 20, cw - 40, 118, g.color);
        ctx.fillStyle = C.dim;
        ctx.font = `500 18px ${F.mono}`;
        ctx.textAlign = "right";
        ctx.fillText(String((i + 1) % 10), cx + cw - 24, cy + 176);
        ctx.textAlign = "left";
        ctx.fillStyle = C.ink;
        ctx.font = `700 32px ${F.display}`;
        ctx.fillText(g.name, cx + 24, cy + 178);
        ctx.fillStyle = C.muted;
        ctx.font = `400 19px ${F.body}`;
        ui.wrapped(g.blurb, cx + 24, cy + 208, cw - 48, 24, 1);
        ctx.fillStyle = C.dim;
        ctx.font = `500 16px ${F.mono}`;
        ctx.fillText(g.controls, cx + 24, cy + ch - 18);
        ctx.textAlign = "right";
        ctx.fillStyle = g.color;
        ctx.fillText(`best ${g.id === "type" ? this.typingBest() : (best[g.id] ?? 0)} ${g.unit}`, cx + cw - 24, cy + ch - 18);
        ctx.textAlign = "left";
      }, () => this.start(g.id));
    });
  }
}

function drawPreview(ui: UI, id: string, px: number, py: number, pw: number, ph: number, color: string) {
  const { ctx } = ui;
  ui.roundRect(px, py, pw, ph, 16, "rgba(6,8,18,0.8)", C.line);
  // art is authored for a 220px-tall box, then scaled to fit
  const k = ph / 220;
  const x = 0;
  const y = 0;
  const w = pw / k;
  const h = 220;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 16);
  ctx.clip();
  ctx.translate(px, py);
  ctx.scale(k, k);
  drawPreviewArt(ui, id, x, y, w, h, color);
  ctx.restore();
}

function drawPreviewArt(ui: UI, id: string, x: number, y: number, w: number, h: number, color: string) {
  const { ctx } = ui;
  if (id === "fps") {
    const vx = x + w / 2;
    const vy = y + h * 0.48;
    const sky = ctx.createLinearGradient(0, y, 0, vy);
    sky.addColorStop(0, "#6f9bd1");
    sky.addColorStop(1, "#e6d6b6");
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, vy - y);
    ctx.fillStyle = "#c9a878";
    ctx.fillRect(x, vy, w, y + h - vy);
    ctx.fillStyle = "#b08d5f";
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(vx - 46, vy - 34);
    ctx.lineTo(vx - 46, vy + 10);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d4b787";
    ctx.beginPath();
    ctx.moveTo(x + w, y + 30);
    ctx.lineTo(vx + 46, vy - 30);
    ctx.lineTo(vx + 46, vy + 10);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#8a6236";
    ctx.fillRect(x + w - 70, y + h - 70, 60, 50);
    ctx.strokeStyle = "#5e3f1e";
    ctx.lineWidth = 4;
    ctx.strokeRect(x + w - 70, y + h - 70, 60, 50);
    // soldier silhouette
    ctx.fillStyle = "#3d3a2c";
    ctx.fillRect(vx + 8, vy - 22, 12, 30);
    ctx.beginPath();
    ctx.arc(vx + 14, vy - 28, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(vx + 9, vy + 8, 4, 14);
    ctx.fillRect(vx + 15, vy + 8, 4, 14);
    ctx.fillRect(vx - 2, vy - 14, 14, 3);
    // crosshair
    ctx.strokeStyle = "#5aff78";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.moveTo(vx + 14 + ax * 6, vy - 20 + ay * 6);
      ctx.lineTo(vx + 14 + ax * 16, vy - 20 + ay * 16);
    }
    ctx.stroke();
    void color;
  } else if (id === "snake") {
    const cells = [[3, 3], [4, 3], [5, 3], [6, 3], [6, 4], [7, 4], [8, 4], [9, 4]];
    cells.forEach(([cx, cy], i) => ui.roundRect(x + 30 + cx * 28, y + 20 + cy * 28, 24, 24, 6, `hsl(${170 + i * 9}, 80%, 60%)`));
    ctx.fillStyle = C.magenta;
    ctx.beginPath();
    ctx.arc(x + 30 + 13 * 28 + 12, y + 20 + 4 * 28 + 12, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "bricks") {
    const bw = (w - 60) / 8;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) ui.roundRect(x + 30 + c * bw + 3, y + 26 + r * 30, bw - 6, 22, 5, [C.magenta, C.indigo, C.cyan][r]);
    ui.roundRect(x + w / 2 - 60, y + h - 40, 120, 14, 7, color);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x + w / 2 + 40, y + h - 80, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "bugs") {
    for (let i = 0; i < 4; i++) {
      const cx = x + w * (0.14 + i * 0.24);
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.beginPath();
      ctx.ellipse(cx, y + 170, 60, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const bug = (cx: number, cy: number, col: string) => {
      ctx.strokeStyle = "#1a1020";
      ctx.lineWidth = 5;
      for (const sd of [-1, 1]) for (const dy of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy);
        ctx.lineTo(cx + sd * 40, cy + dy * 1.4);
        ctx.stroke();
      }
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 26, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a1020";
      ctx.beginPath();
      ctx.arc(cx, cy - 32, 13, 0, Math.PI * 2);
      ctx.fill();
    };
    bug(x + w * 0.14, y + 130, C.red);
    bug(x + w * 0.62, y + 126, C.amber);
    ui.roundRect(x + w * 0.86 - 32, y + 100, 64, 64, 18, C.green);
  } else if (id === "memory") {
    const labels = [["JS", "#f7df1e"], ["", ""], ["⚛", "#61dafb"], ["", ""], ["JS", "#f7df1e"]];
    const cw = (w - 60 - 4 * 16) / 5;
    labels.forEach(([l, col], i) => {
      const cx = x + 30 + i * (cw + 16);
      ui.roundRect(cx, y + 40, cw, 140, 18, l ? C.panelHi : "#262a5e", l ? col : C.lineStrong);
      if (l) {
        ctx.fillStyle = col;
        ctx.font = `700 48px ${F.display}`;
        ctx.textAlign = "center";
        ctx.fillText(l, cx + cw / 2, y + 128);
        ctx.textAlign = "left";
      }
    });
  } else if (id === "dodge") {
    for (const [dx, dy, r] of [[0.2, 0.3, 0.6], [0.75, 0.25, 1.2], [0.85, 0.7, 2], [0.35, 0.78, 0.3]]) {
      ctx.save();
      ctx.translate(x + w * dx, y + h * dy);
      ctx.rotate(r);
      ui.roundRect(-18, -18, 36, 36, 6, C.red);
      ctx.restore();
    }
    ui.roundRect(x + w * 0.62 - 14, y + 130, 28, 28, 8, C.green);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.5, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.5, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "mines") {
    const s = 44;
    const cols = Math.floor((w - 40) / s);
    const nums = ["", "1", "", "2", "1", "", "", "3", "1", "", "", "", "1", "2", "", ""];
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < cols; c++) {
        const cx = x + 20 + c * s;
        const cy = y + 22 + r * s;
        const open = (c + r * 3) % 4 !== 0 && c < cols - 3;
        ui.roundRect(cx + 2, cy + 2, s - 4, s - 4, 8, open ? "rgba(150,160,230,0.06)" : "#2a2f66");
        const n = nums[(c + r * cols) % nums.length];
        if (open && n) {
          ctx.fillStyle = ["", "#57ecdd", "#4ade80", "#ffb86b"][+n];
          ctx.font = `700 24px ${F.display}`;
          ctx.fillText(n, cx + 15, cy + 31);
        }
      }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 20 + (cols - 2) * s + 18, y + 22 + s + 10);
    ctx.lineTo(x + 20 + (cols - 2) * s + 36, y + 22 + s + 18);
    ctx.lineTo(x + 20 + (cols - 2) * s + 18, y + 22 + s + 26);
    ctx.fill();
  } else if (id === "tower") {
    const widths = [300, 280, 280, 240, 236, 210];
    widths.forEach((bw, i) => {
      const hue = (200 + i * 11) % 360;
      const bx = x + w / 2 - bw / 2 + (i % 2 ? 6 : -4);
      ui.roundRect(bx, y + h - 16 - (i + 1) * 27, bw, 23, 6, `hsl(${hue}, 72%, 58%)`);
    });
    ui.roundRect(x + w / 2 + 70, y + h - 16 - 7 * 27, 210, 23, 6, `hsl(${(200 + 66) % 360}, 72%, 58%)`);
  } else {
    ctx.font = `500 34px ${F.mono}`;
    ctx.fillStyle = C.green;
    ctx.fillText("const ship", x + 30, y + 90);
    ctx.fillStyle = C.ink;
    ctx.fillText(" = de", x + 30 + ctx.measureText("const ship").width, y + 90);
    ctx.fillStyle = C.dim;
    ctx.fillText("sign()", x + 30 + ctx.measureText("const ship = de").width, y + 90);
    ctx.fillStyle = color;
    ctx.font = `700 54px ${F.display}`;
    ctx.fillText("92 wpm", x + 30, y + 176);
  }
}
