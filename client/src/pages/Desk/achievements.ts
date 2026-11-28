/**
 * Little desk achievements — unlocked by exploring the scene, the Linux
 * desktop, the games and the laptop. Stored per browser; unlocking fires a
 * `desk-achievement` window event that the page turns into a toast.
 */

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "sit", title: "Take a seat", desc: "Sat down at the monitor", icon: "🪑" },
  { id: "explorer", title: "Tourist", desc: "Opened every portfolio section", icon: "🧭" },
  { id: "laptop", title: "Second screen", desc: "Picked up the laptop", icon: "💻" },
  { id: "daylight", title: "Let there be light", desc: "Switched the room lights on", icon: "☀️" },
  { id: "rgb", title: "Gamer mode", desc: "Tried every RGB theme", icon: "🌈" },
  { id: "dj", title: "Crate digger", desc: "Listened to 3 different tracks", icon: "🎧" },
  { id: "hacker", title: "Power user", desc: "Ran 10 terminal commands", icon: "⌨️" },
  { id: "arcade", title: "Arcade regular", desc: "Played every game", icon: "🕹️" },
  { id: "sweeper", title: "Defused", desc: "Cleared a Minefield", icon: "💣" },
  { id: "typist", title: "Fast fingers", desc: "60+ WPM in the typing test", icon: "⚡" },
  { id: "photo", title: "Say cheese", desc: "Took a snapshot of the desk", icon: "📸" },
  { id: "owl", title: "Night owl", desc: "Visited between midnight and 5am", icon: "🦉" },
  { id: "tour", title: "Guided", desc: "Finished the desk tour", icon: "🗺️" },
  { id: "focus", title: "Deep work", desc: "Completed a 25-minute focus session", icon: "🍅" },
  { id: "rain", title: "Rainy day", desc: "Turned on the rain ambience", icon: "🌧️" },
  { id: "coder", title: "Code wizard", desc: "Aced a coding test with every answer right", icon: "🧙" },
  { id: "asmr", title: "Clack attack", desc: "500 keystrokes in the keyboard ASMR sim", icon: "🔊" },
  { id: "fragger", title: "Firewall", desc: "25 kills in Breach 3D", icon: "🎯" },
];

const KEY = "desk-achievements";
const PROGRESS_KEY = "desk-achievement-progress";

function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable — progress just won't persist */
  }
}

/** id → unlock timestamp (ms). */
export function unlocked(): Record<string, number> {
  return read<Record<string, number>>(KEY, {});
}

export function award(id: string) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return;
  const got = unlocked();
  if (got[id]) return;
  got[id] = Date.now();
  write(KEY, got);
  window.dispatchEvent(new CustomEvent<Achievement>("desk-achievement", { detail: a }));
}

/**
 * Remember a distinct value in a named set (e.g. games played) and award `id`
 * once the set reaches `need` entries.
 */
export function collect(set: string, value: string, need: number, id: string) {
  const progress = read<Record<string, string[]>>(PROGRESS_KEY, {});
  const list = progress[set] ?? [];
  if (!list.includes(value)) {
    list.push(value);
    progress[set] = list;
    write(PROGRESS_KEY, progress);
  }
  if (list.length >= need) award(id);
}

/** Count events in a named counter and award `id` at `need`. */
export function count(counter: string, need: number, id: string) {
  const progress = read<Record<string, number>>(PROGRESS_KEY + "-n", {});
  progress[counter] = (progress[counter] ?? 0) + 1;
  write(PROGRESS_KEY + "-n", progress);
  if (progress[counter] >= need) award(id);
}
