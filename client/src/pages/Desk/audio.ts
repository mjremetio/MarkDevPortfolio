/**
 * A procedural lo-fi radio built on WebAudio — no audio files. An FM Rhodes
 * comps the chords, a vibraphone / flute / nylon pluck carries the melody,
 * with a round bass, a punchy kick that ducks the keys, dusty hats, tape wow,
 * a little room reverb and vinyl crackle. Each track is a 32-bar arrangement:
 * intro → groove → breakdown → groove → outro.
 */

type Inst = "rhodes" | "pluck" | "vibes" | "flute";

export interface Track {
  title: string;
  bpm: number;
  /** Four chords (MIDI notes, [0] = root), two bars each. */
  chords: number[][];
  kick: number[];
  snare: number[];
  /** Hat steps in a bar (default: every 8th). */
  hats?: number[];
  /** 32-step (2-bar) lead line; `null` = rest. */
  melody: (number | null)[];
  /** Steps in each bar where the keys play the chord. */
  comp: number[];
  keys: Inst;
  lead: Inst;
  /** [step, semitones above root, length in steps] */
  bass: [number, number, number][];
  cutoff: number;
  swing: number;
}

/** "70 . 72 . | ..." → notes and rests (bar lines ignored). */
const mel = (s: string) =>
  s
    .split(/\s+/)
    .filter((t) => t && t !== "|")
    .map((t) => (t === "." ? null : Number(t)));

const ROOT_FIFTH: [number, number, number][] = [[0, 0, 7], [10, 7, 5]];
const ROOT_PUSH: [number, number, number][] = [[0, 0, 6], [7, 0, 3], [10, 12, 4]];
const SHUFFLE = [0, 2, 3, 4, 6, 8, 10, 11, 12, 14];

/** Original tracks — each its own key, tempo, groove and band. */
export const TRACKS: Track[] = [
  {
    title: "Golden Hour Build",
    bpm: 76,
    chords: [[51, 55, 58, 62], [48, 51, 55, 58], [44, 48, 51, 55], [46, 50, 53, 56]], // Ebmaj7 Cm7 Abmaj7 Bb7
    kick: [0, 7, 10],
    snare: [4, 12],
    melody: mel("70 . 72 . 75 . . 72 . 70 . 67 . . . . | 67 . 70 . 72 . 70 . 67 . 65 . 63 . . ."),
    comp: [0, 7, 10],
    keys: "rhodes",
    lead: "vibes",
    bass: ROOT_FIFTH,
    cutoff: 2200,
    swing: 0.12,
  },
  {
    title: "Pixel Garden",
    bpm: 80,
    chords: [[55, 59, 62, 66], [54, 57, 61, 64], [52, 55, 59, 62], [45, 49, 52, 55]], // Gmaj7 F#m7 Em7 A7
    kick: [0, 6, 8],
    snare: [4, 12],
    hats: SHUFFLE,
    melody: mel("71 . 74 . 76 . . 74 . 71 . . 69 . 67 . | 74 . . 76 . 79 . 76 . 74 . . 71 . . ."),
    comp: [0, 3, 8, 11],
    keys: "pluck",
    lead: "vibes",
    bass: ROOT_PUSH,
    cutoff: 2400,
    swing: 0.1,
  },
  {
    title: "Cache Miss",
    bpm: 72,
    chords: [[50, 53, 57, 60], [43, 46, 50, 53], [46, 50, 53, 57], [45, 49, 52, 55]], // Dm7 Gm7 Bbmaj7 A7
    kick: [0, 3, 10],
    snare: [4, 12],
    melody: mel("69 . 72 . 74 . . 72 . 69 . . 67 . 65 . | 62 . . 65 . 67 . 69 . . 72 . 69 . . ."),
    comp: [0, 10],
    keys: "rhodes",
    lead: "flute",
    bass: ROOT_FIFTH,
    cutoff: 1700,
    swing: 0.15,
  },
  {
    title: "Midnight Commit",
    bpm: 74,
    chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], // Fmaj7 Em7 Dm7 Cmaj7
    kick: [0, 7, 10],
    snare: [4, 12],
    melody: mel("72 . 69 . 67 . . 64 . 65 . 67 . . . . | 69 . . 67 . 64 . 62 . . 64 . 60 . . ."),
    comp: [0, 6, 10],
    keys: "rhodes",
    lead: "flute",
    bass: ROOT_FIFTH,
    cutoff: 1900,
    swing: 0.12,
  },
  {
    title: "Sleepy Server",
    bpm: 64,
    chords: [[48, 52, 55, 59], [47, 50, 53, 57], [52, 56, 59, 62], [45, 48, 52, 55]], // Cmaj7 Bm7b5 E7 Am7
    kick: [0, 10],
    snare: [4, 12],
    melody: mel("76 . . 72 . 71 . . 69 . . 68 . . . . | 72 . 71 . 69 . 67 . 64 . . . 69 . . ."),
    comp: [0, 8],
    keys: "rhodes",
    lead: "vibes",
    bass: [[0, 0, 12]],
    cutoff: 1500,
    swing: 0.14,
  },
  {
    title: "Rainy Deploy",
    bpm: 70,
    chords: [[57, 60, 64, 67], [50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59]], // Am7 Dm7 G7 Cmaj7
    kick: [0, 3, 10],
    snare: [4, 12],
    melody: mel("76 . . 74 . 72 . . 69 . . . 67 . 69 . | 72 . 71 . 69 . . 67 . 64 . . 67 . . ."),
    comp: [0, 3, 8],
    keys: "pluck",
    lead: "rhodes",
    bass: ROOT_FIFTH,
    cutoff: 1500,
    swing: 0.16,
  },
  {
    title: "Merge Conflict",
    bpm: 82,
    chords: [[53, 56, 60, 63], [46, 50, 53, 56], [51, 55, 58, 62], [48, 51, 55, 58]], // Fm7 Bb7 Ebmaj7 Cm7
    kick: [0, 6, 8, 11],
    snare: [4, 12],
    hats: SHUFFLE,
    melody: mel("72 . 75 . 77 . 75 . 72 . . 70 . 68 . . | 70 . 72 . . 75 . 72 . 70 . 67 . . . ."),
    comp: [0, 6, 10],
    keys: "pluck",
    lead: "rhodes",
    bass: ROOT_PUSH,
    cutoff: 2100,
    swing: 0.08,
  },
  {
    title: "Coffee & Code",
    bpm: 84,
    chords: [[50, 54, 57, 61], [47, 50, 54, 57], [52, 55, 59, 62], [45, 49, 52, 55]], // Dmaj7 Bm7 Em7 A7
    kick: [0, 6, 8, 11],
    snare: [4, 12],
    melody: mel("74 . 78 . 76 . 73 . . 71 . 69 . . 66 . | 69 . 71 . 73 . 76 . . 74 . 73 . . . ."),
    comp: [0, 7, 10],
    keys: "rhodes",
    lead: "pluck",
    bass: ROOT_PUSH,
    cutoff: 2000,
    swing: 0.08,
  },
  {
    title: "Neon Window",
    bpm: 66,
    chords: [[51, 55, 58, 62], [48, 51, 55, 58], [44, 48, 51, 55], [46, 50, 53, 56]], // Ebmaj7 Cm7 Abmaj7 Bb7
    kick: [0, 10],
    snare: [4, 12],
    melody: mel("70 . . . 67 . 70 . 72 . . . 74 . 70 . | 75 . . 74 . 70 . . 72 . 70 . 67 . . ."),
    comp: [0],
    keys: "rhodes",
    lead: "vibes",
    bass: [[0, 0, 10], [12, 7, 4]],
    cutoff: 1800,
    swing: 0.14,
  },
  {
    title: "Late Night Refactor",
    bpm: 78,
    chords: [[55, 58, 62, 65], [48, 52, 55, 58], [53, 57, 60, 64], [50, 53, 57, 60]], // Gm7 C7 Fmaj7 Dm7
    kick: [0, 7, 9],
    snare: [4, 12, 15],
    melody: mel("74 . 72 . 70 . 69 . 67 . . 65 . 67 . . | 69 . . 72 . 70 . 69 . . 65 . 62 . . ."),
    comp: [0, 3, 10],
    keys: "pluck",
    lead: "flute",
    bass: ROOT_FIFTH,
    cutoff: 1800,
    swing: 0.12,
  },
  {
    title: "Sunday Standup",
    bpm: 88,
    chords: [[48, 52, 55, 59], [45, 48, 52, 55], [53, 57, 60, 64], [55, 59, 62, 64]], // Cmaj7 Am7 Fmaj7 G6
    kick: [0, 8, 10],
    snare: [4, 12],
    hats: SHUFFLE,
    melody: mel("72 . 74 . 76 . 79 . 76 . 74 . 72 . . . | 74 . 76 . 72 . 69 . 67 . . 69 . 72 . ."),
    comp: [0, 6, 10],
    keys: "rhodes",
    lead: "vibes",
    bass: ROOT_PUSH,
    cutoff: 2600,
    swing: 0.06,
  },
];

/** Auto-advance after this many bars. */
const BARS_PER_TRACK = 32;

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export class LofiRadio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bus!: BiquadFilterNode;
  /** Keys + lead + pad; ducked by the kick and run through tape wow. */
  private keysBus!: GainNode;
  private reverb!: ConvolverNode;
  private noise!: AudioBuffer;
  private crackle: AudioBufferSourceNode | null = null;
  private timer = 0;
  private nextTime = 0;
  private step = 0;
  /** 0..1 envelope that spikes on each kick — drives the headphone glow. */
  beat = 0;
  private beatTimes: number[] = [];
  playing = false;
  trackIndex = 0;
  /** Fires when the track changes (manually or by auto-advance). */
  onTrackChange: ((i: number) => void) | null = null;

  get track() {
    return TRACKS[this.trackIndex];
  }

  private get stepDur() {
    return 60 / this.track.bpm / 4;
  }

  /** Jump to a track; starts the radio if it's off. */
  setTrack(i: number) {
    this.trackIndex = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
    if (this.ctx) {
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.08;
    }
    if (!this.playing) this.start();
    this.onTrackChange?.(this.trackIndex);
  }

  next() {
    this.setTrack(this.trackIndex + 1);
  }

  prev() {
    this.setTrack(this.trackIndex - 1);
  }

  private ensure() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    // Output chain. Sub-bass under ~45 Hz only makes small/laptop speakers
    // rattle, so it's filtered out; a soft glue compressor evens the mix and a
    // limiter keeps peaks well under 0 dBFS so nothing ever clips.
    const rumble = ctx.createBiquadFilter();
    rumble.type = "highpass";
    rumble.frequency.value = 45;
    rumble.Q.value = 0.6;
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -16;
    glue.knee.value = 12;
    glue.ratio.value = 2.2;
    glue.attack.value = 0.025;
    glue.release.value = 0.3;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -4;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.15;
    this.master.connect(rumble).connect(glue).connect(limiter).connect(ctx.destination);

    this.bus = ctx.createBiquadFilter();
    this.bus.type = "lowpass";
    this.bus.frequency.value = this.track.cutoff * 0.45;
    this.bus.Q.value = 0.5;
    this.bus.connect(this.master);

    // tape wow + flutter on the keys
    const wow = ctx.createDelay(0.05);
    wow.delayTime.value = 0.012;
    for (const [rate, depth] of [[0.33, 0.00035]]) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = rate;
      const d = ctx.createGain();
      d.gain.value = depth;
      lfo.connect(d).connect(wow.delayTime);
      lfo.start();
    }
    this.keysBus = ctx.createGain();
    this.keysBus.connect(wow).connect(this.bus);

    // small room
    this.reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      // short fade-in avoids an initial click; smoothed noise = softer tail
      let lp = 0;
      for (let i = 0; i < len; i++) {
        lp += ((Math.random() * 2 - 1) - lp) * 0.35;
        d[i] = lp * Math.pow(1 - i / len, 3.4) * Math.min(1, i / (ctx.sampleRate * 0.01));
      }
    }
    this.reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.26;
    const verbTone = ctx.createBiquadFilter();
    verbTone.type = "lowpass";
    verbTone.frequency.value = 3200;
    this.reverb.connect(verbTone).connect(wet).connect(this.bus);
    const send = ctx.createGain();
    send.gain.value = 0.5;
    this.keysBus.connect(send).connect(this.reverb);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  start() {
    const ctx = this.ensure();
    void ctx.resume();
    if (this.playing) return;
    this.playing = true;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0.36, ctx.currentTime, 0.6);
    this.nextTime = ctx.currentTime + 0.1;
    this.step = 0;
    this.startCrackle();
    this.timer = window.setInterval(() => this.schedule(), 50);
  }

  stop() {
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    window.clearInterval(this.timer);
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    const c = this.crackle;
    this.crackle = null;
    window.setTimeout(() => c?.stop(), 1500);
  }

  toggle() {
    if (this.playing) this.stop();
    else this.start();
    return this.playing;
  }

  /** Soft mechanical key click (only audible while the radio is on). */
  click() {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2400 + Math.random() * 800;
    bp.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t, Math.random(), 0.04);
  }

  /** Call per frame to update the beat envelope. */
  update() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    while (this.beatTimes.length && this.beatTimes[0] <= now) {
      this.beatTimes.shift();
      this.beat = 1;
    }
    this.beat *= 0.9;
  }

  private schedule() {
    const ctx = this.ctx!;
    while (this.nextTime < ctx.currentTime + 0.2) {
      this.playStep(this.step, this.nextTime);
      const sw = this.track.swing;
      this.nextTime += this.stepDur * (this.step % 2 === 0 ? 1 + sw : 1 - sw);
      this.step++;
      if (this.step >= 16 * BARS_PER_TRACK) {
        this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
        this.step = 0;
        this.onTrackChange?.(this.trackIndex);
      }
    }
  }

  private playStep(step: number, t: number) {
    const tr = this.track;
    const STEP = this.stepDur;
    const inBar = step % 16;
    const bar = Math.floor(step / 16);
    const chord = tr.chords[Math.floor(bar / 2) % tr.chords.length];
    // arrangement
    const intro = bar < 4;
    const outro = bar >= 28;
    const breakdown = bar >= 16 && bar < 18;
    const drums = !intro && !outro;
    const melodyOn = (bar >= 8 && bar < 16) || (bar >= 20 && bar < 28);

    if (inBar === 0) {
      const target = intro ? tr.cutoff * (0.4 + bar * 0.12) : outro ? tr.cutoff * (0.75 - (bar - 28) * 0.1) : breakdown ? tr.cutoff * 0.6 : tr.cutoff;
      this.bus.frequency.setTargetAtTime(target, t, 0.7);
      if (bar % 2 === 0) chord.forEach((n) => this.pad(midi(n), t, STEP * 32));
    }

    // keys comp: chord stabs with a slight strum
    if (tr.comp.includes(inBar)) {
      const vel = (inBar === 0 ? 1 : 0.72) * (0.9 + Math.random() * 0.2);
      const next = tr.comp.find((s) => s > inBar) ?? 16;
      const dur = Math.min(2.2, (next - inBar) * STEP * 1.3 + 0.35);
      chord.forEach((n, i) => this.play(tr.keys, midi(n + 12), t + i * 0.011, vel * 0.85, dur));
    }

    // bass
    if (!intro && bar < 30) {
      for (const [s, iv, len] of tr.bass) if (s === inBar) this.bass(midi(chord[0] - 12 + iv), t, STEP * len);
    }

    // drums
    if (drums) {
      if (tr.kick.includes(inBar) && !breakdown) {
        this.kick(t);
        this.beatTimes.push(t);
      }
      if (tr.snare.includes(inBar)) this.snare(t, inBar === 15 ? 0.5 : 1);
    }
    if (bar >= 2 && bar < 30 && (tr.hats ?? [0, 2, 4, 6, 8, 10, 12, 14]).includes(inBar)) {
      const accent = inBar % 4 === 2 ? 1 : 0.6;
      this.hat(t, (breakdown || intro ? 0.035 : 0.06) * accent, inBar === 14 && bar % 4 === 3);
    }

    // lead melody (2-bar phrase)
    if (melodyOn) {
      const idx = step % 32;
      const m = tr.melody[idx];
      if (m) {
        let len = 1;
        while (len < 6 && tr.melody[(idx + len) % 32] === null) len++;
        this.play(tr.lead, midi(m), t, 0.9 + Math.random() * 0.15, len * STEP + 0.25);
      }
    }
  }

  // ── instruments ──

  private env(t: number, peak: number, attack: number, dur: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return g;
  }

  private osc(type: OscillatorType, f: number, t: number, dur: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  private panned(node: AudioNode, spread = 0.5) {
    const p = this.ctx!.createStereoPanner();
    p.pan.value = (Math.random() - 0.5) * spread;
    node.connect(p).connect(this.keysBus);
  }

  private play(inst: Inst, f: number, t: number, vel: number, dur: number) {
    if (inst === "rhodes") this.rhodes(f, t, vel, Math.max(dur, 0.8));
    else if (inst === "pluck") this.pluck(f, t, vel, Math.min(dur, 1.1));
    else if (inst === "vibes") this.vibes(f, t, vel, Math.max(dur, 1.4));
    else this.flute(f, t, vel, dur);
  }

  /** Two-operator FM electric piano with a tine "ping". */
  private rhodes(f: number, t: number, vel: number, dur: number) {
    const ctx = this.ctx!;
    const car = this.osc("sine", f, t, dur);
    const mod = this.osc("sine", f, t, dur);
    const idx = ctx.createGain();
    idx.gain.setValueAtTime(f * 1.4 * vel, t);
    idx.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.12), t + 0.45);
    mod.connect(idx).connect(car.frequency);
    const amp = this.env(t, 0.075 * vel, 0.005, dur);
    car.connect(amp);
    const tine = this.osc("sine", f * 4.01, t, 0.15);
    const tg = this.env(t, 0.01 * vel, 0.002, 0.12);
    tine.connect(tg);
    const sum = ctx.createGain();
    amp.connect(sum);
    tg.connect(sum);
    this.panned(sum);
  }

  /** Nylon-ish pluck: bright saw through a closing low-pass. */
  private pluck(f: number, t: number, vel: number, dur: number) {
    const ctx = this.ctx!;
    const o = this.osc("sawtooth", f, t, dur);
    const o2 = this.osc("triangle", f * 2, t, dur);
    o2.detune.value = -6;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 1.5;
    lp.frequency.setValueAtTime(Math.min(7000, f * 9), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.3), t + 0.3);
    const amp = this.env(t, 0.05 * vel, 0.003, dur);
    o.connect(lp);
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    o2.connect(g2).connect(lp);
    lp.connect(amp);
    this.panned(amp, 0.7);
  }

  /** Vibraphone: sine + overtone with motor tremolo. */
  private vibes(f: number, t: number, vel: number, dur: number) {
    const ctx = this.ctx!;
    const amp = this.env(t, 0.07 * vel, 0.003, dur);
    this.osc("sine", f, t, dur).connect(amp);
    const over = this.env(t, 0.012 * vel, 0.002, 0.5);
    this.osc("sine", f * 4, t, 0.5).connect(over);
    const trem = ctx.createGain();
    trem.gain.value = 0.7;
    const lfo = this.osc("sine", 5.2, t, dur);
    const depth = ctx.createGain();
    depth.gain.value = 0.3;
    lfo.connect(depth).connect(trem.gain);
    amp.connect(trem);
    over.connect(trem);
    this.panned(trem, 0.4);
  }

  /** Breathy flute: sine with delayed vibrato and a puff of noise. */
  private flute(f: number, t: number, vel: number, dur: number) {
    const ctx = this.ctx!;
    const o = this.osc("sine", f, t, dur);
    const o2 = this.osc("triangle", f * 2, t, dur);
    const vib = this.osc("sine", 5, t, dur);
    const vd = ctx.createGain();
    vd.gain.setValueAtTime(0, t);
    vd.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.3, dur * 0.5));
    vib.connect(vd);
    vd.connect(o.frequency);
    vd.connect(o2.frequency);
    const amp = ctx.createGain();
    const peak = 0.055 * vel;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(peak, t + 0.06);
    amp.gain.setValueAtTime(peak * 0.85, t + Math.max(0.08, dur * 0.6));
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(amp);
    const h = ctx.createGain();
    h.gain.value = 0.12;
    o2.connect(h).connect(amp);
    const breath = ctx.createBufferSource();
    breath.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f * 2;
    bp.Q.value = 1.2;
    const bg = this.env(t, 0.008 * vel, 0.02, 0.18);
    breath.connect(bp).connect(bg).connect(amp);
    breath.start(t, Math.random(), 0.2);
    this.panned(amp, 0.3);
  }

  private pad(f: number, t: number, dur: number) {
    const g = this.env(t, 0.012, 0.9, dur);
    for (const det of [-8, 7]) {
      const o = this.osc("triangle", f, t, dur);
      o.detune.value = det;
      o.connect(g);
    }
    g.connect(this.keysBus);
  }

  private bass(f: number, t: number, dur: number) {
    const amp = this.env(t, 0.14, 0.02, dur);
    this.osc("sine", f < 55 ? f * 2 : f, t, dur).connect(amp);
    const g = this.env(t, 0.045, 0.01, dur * 0.6);
    this.osc("triangle", f * 2, t, dur).connect(g);
    g.connect(amp);
    amp.connect(this.bus);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = this.osc("sine", 120, t, 0.3);
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(58, t + 0.09);
    const g = this.env(t, 0.38, 0.004, 0.26);
    o.connect(g).connect(this.bus);
    // beater click
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2500;
    const cg = this.env(t, 0.025, 0.002, 0.012);
    src.connect(hp).connect(cg).connect(this.bus);
    src.start(t, Math.random(), 0.02);
    // sidechain: the keys breathe with the kick
    const k = this.keysBus.gain;
    k.setValueAtTime(1, t);
    k.linearRampToValueAtTime(0.78, t + 0.02);
    k.linearRampToValueAtTime(1, t + 0.2);
  }

  private snare(t: number, vel: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    bp.Q.value = 0.7;
    const g = this.env(t, 0.15 * vel, 0.002, 0.2);
    src.connect(bp).connect(g);
    g.connect(this.bus);
    const send = ctx.createGain();
    send.gain.value = 0.35;
    g.connect(send).connect(this.reverb);
    src.start(t, Math.random(), 0.22);
    const body = this.env(t, 0.06 * vel, 0.002, 0.08);
    this.osc("triangle", 185, t, 0.1).connect(body);
    body.connect(this.bus);
  }

  private hat(t: number, peak: number, open = false) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7200;
    const g = this.env(t, peak, 0.002, open ? 0.22 : 0.045);
    const p = ctx.createStereoPanner();
    p.pan.value = 0.25;
    // hats bypass the low-pass so they stay crisp but quiet
    src.connect(hp).connect(g).connect(p).connect(this.master);
    src.start(t, Math.random(), open ? 0.25 : 0.06);
  }

  private startCrackle() {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.006;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const tone = ctx.createBiquadFilter();
    tone.type = "bandpass";
    tone.frequency.value = 2500;
    tone.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.value = 0.35;
    src.connect(tone).connect(g).connect(this.master);
    src.start();
    this.crackle = src;
  }

  dispose() {
    window.clearInterval(this.timer);
    this.crackle?.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}

// ───────── ambience: rain + chime ─────────
// One shared context for ambience/sfx, separate from the radio so rain can
// play with or without music.

let ambientCtx: AudioContext | null = null;
function ambient() {
  if (!ambientCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ambientCtx = new Ctx();
  }
  void ambientCtx.resume();
  return ambientCtx;
}

function noiseBuffer(ctx: AudioContext, seconds: number, brown = false) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}

/** Procedural rain: a brown-noise rumble, a hissy top layer and random droplets. */
export class Rain {
  playing = false;
  private out: GainNode | null = null;
  private sources: AudioBufferSourceNode[] = [];
  private dropTimer = 0;
  private white: AudioBuffer | null = null;

  start() {
    if (this.playing) return;
    const ctx = ambient();
    this.playing = true;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(0.5, ctx.currentTime, 1.2);
    out.connect(ctx.destination);
    this.out = out;
    this.white = noiseBuffer(ctx, 3);

    const layer = (buf: AudioBuffer, type: BiquadFilterType, freq: number, gain: number) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(out);
      src.start(0, Math.random() * 2);
      this.sources.push(src);
    };
    layer(noiseBuffer(ctx, 4, true), "lowpass", 900, 0.55);
    layer(this.white, "highpass", 2600, 0.05);
    layer(this.white, "bandpass", 1200, 0.06);

    this.dropTimer = window.setInterval(() => this.drops(), 120);
  }

  private drops() {
    if (!this.out || !this.white || !ambientCtx) return;
    const ctx = ambientCtx;
    const n = Math.random() < 0.6 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + Math.random() * 0.12;
      const src = ctx.createBufferSource();
      src.buffer = this.white;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800 + Math.random() * 3800;
      bp.Q.value = 6;
      const g = ctx.createGain();
      const v = 0.05 + Math.random() * 0.12;
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05 + Math.random() * 0.05);
      src.connect(bp).connect(g).connect(this.out);
      src.start(t, Math.random() * 2.5, 0.12);
    }
  }

  stop() {
    if (!this.playing || !ambientCtx || !this.out) return;
    this.playing = false;
    window.clearInterval(this.dropTimer);
    const out = this.out;
    const srcs = this.sources;
    this.out = null;
    this.sources = [];
    out.gain.cancelScheduledValues(ambientCtx.currentTime);
    out.gain.setTargetAtTime(0, ambientCtx.currentTime, 0.4);
    window.setTimeout(() => {
      srcs.forEach((s) => s.stop());
      out.disconnect();
    }, 2500);
  }

  toggle() {
    if (this.playing) this.stop();
    else this.start();
    return this.playing;
  }

  dispose() {
    window.clearInterval(this.dropTimer);
    this.sources.forEach((s) => s.stop());
    this.sources = [];
    this.playing = false;
  }
}

/** Soft three-note bell — used when a focus session ends. */
export function chime() {
  const ctx = ambient();
  const t0 = ctx.currentTime + 0.05;
  [659.25, 783.99, 1046.5].forEach((f, i) => {
    const t = t0 + i * 0.22;
    for (const [mult, amp] of [
      [1, 0.22],
      [2.76, 0.05],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 1.6);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.7);
    }
  });
}
