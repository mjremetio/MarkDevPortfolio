import * as THREE from "three";
import { C, F, saveBest, type UI } from "./ui";
import { BOARD, type Game, type Pt } from "./arcade";
import { award } from "../achievements";

/**
 * BREACH — an original tactical first-person shooter. A real Three.js scene
 * (sun + soft shadows, textured sandstone outpost, crates, containers) is
 * rendered offscreen and composited onto the monitor. Soldier enemies patrol,
 * hear gunfire, take cover-strafes and shoot back in bursts. The rifle has
 * recoil, a spray pattern, movement inaccuracy, reloads and headshots.
 *
 * Controls: click the game to lock the mouse (Esc releases) · WASD move ·
 * Shift walk (accurate) · Space jump · click / F fire · R reload · ←/→ turn.
 */

// ───────────────────────────── map ─────────────────────────────
const CELL = 2;
// # wall · c crate (cover you can see over when crouched… or not) · m container · P player spawn
const MAP = [
  "##################",
  "#....c.....#.....#",
  "#.cc.......#..m..#",
  "#....###...#..m..#",
  "#......#.........#",
  "#..P...#...cc....#",
  "####...#...c..####",
  "#..........c.....#",
  "#...cc...........#",
  "#...c....####....#",
  "#........#..#..c.#",
  "#..mm....#..#..c.#",
  "#........##.#....#",
  "#.....c.......cc.#",
  "#.....c...#......#",
  "#..####...#..m...#",
  "#.........#..m...#",
  "##################",
];
const MW = MAP[0].length;
const MH = MAP.length;
const at = (gx: number, gz: number) => (gx < 0 || gz < 0 || gx >= MW || gz >= MH ? "#" : MAP[gz][gx]);
const cellOf = (v: number) => Math.floor(v / CELL);
const walkable = (c: string) => c === "." || c === "P";
const solidAt = (x: number, z: number) => !walkable(at(cellOf(x), cellOf(z)));
const blocksSight = (x: number, z: number) => {
  const c = at(cellOf(x), cellOf(z));
  return c === "#" || c === "m";
};
const center = (g: number) => g * CELL + CELL / 2;

function lineOfSight(ax: number, az: number, bx: number, bz: number) {
  const d = Math.hypot(bx - ax, bz - az);
  const steps = Math.ceil(d / 0.25);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (blocksSight(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
  }
  return true;
}

/** BFS on the grid → next waypoint (world coords) toward a target. */
function nextStep(fx: number, fz: number, tx: number, tz: number): { x: number; z: number } | null {
  const sx = cellOf(fx);
  const sz = cellOf(fz);
  const gx = cellOf(tx);
  const gz = cellOf(tz);
  if (sx === gx && sz === gz) return { x: tx, z: tz };
  const start = sx + sz * MW;
  const prev = new Int32Array(MW * MH).fill(-1);
  const q = [start];
  prev[start] = start;
  for (let qi = 0; qi < q.length; qi++) {
    const cur = q[qi];
    const cx = cur % MW;
    const cz = (cur / MW) | 0;
    if (cx === gx && cz === gz) {
      let n = cur;
      while (prev[n] !== start) n = prev[n];
      return { x: center(n % MW), z: center((n / MW) | 0) };
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx;
      const nz = cz + dz;
      const k = nx + nz * MW;
      if (walkable(at(nx, nz)) && prev[k] < 0) {
        prev[k] = cur;
        q.push(k);
      }
    }
  }
  return null;
}

// ───────────────────────────── procedural textures ─────────────────────────────
function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = true) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const speckle = (c: CanvasRenderingContext2D, w: number, h: number, n: number, rgb: string, a = 0.12, r = 1.6) => {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${rgb},${Math.random() * a})`;
    c.fillRect(Math.random() * w, Math.random() * h, Math.random() * r + 0.5, Math.random() * r + 0.5);
  }
};
let TEX: ReturnType<typeof makeTextures> | null = null;
function makeTextures() {
  const sand = canvasTex(256, 256, (c) => {
    c.fillStyle = "#c9a878";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 30; i++) {
      c.fillStyle = `rgba(${Math.random() < 0.5 ? "150,115,75" : "225,200,160"},0.12)`;
      c.beginPath();
      c.ellipse(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 40, 10 + Math.random() * 20, Math.random() * 3, 0, Math.PI * 2);
      c.fill();
    }
    speckle(c, 256, 256, 5000, "80,60,40", 0.25);
    speckle(c, 256, 256, 2000, "255,240,210", 0.25);
  });
  const wall = canvasTex(256, 410, (c) => {
    c.fillStyle = "#b99a6c";
    c.fillRect(0, 0, 256, 410);
    const rowH = 32;
    for (let r = 0; r * rowH < 410; r++) {
      const off = r % 2 ? 32 : 0;
      for (let x = -off; x < 256; x += 64) {
        const tone = 190 + Math.random() * 30;
        c.fillStyle = `rgb(${tone},${tone * 0.83},${tone * 0.6})`;
        c.fillRect(x + 2, r * rowH + 2, 60, rowH - 4);
      }
    }
    speckle(c, 256, 410, 6000, "70,50,30", 0.22);
    const g = c.createLinearGradient(0, 0, 0, 410);
    g.addColorStop(0, "rgba(255,245,225,0.12)");
    g.addColorStop(0.75, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(60,40,20,0.45)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 410);
  });
  const crate = canvasTex(256, 256, (c) => {
    c.fillStyle = "#8a6236";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      c.fillStyle = `rgba(0,0,0,${0.15 + Math.random() * 0.1})`;
      c.fillRect(0, y, 256, 3);
      for (let i = 0; i < 40; i++) {
        c.fillStyle = `rgba(60,35,15,${Math.random() * 0.25})`;
        c.fillRect(Math.random() * 256, y + Math.random() * 30, 30 + Math.random() * 60, 1);
      }
    }
    c.strokeStyle = "#5e3f1e";
    c.lineWidth = 22;
    c.strokeRect(11, 11, 234, 234);
    c.beginPath();
    c.moveTo(16, 16);
    c.lineTo(240, 240);
    c.stroke();
    c.fillStyle = "#3b2a18";
    for (const [x, y] of [[11, 11], [245, 11], [11, 245], [245, 245]]) c.fillRect(x - 4, y - 4, 8, 8);
    c.fillStyle = "rgba(20,15,10,0.6)";
    c.font = "700 26px monospace";
    c.textAlign = "center";
    c.fillText("SUPPLY 07", 128, 120);
  });
  const container = canvasTex(256, 256, (c) => {
    c.fillStyle = "#3f5d6b";
    c.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, "rgba(0,0,0,0.25)");
      g.addColorStop(0.5, "rgba(255,255,255,0.12)");
      g.addColorStop(1, "rgba(0,0,0,0.25)");
      c.fillStyle = g;
      c.fillRect(x, 0, 16, 256);
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(${120 + Math.random() * 40},60,25,${Math.random() * 0.4})`;
      c.beginPath();
      c.arc(Math.random() * 256, Math.random() * 256, Math.random() * 6, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "rgba(230,230,220,0.7)";
    c.font = "700 22px monospace";
    c.fillText("OPS 4417", 20, 40);
  });
  const camo = canvasTex(128, 128, (c) => {
    c.fillStyle = "#8b7b58";
    c.fillRect(0, 0, 128, 128);
    for (const col of ["#6c6044", "#5a5236", "#a8966c", "#4a3f2c"])
      for (let i = 0; i < 9; i++) {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 14, 4 + Math.random() * 8, Math.random() * 3, 0, Math.PI * 2);
        c.fill();
      }
    speckle(c, 128, 128, 800, "0,0,0", 0.15);
  });
  const sky = canvasTex(
    16,
    256,
    (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#5f8fcc");
      g.addColorStop(0.45, "#a9c4e0");
      g.addColorStop(0.55, "#e9dcc0");
      g.addColorStop(1, "#d8c49c");
      c.fillStyle = g;
      c.fillRect(0, 0, 16, 256);
    },
    false,
  );
  const flash = canvasTex(
    128,
    128,
    (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,230,1)");
      g.addColorStop(0.25, "rgba(255,200,90,0.9)");
      g.addColorStop(1, "rgba(255,120,20,0)");
      c.fillStyle = g;
      c.translate(64, 64);
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(0, -8);
        c.lineTo(60, 0);
        c.lineTo(0, 8);
        c.fill();
      }
      c.beginPath();
      c.arc(0, 0, 26, 0, Math.PI * 2);
      c.fill();
    },
    false,
  );
  const puff = canvasTex(
    64,
    64,
    (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    },
    false,
  );
  const hole = canvasTex(
    64,
    64,
    (c) => {
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, "rgba(10,8,6,1)");
      g.addColorStop(0.3, "rgba(30,22,14,0.9)");
      g.addColorStop(0.6, "rgba(60,45,30,0.4)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    },
    false,
  );
  return { sand, wall, crate, container, camo, sky, flash, puff, hole };
}

// ───────────────────────────── audio ─────────────────────────────
let actx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let sfxOut: GainNode | null = null;
function audio() {
  if (!actx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    actx = new Ctx();
    noise = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // keep gunfire punchy but never clipping
    const lim = actx.createDynamicsCompressor();
    lim.threshold.value = -6;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.002;
    lim.release.value = 0.12;
    sfxOut = actx.createGain();
    sfxOut.gain.value = 0.8;
    sfxOut.connect(lim).connect(actx.destination);
  }
  if (actx.state === "suspended") void actx.resume();
  return actx;
}
function gunshot(vol: number, far = 0) {
  const ctx = audio();
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 6500 - far * 5000;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 90;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.16 + far * 0.25);
  src.connect(lp).connect(hp).connect(g).connect(sfxOut!);
  src.start(t, Math.random() * 0.5, 0.5);
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(160, t);
  o.frequency.exponentialRampToValueAtTime(70, t + 0.1);
  const og = ctx.createGain();
  og.gain.setValueAtTime(vol * 0.6, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  o.connect(og).connect(sfxOut!);
  o.start(t);
  o.stop(t + 0.16);
}
function blip(freq: number, vol: number, dur = 0.05, type: OscillatorType = "square") {
  const ctx = audio();
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(sfxOut!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// ───────────────────────────── shared renderer ─────────────────────────────
let R: THREE.WebGLRenderer | null = null;
function getRenderer(w: number, h: number) {
  if (!R) {
    R = new THREE.WebGLRenderer({ antialias: true });
    R.setPixelRatio(1);
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.toneMapping = THREE.ACESFilmicToneMapping;
    R.toneMappingExposure = 1.05;
    R.outputColorSpace = THREE.SRGBColorSpace;
    R.autoClear = false;
  }
  const s = R.getSize(new THREE.Vector2());
  if (s.x !== w || s.y !== h) R.setSize(w, h, false);
  return R;
}

// ───────────────────────────── soldier model ─────────────────────────────
interface Soldier {
  root: THREE.Group;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  chest: THREE.Group;
  muzzle: THREE.Object3D;
  flash: THREE.Sprite;
  hit: THREE.Mesh[];
}
let SOLDIER_MATS: Record<string, THREE.Material> | null = null;
function buildSoldier(): Soldier {
  const T = TEX!;
  SOLDIER_MATS ??= {
    camo: new THREE.MeshStandardMaterial({ map: T.camo, roughness: 0.92 }),
    vest: new THREE.MeshStandardMaterial({ color: 0x4d4b33, roughness: 0.85 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.7 }),
    boot: new THREE.MeshStandardMaterial({ color: 0x3a2e22, roughness: 0.8 }),
    helmet: new THREE.MeshStandardMaterial({ color: 0x5b5f42, roughness: 0.6 }),
    gun: new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.45, metalness: 0.6 }),
    goggles: new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.1, metalness: 0.5 }),
  };
  const M = SOLDIER_MATS;
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, part = "body") => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.userData.part = part;
    return mesh;
  };
  const root = new THREE.Group();
  const hit: THREE.Mesh[] = [];
  const add = (parent: THREE.Object3D, m: THREE.Mesh) => {
    parent.add(m);
    hit.push(m);
    return m;
  };
  const leg = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, 0.95, 0);
    add(hip, box(0.16, 0.46, 0.18, M.camo, 0, -0.23, 0, "leg"));
    const knee = new THREE.Group();
    knee.position.y = -0.46;
    add(knee, box(0.14, 0.42, 0.16, M.camo, 0, -0.21, 0, "leg"));
    add(knee, box(0.15, 0.1, 0.27, M.boot, 0, -0.44, 0.04, "leg"));
    hip.add(knee);
    root.add(hip);
    return { hip, knee };
  };
  const L = leg(-1);
  const Rg = leg(1);
  const chest = new THREE.Group();
  chest.position.y = 0.95;
  root.add(chest);
  add(chest, box(0.4, 0.56, 0.22, M.camo, 0, 0.3, 0));
  add(chest, box(0.44, 0.38, 0.3, M.vest, 0, 0.33, 0));
  for (const x of [-0.12, 0, 0.12]) add(chest, box(0.1, 0.12, 0.06, M.vest, x, 0.22, 0.17));
  add(chest, box(0.42, 0.06, 0.26, M.black, 0, 0.06, 0));
  add(chest, box(0.09, 0.08, 0.09, M.black, 0, 0.6, 0, "head"));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), M.black);
  head.position.set(0, 0.72, 0.01);
  head.castShadow = true;
  head.userData.part = "head";
  add(chest, head);
  const hel = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.helmet);
  hel.position.set(0, 0.75, 0);
  hel.scale.set(1, 0.85, 1.08);
  hel.castShadow = true;
  hel.userData.part = "head";
  add(chest, hel);
  add(chest, box(0.2, 0.05, 0.04, M.goggles, 0, 0.73, 0.11, "head"));
  const arm = (side: number, rx: number, rz: number, ex: number) => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.26, 0.52, 0);
    sh.rotation.set(rx, 0, rz);
    add(sh, box(0.12, 0.32, 0.13, M.camo, 0, -0.16, 0));
    const el = new THREE.Group();
    el.position.y = -0.32;
    el.rotation.x = ex;
    add(el, box(0.11, 0.28, 0.12, M.camo, 0, -0.14, 0));
    add(el, box(0.1, 0.1, 0.1, M.black, 0, -0.31, 0));
    sh.add(el);
    chest.add(sh);
  };
  arm(1, -1.0, 0.15, -0.75);
  arm(-1, -1.35, -0.45, -0.25);
  const rifle = new THREE.Group();
  rifle.position.set(0.07, 0.36, 0.3);
  rifle.add(box(0.05, 0.08, 0.5, M.gun, 0, 0, 0));
  rifle.add(box(0.035, 0.14, 0.06, M.gun, 0, -0.1, 0.05));
  rifle.add(box(0.045, 0.07, 0.18, M.gun, 0, -0.01, -0.3));
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), M.gun);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.36;
  rifle.add(barrel);
  const muzzle = new THREE.Object3D();
  muzzle.position.z = 0.48;
  rifle.add(muzzle);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  flash.scale.setScalar(0.45);
  flash.visible = false;
  muzzle.add(flash);
  chest.add(rifle);
  return { root, hipL: L.hip, hipR: Rg.hip, kneeL: L.knee, kneeR: Rg.knee, chest, muzzle, flash, hit };
}

// ───────────────────────────── viewmodel rifle ─────────────────────────────
function buildViewmodel() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.38, metalness: 0.75 });
  const poly = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.7 });
  const fde = new THREE.MeshStandardMaterial({ color: 0x8f7d5c, roughness: 0.75 });
  const glove = new THREE.MeshStandardMaterial({ color: 0x232321, roughness: 0.9 });
  const sleeve = new THREE.MeshStandardMaterial({ map: TEX!.camo, roughness: 0.95 });
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.rotation.x = rx;
    g.add(b);
    return b;
  };
  box(0.05, 0.075, 0.3, metal, 0, 0, 0); // receiver
  box(0.028, 0.012, 0.3, metal, 0, 0.044, -0.02); // top rail
  for (let i = 0; i < 12; i++) box(0.03, 0.004, 0.008, poly, 0, 0.051, -0.15 + i * 0.024);
  box(0.058, 0.062, 0.24, fde, 0, -0.002, -0.27); // handguard
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 12), metal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = -0.47;
  g.add(barrel);
  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 12), poly);
  brake.rotation.x = Math.PI / 2;
  brake.position.z = -0.57;
  g.add(brake);
  const mag = box(0.032, 0.17, 0.075, metal, 0, -0.115, -0.05, 0.22);
  box(0.032, 0.1, 0.045, poly, 0, -0.085, 0.1, -0.35); // grip
  box(0.042, 0.075, 0.2, fde, 0, -0.012, 0.25); // stock
  const sightHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 20, 1, true), poly);
  sightHousing.rotation.x = Math.PI / 2;
  sightHousing.position.set(0, 0.078, -0.03);
  g.add(sightHousing);
  box(0.03, 0.02, 0.05, poly, 0, 0.058, -0.03);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
  dot.position.set(0, 0.078, -0.03);
  g.add(dot);
  // gloved hands + sleeves
  box(0.065, 0.09, 0.1, glove, 0.005, -0.09, 0.12, -0.35);
  box(0.09, 0.09, 0.3, sleeve, 0.04, -0.14, 0.3, -0.5);
  box(0.075, 0.06, 0.1, glove, -0.012, -0.045, -0.28);
  box(0.09, 0.085, 0.3, sleeve, -0.09, -0.14, -0.14, 0.6).rotation.y = 0.6;
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX!.flash, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  flash.position.z = -0.63;
  flash.scale.setScalar(0.22);
  flash.visible = false;
  g.add(flash);
  return { group: g, flash, mag };
}

// ───────────────────────────── game ─────────────────────────────
interface Enemy {
  s: Soldier;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  dying: number;
  engaged: boolean;
  react: number;
  burst: number;
  cool: number;
  strafe: number;
  strafeT: number;
  phase: number;
  goal: { x: number; z: number } | null;
  repath: number;
  seen: number;
  flashT: number;
  name: string;
}
interface Fx {
  obj: THREE.Sprite;
  life: number;
  max: number;
  vy: number;
  grow: number;
}

const MAG = 30;
const RELOAD = 2.3;
const ROUND_TIME = 115;
const NAMES = ["Viper", "Rook", "Ghost", "Jackal", "Nomad", "Talon", "Saber", "Cobra", "Ranger", "Hex"];

export class Shooter implements Game {
  id = "fps";
  score = 0;
  over = false;
  status = "Click to lock the mouse · WASD · R reload";
  fps = 60;

  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(74, BOARD.w / BOARD.h, 0.05, 140);
  private vmScene = new THREE.Scene();
  private vmCam = new THREE.PerspectiveCamera(58, BOARD.w / BOARD.h, 0.01, 5);
  private vm: ReturnType<typeof buildViewmodel>;
  private world: THREE.Object3D[] = [];
  private camLight = new THREE.PointLight(0xffc070, 0, 9, 2);
  private ray = new THREE.Raycaster();
  private decals: THREE.Mesh[] = [];
  private decalIdx = 0;
  private fx: Fx[] = [];
  private tracers: { line: THREE.Line; life: number }[] = [];

  // player
  private px = 0;
  private pz = 0;
  private py = 0;
  private vy = 0;
  private vx = 0;
  private vz = 0;
  private yaw = 0;
  private pitch = 0;
  private punch = 0;
  private punchYaw = 0;
  private heat = 0;
  private hp = 100;
  private armor = 100;
  private ammo = MAG;
  private reserve = 90;
  private reloadT = 0;
  private fireCool = 0;
  private trigger = false;
  private held = new Set<string>();
  private bob = 0;
  private sway = { x: 0, y: 0 };
  private kick = 0;
  private hitMark = 0;
  private hitHead = false;
  private hurt: { ang: number; t: number }[] = [];
  private lastMouseX: number | null = null;
  private hoverIn = false;

  // match
  private enemies: Enemy[] = [];
  private round = 0;
  private roundT = ROUND_TIME;
  private banner = { text: "", sub: "", t: 0 };
  private between = 0;
  /** Freeze time at round start: look around, nobody moves or shoots. */
  private freeze = 0;
  private kills = 0;
  private headshots = 0;
  private shots = 0;
  private hits = 0;
  private roundsWon = 0;
  private feed: { killer: string; victim: string; hs: boolean; t: number; mine: boolean }[] = [];
  private attached = false;

  constructor() {
    TEX ??= makeTextures();
    this.buildWorld();
    this.vm = buildViewmodel();
    this.vmScene.add(this.vm.group);
    this.vmScene.add(new THREE.HemisphereLight(0xdfe8ff, 0x8a6a45, 1.1));
    const vmSun = new THREE.DirectionalLight(0xfff1d6, 1.6);
    vmSun.position.set(1, 2, 1);
    this.vmScene.add(vmSun);
    this.cam.rotation.order = "YXZ";
    this.cam.add(this.camLight);
    this.scene.add(this.cam);
    this.startRound(true);
  }

  private buildWorld() {
    const T = TEX!;
    const s = this.scene;
    s.background = new THREE.Color(0xd8c8a8);
    s.fog = new THREE.Fog(0xdccdb0, 26, 75);
    const cx = (MW * CELL) / 2;
    const cz = (MH * CELL) / 2;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 12), new THREE.MeshBasicMaterial({ map: T.sky, side: THREE.BackSide, fog: false }));
    sky.position.set(cx, 0, cz);
    s.add(sky);
    s.add(new THREE.HemisphereLight(0xc4d8f5, 0xb08a5a, 0.85));
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
    sun.position.set(cx + 14, 30, cz + 9);
    sun.target.position.set(cx, 0, cz);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -26;
    sc.right = sc.top = 26;
    sc.near = 5;
    sc.far = 80;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    s.add(sun, sun.target);

    T.sand.repeat.set(MW * 1.5, MH * 1.5);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(MW * CELL, MH * CELL), new THREE.MeshStandardMaterial({ map: T.sand, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(cx, 0, cz);
    ground.receiveShadow = true;
    s.add(ground);
    this.world.push(ground);

    const cells = { "#": [] as [number, number][], c: [] as [number, number][], m: [] as [number, number][] };
    MAP.forEach((row, z) => row.split("").forEach((ch, x) => ch in cells && cells[ch as keyof typeof cells].push([x, z])));
    const dummy = new THREE.Object3D();
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, list: [number, number][], y: number, jitter = 0) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, z], i) => {
        dummy.position.set(center(x), y, center(z));
        dummy.rotation.set(0, jitter ? (Math.random() - 0.5) * jitter : 0, 0);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      im.castShadow = im.receiveShadow = true;
      s.add(im);
      this.world.push(im);
    };
    inst(new THREE.BoxGeometry(CELL, 3.4, CELL), new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.92 }), cells["#"], 1.7);
    const crateMat = new THREE.MeshStandardMaterial({ map: T.crate, roughness: 0.85 });
    inst(new THREE.BoxGeometry(1.8, 1.2, 1.8), crateMat, cells.c, 0.6, 0.12);
    const stacked = cells.c.filter((_, i) => i % 3 === 0);
    if (stacked.length) inst(new THREE.BoxGeometry(1.2, 1.0, 1.2), crateMat, stacked, 1.7, 0.5);
    inst(new THREE.BoxGeometry(CELL, 2.7, CELL), new THREE.MeshStandardMaterial({ map: T.container, roughness: 0.55, metalness: 0.45 }), cells.m, 1.35);

    const decalMat = new THREE.MeshBasicMaterial({ map: T.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    for (let i = 0; i < 80; i++) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), decalMat);
      d.visible = false;
      s.add(d);
      this.decals.push(d);
    }
  }

  // ── rounds ──
  private spawnPlayer() {
    MAP.forEach((row, z) => {
      const x = row.indexOf("P");
      if (x >= 0) {
        this.px = center(x);
        this.pz = center(z);
      }
    });
    this.yaw = -Math.PI / 2; // face east (+x)
    this.pitch = 0;
    Object.assign(this, { py: 0, vy: 0, vx: 0, vz: 0, hp: 100, armor: 100, ammo: MAG, reserve: 90, reloadT: 0, punch: 0, punchYaw: 0, heat: 0 });
  }

  private startRound(first = false) {
    if (first) this.round = 0;
    this.round++;
    this.roundT = ROUND_TIME;
    for (const e of this.enemies) this.scene.remove(e.s.root);
    this.enemies = [];
    this.decals.forEach((d) => (d.visible = false));
    this.spawnPlayer();
    const count = Math.min(8, 2 + this.round);
    const open: [number, number][] = [];
    MAP.forEach((row, z) => row.split("").forEach((c, x) => c === "." && Math.hypot(center(x) - this.px, center(z) - this.pz) > 14 && open.push([x, z])));
    for (let i = 0; i < count; i++) {
      const [gx, gz] = open.splice((Math.random() * open.length) | 0, 1)[0];
      const s = buildSoldier();
      const e: Enemy = {
        s,
        x: center(gx),
        z: center(gz),
        yaw: Math.random() * Math.PI * 2,
        hp: 100,
        dying: 0,
        engaged: false,
        react: 0,
        burst: 0,
        cool: 1,
        strafe: 1,
        strafeT: 0,
        phase: Math.random() * 6,
        goal: null,
        repath: 0,
        seen: 99,
        flashT: 0,
        name: NAMES[i % NAMES.length],
      };
      s.hit.forEach((m) => (m.userData.enemy = e));
      this.scene.add(s.root);
      this.enemies.push(e);
    }
    this.freeze = 3;
    this.banner = { text: `ROUND ${this.round}`, sub: `Eliminate ${count} hostiles`, t: 2.6 };
  }

  // ── input ──
  private onMove = (e: MouseEvent) => {
    if (!document.pointerLockElement || this.over) return;
    this.yaw -= e.movementX * 0.0021;
    this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - e.movementY * 0.0021));
    this.sway.x += e.movementX * 0.00004;
    this.sway.y += e.movementY * 0.00004;
  };
  private onDown = (e: MouseEvent) => {
    if (e.button !== 0) return;
    if (!document.pointerLockElement) {
      // a real user gesture over the game → grab the mouse for proper aiming
      if (this.hoverIn && !this.over) {
        try {
          const r = document.body.requestPointerLock?.() as unknown as Promise<void> | undefined;
          r?.catch?.(() => {});
        } catch {
          /* pointer lock unavailable — hover-look fallback */
        }
      }
      return;
    }
    if (this.over) return this.reset();
    this.trigger = true;
    this.fire();
  };
  private onUp = (e: MouseEvent) => {
    if (e.button === 0) this.trigger = false;
  };
  private onLockChange = () => {
    if (!document.pointerLockElement) this.trigger = false;
  };
  private attach() {
    if (this.attached) return;
    this.attached = true;
    document.addEventListener("mousemove", this.onMove);
    document.addEventListener("mousedown", this.onDown, true);
    document.addEventListener("mouseup", this.onUp);
    document.addEventListener("pointerlockchange", this.onLockChange);
  }
  release() {
    this.held.clear();
    this.trigger = false;
    if (this.attached) {
      document.removeEventListener("mousemove", this.onMove);
      document.removeEventListener("mousedown", this.onDown, true);
      document.removeEventListener("mouseup", this.onUp);
      document.removeEventListener("pointerlockchange", this.onLockChange);
      this.attached = false;
    }
    if (document.pointerLockElement) document.exitPointerLock();
  }

  key(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (this.over) {
      if (k === " " || k === "enter") {
        this.reset();
        return true;
      }
      return false;
    }
    if (k === "r") {
      this.reload();
      return true;
    }
    if (k === "f" || k === "enter") {
      this.fire();
      return true;
    }
    if (k === " ") {
      if (this.py <= 0) this.vy = 4.6;
      return true;
    }
    if (["w", "a", "s", "d", "shift", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      this.held.add(k);
      return true;
    }
    return false;
  }
  keyUp(e: KeyboardEvent) {
    this.held.delete(e.key.toLowerCase());
  }

  click(_p: Pt) {
    if (this.over) return this.reset();
    if (!document.pointerLockElement) this.fire();
  }

  private reset() {
    this.over = false;
    this.score = this.kills = this.headshots = this.shots = this.hits = this.roundsWon = 0;
    this.feed = [];
    this.startRound(true);
  }

  // ── weapon ──
  private reload() {
    if (this.reloadT > 0 || this.ammo === MAG || this.reserve === 0) return;
    this.reloadT = RELOAD;
    blip(900, 0.05, 0.04);
    window.setTimeout(() => blip(500, 0.06, 0.05), 900);
    window.setTimeout(() => blip(1200, 0.05, 0.04), 1700);
  }

  private fire() {
    if (this.over || this.between > 0 || this.freeze > 0 || this.reloadT > 0 || this.fireCool > 0) return;
    if (this.ammo === 0) {
      blip(1800, 0.04, 0.03);
      this.reload();
      this.fireCool = 0.25;
      return;
    }
    this.ammo--;
    this.shots++;
    this.fireCool = 0.1;
    const speed = Math.hypot(this.vx, this.vz);
    const walking = this.held.has("shift");
    const spread = 0.0025 + (speed > 0.6 ? (walking ? 0.012 : 0.04) : 0) + (this.py > 0.05 ? 0.09 : 0) + Math.min(0.035, this.heat * 0.0035);
    this.heat += 1;
    // recoil: vertical climb, then a side-to-side drift (spray pattern)
    this.punch += 0.012 + Math.min(0.012, this.heat * 0.0012);
    this.punchYaw += this.heat > 4 ? Math.sin(this.heat * 0.9) * 0.009 : (Math.random() - 0.5) * 0.004;
    this.kick = 1;
    this.vm.flash.visible = true;
    this.vm.flash.material.rotation = Math.random() * Math.PI;
    this.camLight.intensity = 5;
    gunshot(0.32);
    if (this.ammo === 0) window.setTimeout(() => this.reload(), 250);

    // gunfire is loud: nearby hostiles come looking
    for (const e of this.enemies)
      if (e.hp > 0 && Math.hypot(e.x - this.px, e.z - this.pz) < 18) {
        e.goal = { x: this.px, z: this.pz };
        if (!e.engaged) e.seen = 0;
        e.engaged = true;
      }

    // hitscan
    this.updateCamera();
    this.cam.updateMatrixWorld();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion);
    dir.add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2).multiplyScalar(spread)).normalize();
    this.ray.set(this.cam.position, dir);
    this.ray.far = 120;
    const targets: THREE.Object3D[] = [...this.world];
    for (const e of this.enemies) if (e.hp > 0) targets.push(...e.s.hit);
    const hit = this.ray.intersectObjects(targets, false)[0];
    if (!hit) return;
    const enemy = hit.object.userData.enemy as Enemy | undefined;
    if (enemy && enemy.hp > 0) {
      const part = hit.object.userData.part as string;
      const dmg = part === "head" ? 140 : part === "leg" ? 24 : 33;
      enemy.hp -= dmg;
      enemy.engaged = true;
      enemy.react = Math.min(enemy.react, 0.25);
      this.hits++;
      this.hitMark = 0.18;
      this.hitHead = part === "head";
      blip(part === "head" ? 2600 : 1500, 0.05, part === "head" ? 0.12 : 0.04, part === "head" ? "triangle" : "sine");
      this.puff(hit.point, 0x8a0e0e, 0.25, 0.5);
      if (enemy.hp <= 0) {
        enemy.dying = 0.001;
        this.kills++;
        if (part === "head") this.headshots++;
        this.score += 100 + (part === "head" ? 50 : 0);
        this.feed.unshift({ killer: "You", victim: enemy.name, hs: part === "head", t: 5, mine: true });
        if (this.kills >= 25) award("fragger");
      }
    } else {
      // bullet hole + dust
      const n = hit.face?.normal.clone() ?? new THREE.Vector3(0, 1, 0);
      if (hit.object instanceof THREE.InstancedMesh && hit.instanceId !== undefined) {
        const m = new THREE.Matrix4();
        hit.object.getMatrixAt(hit.instanceId, m);
        n.transformDirection(m);
      } else n.transformDirection(hit.object.matrixWorld);
      const d = this.decals[this.decalIdx++ % this.decals.length];
      d.visible = true;
      d.position.copy(hit.point).addScaledVector(n, 0.005);
      d.lookAt(hit.point.clone().add(n));
      d.rotateZ(Math.random() * Math.PI);
      this.puff(hit.point.clone().addScaledVector(n, 0.05), 0xcbb08a, 0.2, 0.7);
    }
  }

  private puff(p: THREE.Vector3, color: number, size: number, life: number) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX!.puff, color, transparent: true, depthWrite: false, opacity: 0.85 }));
    sp.position.copy(p);
    sp.scale.setScalar(size);
    this.scene.add(sp);
    this.fx.push({ obj: sp, life, max: life, vy: 0.4, grow: 1.6 });
  }

  // ── simulation ──
  update(dt: number, ui: UI) {
    this.attach();
    const hv = ui.hover;
    this.hoverIn = !!hv && hv.x >= BOARD.x && hv.x <= BOARD.x + BOARD.w && hv.y >= BOARD.y && hv.y <= BOARD.y + BOARD.h;
    for (const f of this.feed) f.t -= dt;
    this.feed = this.feed.filter((f) => f.t > 0).slice(0, 5);
    this.banner.t = Math.max(0, this.banner.t - dt);
    this.hitMark = Math.max(0, this.hitMark - dt);
    this.hurt.forEach((h) => (h.t -= dt));
    this.hurt = this.hurt.filter((h) => h.t > 0);
    this.updateFx(dt);
    if (this.over) return;

    if (this.between > 0) {
      this.between -= dt;
      if (this.between <= 0) this.startRound();
    } else if (this.freeze > 0) {
      this.freeze -= dt;
    } else {
      this.roundT -= dt;
      if (this.roundT <= 0) return this.lose("Time's up");
    }

    // look: hover-drag fallback when the mouse isn't locked
    if (!document.pointerLockElement) {
      if (this.hoverIn && hv) {
        if (this.lastMouseX !== null) this.yaw -= (hv.x - this.lastMouseX) * 0.004;
        this.lastMouseX = hv.x;
      } else this.lastMouseX = null;
    }
    if (this.held.has("arrowleft")) this.yaw += 2.2 * dt;
    if (this.held.has("arrowright")) this.yaw -= 2.2 * dt;

    // movement with acceleration + collision
    let f = 0;
    let st = 0;
    if (this.held.has("w") || this.held.has("arrowup")) f += 1;
    if (this.held.has("s") || this.held.has("arrowdown")) f -= 1;
    if (this.held.has("d")) st += 1;
    if (this.held.has("a")) st -= 1;
    const maxV = this.freeze > 0 ? 0 : this.held.has("shift") ? 2.2 : 4.4;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const len = Math.hypot(f, st) || 1;
    const tx = ((fx * f + Math.cos(this.yaw) * st) / len) * maxV;
    const tz = ((fz * f - Math.sin(this.yaw) * st) / len) * maxV;
    const acc = this.py > 0 ? 2 : 12;
    this.vx += (tx - this.vx) * Math.min(1, acc * dt);
    this.vz += (tz - this.vz) * Math.min(1, acc * dt);
    const r = 0.32;
    const nx = this.px + this.vx * dt;
    if (!solidAt(nx + Math.sign(this.vx) * r, this.pz - r) && !solidAt(nx + Math.sign(this.vx) * r, this.pz + r)) this.px = nx;
    else this.vx = 0;
    const nz = this.pz + this.vz * dt;
    if (!solidAt(this.px - r, nz + Math.sign(this.vz) * r) && !solidAt(this.px + r, nz + Math.sign(this.vz) * r)) this.pz = nz;
    else this.vz = 0;
    this.vy -= 12 * dt;
    this.py = Math.max(0, this.py + this.vy * dt);
    if (this.py === 0) this.vy = 0;
    const speed = Math.hypot(this.vx, this.vz);
    if (this.py === 0) this.bob += dt * speed * 2.2;

    // weapon timers + recoil recovery
    this.fireCool = Math.max(0, this.fireCool - dt);
    if (this.trigger && document.pointerLockElement) this.fire();
    if (!this.trigger) {
      this.heat = Math.max(0, this.heat - dt * 10);
      this.punch *= Math.exp(-dt * 7);
      this.punchYaw *= Math.exp(-dt * 7);
    }
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        const take = Math.min(MAG - this.ammo, this.reserve);
        this.ammo += take;
        this.reserve -= take;
        this.reloadT = 0;
      }
    }
    this.kick *= Math.exp(-dt * 16);
    this.camLight.intensity *= Math.exp(-dt * 40);
    if (this.camLight.intensity < 0.4) this.vm.flash.visible = false;
    this.sway.x *= Math.exp(-dt * 8);
    this.sway.y *= Math.exp(-dt * 8);

    if (this.freeze <= 0) this.updateEnemies(dt);
    for (const t of this.tracers) {
      t.life -= dt;
      (t.line.material as THREE.LineBasicMaterial).opacity = Math.max(0, t.life / 0.06);
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
      }
    }
    this.tracers = this.tracers.filter((t) => t.life > 0);

    if (this.between <= 0 && this.enemies.every((e) => e.hp <= 0)) {
      this.roundsWon++;
      this.score += 500;
      this.between = 3.2;
      this.banner = { text: "ROUND WON", sub: `+500 · ${this.kills} kills · ${this.headshots} headshots`, t: 3 };
    }
    this.status = `Round ${this.round} · ${this.kills} kills · ${Math.max(0, Math.ceil(this.hp))} HP`;
  }

  private updateEnemies(dt: number) {
    for (const e of this.enemies) {
      e.flashT = Math.max(0, e.flashT - dt);
      e.s.flash.visible = e.flashT > 0;
      if (e.hp <= 0) {
        if (e.dying < 1) e.dying = Math.min(1, e.dying + dt * 1.8);
        const k = 1 - (1 - e.dying) ** 2;
        e.s.root.rotation.x = (-Math.PI / 2) * k;
        e.s.root.position.y = 0.12 * k;
        continue;
      }
      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.hypot(dx, dz);
      const sees = dist < 30 && lineOfSight(e.x, e.z, this.px, this.pz);
      const toPlayer = Math.atan2(dx, dz);
      const facing = Math.abs(Math.atan2(Math.sin(toPlayer - e.yaw), Math.cos(toPlayer - e.yaw)));
      if (sees && (e.engaged || facing < 1.3 || dist < 6)) {
        if (e.seen > 0.5) e.react = 0.9 + Math.random() * 0.5 - Math.min(0.35, this.round * 0.05);
        e.engaged = true;
        e.goal = { x: this.px, z: this.pz };
      }
      e.seen = sees ? 0 : e.seen + dt;

      let mvx = 0;
      let mvz = 0;
      if (e.engaged && sees) {
        // face, react, fire 3-round bursts, strafe between bursts
        e.yaw += Math.atan2(Math.sin(toPlayer - e.yaw), Math.cos(toPlayer - e.yaw)) * Math.min(1, dt * 7);
        e.react -= dt;
        e.cool -= dt;
        if (e.react <= 0 && e.cool <= 0) {
          this.enemyShoot(e, dist);
          e.burst++;
          e.cool = e.burst % 3 === 0 ? 1.3 + Math.random() * 0.9 : 0.12;
        }
        e.strafeT -= dt;
        if (e.strafeT <= 0) {
          e.strafe = Math.random() < 0.5 ? -1 : 1;
          e.strafeT = 0.7 + Math.random() * 0.9;
        }
        const sp = e.cool < 0.15 ? 0 : 1.5;
        mvx = Math.cos(toPlayer) * e.strafe * sp + (dist > 15 ? Math.sin(toPlayer) * 1.6 : 0);
        mvz = -Math.sin(toPlayer) * e.strafe * sp + (dist > 15 ? Math.cos(toPlayer) * 1.6 : 0);
      } else {
        // patrol, or hunt the last known position along a BFS path
        e.repath -= dt;
        const arrived = !e.goal || Math.hypot(e.goal.x - e.x, e.goal.z - e.z) < 0.6;
        if (arrived) {
          if (e.engaged && e.seen < 6) e.goal = { x: this.px, z: this.pz };
          else {
            e.engaged = false;
            let gx = 0;
            let gz = 0;
            do {
              gx = 1 + ((Math.random() * (MW - 2)) | 0);
              gz = 1 + ((Math.random() * (MH - 2)) | 0);
            } while (at(gx, gz) !== ".");
            e.goal = { x: center(gx), z: center(gz) };
          }
        }
        const step = e.goal && nextStep(e.x, e.z, e.goal.x, e.goal.z);
        if (step) {
          const sx = step.x - e.x;
          const sz = step.z - e.z;
          const l = Math.hypot(sx, sz) || 1;
          const sp = e.engaged ? 3.2 : 1.7;
          mvx = (sx / l) * sp;
          mvz = (sz / l) * sp;
          const want = Math.atan2(sx, sz);
          e.yaw += Math.atan2(Math.sin(want - e.yaw), Math.cos(want - e.yaw)) * Math.min(1, dt * 5);
        } else e.goal = null;
      }
      const r = 0.3;
      const nx = e.x + mvx * dt;
      if (!solidAt(nx + Math.sign(mvx) * r, e.z)) e.x = nx;
      const nz = e.z + mvz * dt;
      if (!solidAt(e.x, nz + Math.sign(mvz) * r)) e.z = nz;
      // walk cycle
      const sp = Math.hypot(mvx, mvz);
      e.phase += dt * sp * 3.6;
      const a = Math.sin(e.phase) * Math.min(0.65, sp * 0.28);
      e.s.hipL.rotation.x = a;
      e.s.hipR.rotation.x = -a;
      e.s.kneeL.rotation.x = Math.max(0, -Math.sin(e.phase)) * Math.min(0.9, sp * 0.4);
      e.s.kneeR.rotation.x = Math.max(0, Math.sin(e.phase)) * Math.min(0.9, sp * 0.4);
      e.s.chest.rotation.y = Math.sin(e.phase) * 0.05;
      e.s.root.position.set(e.x, Math.abs(Math.cos(e.phase)) * 0.025 * Math.min(1, sp), e.z);
      e.s.root.rotation.y = e.yaw;
    }
  }

  private enemyShoot(e: Enemy, dist: number) {
    e.flashT = 0.05;
    e.s.flash.material.rotation = Math.random() * 3;
    const far = Math.min(1, dist / 30);
    gunshot(0.2 * (1 - far * 0.7), far);
    const moving = Math.hypot(this.vx, this.vz) > 1;
    const p = Math.max(0.04, Math.min(0.34, 0.32 - dist * 0.01 - (moving ? 0.12 : 0) - (this.py > 0 ? 0.12 : 0) + this.round * 0.015));
    const hit = Math.random() < p;
    e.s.root.updateMatrixWorld(true);
    const from = e.s.muzzle.getWorldPosition(new THREE.Vector3());
    const to = new THREE.Vector3(this.px, 1.45 + this.py, this.pz);
    if (!hit) to.add(new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.3) * 1, (Math.random() - 0.5) * 1.6));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, from.clone().lerp(to, 0.92)]), new THREE.LineBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 1 }));
    this.scene.add(line);
    this.tracers.push({ line, life: 0.06 });
    if (!hit) return;
    let dmg = 10 + Math.random() * 6;
    if (this.armor > 0) {
      dmg *= 0.62;
      this.armor = Math.max(0, this.armor - dmg * 0.6);
    }
    this.hp -= dmg;
    this.punch += 0.02;
    this.hurt.push({ ang: Math.atan2(e.x - this.px, e.z - this.pz), t: 0.9 });
    blip(180, 0.06, 0.08, "triangle");
    if (this.hp <= 0) {
      this.hp = 0;
      this.feed.unshift({ killer: e.name, victim: "You", hs: false, t: 6, mine: false });
      this.lose("You were eliminated");
    }
  }

  private lose(why: string) {
    this.over = true;
    this.held.clear();
    this.trigger = false;
    if (document.pointerLockElement) document.exitPointerLock();
    this.banner = { text: why, sub: "", t: 999 };
    this.status = saveBest(this.id, this.score) ? "New best! Space / click to play again" : "Space / click to play again";
  }

  private updateFx(dt: number) {
    for (const f of this.fx) {
      f.life -= dt;
      const k = 1 - f.life / f.max;
      f.obj.position.y += f.vy * dt;
      f.obj.scale.multiplyScalar(1 + f.grow * dt);
      f.obj.material.opacity = Math.max(0, 0.85 * (1 - k));
      if (f.life <= 0) {
        this.scene.remove(f.obj);
        f.obj.material.dispose();
      }
    }
    this.fx = this.fx.filter((f) => f.life > 0);
  }

  private updateCamera() {
    this.cam.position.set(this.px, 1.62 + this.py + Math.abs(Math.sin(this.bob)) * 0.03, this.pz);
    this.cam.rotation.set(this.pitch + this.punch, this.yaw + this.punchYaw, 0);
  }

  // ── rendering ──
  draw(ui: UI, now: number) {
    const { ctx } = ui;
    const { x: X, y: Y, w: W, h: H } = BOARD;
    // render near the monitor's backing resolution so the 3D view stays crisp
    const r = getRenderer(Math.round(W * 1.3), Math.round(H * 1.3));
    this.cam.aspect = this.vmCam.aspect = W / H;
    this.cam.updateProjectionMatrix();
    this.vmCam.updateProjectionMatrix();
    this.updateCamera();

    // viewmodel pose: bob, sway, recoil kick, reload animation
    const g = this.vm.group;
    const bobK = Math.min(1, Math.hypot(this.vx, this.vz) / 4);
    const px = 0.16 + Math.sin(this.bob) * 0.012 * bobK - this.sway.x;
    let py = -0.165 - Math.abs(Math.cos(this.bob)) * 0.01 * bobK + this.sway.y;
    const pz = -0.36 + this.kick * 0.04;
    let rx = this.kick * 0.07;
    let rz = 0;
    this.vm.mag.position.y = -0.115;
    this.vm.mag.visible = true;
    if (this.reloadT > 0) {
      const t = 1 - this.reloadT / RELOAD;
      const k = t < 0.25 ? t / 0.25 : t > 0.8 ? (1 - t) / 0.2 : 1;
      py -= 0.06 * k;
      rx -= 0.3 * k;
      rz = 0.55 * k;
      if (t > 0.2 && t < 0.55) {
        this.vm.mag.position.y = -0.115 - (t - 0.2) * 1.2;
        this.vm.mag.visible = t < 0.4;
      } else if (t >= 0.55 && t < 0.7) this.vm.mag.position.y = -0.115 - (0.7 - t) * 1.0;
    }
    g.position.set(px, py, pz);
    g.rotation.set(rx, 0, rz);
    if (this.vm.flash.visible) this.vm.flash.scale.setScalar(0.18 + Math.random() * 0.1);

    r.setClearColor(0x000000, 1);
    r.clear();
    r.render(this.scene, this.cam);
    r.clearDepth();
    r.render(this.vmScene, this.vmCam);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(X, Y, W, H, 24);
    ctx.clip();
    ctx.drawImage(r.domElement, X, Y, W, H);
    this.drawHud(ui);
    ctx.restore();
    void now;
  }

  private drawHud(ui: UI) {
    const { ctx } = ui;
    const { x: X, y: Y, w: W, h: H } = BOARD;
    const cx = X + W / 2;
    const cy = Y + H / 2;

    // damage vignette + direction indicators
    if (this.hurt.length) {
      const strongest = Math.max(...this.hurt.map((h) => h.t));
      const vg = ctx.createRadialGradient(cx, cy, H * 0.3, cx, cy, W * 0.62);
      vg.addColorStop(0, "rgba(160,0,0,0)");
      vg.addColorStop(1, `rgba(160,0,0,${strongest * 0.45})`);
      ctx.fillStyle = vg;
      ctx.fillRect(X, Y, W, H);
      for (const h of this.hurt) {
        const rel = h.ang - this.yaw + Math.PI;
        ctx.strokeStyle = `rgba(255,40,40,${h.t})`;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, 120, -Math.PI / 2 - rel - 0.35, -Math.PI / 2 - rel + 0.35);
        ctx.stroke();
      }
    }

    // dynamic crosshair: opens with movement, jumping and spray
    const speed = Math.hypot(this.vx, this.vz);
    const gap = 6 + Math.min(40, this.heat * 2.4 + (speed > 0.6 ? 14 : 0) + (this.py > 0 ? 24 : 0));
    ctx.lineCap = "butt";
    for (const [col, lw] of [["rgba(0,0,0,0.6)", 5], ["rgba(90,255,120,0.95)", 2.5]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        ctx.moveTo(cx + ax * gap, cy + ay * gap);
        ctx.lineTo(cx + ax * (gap + 14), cy + ay * (gap + 14));
      }
      ctx.stroke();
    }
    if (this.hitMark > 0) {
      ctx.strokeStyle = this.hitHead ? `rgba(255,70,70,${this.hitMark * 5})` : `rgba(255,255,255,${this.hitMark * 5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const [ax, ay] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        ctx.moveTo(cx + ax * 8, cy + ay * 8);
        ctx.lineTo(cx + ax * 18, cy + ay * 18);
      }
      ctx.stroke();
    }
    if (this.reloadT > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = `600 18px ${F.mono}`;
      ctx.textAlign = "center";
      ctx.fillText("RELOADING", cx, cy + 56);
      ctx.textAlign = "left";
    }

    const panel = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = "rgba(10,12,16,0.55)";
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();
    };
    // health + armour
    panel(X + 20, Y + H - 74, 330, 54);
    ctx.font = `700 34px ${F.display}`;
    ctx.fillStyle = this.hp > 30 ? "#f2f4ff" : C.red;
    ctx.fillText(`✚ ${Math.ceil(this.hp)}`, X + 36, Y + H - 34);
    ctx.fillStyle = "#9fc4ff";
    ctx.fillText(`⛨ ${Math.ceil(this.armor)}`, X + 190, Y + H - 34);
    // ammo
    panel(X + W - 300, Y + H - 74, 280, 54);
    ctx.textAlign = "right";
    ctx.fillStyle = this.ammo <= 5 ? C.red : "#f2f4ff";
    ctx.font = `700 38px ${F.display}`;
    ctx.fillText(String(this.ammo), X + W - 150, Y + H - 32);
    ctx.fillStyle = "rgba(242,244,255,0.6)";
    ctx.font = `600 22px ${F.display}`;
    ctx.fillText(`/ ${this.reserve}`, X + W - 92, Y + H - 34);
    ctx.font = `600 14px ${F.mono}`;
    ctx.fillText("AR-7", X + W - 34, Y + H - 34);
    // round timer + hostiles
    const left = this.enemies.filter((e) => e.hp > 0).length;
    panel(cx - 110, Y + 16, 220, 62);
    ctx.textAlign = "center";
    const t = Math.max(0, Math.ceil(this.freeze > 0 ? this.freeze : this.roundT));
    ctx.fillStyle = this.freeze > 0 ? "#ffd479" : t <= 15 ? C.red : "#f2f4ff";
    ctx.font = `700 30px ${F.display}`;
    ctx.fillText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, cx, Y + 50);
    ctx.fillStyle = "rgba(242,244,255,0.65)";
    ctx.font = `600 13px ${F.mono}`;
    ctx.fillText(`ROUND ${this.round} · ${left} HOSTILE${left === 1 ? "" : "S"}`, cx, Y + 69);
    // kill feed
    ctx.textAlign = "right";
    this.feed.forEach((f, i) => {
      const fy = Y + 24 + i * 34;
      const text = `${f.killer}  ▸  ${f.victim}${f.hs ? "  ◎" : ""}`;
      ctx.font = `600 16px ${F.body}`;
      const w = ctx.measureText(text).width + 24;
      ctx.globalAlpha = Math.min(1, f.t);
      ctx.fillStyle = "rgba(10,12,16,0.6)";
      ctx.beginPath();
      ctx.roundRect(X + W - 20 - w, fy, w, 28, 6);
      ctx.fill();
      if (f.mine) {
        ctx.strokeStyle = "rgba(255,90,90,0.8)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = "#f2f4ff";
      ctx.fillText(text, X + W - 32, fy + 20);
      ctx.globalAlpha = 1;
    });
    ctx.textAlign = "left";

    // radar: rotates with your view
    const rx = X + 96;
    const ry = Y + 96;
    const RR = 76;
    ctx.save();
    ctx.beginPath();
    ctx.arc(rx, ry, RR, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(10,12,16,0.6)";
    ctx.fill();
    ctx.clip();
    const scale = RR / 22;
    const cs = Math.cos(this.yaw);
    const sn = Math.sin(this.yaw);
    const rot = (wx: number, wz: number) => {
      const dx = wx - this.px;
      const dz = wz - this.pz;
      return { x: rx + (dx * cs - dz * sn) * scale, y: ry + (dx * sn + dz * cs) * scale };
    };
    ctx.fillStyle = "rgba(200,180,140,0.35)";
    MAP.forEach((row, z) =>
      row.split("").forEach((ch, x) => {
        if (ch !== "#" && ch !== "m") return;
        const p = rot(center(x), center(z));
        ctx.beginPath();
        ctx.arc(p.x, p.y, CELL * scale * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }),
    );
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.seen > 1.5) continue;
      const p = rot(e.x, e.z);
      ctx.fillStyle = C.red;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#f2f4ff";
    ctx.beginPath();
    ctx.moveTo(rx, ry - 8);
    ctx.lineTo(rx - 6, ry + 6);
    ctx.lineTo(rx + 6, ry + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(242,244,255,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rx, ry, RR, 0, Math.PI * 2);
    ctx.stroke();

    // banners / end screen
    if (this.banner.t > 0 && !this.over) {
      ctx.globalAlpha = Math.min(1, this.banner.t * 2);
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(X, cy - 150, W, 84);
      ctx.fillStyle = this.banner.text === "ROUND WON" ? "#7dff9a" : "#ffffff";
      ctx.font = `800 44px ${F.display}`;
      ctx.fillText(this.banner.text, cx, cy - 104);
      ctx.fillStyle = "rgba(242,244,255,0.75)";
      ctx.font = `500 18px ${F.body}`;
      ctx.fillText(this.banner.sub, cx, cy - 78);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    }
    if (this.over) {
      ctx.fillStyle = "rgba(6,8,12,0.72)";
      ctx.fillRect(X, Y, W, H);
      ctx.textAlign = "center";
      ctx.fillStyle = C.red;
      ctx.font = `800 52px ${F.display}`;
      ctx.fillText(this.banner.text.toUpperCase(), cx, cy - 70);
      const acc = this.shots ? Math.round((this.hits / this.shots) * 100) : 0;
      ctx.fillStyle = "#f2f4ff";
      ctx.font = `700 30px ${F.display}`;
      ctx.fillText(`${this.score} pts`, cx, cy - 20);
      ctx.fillStyle = "rgba(242,244,255,0.75)";
      ctx.font = `500 20px ${F.body}`;
      ctx.fillText(`${this.kills} kills · ${this.headshots} headshots · ${this.roundsWon} rounds won · ${acc}% accuracy`, cx, cy + 18);
      ctx.fillText("Space / click to play again", cx, cy + 56);
      ctx.textAlign = "left";
    } else if (!document.pointerLockElement && this.banner.t <= 0) {
      ctx.fillStyle = "rgba(242,244,255,0.75)";
      ctx.font = `500 17px ${F.body}`;
      ctx.textAlign = "center";
      ctx.fillText("Click to lock the mouse and aim · Esc releases it", cx, Y + H - 100);
      ctx.textAlign = "left";
    }
  }
}
