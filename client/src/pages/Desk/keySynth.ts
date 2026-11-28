/**
 * Procedural mechanical-keyboard sounds for the ASMR simulator. Every press
 * and release is synthesized from short noise bursts and pitched "thocks",
 * with per-key pitch variation so it never sounds like a looped sample.
 */

export type SwitchId = "blue" | "brown" | "red" | "thock" | "typewriter";

export const SWITCHES: { id: SwitchId; name: string; desc: string; color: string }[] = [
  { id: "blue", name: "Clicky Blue", desc: "Crisp click on press and release", color: "#4aa8ff" },
  { id: "brown", name: "Tactile Brown", desc: "Soft bump, muted clack", color: "#c08a5a" },
  { id: "red", name: "Linear Red", desc: "Smooth, poppy bottom-out", color: "#ff5c6c" },
  { id: "thock", name: "Creamy Thock", desc: "Lubed, deep and marbly", color: "#c98bff" },
  { id: "typewriter", name: "Typewriter", desc: "Metal strikes and a bell", color: "#ffd479" },
];

const WIDE = new Set(["Enter", "Backspace", "ShiftLeft", "ShiftRight", "Tab", "CapsLock", "Backslash"]);

/** Stable -1..1 per key code so each key has its own voice. */
function keyVoice(code: string) {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) h = Math.imul(h ^ code.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 500 - 1;
}

export class KeySynth {
  profile: SwitchId = "blue";
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private vol = 0.7;

  get volume() {
    return this.vol;
  }

  set volume(v: number) {
    this.vol = Math.max(0, Math.min(1, v));
    if (this.ctx) this.out.gain.setTargetAtTime(this.vol, this.ctx.currentTime, 0.02);
  }

  private ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx({ latencyHint: "interactive" });
      this.ctx = ctx;
      this.out = ctx.createGain();
      this.out.gain.value = this.vol;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.out.connect(comp).connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private burst(t: number, type: BiquadFilterType, freq: number, q: number, gain: number, decay: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(f).connect(g).connect(this.out);
    src.start(t, Math.random() * 0.8, decay + 0.02);
  }

  private tone(t: number, from: number, to: number, gain: number, decay: number, type: OscillatorType = "sine") {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + decay * 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + decay + 0.02);
  }

  private shape(code: string) {
    const space = code === "Space";
    const wide = WIDE.has(code);
    // per-key voice ±5%, per-hit jitter ±3%
    const p = (space ? 0.62 : wide ? 0.84 : 1) * (1 + keyVoice(code) * 0.05) * (1 + (Math.random() - 0.5) * 0.06);
    const a = (space ? 1.15 : wide ? 1.08 : 1) * (0.85 + Math.random() * 0.3);
    const dl = space ? 1.45 : wide ? 1.2 : 1;
    return { p, a, dl, space, wide };
  }

  down(code: string) {
    const ctx = this.ensure();
    const t = ctx.currentTime + 0.004;
    const { p, a, dl, space, wide } = this.shape(code);
    switch (this.profile) {
      case "blue":
        this.burst(t, "bandpass", 4300 * p, 3, 0.9 * a, 0.012);
        this.burst(t + 0.007, "bandpass", 6200 * p, 4, 0.35 * a, 0.008);
        this.burst(t + 0.02, "bandpass", 2300 * p, 1.2, 0.5 * a, 0.03 * dl);
        this.tone(t + 0.02, 440 * p, 310 * p, 0.22 * a, 0.05 * dl, "triangle");
        break;
      case "brown":
        this.burst(t, "bandpass", 1600 * p, 1.5, 0.22 * a, 0.014);
        this.burst(t + 0.014, "bandpass", 1750 * p, 1, 0.45 * a, 0.036 * dl);
        this.tone(t + 0.014, 340 * p, 240 * p, 0.3 * a, 0.06 * dl);
        break;
      case "red":
        this.burst(t + 0.006, "bandpass", 2100 * p, 1.1, 0.55 * a, 0.03 * dl);
        this.tone(t + 0.006, 390 * p, 280 * p, 0.3 * a, 0.05 * dl);
        break;
      case "thock":
        this.tone(t + 0.006, 200 * p, 118 * p, 0.62 * a, 0.095 * dl);
        this.burst(t + 0.006, "lowpass", 950 * p, 0.7, 0.5 * a, 0.045 * dl);
        this.burst(t + 0.008, "bandpass", 1250 * p, 2, 0.14 * a, 0.03);
        break;
      case "typewriter":
        if (space) {
          this.tone(t, 150, 85, 0.5 * a, 0.09);
          this.burst(t, "lowpass", 700, 0.8, 0.45 * a, 0.06);
          break;
        }
        this.burst(t, "bandpass", 2600 * p, 1.5, 0.85 * a, 0.022);
        this.tone(t, 140 * p, 90 * p, 0.4 * a, 0.07);
        [2140, 3410, 5260].forEach((f, i) => this.tone(t + 0.002, f * p, f * p * 0.995, (0.06 - i * 0.015) * a, 0.16 - i * 0.03));
        if (code === "Enter") this.bell(t + 0.05);
        break;
    }
    // stabilizer rattle on long keys (not on lubed boards)
    if ((space || wide) && this.profile !== "thock" && this.profile !== "typewriter") this.burst(t + 0.026, "bandpass", 3300, 4, 0.14 * a, 0.016);
  }

  up(code: string) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.004;
    const { p, a, dl } = this.shape(code);
    switch (this.profile) {
      case "blue":
        this.burst(t, "bandpass", 3900 * p, 3, 0.45 * a, 0.01);
        this.burst(t + 0.004, "bandpass", 2700 * p, 1.4, 0.2 * a, 0.02 * dl);
        break;
      case "brown":
        this.burst(t, "bandpass", 2400 * p, 1.4, 0.22 * a, 0.02 * dl);
        break;
      case "red":
        this.burst(t, "bandpass", 2900 * p, 1.5, 0.28 * a, 0.018 * dl);
        break;
      case "thock":
        this.burst(t, "lowpass", 1400 * p, 0.7, 0.16 * a, 0.026 * dl);
        this.tone(t, 270 * p, 210 * p, 0.1 * a, 0.04);
        break;
      case "typewriter":
        this.burst(t, "bandpass", 3100 * p, 2, 0.14 * a, 0.015);
        break;
    }
  }

  /** Typewriter carriage-return bell + a little zip. */
  private bell(t: number) {
    this.tone(t, 2093, 2090, 0.22, 1.3);
    this.tone(t, 5230, 5225, 0.05, 0.6);
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 3;
    f.frequency.setValueAtTime(700, t + 0.15);
    f.frequency.exponentialRampToValueAtTime(3200, t + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t + 0.15);
    g.gain.linearRampToValueAtTime(0.18, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
    src.connect(f).connect(g).connect(this.out);
    src.start(t + 0.15, 0, 0.4);
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
  }
}

/** Character → physical key (and whether it needs Shift), for the ghost typist. */
export function charToKey(ch: string): { code: string; shift: boolean } | null {
  if (/^[a-z]$/.test(ch)) return { code: `Key${ch.toUpperCase()}`, shift: false };
  if (/^[A-Z]$/.test(ch)) return { code: `Key${ch}`, shift: true };
  if (/^[0-9]$/.test(ch)) return { code: `Digit${ch}`, shift: false };
  const map: Record<string, [string, boolean]> = {
    " ": ["Space", false], "\n": ["Enter", false], ".": ["Period", false], ",": ["Comma", false], ";": ["Semicolon", false],
    ":": ["Semicolon", true], "'": ["Quote", false], '"': ["Quote", true], "-": ["Minus", false], "_": ["Minus", true],
    "=": ["Equal", false], "+": ["Equal", true], "/": ["Slash", false], "?": ["Slash", true], "!": ["Digit1", true],
    "(": ["Digit9", true], ")": ["Digit0", true], "[": ["BracketLeft", false], "]": ["BracketRight", false],
    "{": ["BracketLeft", true], "}": ["BracketRight", true], ">": ["Period", true], "<": ["Comma", true], "&": ["Digit7", true],
    "`": ["Backquote", false], "@": ["Digit2", true], "#": ["Digit3", true], "*": ["Digit8", true],
  };
  const m = map[ch];
  return m ? { code: m[0], shift: m[1] } : null;
}

/** Physical key → printable char for the on-screen pad (unshifted). */
export function keyToChar(code: string): string | null {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit\d$/.test(code)) return code.slice(5);
  const map: Record<string, string> = {
    Space: " ", Period: ".", Comma: ",", Semicolon: ";", Quote: "'", Minus: "-", Equal: "=", Slash: "/",
    BracketLeft: "[", BracketRight: "]", Backquote: "`", Backslash: "\\",
  };
  return map[code] ?? null;
}
