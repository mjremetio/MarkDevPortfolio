import type { DeskContent } from "../content";
import { AREA, C, F, type ScreenApp, type ScreenHooks, type UI } from "./ui";
import { ACHIEVEMENTS, count, unlocked } from "../achievements";

/**
 * An interactive shell on the monitor. Real input (history, tab completion,
 * scrollback) with commands that read the portfolio content and drive the
 * 3D room through ScreenHooks.
 */

type Line = { t: string; c?: string; logo?: boolean };

interface TerminalDeps {
  content: () => DeskContent;
  hooks: () => ScreenHooks | null;
  openUrl: (url: string) => void;
  goTab: (tab: string) => void;
  startGame: (id: string) => boolean;
  gameIds: string[];
}

const WRAP = 112;
const LH = 31;
const PROMPT = "mark@desk:~$ ";
const CHIPS = ["help", "neofetch", "projects", "skills", "music list", "typing", "play snake"];

const FILES: Record<string, string> = {
  "about.txt": "about",
  "projects/": "projects",
  "skills.json": "skills",
  "contact.md": "contact",
  "resume.pdf": "resume",
  "games/": "games",
};

const pad = (s: string, n: number) => (s.length >= n ? s : s + " ".repeat(n - s.length));
const bar = (pct: number, width = 20) => {
  const full = Math.round((pct / 100) * width);
  return "━".repeat(full) + "─".repeat(width - full);
};

export class TerminalApp implements ScreenApp {
  private lines: Line[] = [];
  private input = "";
  private history: string[] = [];
  private hIdx = -1;
  private scroll = 0;
  private bootedAt = performance.now();
  private d: TerminalDeps;

  constructor(deps: TerminalDeps) {
    this.d = deps;
    this.banner();
  }

  fps() {
    return 4; // cursor blink
  }

  onShow() {
    this.scroll = 0;
  }

  // ───────── output helpers ─────────

  private print(text = "", c?: string) {
    for (const raw of text.split("\n")) {
      if (raw.length <= WRAP) {
        this.lines.push({ t: raw, c });
        continue;
      }
      let rest = raw;
      const indent = raw.match(/^\s*/)?.[0] ?? "";
      while (rest.length > WRAP) {
        let cut = rest.lastIndexOf(" ", WRAP);
        if (cut <= indent.length) cut = WRAP;
        this.lines.push({ t: rest.slice(0, cut), c });
        rest = indent + rest.slice(cut).trimStart();
      }
      this.lines.push({ t: rest, c });
    }
    if (this.lines.length > 600) this.lines.splice(0, this.lines.length - 600);
  }

  private banner() {
    this.print("mark.dev terminal  ·  v2.0", C.cyan);
    this.print("Type 'help' for commands. Tab completes, ↑/↓ recall history, scroll to read back.", C.dim);
    this.print("");
  }

  // ───────── input ─────────

  key(e: KeyboardEvent): boolean {
    if (e.ctrlKey && e.key.toLowerCase() === "l") {
      this.lines = [];
      return true;
    }
    if (e.ctrlKey && e.key.toLowerCase() === "c") {
      this.print(PROMPT + this.input + "^C", C.dim);
      this.input = "";
      return true;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return false;
    switch (e.key) {
      case "Enter":
        this.submit(this.input);
        return true;
      case "Backspace":
        this.input = this.input.slice(0, -1);
        return true;
      case "ArrowUp":
        if (this.history.length) {
          this.hIdx = this.hIdx < 0 ? this.history.length - 1 : Math.max(0, this.hIdx - 1);
          this.input = this.history[this.hIdx];
        }
        return true;
      case "ArrowDown":
        if (this.hIdx >= 0) {
          this.hIdx++;
          if (this.hIdx >= this.history.length) {
            this.hIdx = -1;
            this.input = "";
          } else this.input = this.history[this.hIdx];
        }
        return true;
      case "Tab":
        this.complete();
        return true;
      case "PageUp":
        this.wheel(-400);
        return true;
      case "PageDown":
        this.wheel(400);
        return true;
    }
    if (e.key.length === 1 && this.input.length < 90) {
      this.input += e.key;
      this.scroll = 0;
      return true;
    }
    return false;
  }

  wheel(dy: number) {
    const max = Math.max(0, this.lines.length - 8);
    this.scroll = Math.max(0, Math.min(max, this.scroll + Math.round(-dy / 40)));
  }

  private commands(): string[] {
    return [
      "help", "about", "whoami", "projects", "project", "open", "skills", "contact", "email", "socials",
      "resume", "neofetch", "ls", "cat", "cd", "pwd", "date", "uptime", "echo", "history", "clear",
      "theme", "lights", "room", "music", "rain", "focus", "typing", "games", "play", "achievements", "hire", "sudo", "exit",
    ];
  }

  private complete() {
    const parts = this.input.split(" ");
    if (parts.length === 1) {
      const m = this.commands().filter((c) => c.startsWith(parts[0]));
      if (m.length === 1) this.input = m[0] + " ";
      else if (m.length > 1) {
        this.print(PROMPT + this.input, C.ink);
        this.print(m.join("   "), C.muted);
      }
      return;
    }
    const [cmd, arg = ""] = parts;
    const pool =
      cmd === "music" ? ["next", "prev", "list", "on", "off"]
      : cmd === "play" ? this.d.gameIds
        : cmd === "theme" ? (this.d.hooks()?.themeIds() ?? [])
          : cmd === "cat" ? Object.keys(FILES)
            : cmd === "open" ? (this.d.content().contact.socialLinks ?? []).map((s) => s.name.toLowerCase())
              : [];
    const m = pool.filter((p) => p.startsWith(arg.toLowerCase()));
    if (m.length === 1) this.input = `${cmd} ${m[0]}`;
    else if (m.length > 1) this.print(m.join("   "), C.muted);
  }

  /** Run a command as if typed (used by the clickable chips too). */
  submit(raw: string) {
    const line = raw.trim();
    this.print(PROMPT + raw, C.ink);
    this.input = "";
    this.hIdx = -1;
    this.scroll = 0;
    if (!line) return;
    if (this.history[this.history.length - 1] !== line) this.history.push(line);
    const [cmd, ...args] = line.split(/\s+/);
    count("terminal", 10, "hacker");
    try {
      this.exec(cmd.toLowerCase(), args);
    } catch (err) {
      this.print(`error: ${(err as Error).message}`, C.red);
    }
  }

  private exec(cmd: string, args: string[]): void {
    const c = this.d.content();
    const hooks = this.d.hooks();
    const arg = args.join(" ");
    switch (cmd) {
      case "help": {
        const rows: [string, string][] = [
          ["about, whoami", "who I am"],
          ["projects", "list projects  ·  project <n> for details  ·  open <n> to launch"],
          ["skills [n]", "skill categories, or bars for category n"],
          ["contact, email, socials", "get in touch  ·  open <linkedin|github|…>"],
          ["resume", "download my CV"],
          ["neofetch", "system info, the fun way"],
          ["ls, cat <file>, pwd", "poke around the filesystem"],
          ["theme [name|next]", "change the room's RGB  ·  theme list"],
          ["lights", "toggle the desk lamp"],
          ["room [on|off]", "room lights: clean day look / neon night"],
          ["music [next|prev|list|n]", "lo-fi radio — 6 original tracks"],
          ["rain [on|off]", "procedural rain ambience (mixes with lo-fi)"],
          ["focus", "Pomodoro focus timer"],
          ["typing", "typing test with PNG / CSV score export"],
          ["games, play <name>", "snake bricks bugs memory dodge mines tower type"],
          ["achievements", "what you've unlocked around the desk"],
          ["date, uptime, echo, history, clear", "the usual"],
          ["exit", "stand up from the desk"],
        ];
        this.print("Commands", C.cyan);
        rows.forEach(([a, b]) => this.print(`  ${pad(a, 36)}${b}`, C.muted));
        return;
      }
      case "about":
      case "whoami": {
        this.print(`${c.hero.name} — ${c.hero.title}`, C.cyan);
        (c.about.description ?? [c.hero.shortDescription ?? ""]).forEach((p) => {
          this.print(p, C.muted);
          this.print("");
        });
        return;
      }
      case "projects":
      case "ls-projects": {
        const list = c.projects.projects ?? [];
        this.print(`${list.length} projects`, C.cyan);
        list.forEach((p, i) => {
          const tech = (p.technologies ?? []).slice(0, 3).join(", ");
          const link = p.liveLink || p.githubLink ? " ↗" : "";
          this.print(`  ${String(i + 1).padStart(2, "0")}  ${pad(p.title.slice(0, 48) + link, 52)}${tech}`, C.muted);
        });
        this.print("Try: project 3  ·  open 1", C.dim);
        return;
      }
      case "project": {
        const p = this.projectAt(args[0]);
        if (!p) return;
        this.print(p.title, C.cyan);
        this.print(p.description, C.muted);
        if (p.technologies?.length) this.print(`stack: ${p.technologies.join(" · ")}`, C.magenta);
        const link = p.liveLink || p.githubLink;
        this.print(link ? `link:  ${link}   (open ${args[0]})` : "link:  private / not public", C.dim);
        return;
      }
      case "open": {
        if (!arg) return this.print("usage: open <project number | linkedin | github | …>", C.amber);
        const social = (c.contact.socialLinks ?? []).find((s) => s.name.toLowerCase() === arg.toLowerCase());
        if (social) {
          this.print(`opening ${social.url}`, C.green);
          return this.d.openUrl(social.url);
        }
        const p = this.projectAt(args[0]);
        if (!p) return;
        const link = p.liveLink || p.githubLink;
        if (!link) return this.print(`${p.title} has no public link.`, C.amber);
        this.print(`opening ${link}`, C.green);
        this.d.openUrl(link);
        return;
      }
      case "skills": {
        const cats = c.skills.categories ?? [];
        const n = parseInt(args[0], 10);
        if (n >= 1 && n <= cats.length) {
          const cat = cats[n - 1];
          this.print(cat.title, C.cyan);
          cat.skills.forEach((s) => this.print(`  ${pad(s.name, 38)}${bar(s.percentage)} ${s.percentage}%`, C.muted));
          return;
        }
        this.print("Skill categories", C.cyan);
        cats.forEach((cat, i) => {
          const avg = Math.round(cat.skills.reduce((a, s) => a + s.percentage, 0) / Math.max(1, cat.skills.length));
          this.print(`  ${String(i + 1).padStart(2)}  ${pad(cat.title, 34)}${bar(avg, 14)} ${avg}%`, C.muted);
        });
        this.print("Try: skills 1", C.dim);
        return;
      }
      case "contact": {
        this.print("Let's build something.", C.cyan);
        if (c.contact.email) this.print(`  email     ${c.contact.email}`, C.muted);
        (c.contact.contactInfo ?? []).filter((i) => i.type.toLowerCase() !== "email").forEach((i) => this.print(`  ${pad(i.type.toLowerCase(), 10)}${i.value}`, C.muted));
        this.print("Try: email  ·  socials", C.dim);
        return;
      }
      case "email":
        if (!c.contact.email) return this.print("no email on file", C.amber);
        this.print(`composing mail to ${c.contact.email}…`, C.green);
        return this.d.openUrl(`mailto:${c.contact.email}`);
      case "socials":
        (c.contact.socialLinks ?? []).forEach((s) => this.print(`  ${pad(s.name.toLowerCase(), 12)}${s.url}`, C.muted));
        this.print("Try: open linkedin", C.dim);
        return;
      case "resume":
        this.print("downloading Mark_Remetio_CV.pdf…", C.green);
        return this.d.openUrl("/api/download-resume");
      case "neofetch":
        return this.neofetch();
      case "ls":
        this.print(Object.keys(FILES).join("    "), C.indigo);
        return;
      case "cat": {
        const target = FILES[arg];
        if (!target) return this.print(`cat: ${arg || "<file>"}: no such file. Try 'ls'.`, C.amber);
        if (target === "resume") return this.print("binary file — run 'resume' to download it", C.amber);
        if (target === "games") return this.exec("games", []);
        return this.exec(target, []);
      }
      case "cd":
        this.print(arg ? `cd: ${arg}: you're already where the magic happens` : "~", C.muted);
        return;
      case "pwd":
        this.print("/home/mark/desk", C.muted);
        return;
      case "date":
        this.print(new Date().toString(), C.muted);
        return;
      case "uptime": {
        const s = Math.floor((performance.now() - this.bootedAt) / 1000);
        this.print(`up ${Math.floor(s / 60)}m ${s % 60}s  ·  1 user  ·  load: ideas 0.92, coffee 1.00`, C.muted);
        return;
      }
      case "echo":
        this.print(arg, C.muted);
        return;
      case "history":
        this.history.forEach((h, i) => this.print(`  ${String(i + 1).padStart(3)}  ${h}`, C.muted));
        return;
      case "clear":
        this.lines = [];
        return;
      case "theme": {
        if (!hooks) return;
        const ids = hooks.themeIds();
        if (!arg || arg === "list") {
          const cur = hooks.getState().theme;
          this.print(ids.map((id) => (id === cur ? `[${id}]` : id)).join("   "), C.muted);
          this.print("usage: theme <name>  ·  theme next", C.dim);
          return;
        }
        if (arg === "next") {
          hooks.cycleTheme();
          return this.print(`RGB → ${hooks.getState().theme}`, C.green);
        }
        if (!hooks.setTheme(arg.toLowerCase())) return this.print(`theme: unknown '${arg}'. Options: ${ids.join(", ")}`, C.amber);
        this.print(`RGB → ${arg.toLowerCase()}`, C.green);
        return;
      }
      case "lights":
      case "light": {
        if (!hooks) return;
        const want = arg === "on" ? true : arg === "off" ? false : !hooks.getState().lights;
        if (want !== hooks.getState().lights) hooks.toggleLights();
        this.print(`desk light ${want ? "on" : "off"}`, C.green);
        return;
      }
      case "room":
      case "day":
      case "night": {
        if (!hooks) return;
        const want = cmd === "day" ? true : cmd === "night" ? false : arg === "on" ? true : arg === "off" ? false : !hooks.getState().room;
        if (want !== hooks.getState().room) hooks.toggleRoom();
        this.print(want ? "room lights on — clean daytime look ☀" : "room lights off — neon night mode ☾", C.green);
        return;
      }
      case "music":
      case "radio": {
        if (!hooks) return;
        const sub = (args[0] ?? "").toLowerCase();
        const titles = hooks.tracks();
        if (sub === "list" || sub === "ls") {
          const cur = hooks.getTrack().index;
          titles.forEach((t, i) => this.print(`  ${i === cur ? "▶" : " "} ${i + 1}  ${t}`, i === cur ? C.cyan : C.muted));
          this.print("usage: music <n> · music next · music prev · music off", C.dim);
          return;
        }
        if (sub === "next" || sub === "skip") hooks.nextTrack();
        else if (sub === "prev" || sub === "back") hooks.prevTrack();
        else if (/^\d+$/.test(sub)) {
          const n = parseInt(sub, 10);
          if (n < 1 || n > titles.length) return this.print(`music: pick 1-${titles.length}`, C.amber);
          hooks.setTrack(n - 1);
        } else {
          const want = sub === "on" ? true : sub === "off" ? false : !hooks.getState().music;
          if (want !== hooks.getState().music) hooks.toggleMusic();
          if (!want) return this.print("radio paused", C.green);
        }
        const t = hooks.getTrack();
        this.print(`♪ now playing: ${t.title}  (${t.index + 1}/${titles.length})`, C.green);
        return;
      }
      case "rain": {
        if (!hooks) return;
        const want = arg === "on" ? true : arg === "off" ? false : !hooks.getRain();
        if (want !== hooks.getRain()) hooks.toggleRain();
        this.print(want ? "rain on — pitter-patter ☂" : "rain off", C.green);
        return;
      }
      case "focus":
      case "pomodoro":
        this.print("opening Focus…", C.green);
        this.d.goTab("focus");
        return;
      case "achievements":
      case "trophies": {
        const got = unlocked();
        const n = ACHIEVEMENTS.filter((a) => got[a.id]).length;
        this.print(`Achievements  ${n}/${ACHIEVEMENTS.length}`, C.cyan);
        ACHIEVEMENTS.forEach((a) =>
          this.print(`  ${got[a.id] ? "✓" : "·"} ${pad(a.title, 22)}${a.desc}`, got[a.id] ? C.green : C.dim),
        );
        if (n < ACHIEVEMENTS.length) this.print("Tip: the laptop's Stats page shows them too.", C.dim);
        return;
      }
      case "typing":
      case "typetest":
        this.print("opening Typing Test…", C.green);
        this.d.goTab("typing");
        return;
      case "games":
        this.print("Games", C.cyan);
        this.print("  snake    eat, grow, don't bite yourself", C.muted);
        this.print("  bricks   paddle + ball vs. a wall of bricks", C.muted);
        this.print("  bugs     Bug Hunt — squash bugs, spare features (30s)", C.muted);
        this.print("  memory   Pair Up — match the tech logos", C.muted);
        this.print("  dodge    Packet Dodge — survive the red packets", C.muted);
        this.print("  mines    Minefield — clear the grid, F to flag", C.muted);
        this.print("  tower    Tower — stack floors, nail perfect drops", C.muted);
        this.print("  type     typing test (15/30/60s) with score export", C.muted);
        this.print("Try: play tower", C.dim);
        return;
      case "play": {
        const id = (args[0] ?? "").toLowerCase();
        if (!this.d.startGame(id)) this.print(`play: unknown game '${id}'. Options: ${this.d.gameIds.join(", ")}`, C.amber);
        return;
      }
      case "hire":
      case "hire-me":
        this.print("Great choice. Opening the contact page…", C.green);
        this.d.goTab("contact");
        return;
      case "sudo":
        this.print("Permission denied: you'll have to hire me for root access.", C.red);
        return;
      case "rm":
        this.print("rm: nice try — this portfolio is immutable.", C.red);
        return;
      case "exit":
      case "logout":
        hooks?.exit();
        return;
      default:
        this.print(`command not found: ${cmd}. Type 'help'.`, C.amber);
    }
  }

  private projectAt(n: string | undefined) {
    const list = this.d.content().projects.projects ?? [];
    const i = parseInt(n ?? "", 10);
    if (!(i >= 1 && i <= list.length)) {
      this.print(`usage: project <1-${list.length}>`, C.amber);
      return null;
    }
    return list[i - 1];
  }

  private neofetch() {
    const c = this.d.content();
    const st = this.d.hooks()?.getState();
    const s = Math.floor((performance.now() - this.bootedAt) / 1000);
    // first 6 rows leave room for a drawn logo badge (see draw())
    const art = Array(9).fill("");
    const stats = c.hero.stats ?? [];
    const info = [
      `mark@desk`,
      `---------`,
      `OS:        mark.dev OS (WebGL)`,
      `Host:      ${c.hero.name}`,
      `Role:      ${c.hero.title}`,
      `Uptime:    ${Math.floor(s / 60)} mins`,
      `Shell:     desk-zsh 2.0`,
      `RGB:       ${st?.theme ?? "void"}${st?.music ? "   ♪ lo-fi on" : ""}`,
      `Shipped:   ${stats.map((x) => `${x.value} ${x.label.toLowerCase()}`).join(" · ")}`,
    ];
    art.forEach((a, i) => this.lines.push({ t: pad(a, 18) + "\u0000" + (info[i] ?? ""), c: C.indigo, logo: i === 0 }));
    this.print("");
  }

  // ───────── drawing ─────────

  draw(ui: UI, now: number) {
    const { ctx } = ui;
    const { x, y, w, h } = AREA;
    ui.roundRect(x, y, w, h, 24, "rgba(6, 8, 18, 0.92)", C.line);
    // title bar
    ui.roundRect(x, y, w, 52, 24, "rgba(18, 22, 44, 0.95)");
    ctx.fillStyle = "rgba(18, 22, 44, 0.95)";
    ctx.fillRect(x, y + 30, w, 22);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + 32 + i * 28, y + 26, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = C.muted;
    ctx.font = `500 22px ${F.mono}`;
    ctx.textAlign = "center";
    ctx.fillText("mark@desk: ~ — zsh", x + w / 2, y + 34);
    ctx.textAlign = "left";

    // text
    const top = y + 92;
    const bottom = y + h - 84;
    const rows = Math.floor((bottom - top) / LH) + 1;
    ctx.font = `400 24px ${F.mono}`;
    const all: Line[] = [...this.lines, { t: PROMPT + this.input, c: "prompt" }];
    const end = all.length - this.scroll;
    const start = Math.max(0, end - rows);
    const charW = ctx.measureText("M").width;
    all.slice(start, end).forEach((ln, i) => {
      const ly = top + i * LH;
      if (ln.c === "prompt") {
        ctx.fillStyle = C.green;
        ctx.fillText("mark@desk", x + 30, ly);
        ctx.fillStyle = C.ink;
        ctx.fillText(":", x + 30 + charW * 9, ly);
        ctx.fillStyle = C.indigo;
        ctx.fillText("~", x + 30 + charW * 10, ly);
        ctx.fillStyle = C.ink;
        ctx.fillText("$ " + this.input, x + 30 + charW * 11, ly);
        if (Math.floor(now / 530) % 2 === 0 && this.scroll === 0) {
          ctx.fillStyle = C.cyan;
          ctx.fillRect(x + 30 + charW * (13 + this.input.length), ly - 21, charW * 0.9, 27);
        }
        return;
      }
      if (ln.t.includes("\u0000")) {
        const [a, b] = ln.t.split("\u0000");
        if (ln.logo) {
          const lx = x + 34;
          const lyTop = ly - 22;
          const lg = ctx.createLinearGradient(lx, lyTop, lx + 190, lyTop + 190);
          lg.addColorStop(0, C.indigo);
          lg.addColorStop(1, C.cyan);
          ui.roundRect(lx, lyTop, 190, 190, 44, lg);
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 92px ${F.display}`;
          ctx.textAlign = "center";
          ctx.fillText("MR", lx + 95, lyTop + 128);
          ctx.textAlign = "left";
          ctx.font = `400 24px ${F.mono}`;
        }
        ctx.fillStyle = C.indigo;
        ctx.fillText(a, x + 30, ly);
        const [k, ...v] = b.split(":");
        ctx.fillStyle = v.length ? C.cyan : C.ink;
        ctx.fillText(v.length ? k + ":" : b, x + 30 + charW * a.length, ly);
        if (v.length) {
          ctx.fillStyle = C.muted;
          ctx.fillText(v.join(":"), x + 30 + charW * (a.length + k.length + 1), ly);
        }
        return;
      }
      ctx.fillStyle = ln.c ?? C.muted;
      ctx.fillText(ln.t, x + 30, ly);
    });
    if (this.scroll > 0) {
      ctx.fillStyle = C.dim;
      ctx.font = `500 20px ${F.mono}`;
      ctx.textAlign = "right";
      ctx.fillText(`↑ scrolled ${this.scroll} lines · scroll down to return`, x + w - 30, y + 84);
      ctx.textAlign = "left";
    }

    // clickable command chips (for mouse / touch users)
    let cx = x + 30;
    const cy = y + h - 64;
    ctx.font = `500 20px ${F.mono}`;
    for (const chip of CHIPS) {
      const cw = ctx.measureText(chip).width + 36;
      const bx = cx;
      ui.button(bx, cy, cw, 44, (hov) => {
        ui.roundRect(bx, cy, cw, 44, 22, hov ? "rgba(87,236,221,0.18)" : "rgba(150,160,230,0.08)", hov ? C.cyan : C.line);
        ctx.fillStyle = hov ? C.ink : C.muted;
        ctx.font = `500 20px ${F.mono}`;
        ctx.fillText(chip, bx + 18, cy + 29);
      }, () => this.submit(chip));
      cx += cw + 12;
    }
    ctx.fillStyle = C.dim;
    ctx.font = `400 18px ${F.mono}`;
    ctx.textAlign = "right";
    ctx.fillText("click a chip or just type", x + w - 30, cy + 29);
    ctx.textAlign = "left";
  }
}
