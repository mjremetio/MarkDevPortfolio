import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, CloudRain, Compass, Keyboard, Lamp, Monitor, Moon, MousePointerClick, Music, Palette, SkipForward, Sun, Trophy, X, Play, Square } from "lucide-react";
import { defaultDeskContent, loadDeskContent } from "./content";
import type { DeskController, DeskState, FocusMode, HintKind } from "./scene";
import { TABS, type Tab } from "./screenUI";
import { ACHIEVEMENTS, award, unlocked, type Achievement } from "./achievements";
import { SWITCHES } from "./keySynth";
import "./desk.css";

const THEME_LABELS: Record<string, string> = {
  void: "Void",
  synthwave: "Synthwave",
  matrix: "Matrix",
  arctic: "Arctic",
  off: "Off",
};

const HINTS: Record<Exclude<HintKind, null>, string> = {
  screen: "Click to sit down and use the monitor",
  side: "Click the side monitor to take the Coding Test",
  poster: "Click to browse projects",
  pc: "Click the PC to cycle RGB themes",
  lights: "Click the light bar to toggle the desk light",
  headphones: "Click the headphones for lo-fi radio",
  laptop: "Click the laptop for projects, stats & achievements",
  keyboard: "Click the keyboard for the clicky keyboard ASMR simulator",
};

/** The guided tour: each step moves the camera, then shows a caption. */
const TOUR: { title: string; body: string; go: (c: DeskController) => void }[] = [
  {
    title: "Welcome to Mark's desk",
    body: "A gaming setup built entirely in code with Three.js. No 3D model files: every object here is procedural. Here's a 30-second tour.",
    go: (c) => c.showcase("home"),
  },
  {
    title: "The ultrawide is a computer",
    body: "It boots a little Linux desktop with the portfolio, a terminal, 8 mini-games, a typing test and a focus timer. Click it any time to sit down.",
    go: (c) => c.focusScreen("home"),
  },
  {
    title: "Live code + a coding test",
    body: "The vertical monitor types out real code. Sit here to take a timed coding test in JavaScript, TypeScript, Python, Java, C#, PHP, SQL or Swift.",
    go: (c) => c.focusSide(),
  },
  {
    title: "The laptop",
    body: "A design-system board, the full project gallery and your stats and achievements. Click the laptop on the desk to use it.",
    go: (c) => c.focusLaptop("projects"),
  },
  {
    title: "RGB everything",
    body: "Click the PC to cycle the lighting themes: Void, Synthwave, Matrix, Arctic, or off.",
    go: (c) => c.showcase("pc"),
  },
  {
    title: "Lo-fi radio",
    body: "The headphones start six original, procedurally generated lo-fi tracks. Add rain from the controls for the full rainy-night mood.",
    go: (c) => c.showcase("headphones"),
  },
  {
    title: "Make it yours",
    body: "Switch the room lights for a clean daytime look, take a photo, and collect all the achievements. Enjoy the desk!",
    go: (c) => c.showcase("home"),
  },
];
const TOURED_KEY = "desk-toured";
const hasToured = () => {
  try {
    return localStorage.getItem(TOURED_KEY) === "1";
  } catch {
    return true;
  }
};
const markToured = () => {
  try {
    localStorage.setItem(TOURED_KEY, "1");
  } catch {
    /* storage unavailable */
  }
};

const countUnlocked = () => {
  const got = unlocked();
  return ACHIEVEMENTS.filter((a) => got[a.id]).length;
};

/**
 * /desk — a fully procedural Three.js gaming setup. The curved ultrawide runs
 * the live portfolio (click it to sit down and use it), the vertical monitor
 * types out code, and your real keyboard presses light up the 3D one.
 */
const Desk = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<DeskController | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<FocusMode>("none");
  const [hint, setHint] = useState<HintKind>(null);
  const [state, setState] = useState<DeskState>({ theme: "void", lights: false, room: false, music: false, track: "",
    rain: false,
    asmr: { profile: "blue", volume: 0.7, everywhere: false, auto: false },
  });
  const [pad, setPad] = useState("");
  const [clacks, setClacks] = useState(0);
  const [wpm, setWpm] = useState(0);
  const strokes = useRef<number[]>([]);
  const [tour, setTour] = useState<number | null>(null);
  const [invite, setInvite] = useState(() => !hasToured());
  const [toasts, setToasts] = useState<(Achievement & { key: number })[]>([]);
  const [earned, setEarned] = useState(countUnlocked);
  const [flash, setFlash] = useState(false);

  // achievement toasts (registered before the scene starts so load-time unlocks show)
  useEffect(() => {
    let n = 0;
    const timers: number[] = [];
    const onUnlock = (e: Event) => {
      const a = (e as CustomEvent<Achievement>).detail;
      const key = ++n;
      setEarned(countUnlocked());
      setToasts((t) => [...t.slice(-2), { ...a, key }]);
      timers.push(window.setTimeout(() => setToasts((t) => t.filter((x) => x.key !== key)), 4200));
    };
    window.addEventListener("desk-achievement", onUnlock);
    return () => {
      window.removeEventListener("desk-achievement", onUnlock);
      timers.forEach(clearTimeout);
    };
  }, []);

  const goStep = (i: number | null) => {
    setTour(i);
    if (i !== null && ctrlRef.current) TOUR[i].go(ctrlRef.current);
  };
  const startTour = () => {
    markToured();
    setInvite(false);
    goStep(0);
  };
  const endTour = (finished: boolean) => {
    setTour(null);
    if (finished) award("tour");
    ctrlRef.current?.showcase("home");
  };

  // tour keys: capture-phase so the monitor / laptop don't eat them
  useEffect(() => {
    if (tour === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Enter") {
        if (tour < TOUR.length - 1) goStep(tour + 1);
        else endTour(true);
      } else if (e.key === "ArrowLeft") {
        if (tour > 0) goStep(tour - 1);
      } else if (e.key === "Escape") endTour(false);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  // let the live WPM fall back to 0 when typing stops
  useEffect(() => {
    if (mode !== "keyboard") return;
    const id = window.setInterval(() => {
      const now = performance.now();
      strokes.current = strokes.current.filter((t) => now - t < 6000);
      setWpm(Math.round((strokes.current.length / 5) * 10));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  const openAsmr = () => {
    setClacks(ctrlRef.current?.asmr.clacks() ?? 0);
    ctrlRef.current?.focusKeyboard();
  };

  const snap = () => {
    ctrlRef.current?.snapshot();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 450);
  };

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Desk Setup — Mark Remetio";
    const mount = mountRef.current;
    if (!mount) return;
    let cancelled = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Scene code (three + addons) is split into its own chunk.
    import("./scene")
      .then(({ createDeskScene }) => {
        if (cancelled) return;
        try {
          ctrlRef.current = createDeskScene(
            mount,
            defaultDeskContent(),
            {
              onFocusChange: setMode,
              onHint: setHint,
              onReady: () => setReady(true),
              onStateChange: setState,
              onKeystroke: ({ key, clacks: n }) => {
                setClacks(n);
                if (key.length === 1) {
                  const now = performance.now();
                  strokes.current = [...strokes.current.filter((t) => now - t < 6000), now];
                  setWpm(Math.round((strokes.current.length / 5) * 10));
                  setPad((p) => (p + key).slice(-180));
                } else if (key === "Enter") setPad((p) => (p + "\n").slice(-180));
                else if (key === "Backspace") setPad((p) => p.slice(0, -1));
              },
            },
            reduced,
          );
        } catch (err) {
          console.error("3D desk failed to start:", err);
          setFailed(true);
          return;
        }
        loadDeskContent().then((c) => !cancelled && ctrlRef.current?.setContent(c));
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      document.title = prevTitle;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
  }, []);

  const jump = (tab: Tab) => ctrlRef.current?.focusScreen(tab);
  const touring = tour !== null;
  const focused = mode !== "none" || touring;

  const hintText =
    mode === "main"
      ? "Terminal & Games take your keyboard · Esc or click outside to step back"
      : mode === "side"
        ? "Pick a language · answer with A–D or 1–4 · Esc to step back"
        : mode === "keyboard"
          ? "Type on your keyboard, click the keys, or press Auto-type · Esc to step back"
          : mode === "laptop"
          ? "Click the tabs or use ← → · Esc or click outside to step back"
        : hint
          ? HINTS[hint]
          : "Drag to look around · Scroll to zoom · Click things on the desk · Try typing";

  return (
    <div className={`desk-page ${state.room ? "is-day" : ""}`}>
      <div ref={mountRef} className="desk-canvas" />

      <header className="desk-bar">
        <a href="/" className="desk-chip">
          <ArrowLeft size={16} /> Portfolio
        </a>
        <div className="desk-title">
          <span className="desk-dot" /> Mark's Desk
        </div>
        {touring ? (
          <button className="desk-chip" onClick={() => endTour(false)}>
            <X size={16} /> End tour <kbd>Esc</kbd>
          </button>
        ) : focused ? (
          <button className="desk-chip" onClick={() => ctrlRef.current?.exitFocus()}>
            <X size={16} /> Stand up <kbd>Esc</kbd>
          </button>
        ) : (
          <div className="desk-bar-actions">
            <button className="desk-chip" onClick={startTour} disabled={!ready}>
              <Compass size={16} /> Tour
            </button>
            <button className="desk-chip desk-chip-primary" onClick={() => jump("home")} disabled={!ready}>
              <Monitor size={16} /> Use the monitor
            </button>
          </div>
        )}
      </header>

      <div className={`desk-dock ${focused ? "hidden" : ""}`} role="toolbar" aria-label="Desk controls">
        <button
          className="desk-tool"
          onClick={() => ctrlRef.current?.cycleTheme()}
          disabled={!ready}
          aria-label={`RGB theme: ${THEME_LABELS[state.theme] ?? state.theme}. Click to change.`}
        >
          <Palette size={16} />
          <span>RGB</span>
          <em data-theme={state.theme}>{THEME_LABELS[state.theme] ?? state.theme}</em>
        </button>
        <button
          className="desk-tool"
          onClick={() => ctrlRef.current?.toggleRoom()}
          disabled={!ready}
          aria-pressed={state.room}
          aria-label={state.room ? "Room lights on (clean look). Click for night mode." : "Room lights off (neon). Click to switch the lights on."}
        >
          {state.room ? <Sun size={16} /> : <Moon size={16} />}
          <span>{state.room ? "Lights on" : "Lights off"}</span>
        </button>
        <button
          className="desk-tool"
          onClick={() => ctrlRef.current?.toggleLights()}
          disabled={!ready}
          aria-pressed={state.lights}
        >
          <Lamp size={16} />
          <span>Desk lamp</span>
        </button>
        <button
          className="desk-tool"
          onClick={() => ctrlRef.current?.toggleMusic()}
          disabled={!ready}
          aria-pressed={state.music}
        >
          <Music size={16} />
          <span>Lo-fi</span>
          {state.music && (
            <i className="desk-eq" aria-hidden="true">
              <b />
              <b />
              <b />
            </i>
          )}
        </button>
        <button
          className="desk-tool"
          onClick={() => ctrlRef.current?.toggleRain()}
          disabled={!ready}
          aria-pressed={state.rain}
        >
          <CloudRain size={16} />
          <span>Rain</span>
        </button>
        <button className="desk-tool" onClick={openAsmr} disabled={!ready} aria-label="Open the clicky keyboard ASMR simulator">
          <Keyboard size={16} />
          <span>ASMR</span>
        </button>
        <button className="desk-tool" onClick={snap} disabled={!ready} aria-label="Save a photo of the desk as a PNG">
          <Camera size={16} />
          <span>Photo</span>
        </button>
        <button
          className="desk-tool"
          onClick={() => ctrlRef.current?.focusLaptop("stats")}
          disabled={!ready}
          aria-label={`Achievements: ${earned} of ${ACHIEVEMENTS.length} unlocked. Open them on the laptop.`}
        >
          <Trophy size={16} />
          <span>
            {earned}/{ACHIEVEMENTS.length}
          </span>
        </button>
        {state.music && (
          <button className="desk-tool desk-track" onClick={() => ctrlRef.current?.nextTrack()} aria-label={`Now playing ${state.track}. Next track.`}>
            <SkipForward size={16} />
            <span>{state.track}</span>
          </button>
        )}
      </div>

      <nav className={`desk-tabs ${focused ? "hidden" : ""}`} aria-label="Open a portfolio section on the monitor">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => jump(t.id)} disabled={!ready}>
            {t.label}
          </button>
        ))}
      </nav>

      {mode === "keyboard" && !touring && (
        <section className="desk-asmr" aria-label="Keyboard ASMR simulator">
          <div className="desk-asmr-head">
            <div>
              <h2>Keyboard ASMR</h2>
              <small>Type, click the keys, or let the auto-typer go</small>
            </div>
            <div className="desk-asmr-stats">
              <span>
                <b>{wpm}</b> wpm
              </span>
              <span>
                <b>{clacks.toLocaleString()}</b> clacks
              </span>
            </div>
          </div>
          <div className="desk-asmr-switches" role="radiogroup" aria-label="Switch type">
            {SWITCHES.map((s) => (
              <button
                key={s.id}
                role="radio"
                aria-checked={state.asmr.profile === s.id}
                className={state.asmr.profile === s.id ? "on" : ""}
                onClick={() => ctrlRef.current?.asmr.setProfile(s.id)}
                title={s.desc}
              >
                <i style={{ background: s.color }} />
                {s.name}
              </button>
            ))}
          </div>
          <div className="desk-asmr-pad" aria-live="off">
            {pad.split("\n").slice(-2).map((line, i, arr) => (
              <div key={i}>
                {line.length > 70 ? "…" + line.slice(-69) : line}
                {i === arr.length - 1 && <span className="desk-caret" />}
              </div>
            ))}
            {!pad && <em>Start typing…</em>}
          </div>
          <div className="desk-asmr-foot">
            <button
              className={`desk-chip ${state.asmr.auto ? "" : "desk-chip-primary"}`}
              onClick={() => ctrlRef.current?.asmr.autoType(!state.asmr.auto)}
            >
              {state.asmr.auto ? <Square size={14} /> : <Play size={14} />}
              {state.asmr.auto ? "Stop" : "Auto-type"}
            </button>
            <label className="desk-asmr-vol">
              Volume
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={state.asmr.volume}
                onChange={(e) => ctrlRef.current?.asmr.setVolume(Number(e.target.value))}
              />
            </label>
            <label className="desk-asmr-check">
              <input
                type="checkbox"
                checked={state.asmr.everywhere}
                onChange={(e) => ctrlRef.current?.asmr.setEverywhere(e.target.checked)}
              />
              Clicky sounds everywhere
            </label>
          </div>
        </section>
      )}

      {touring && (
        <div className="desk-tour" role="dialog" aria-label="Desk tour">
          <div className="desk-tour-step">
            Tour · {tour + 1} / {TOUR.length}
          </div>
          <h2>{TOUR[tour].title}</h2>
          <p>{TOUR[tour].body}</p>
          <div className="desk-tour-foot">
            <div className="desk-tour-dots" aria-hidden="true">
              {TOUR.map((_, i) => (
                <i key={i} className={i === tour ? "on" : i < tour ? "done" : ""} />
              ))}
            </div>
            <div className="desk-tour-btns">
              <button className="desk-chip" onClick={() => (tour > 0 ? goStep(tour - 1) : endTour(false))}>
                {tour > 0 ? "Back" : "Skip"}
              </button>
              <button
                className="desk-chip desk-chip-primary"
                onClick={() => (tour < TOUR.length - 1 ? goStep(tour + 1) : endTour(true))}
                autoFocus
              >
                {tour < TOUR.length - 1 ? "Next →" : "Finish"}
              </button>
            </div>
          </div>
        </div>
      )}
      {invite && ready && !failed && !touring && mode === "none" && (
        <div className="desk-invite">
          <Compass size={15} />
          <span>New here? Take the 30-second tour</span>
          <button className="desk-chip desk-chip-primary" onClick={startTour}>
            Start
          </button>
          <button
            className="desk-invite-x"
            aria-label="Dismiss the tour invite"
            onClick={() => {
              markToured();
              setInvite(false);
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      <p className={`desk-hint ${ready && !failed && !touring && mode !== "keyboard" ? "show" : ""}`} aria-live="polite">
        <MousePointerClick size={15} />
        {hintText}
      </p>

      <div className="desk-toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.key} className="desk-toast">
            <span className="desk-toast-icon" aria-hidden="true">
              {t.icon}
            </span>
            <div>
              <small>Achievement unlocked</small>
              <strong>{t.title}</strong>
              <span>{t.desc}</span>
            </div>
          </div>
        ))}
      </div>
      {flash && <div className="desk-flash" aria-hidden="true" />}

      {!ready && !failed && (
        <div className="desk-loader" role="status">
          <div className="desk-spinner" />
          <span>Building the setup…</span>
        </div>
      )}
      {failed && (
        <div className="desk-loader" role="alert">
          <span>Your browser couldn't start WebGL, so the 3D desk can't load.</span>
          <a href="/" className="desk-chip desk-chip-primary">
            Back to the portfolio
          </a>
        </div>
      )}
    </div>
  );
};

export default Desk;
