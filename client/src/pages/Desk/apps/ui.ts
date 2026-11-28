/** Shared palette, fonts and drawing contract for the monitor's apps. */

export const C = {
  bg0: "#060913",
  bg1: "#0d1124",
  panel: "rgba(22, 27, 54, 0.78)",
  panelHi: "rgba(40, 46, 92, 0.9)",
  line: "rgba(150, 160, 230, 0.18)",
  lineStrong: "rgba(150, 160, 230, 0.4)",
  ink: "#f2f4ff",
  muted: "#a9b2da",
  dim: "#6f789f",
  indigo: "#7d7bff",
  cyan: "#57ecdd",
  magenta: "#c98bff",
  green: "#4ade80",
  amber: "#ffb86b",
  red: "#ff6b8a",
};

export const F = {
  display: "'Space Grotesk', 'Inter', system-ui, sans-serif",
  body: "'Inter', system-ui, sans-serif",
  mono: "'Fira Code', 'SF Mono', ui-monospace, monospace",
};

/**
 * Backing-store scale for the screens' 2D canvases. Layout stays in logical
 * px; the canvases are rendered at 2× (1.5× on low-DPI displays) so text and
 * UI stay sharp when the curved monitor fills the viewport.
 */
export const SUPERSAMPLE = typeof window !== "undefined" && window.devicePixelRatio >= 1.5 ? 2 : 1.5;

/** Content area below the top bar, in canvas px. */
export const AREA = { x: 96, y: 124, w: 2048 - 192, h: 864 - 124 - 36 };

export interface UI {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  hover: { x: number; y: number } | null;
  roundRect(x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient, stroke?: string): void;
  wrapped(text: string, x: number, y: number, maxW: number, lh: number, maxLines: number): number;
  button(x: number, y: number, w: number, h: number, draw: (hovered: boolean) => void, action: () => void): void;
  glow(x: number, y: number, r: number, color: string): void;
}

/** Bridge from the screen to the 3D room (set by scene.ts). */
export interface ScreenHooks {
  themeIds(): string[];
  setTheme(id: string): boolean;
  cycleTheme(): void;
  getState(): { theme: string; lights: boolean; room: boolean; music: boolean };
  toggleLights(): void;
  toggleRoom(): void;
  toggleMusic(): void;
  getFps(): number;
  getBeat(): number;
  exit(): void;
  tracks(): string[];
  getTrack(): { index: number; title: string };
  setTrack(i: number): void;
  nextTrack(): void;
  prevTrack(): void;
  getRain(): boolean;
  toggleRain(): void;
  chime(): void;
}

export interface ScreenApp {
  draw(ui: UI, now: number): void;
  /** Return true when the key was consumed. */
  key?(e: KeyboardEvent): boolean;
  wheel?(dy: number): void;
  /** Desired repaint rate while this app is on screen. */
  fps(): number;
  onShow?(): void;
  onHide?(): void;
}

export function loadBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem("desk-games-best") || "{}");
  } catch {
    return {};
  }
}

export function saveBest(id: string, score: number) {
  const best = loadBest();
  if (score <= (best[id] ?? 0)) return false;
  best[id] = score;
  try {
    localStorage.setItem("desk-games-best", JSON.stringify(best));
  } catch {
    /* storage unavailable */
  }
  return true;
}
