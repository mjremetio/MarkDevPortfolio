import { AREA, C, F, type UI } from "./ui";

/** Shared layout + contract for the Arcade's mini-games. */

export const BOARD = { x: AREA.x, y: AREA.y, w: 1404, h: AREA.h };
export const HUD = { x: BOARD.x + BOARD.w + 32, y: AREA.y, w: AREA.w - BOARD.w - 32, h: AREA.h };

/** Pointer in the game's native coordinates (null when it's off the window). */
export type Pt = { x: number; y: number } | null;

export interface Game {
  id: string;
  score: number;
  over: boolean;
  /** One-line status shown in the HUD. */
  status: string;
  update(dt: number, ui: UI): void;
  draw(ui: UI, now: number): void;
  key(e: KeyboardEvent): boolean;
  click(p: Pt): void;
  /** Optional on-screen controls rendered in the HUD. */
  pad?: { label: string; act: () => void }[];
  /** Optional: games with held keys (e.g. the FPS) listen for key-up. */
  keyUp?(e: KeyboardEvent): void;
  /** Optional: drop any held input (window blur, app hidden). */
  release?(): void;
  /** Optional frame-rate request (default 40). */
  fps?: number;
}

export function gameOver(ui: UI, score: number, big = `Score ${score}`, small = "Space / click to play again", title = "Game over") {
  const { ctx } = ui;
  ui.roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 24, "rgba(6,9,19,0.72)");
  ctx.textAlign = "center";
  ctx.fillStyle = C.ink;
  ctx.font = `700 84px ${F.display}`;
  ctx.fillText(title, BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2 - 30);
  ctx.fillStyle = C.cyan;
  ctx.font = `600 44px ${F.display}`;
  ctx.fillText(big, BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2 + 40);
  ctx.fillStyle = C.muted;
  ctx.font = `400 26px ${F.body}`;
  ctx.fillText(small, BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2 + 92);
  ctx.textAlign = "left";
}

/** Slim result banner across the top of the board (keeps the board visible). */
export function banner(ui: UI, title: string, sub: string, color: string) {
  const { ctx } = ui;
  const w = 760;
  const x = BOARD.x + (BOARD.w - w) / 2;
  const y = BOARD.y + BOARD.h / 2 - 90;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 40;
  ui.roundRect(x, y, w, 180, 28, "rgba(8,11,24,0.94)", color);
  ctx.restore();
  ctx.textAlign = "center";
  ctx.fillStyle = C.ink;
  ctx.font = `700 60px ${F.display}`;
  ctx.fillText(title, x + w / 2, y + 82);
  ctx.fillStyle = C.muted;
  ctx.font = `400 25px ${F.body}`;
  ctx.fillText(sub, x + w / 2, y + 134);
  ctx.textAlign = "left";
}

/** Floating "+10" style text that rises and fades. */
export class Floaters {
  private list: { x: number; y: number; text: string; color: string; t: number }[] = [];
  add(x: number, y: number, text: string, color: string) {
    this.list.push({ x, y, text, color, t: 0 });
  }
  clear() {
    this.list = [];
  }
  update(dt: number) {
    for (const f of this.list) f.t += dt;
    this.list = this.list.filter((f) => f.t < 0.9);
  }
  draw(ui: UI) {
    const { ctx } = ui;
    ctx.save();
    ctx.textAlign = "center";
    ctx.font = `700 34px ${F.display}`;
    for (const f of this.list) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 0.9);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - f.t * 70);
    }
    ctx.restore();
  }
}

export const isGo = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";
