import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Procedural models for the gaming desk. Units are meters; the desk top
 * surface sits at y = DESK_Y. Every builder returns plain THREE objects so
 * scene.ts can place, light and dispose them.
 */

export const DESK_Y = 0.77;

export type Animator = (t: number, dt: number) => void;

export interface RgbTheme {
  id: string;
  label: string;
  stops: string[];
  /** HSL hues for the two wall-wash lights and the hex panels/PC (0..1). */
  hueA: number;
  hueB: number;
  hex: number;
  on: boolean;
}

export const THEMES: RgbTheme[] = [
  { id: "void", label: "Void", stops: ["#6f6cf7", "#45e6d6", "#4aa8ff", "#c47bff", "#ff6fd8", "#6f6cf7"], hueA: 0.68, hueB: 0.8, hex: 0.66, on: true },
  { id: "synthwave", label: "Synthwave", stops: ["#ff2bd6", "#ff6a3d", "#ffd23f", "#ff2b8a", "#9d4dff", "#ff2bd6"], hueA: 0.9, hueB: 0.04, hex: 0.92, on: true },
  { id: "matrix", label: "Matrix", stops: ["#00ff88", "#0fbf6a", "#a6ff00", "#00ffcc", "#00ff88"], hueA: 0.38, hueB: 0.44, hex: 0.4, on: true },
  { id: "arctic", label: "Arctic", stops: ["#7df9ff", "#ffffff", "#4aa8ff", "#b8f3ff", "#7df9ff"], hueA: 0.53, hueB: 0.58, hex: 0.55, on: true },
  { id: "off", label: "RGB off", stops: ["#000000", "#000000"], hueA: 0.66, hueB: 0.66, hex: 0.66, on: false },
];

export interface Kit {
  theme: RgbTheme;
  rainbow: THREE.CanvasTexture;
  rgbMat: THREE.MeshStandardMaterial;
  animated: Animator[];
  mats: {
    wood: THREE.MeshStandardMaterial;
    metal: THREE.MeshStandardMaterial;
    plastic: THREE.MeshStandardMaterial;
    soft: THREE.MeshStandardMaterial;
    fabric: THREE.MeshStandardMaterial;
    glass: THREE.MeshStandardMaterial;
  };
}

export const noShadow = <T extends THREE.Object3D>(o: T): T => {
  o.userData.noShadow = true;
  return o;
};

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

export function glowMat(color: THREE.ColorRepresentation, intensity = 2.5) {
  return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
}

// ───────────────────────────── textures ─────────────────────────────

function paintRainbow(c: HTMLCanvasElement, stops: string[]) {
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  // first stop == last stop, so the scrolling loop is seamless
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 4);
}

function rainbowTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 4;
  paintRainbow(c, THEMES[0].stops);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Walnut by default; `light` gives the pale oak used by the clean, lights-on look. */
export function woodTexture(light = false) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = light ? "#d9c3a5" : "#2b1d15";
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512;
    const hi = Math.random() > 0.5;
    ctx.strokeStyle = light
      ? hi
        ? `rgba(245, 230, 208, ${0.15 + Math.random() * 0.25})`
        : `rgba(150, 112, 74, ${0.06 + Math.random() * 0.14})`
      : hi
        ? `rgba(120, 82, 55, ${0.05 + Math.random() * 0.12})`
        : `rgba(10, 6, 4, ${0.1 + Math.random() * 0.2})`;
    ctx.lineWidth = 0.6 + Math.random() * 2.2;
    ctx.beginPath();
    const amp = 2 + Math.random() * 6;
    const freq = 0.004 + Math.random() * 0.01;
    const ph = Math.random() * 10;
    for (let x = 0; x <= 1024; x += 16) {
      const yy = y + Math.sin(x * freq + ph) * amp;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Swap the RGB palette everywhere that reads from the kit. */
export function applyTheme(kit: Kit, theme: RgbTheme) {
  kit.theme = theme;
  paintRainbow(kit.rainbow.image as HTMLCanvasElement, theme.stops);
  kit.rainbow.needsUpdate = true;
  kit.rgbMat.emissiveIntensity = theme.on ? 2.6 : 0;
}

export function createKit(): Kit {
  const rainbow = rainbowTexture();
  return {
    theme: THEMES[0],
    rainbow,
    rgbMat: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: rainbow, emissiveIntensity: 2.6 }),
    animated: [],
    mats: {
      wood: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55, metalness: 0.05 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x2a2e3a, roughness: 0.35, metalness: 0.8 }),
      plastic: new THREE.MeshStandardMaterial({ color: 0x111319, roughness: 0.5, metalness: 0.1 }),
      soft: new THREE.MeshStandardMaterial({ color: 0x0d0f16, roughness: 0.95 }),
      fabric: new THREE.MeshStandardMaterial({ color: 0x171a2b, roughness: 0.85 }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x9aa6ff,
        roughness: 0.05,
        metalness: 0.2,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
    },
  };
}

// ───────────────────────────── desk ─────────────────────────────

export function buildDesk(kit: Kit) {
  const g = new THREE.Group();
  const { wood, metal, soft } = kit.mats;
  g.add(mesh(new RoundedBoxGeometry(2.0, 0.04, 0.8, 2, 0.008), wood, 0, DESK_Y - 0.02, 0));
  for (const sx of [-0.88, 0.88]) {
    g.add(mesh(new THREE.BoxGeometry(0.07, 0.7, 0.07), metal, sx, 0.365, -0.02));
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.03, 0.72), metal, sx, 0.015, -0.02));
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.03, 0.68), metal, sx, DESK_Y - 0.055, -0.02));
  }
  g.add(mesh(new THREE.BoxGeometry(1.76, 0.05, 0.03), metal, 0, 0.62, -0.3));

  // under-desk LED strip washing the wall
  const led = noShadow(mesh(new THREE.BoxGeometry(1.9, 0.008, 0.012), kit.rgbMat, 0, DESK_Y - 0.045, -0.385));
  g.add(led);

  // XXL desk mat with an RGB rim peeking out underneath
  g.add(noShadow(mesh(new THREE.BoxGeometry(1.135, 0.003, 0.455), kit.rgbMat, 0.04, DESK_Y + 0.0016, 0.12)));
  const mat = mesh(new THREE.BoxGeometry(1.12, 0.004, 0.44), soft, 0.04, DESK_Y + 0.0025, 0.12);
  g.add(mat);
  return g;
}

// ───────────────────────────── keyboard ─────────────────────────────

type KeyDef = [code: string, units: number, tall?: number];
/** Blank space of `u` units. */
const GAP_U = (u: number): KeyDef => ["", u];
const letters = (s: string) => s.split("").map((k) => [`Key${k}`, 1] as KeyDef);
const fkeys = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => [`F${from + i}`, 1] as KeyDef);

/** Full-size 104-key layout (Logitech G915 X LIGHTSPEED). */
const ROWS: KeyDef[][] = [
  [["Escape", 1], GAP_U(1), ...fkeys(1, 4), GAP_U(0.5), ...fkeys(5, 8), GAP_U(0.5), ...fkeys(9, 12), GAP_U(0.25), ["PrintScreen", 1], ["ScrollLock", 1], ["Pause", 1]],
  [["Backquote", 1], ...Array.from({ length: 10 }, (_, i) => [`Digit${(i + 1) % 10}`, 1] as KeyDef), ["Minus", 1], ["Equal", 1], ["Backspace", 2], GAP_U(0.25), ["Insert", 1], ["Home", 1], ["PageUp", 1], GAP_U(0.25), ["NumLock", 1], ["NumpadDivide", 1], ["NumpadMultiply", 1], ["NumpadSubtract", 1]],
  [["Tab", 1.5], ...letters("QWERTYUIOP"), ["BracketLeft", 1], ["BracketRight", 1], ["Backslash", 1.5], GAP_U(0.25), ["Delete", 1], ["End", 1], ["PageDown", 1], GAP_U(0.25), ["Numpad7", 1], ["Numpad8", 1], ["Numpad9", 1], ["NumpadAdd", 1, 2]],
  [["CapsLock", 1.75], ...letters("ASDFGHJKL"), ["Semicolon", 1], ["Quote", 1], ["Enter", 2.25], GAP_U(3.5), ["Numpad4", 1], ["Numpad5", 1], ["Numpad6", 1]],
  [["ShiftLeft", 2.25], ...letters("ZXCVBNM"), ["Comma", 1], ["Period", 1], ["Slash", 1], ["ShiftRight", 2.75], GAP_U(1.25), ["ArrowUp", 1], GAP_U(1.25), ["Numpad1", 1], ["Numpad2", 1], ["Numpad3", 1], ["NumpadEnter", 1, 2]],
  [["ControlLeft", 1.25], ["MetaLeft", 1.25], ["AltLeft", 1.25], ["Space", 6.25], ["AltRight", 1.25], ["Fn", 1.25], ["ContextMenu", 1.25], ["ControlRight", 1.25], GAP_U(0.25), ["ArrowLeft", 1], ["ArrowDown", 1], ["ArrowRight", 1], GAP_U(0.25), ["Numpad0", 2], ["NumpadDecimal", 1]],
];

/** Printed legends: [main, shifted?]. Missing codes get no legend (e.g. Space). */
const LEGENDS: Record<string, [string, string?]> = {
  Escape: ["Esc"], Insert: ["Ins"], Delete: ["Del"], Home: ["Home"], End: ["End"], PageUp: ["PgUp"], PageDown: ["PgDn"],
  PrintScreen: ["PrtSc"], ScrollLock: ["ScrLk"], Pause: ["Pause"],
  Backquote: ["`", "~"], Minus: ["-", "_"], Equal: ["=", "+"], Backspace: ["Backspace"], Tab: ["Tab"],
  BracketLeft: ["[", "{"], BracketRight: ["]", "}"], Backslash: ["\\", "|"], CapsLock: ["Caps Lock"],
  Semicolon: [";", ":"], Quote: ["'", '"'], Enter: ["Enter"], ShiftLeft: ["Shift"], ShiftRight: ["Shift"],
  Comma: [",", "<"], Period: [".", ">"], Slash: ["/", "?"], ControlLeft: ["Ctrl"], ControlRight: ["Ctrl"],
  MetaLeft: ["⊞"], AltLeft: ["Alt"], AltRight: ["Alt"], Fn: ["Fn"], ContextMenu: ["☰"],
  ArrowUp: ["↑"], ArrowDown: ["↓"], ArrowLeft: ["←"], ArrowRight: ["→"],
  NumLock: ["Num"], NumpadDivide: ["/"], NumpadMultiply: ["*"], NumpadSubtract: ["-"], NumpadAdd: ["+"], NumpadEnter: ["Enter"], NumpadDecimal: ["."],
};
const SHIFTED_DIGITS = ")!@#$%^&*(";

function legendFor(code: string): [string, string?] | null {
  if (/^Key[A-Z]$/.test(code)) return [code.slice(3)];
  if (/^Digit\d$/.test(code)) return [code.slice(5), SHIFTED_DIGITS[Number(code.slice(5))]];
  if (/^Numpad\d$/.test(code)) return [code.slice(6)];
  if (/^F\d+$/.test(code)) return [code];
  return LEGENDS[code] ?? null;
}

/** Low-profile keycap: flat top, almost vertical walls, softly rounded edges. */
function keycapGeometry(w: number, h: number, d: number) {
  const geo = new RoundedBoxGeometry(w, h, d, 2, 0.0011);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const hy = h / 2;
  const INSET = 0.0006;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + hy) / (2 * hy);
    pos.setX(i, pos.getX(i) * (1 - (INSET / (w / 2)) * t));
    pos.setZ(i, pos.getZ(i) * (1 - (INSET / (d / 2)) * t));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Glowing Logitech G mark (alpha texture). */
function gLogoTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  x.strokeStyle = "#fff";
  x.lineWidth = 15;
  x.lineCap = "butt";
  x.beginPath();
  x.arc(64, 64, 44, -Math.PI * 0.12, Math.PI * 1.72);
  x.stroke();
  x.fillStyle = "#fff";
  x.fillRect(64, 56, 52, 15);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildKeyboard(kit: Kit) {
  const U = 0.019;
  const GAP = 0.0028;
  const CAP_H = 0.0042;
  const BW = 0.4755;
  const BD = 0.15;
  const PLATE_Y = 0.0136;
  const CAP_Y = PLATE_Y + 0.0036; // caps float on low-profile switches
  const g = new THREE.Group();

  // ── body: plastic base + brushed black aluminium top plate ──
  const base = new THREE.MeshStandardMaterial({ color: 0x0d0e12, roughness: 0.55, metalness: 0.2 });
  g.add(mesh(new RoundedBoxGeometry(BW, 0.012, BD, 3, 0.004), base, 0, 0.006, 0));
  const brushTex = (() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#17181d";
    x.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 1400; i++) {
      x.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
      x.fillRect(0, Math.random() * 256, 1024, Math.random() * 1.4);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  })();
  const alu = new THREE.MeshStandardMaterial({ map: brushTex, roughness: 0.3, metalness: 0.85 });
  g.add(mesh(new RoundedBoxGeometry(BW - 0.002, 0.0026, BD - 0.002, 2, 0.001), alu, 0, PLATE_Y - 0.0013, 0));
  // diamond-cut chamfer catching the light along the front edge
  const chamfer = new THREE.MeshStandardMaterial({ color: 0x8a8f9c, roughness: 0.18, metalness: 1 });
  g.add(noShadow(mesh(new THREE.BoxGeometry(BW - 0.006, 0.0008, 0.0012), chamfer, 0, PLATE_Y + 0.0001, BD / 2 - 0.0016)));
  // rubber feet
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.9 });
  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.002, 14), rubber, fx * 0.215, -0.0008, fz * 0.06));

  // ── key layout ──
  type KeyRec = { code: string; x: number; z: number; w: number; h: number; row: number; group: number; idx: number; legend: number };
  const recs: KeyRec[] = [];
  const x0 = -(22.5 * U) / 2;
  const z0 = -BD / 2 + 0.025;
  ROWS.forEach((row, r) => {
    let cum = 0;
    const rz = z0 + (r + 0.5) * U + (r > 0 ? 0.25 * U : 0);
    for (const [code, w, tall = 1] of row) {
      if (code) recs.push({ code, x: x0 + (cum + w / 2) * U, z: rz + ((tall - 1) * U) / 2, w, h: tall, row: r, group: 0, idx: 0, legend: -1 });
      cum += w;
    }
  });

  // per-key RGB spill on the plate, visible around the floating caps
  const glowW = 22.5 * U;
  const glowD = 6.25 * U;
  const spill = kit.rgbMat.clone();
  g.add(noShadow(mesh(new THREE.BoxGeometry(glowW, 0.0004, glowD), spill, 0, PLATE_Y + 0.0002, z0 + glowD / 2)));

  // low-profile switch housings (tinted to the ASMR switch type)
  const switchMat = new THREE.MeshStandardMaterial({ color: 0x4aa8ff, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.85, emissive: 0x4aa8ff, emissiveIntensity: 0.25 });
  const switches = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0145, 0.0034, 0.0135), switchMat, recs.length);
  const dummy = new THREE.Object3D();
  recs.forEach((k, i) => {
    dummy.position.set(k.x, PLATE_Y + 0.0017, k.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    switches.setMatrixAt(i, dummy.matrix);
  });
  g.add(noShadow(switches));

  // keycaps: one InstancedMesh per size
  const capColor = new THREE.Color(0x16171c);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0.05 });
  const sizes = Array.from(new Set(recs.map((k) => `${k.w}:${k.h}`)));
  const groups = sizes.map((key, gi) => {
    const [w, h] = key.split(":").map(Number);
    const members = recs.filter((k) => `${k.w}:${k.h}` === key);
    const im = new THREE.InstancedMesh(keycapGeometry(w * U - GAP, CAP_H, h * U - GAP), capMat, members.length);
    members.forEach((k, j) => {
      k.group = gi;
      k.idx = j;
    });
    im.userData.codes = members.map((k) => k.code);
    g.add(im);
    return im;
  });
  const baseColors = recs.map(() => capColor.clone());

  // legends: one atlas, one InstancedMesh of planes with per-instance atlas UVs
  const CELL = 96;
  const ATLAS_W = 2048;
  const cells: { k: KeyRec; text: [string, string?]; x: number; y: number; w: number }[] = [];
  let cx = 0;
  let cy = 0;
  for (const k of recs) {
    const text = legendFor(k.code);
    if (!text) continue;
    const w = Math.round(k.w * CELL);
    if (cx + w > ATLAS_W) {
      cx = 0;
      cy += CELL;
    }
    k.legend = cells.length;
    cells.push({ k, text, x: cx, y: cy, w });
    cx += w;
  }
  const atlasH = THREE.MathUtils.ceilPowerOfTwo(cy + CELL);
  const atlas = document.createElement("canvas");
  atlas.width = ATLAS_W;
  atlas.height = atlasH;
  const actx = atlas.getContext("2d")!;
  const paintLegends = () => {
    actx.clearRect(0, 0, ATLAS_W, atlasH);
    actx.fillStyle = "#ffffff";
    for (const c of cells) {
      const [main, shifted] = c.text;
      const pad = 16;
      if (shifted !== undefined) {
        actx.font = `500 28px 'Inter', system-ui, sans-serif`;
        actx.textAlign = "left";
        actx.fillText(shifted, c.x + pad + 4, c.y + 36);
        actx.fillText(main, c.x + pad + 4, c.y + 74);
      } else if (main.length <= 2) {
        actx.font = `500 ${main.length === 1 ? 36 : 28}px 'Inter', system-ui, sans-serif`;
        actx.textAlign = "left";
        actx.fillText(main, c.x + pad + 4, c.y + 44);
      } else {
        actx.font = `500 ${c.w > CELL ? 22 : 19}px 'Inter', system-ui, sans-serif`;
        actx.textAlign = "left";
        actx.fillText(main, c.x + pad, c.y + 40);
      }
    }
    legendTex.needsUpdate = true;
  };
  const legendTex = new THREE.CanvasTexture(atlas);
  legendTex.colorSpace = THREE.SRGBColorSpace;
  legendTex.anisotropy = 8;
  paintLegends();
  document.fonts?.ready.then(paintLegends);

  const legendGeo = new THREE.PlaneGeometry(1, 1);
  legendGeo.rotateX(-Math.PI / 2);
  const atlasAttr = new THREE.InstancedBufferAttribute(new Float32Array(cells.length * 4), 4);
  cells.forEach((c, i) => atlasAttr.setXYZW(i, c.x / ATLAS_W, 1 - (c.y + CELL) / atlasH, c.w / ATLAS_W, CELL / atlasH));
  legendGeo.setAttribute("atlas", atlasAttr);
  // shine-through legends lit by the per-key RGB
  const legendMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    map: legendTex,
    emissiveMap: legendTex,
    emissive: 0xffffff,
    emissiveIntensity: 1.1,
    transparent: true,
    alphaTest: 0.25,
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  legendMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 atlas;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = atlas.xy + uv * atlas.zw;\nvEmissiveMapUv = vMapUv;");
  };
  const legends = new THREE.InstancedMesh(legendGeo, legendMat, cells.length);
  g.add(noShadow(legends));

  const capMatrix = new THREE.Matrix4();
  const legendOffset = new THREE.Matrix4();
  const legendMatrix = new THREE.Matrix4();
  const TRAVEL = 0.0026;
  const place = (k: KeyRec, depth: number) => {
    dummy.position.set(k.x, CAP_Y + CAP_H / 2 - TRAVEL * depth, k.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    capMatrix.copy(dummy.matrix);
    groups[k.group].setMatrixAt(k.idx, capMatrix);
    if (k.legend >= 0) {
      const topW = k.w * U - GAP - 0.0016;
      const topD = U - GAP - 0.0016;
      // tall keys carry their legend on the top unit
      legendOffset.makeScale(topW, 1, topD).setPosition(0, CAP_H / 2 + 0.00005, -((k.h - 1) * U) / 2);
      legendMatrix.multiplyMatrices(capMatrix, legendOffset);
      legends.setMatrixAt(k.legend, legendMatrix);
    }
  };
  recs.forEach((k, i) => {
    place(k, 0);
    groups[k.group].setColorAt(k.idx, baseColors[i]);
  });

  // ── top strip: G logo, LIGHTSPEED / BT / game-mode / brightness, media keys, volume roller ──
  const stripZ = -BD / 2 + 0.0125;
  const logoMat = new THREE.MeshBasicMaterial({ map: gLogoTexture(), transparent: true, toneMapped: false, color: 0x57ecdd });
  const logo = noShadow(mesh(new THREE.PlaneGeometry(0.011, 0.011), logoMat, x0 + 0.5 * U, PLATE_Y + 0.0004, stripZ));
  logo.rotation.x = -Math.PI / 2;
  g.add(logo);
  const smallKey = keycapGeometry(0.0085, 0.0026, 0.0062);
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0x16171c, roughness: 0.5 });
  for (let i = 0; i < 4; i++) g.add(mesh(smallKey, buttonMat, x0 + (2 + i * 0.75) * U, PLATE_Y + 0.0018, stripZ));
  const rightX = x0 + 18.5 * U;
  for (let i = 0; i < 4; i++) g.add(mesh(smallKey, buttonMat, rightX + i * 0.6 * U, PLATE_Y + 0.0018, stripZ));
  // volume roller: knurled aluminium wheel
  const knurl = new THREE.MeshStandardMaterial({ color: 0x8d93a3, roughness: 0.28, metalness: 0.95 });
  const roller = mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.026, 32), knurl, x0 + 21.6 * U, PLATE_Y + 0.0035, stripZ);
  roller.rotation.z = Math.PI / 2;
  g.add(roller);
  const rollerGroove = noShadow(mesh(new THREE.TorusGeometry(0.0062, 0.0004, 6, 32), new THREE.MeshStandardMaterial({ color: 0x23262f, metalness: 0.9, roughness: 0.4 })));
  rollerGroove.rotation.y = Math.PI / 2;
  for (const dx of [-0.008, 0, 0.008]) {
    const gr = rollerGroove.clone();
    gr.position.set(roller.position.x + dx, roller.position.y, stripZ);
    g.add(gr);
  }
  // indicator LEDs: caps lock + LIGHTSPEED link
  const ledOn = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 0 });
  const capsLed = noShadow(mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.0004, 12), ledOn, x0 + 16.6 * U, PLATE_Y + 0.0003, stripZ));
  g.add(capsLed);
  const linkLed = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x57ecdd, emissiveIntensity: 1.2 });
  g.add(noShadow(mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.0004, 12), linkLed, x0 + 2 * U, PLATE_Y + 0.0003, stripZ + 0.006)));
  let capsOn = false;

  // legend + logo colour follows the RGB theme
  const hue = new THREE.Color();
  kit.animated.push((t) => {
    if (kit.theme.on) {
      hue.setHSL((kit.theme.hex + Math.sin(t * 0.3) * 0.06 + 1) % 1, 0.75, 0.62);
      legendMat.emissive.copy(hue);
      legendMat.emissiveIntensity = 1.1;
      logoMat.color.copy(hue);
    } else {
      legendMat.emissive.set(0xffffff);
      legendMat.emissiveIntensity = 0.35;
      logoMat.color.set(0x8a8f9c);
    }
    linkLed.emissiveIntensity = 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(t * 1.6));
    spill.emissiveIntensity = kit.theme.on ? 0.32 : 0;
  });

  // ── press animation ──
  const flash = new THREE.Color(0x3a3f55);
  const pressed = new Map<number, { down: number; up: number | null }>();
  const tmp = new THREE.Color();
  const index = new Map(recs.map((k, i) => [k.code, i]));
  const letterKeys = recs.map((k, i) => (/^Key/.test(k.code) ? i : -1)).filter((i) => i >= 0);
  const DOWN_MS = 30;
  const UP_MS = 130;

  const tap = (i: number) => {
    const now = performance.now();
    pressed.set(i, { down: now, up: now + 80 });
  };
  const depth = (now: number, s: { down: number; up: number | null }) => {
    const reach = (t: number) => Math.min(1, Math.max(0, (t - s.down) / DOWN_MS));
    if (s.up === null || now < s.up) return reach(now);
    return reach(s.up) * Math.max(0, 1 - (now - s.up) / UP_MS);
  };
  let rollerAngle = 0;
  return {
    group: g,
    /** Meshes to raycast against for individual keys. */
    pickTargets: groups as THREE.Object3D[],
    /** Key code under a raycast hit. */
    codeAt(object: THREE.Object3D | undefined, instanceId: number | undefined) {
      if (!object || instanceId === undefined) return null;
      return (object.userData.codes as string[] | undefined)?.[instanceId] ?? null;
    },
    /** Tint the visible switch housings (matches the ASMR switch type). */
    setSwitchColor(color: string) {
      switchMat.color.set(color);
      switchMat.emissive.set(color);
    },
    press(code: string) {
      const i = index.get(code);
      if (i !== undefined) tap(i);
    },
    hold(code: string) {
      const i = index.get(code);
      if (i === undefined) return;
      pressed.set(i, { down: performance.now(), up: null });
      if (code === "CapsLock") {
        capsOn = !capsOn;
        ledOn.emissiveIntensity = capsOn ? 3 : 0;
      }
    },
    release(code: string) {
      const i = index.get(code);
      const s = i !== undefined ? pressed.get(i) : undefined;
      if (s && s.up === null) s.up = performance.now();
    },
    releaseAll() {
      const now = performance.now();
      pressed.forEach((s) => s.up === null && (s.up = now));
    },
    ghostPress() {
      tap(Math.random() < 0.14 ? index.get("Space")! : letterKeys[(Math.random() * letterKeys.length) | 0]);
    },
    /** Roll the volume wheel a notch (e.g. on volume change). */
    turnKnob(delta: number) {
      rollerAngle += delta;
      roller.rotation.x = rollerAngle;
    },
    update(now: number) {
      if (!pressed.size) return;
      const touched = new Set<number>();
      for (const [i, s] of Array.from(pressed)) {
        const k = recs[i];
        const d = depth(now, s);
        place(k, d);
        groups[k.group].setColorAt(k.idx, tmp.copy(baseColors[i]).lerp(flash, d * 0.85));
        touched.add(k.group);
        if (s.up !== null && now > s.up + UP_MS) pressed.delete(i);
      }
      touched.forEach((gi) => {
        groups[gi].instanceMatrix.needsUpdate = true;
        if (groups[gi].instanceColor) groups[gi].instanceColor!.needsUpdate = true;
      });
      legends.instanceMatrix.needsUpdate = true;
    },
  };
}

// ───────────────────────────── mouse ─────────────────────────────

/** Logitech G PRO X SUPERLIGHT 2: 125 × 63.5 × 40 mm symmetric shell, matte black, no RGB. */
export function buildMouse(kit: Kit) {
  void kit;
  const g = new THREE.Group();
  const L = 0.0625;
  // shell height and half-width as a function of z/L (-1 = front, +1 = back)
  const hAt = (u: number) => 0.039 * Math.max(0.05, 1 - 0.42 * ((u - 0.28) / 1.28) ** 2);
  const wAt = (u: number) => 0.0318 * (1 - 0.07 * Math.exp(-(((u - 0.05) / 0.4) ** 2)));
  const geo = new THREE.SphereGeometry(1, 64, 40);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = y < 0 ? y * 0.06 : y * hAt(z);
    pos.setXYZ(i, x * wAt(z), ny + 0.0024, z * L);
  }
  geo.computeVertexNormals();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x121317, roughness: 0.62, metalness: 0.05 });
  g.add(mesh(geo, shellMat));
  const surf = (xn: number, u: number) => 0.0024 + hAt(u) * Math.sqrt(Math.max(0, 1 - xn * xn - u * u));

  // button split + side seams
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.8 });
  const seam = (xn: number, u0: number, u1: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const u = u0 + ((u1 - u0) * i) / 16;
      pts.push(new THREE.Vector3(xn * wAt(u) * Math.sqrt(Math.max(0, 1 - u * u)), surf(xn, u) + 0.00015, u * L));
    }
    g.add(noShadow(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.00035, 5), seamMat)));
  };
  seam(0, -0.97, -0.62);
  seam(0, -0.42, -0.08);
  seam(-0.42, -0.97, -0.05);
  seam(0.42, -0.97, -0.05);
  // scroll wheel: rubber tyre in the split
  const wheel = mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.007, 28), new THREE.MeshStandardMaterial({ color: 0x1a1b20, roughness: 0.9 }), 0, surf(0, -0.52) - 0.004, -0.52 * L);
  wheel.rotation.z = Math.PI / 2;
  g.add(wheel);
  // two side buttons on the left flank
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x17181d, roughness: 0.5 });
  for (const [u, len] of [[-0.3, 0.017], [0.02, 0.019]]) {
    const b = mesh(new RoundedBoxGeometry(0.003, 0.006, len, 2, 0.0012), sideMat, -wAt(u) * 0.985, 0.0024 + hAt(u) * 0.42, u * L);
    g.add(b);
  }
  // subtle G mark on the palm
  const logoMat = new THREE.MeshStandardMaterial({ color: 0x2a2c33, roughness: 0.45, metalness: 0.3, map: gLogoTexture(), transparent: true });
  const logo = noShadow(mesh(new THREE.PlaneGeometry(0.011, 0.011), logoMat, 0, surf(0, 0.5) + 0.0002, 0.5 * L));
  logo.rotation.x = -Math.PI / 2 + 0.35;
  g.add(logo);
  return g;
}

// ───────────────────────────── monitors ─────────────────────────────

/** Curved 34" ultrawide. Group origin = screen center. Screen u is mirrored; see scene.ts. */
export function buildUltrawide(kit: Kit, screenTex: THREE.Texture) {
  const R = 1.8;
  const W = 1.0;
  const H = 0.42;
  const L = W / R;
  const g = new THREE.Group();

  screenTex.repeat.x = -1;
  screenTex.offset.x = 1;
  const screen = noShadow(
    mesh(
      new THREE.CylinderGeometry(R, R, H, 96, 1, true, Math.PI - L / 2, L),
      new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.BackSide, toneMapped: false }),
      0,
      0,
      R,
    ),
  );
  g.add(screen);

  // curved housing slab with real thickness + end caps
  const slab = (r1: number, r2: number, ang: number, h: number) => {
    const s = new THREE.Shape();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const p = -ang / 2 + (ang * i) / steps;
      const x = -r1 * Math.sin(p);
      const y = r1 * Math.cos(p) - R;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const p = -ang / 2 + (ang * i) / steps;
      s.lineTo(-r2 * Math.sin(p), r2 * Math.cos(p) - R);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -h / 2, 0);
    return geo;
  };
  const bezelAng = L + 0.022 / R;
  g.add(mesh(slab(R + 0.001, R + 0.032, bezelAng, H + 0.022), kit.mats.plastic));
  // rear hump + ambilight strip
  g.add(mesh(new RoundedBoxGeometry(0.42, 0.24, 0.06, 2, 0.02), kit.mats.plastic, 0, -0.02, -0.06));
  const amb = noShadow(mesh(new THREE.BoxGeometry(0.4, 0.006, 0.006), kit.rgbMat, 0, 0.1, -0.092));
  g.add(amb);
  // chin logo
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.03, 0.003, 0.002), glowMat(0xffffff, 1.2), 0, -H / 2 - 0.004, 0.002)));

  // stand
  const metal = kit.mats.metal;
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.34, 0.026), metal, 0, -0.15, -0.1));
  const base = mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.012, 48), metal, 0, DESK_Y - 1.08 + 0.006, -0.06);
  base.scale.z = 0.62;
  g.add(base);
  return { group: g, screen };
}

/** Vertical 24" secondary monitor showing the code editor. Origin = screen center. */
export function buildVerticalMonitor(kit: Kit, screenTex: THREE.Texture, centerY: number) {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(0.33, 0.566, 0.022, 2, 0.006), kit.mats.plastic, 0, 0, -0.011));
  const screen = noShadow(
    mesh(new THREE.PlaneGeometry(0.31, 0.545), new THREE.MeshBasicMaterial({ map: screenTex, color: 0xc4c4c4, toneMapped: false }) /* keep the bright UI under the bloom threshold */, 0, 0, 0.0005),
  );
  g.add(screen);
  g.add(mesh(new RoundedBoxGeometry(0.16, 0.16, 0.04, 2, 0.012), kit.mats.plastic, 0, 0, -0.04));
  const h = centerY - DESK_Y;
  g.add(mesh(new THREE.CylinderGeometry(0.013, 0.013, h, 16), kit.mats.metal, 0, -h / 2, -0.06));
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.105, 0.012, 40), kit.mats.metal, 0, -h + 0.006, -0.06));
  return { group: g, screen };
}

// ───────────────────────────── PC tower ─────────────────────────────

export function buildFan(kit: Kit, r = 0.058) {
  const g = new THREE.Group();
  g.add(noShadow(mesh(new THREE.TorusGeometry(r, 0.006, 10, 48), kit.rgbMat)));
  const frame = mesh(new THREE.TorusGeometry(r + 0.006, 0.004, 6, 4), kit.mats.plastic);
  frame.rotation.z = Math.PI / 4;
  frame.scale.setScalar(1.25);
  g.add(frame);
  const rotor = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x23263a, roughness: 0.4, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 7; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / 7) * Math.PI * 2;
    const b = mesh(new THREE.BoxGeometry(0.018, r * 0.72, 0.002), bladeMat, 0, r * 0.48, 0);
    b.rotation.y = 0.5;
    pivot.add(b);
    rotor.add(pivot);
  }
  const hub = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 24), kit.mats.plastic);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  g.add(rotor);
  return { group: g, rotor };
}

export function buildPC(kit: Kit) {
  const W = 0.22;
  const H = 0.46;
  const D = 0.42;
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.45, metalness: 0.5 });
  const { glass, plastic, metal } = kit.mats;

  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.012, 16), plastic, x * (W / 2 - 0.025), 0.006, z * (D / 2 - 0.04)));
  }
  const b = 0.012;
  g.add(mesh(new THREE.BoxGeometry(W, 0.012, D), shell, 0, b + 0.006, 0));
  g.add(mesh(new THREE.BoxGeometry(W, 0.012, D), shell, 0, b + H - 0.006, 0));
  g.add(mesh(new THREE.BoxGeometry(W, H, 0.012), shell, 0, b + H / 2, -D / 2 + 0.006));
  g.add(mesh(new THREE.BoxGeometry(0.012, H, D), shell, -W / 2 + 0.006, b + H / 2, 0));
  // glass side + front
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.004, H - 0.024, D - 0.012), glass, W / 2 - 0.002, b + H / 2, 0)));
  g.add(noShadow(mesh(new THREE.BoxGeometry(W - 0.012, H - 0.024, 0.004), glass, 0, b + H / 2, D / 2 - 0.002)));
  // corner pillar
  g.add(mesh(new THREE.BoxGeometry(0.012, H, 0.012), shell, W / 2 - 0.006, b + H / 2, D / 2 - 0.006));

  const x0 = -W / 2 + 0.012;
  // motherboard + VRM heatsinks
  g.add(mesh(new THREE.BoxGeometry(0.004, 0.3, 0.27), new THREE.MeshStandardMaterial({ color: 0x0e1119, roughness: 0.6 }), x0 + 0.004, b + H - 0.18, -0.05));
  g.add(mesh(new THREE.BoxGeometry(0.022, 0.03, 0.14), metal, x0 + 0.016, b + H - 0.05, -0.07));
  g.add(mesh(new THREE.BoxGeometry(0.022, 0.12, 0.03), metal, x0 + 0.016, b + H - 0.13, -0.16));

  // AIO pump with RGB ring + tubes to a top radiator
  const pump = mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 32), plastic, x0 + 0.02, b + H - 0.15, -0.05);
  pump.rotation.z = Math.PI / 2;
  g.add(pump);
  const ring = noShadow(mesh(new THREE.TorusGeometry(0.027, 0.003, 8, 40), kit.rgbMat, x0 + 0.032, b + H - 0.15, -0.05));
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  const logo = noShadow(mesh(new THREE.CircleGeometry(0.012, 24), glowMat(0x45e6d6, 2.2), x0 + 0.0315, b + H - 0.15, -0.05));
  logo.rotation.y = Math.PI / 2;
  g.add(logo);
  g.add(mesh(new THREE.BoxGeometry(0.12, 0.028, 0.3), shell, 0.02, b + H - 0.028, 0.02));
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0x0a0b10, roughness: 0.7 });
  for (const dz of [-0.012, 0.012]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0 + 0.03, b + H - 0.13, -0.05 + dz),
      new THREE.Vector3(x0 + 0.07, b + H - 0.1, 0.02 + dz),
      new THREE.Vector3(x0 + 0.08, b + H - 0.045, 0.12 + dz),
    ]);
    g.add(mesh(new THREE.TubeGeometry(curve, 24, 0.006, 8), tubeMat));
  }

  // RAM sticks with RGB tops
  for (let i = 0; i < 4; i++) {
    const z = 0.035 + i * 0.011;
    g.add(mesh(new THREE.BoxGeometry(0.034, 0.13, 0.006), shell, x0 + 0.021, b + H - 0.15, z));
    g.add(noShadow(mesh(new THREE.BoxGeometry(0.005, 0.13, 0.0065), kit.rgbMat, x0 + 0.04, b + H - 0.15, z)));
  }

  // GPU
  const gpuY = b + H - 0.3;
  g.add(mesh(new RoundedBoxGeometry(0.115, 0.05, 0.3, 2, 0.006), new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.35, metalness: 0.7 }), x0 + 0.065, gpuY, 0.02));
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.003, 0.008, 0.26), kit.rgbMat, x0 + 0.124, gpuY + 0.01, 0.02)));
  const gpuFans: THREE.Group[] = [];
  for (const dz of [-0.08, 0.02, 0.12]) {
    const f = buildFan(kit, 0.036);
    f.group.rotation.x = Math.PI / 2;
    f.group.position.set(x0 + 0.065, gpuY - 0.027, dz);
    g.add(f.group);
    gpuFans.push(f.rotor);
  }

  // PSU shroud with a lit badge
  g.add(mesh(new THREE.BoxGeometry(W - 0.024, 0.09, D - 0.024), shell, 0, b + 0.057, 0));
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.002, 0.008, 0.18), glowMat(0x45e6d6, 2.4), W / 2 - 0.011, b + 0.06, 0.04)));

  // front intake fans + rear exhaust
  const rotors: THREE.Group[] = [...gpuFans];
  for (const y of [0.16, 0.285, 0.41]) {
    const f = buildFan(kit);
    f.group.position.set(0, b + y, D / 2 - 0.03);
    g.add(f.group);
    rotors.push(f.rotor);
  }
  const rear = buildFan(kit, 0.05);
  rear.group.position.set(0.01, b + H - 0.12, -D / 2 + 0.03);
  g.add(rear.group);
  rotors.push(rear.rotor);

  const inner = new THREE.PointLight(0xc47bff, 0.5, 0.7, 2);
  inner.position.set(0.02, b + H / 2, 0.05);
  g.add(inner);
  const hue = new THREE.Color();
  kit.animated.push((t, dt) => {
    rotors.forEach((r, i) => (r.rotation.z -= dt * (i < 3 ? 9 : 14)));
    inner.color.copy(hue.setHSL((kit.theme.hex + Math.sin(t * 0.4) * 0.08 + 1) % 1, 0.8, 0.6));
    inner.intensity = kit.theme.on ? 0.5 : 0;
  });
  return g;
}

// ───────────────────────────── peripherals & props ─────────────────────────────

export function buildHeadphoneStand(kit: Kit) {
  const g = new THREE.Group();
  const { metal, plastic, soft } = kit.mats;
  g.add(mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.012, 40), metal, 0, 0.006, 0));
  g.add(noShadow(mesh(new THREE.TorusGeometry(0.058, 0.002, 6, 48), kit.rgbMat, 0, 0.003, 0)).rotateX(Math.PI / 2));
  g.add(mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.28, 16), metal, 0, 0.152, 0));
  g.add(mesh(new RoundedBoxGeometry(0.02, 0.012, 0.06, 2, 0.004), metal, 0, 0.29, 0));

  const hp = new THREE.Group();
  // tiny status LED (pulses with the music)
  const cupGlow = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x57ecdd, emissiveIntensity: 2.6 });
  const cy = 0.214;
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0ad, roughness: 0.25, metalness: 1 });
  const aluBlack = new THREE.MeshStandardMaterial({ color: 0x1c1d22, roughness: 0.35, metalness: 0.8 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.7, metalness: 0.02 });
  const shell = new THREE.MeshStandardMaterial({ color: 0x131418, roughness: 0.55 });
  // spring-steel band + padded leatherette headband
  const band = mesh(new THREE.TorusGeometry(0.094, 0.0032, 8, 64, Math.PI), steel, 0, cy, 0);
  band.rotation.y = Math.PI / 2;
  band.scale.set(1, 1, 3.2);
  hp.add(band);
  const pad = mesh(new THREE.TorusGeometry(0.084, 0.009, 14, 48, Math.PI * 0.62), leather, 0, cy, 0);
  pad.rotation.set(0, Math.PI / 2, Math.PI * 0.19);
  pad.scale.set(1, 1, 1.9);
  hp.add(pad);
  // stitched edge on the pad
  const stitch = noShadow(mesh(new THREE.TorusGeometry(0.0925, 0.0006, 4, 48, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x3a3c44, roughness: 0.8 }), 0, cy, 0));
  stitch.rotation.set(0, Math.PI / 2, Math.PI * 0.2);
  hp.add(stitch);
  const gTex = gLogoTexture();
  for (const s of [-1, 1]) {
    const z = s * 0.1;
    // slider + aluminium yoke around the cup
    hp.add(mesh(new THREE.BoxGeometry(0.008, 0.045, 0.004), steel, 0, cy - 0.02, s * 0.093));
    const yoke = mesh(new THREE.TorusGeometry(0.052, 0.0035, 8, 40, Math.PI), aluBlack, 0, cy - 0.072, s * 0.096);
    yoke.scale.set(1, 0.92, 1.4);
    hp.add(yoke);
    // cup shell + aluminium ring + logo plate
    const cup = mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.03, 48), shell, 0, cy - 0.072, z);
    cup.rotation.x = Math.PI / 2;
    hp.add(cup);
    const ring = mesh(new THREE.TorusGeometry(0.044, 0.0022, 8, 48), aluBlack, 0, cy - 0.072, z + s * 0.0152);
    hp.add(ring);
    const plate = noShadow(mesh(new THREE.CircleGeometry(0.041, 48), new THREE.MeshStandardMaterial({ color: 0x18191e, roughness: 0.4, metalness: 0.4 }), 0, cy - 0.072, z + s * 0.0153));
    if (s < 0) plate.rotation.y = Math.PI;
    hp.add(plate);
    const logo = noShadow(mesh(new THREE.PlaneGeometry(0.026, 0.026), new THREE.MeshStandardMaterial({ map: gTex, transparent: true, color: 0x3a3c44, roughness: 0.3, metalness: 0.6 }), 0, cy - 0.072, z + s * 0.0156));
    if (s < 0) logo.rotation.y = Math.PI;
    hp.add(logo);
    // memory-foam leatherette cushion
    const cushion = mesh(new THREE.TorusGeometry(0.034, 0.013, 14, 40), leather, 0, cy - 0.072, s * 0.078);
    cushion.scale.set(1, 1.08, 1);
    hp.add(cushion);
  }
  // detachable boom mic on the left cup
  const boomPts = [
    new THREE.Vector3(0.03, cy - 0.098, -0.112),
    new THREE.Vector3(0.07, cy - 0.118, -0.108),
    new THREE.Vector3(0.11, cy - 0.128, -0.094),
  ];
  hp.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(boomPts), 24, 0.0022, 8), shell));
  hp.add(mesh(new THREE.CapsuleGeometry(0.0045, 0.008, 6, 12), new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 1 }), 0.114, cy - 0.129, -0.093).rotateZ(Math.PI / 2));
  // status LED on the right cup
  hp.add(noShadow(mesh(new THREE.SphereGeometry(0.0016, 10, 8), cupGlow, 0.03, cy - 0.108, 0.115)));
  g.add(hp);
  return { group: g, cupGlow };
}

/** Matte black stoneware glaze with faint lighter speckles. */
function stonewareTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1b1b1f";
  ctx.fillRect(0, 0, 512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255,255,255,0.05)");
  g.addColorStop(0.8, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.25)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) {
    const v = 120 + Math.random() * 80;
    ctx.fillStyle = `rgba(${v},${v},${v + 6},${0.08 + Math.random() * 0.18})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 256, 0.4 + Math.random() * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  // small stamped </> mark
  ctx.fillStyle = "rgba(125,123,255,0.9)";
  ctx.font = "700 34px 'Fira Code', ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("</>", 128, 120);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Coffee surface: crema with a latte-art heart. */
function cremaTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, "#7a4a22");
  g.addColorStop(0.7, "#8d5a2b");
  g.addColorStop(0.9, "#a8743d");
  g.addColorStop(1, "#5a3315");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // microfoam heart
  ctx.save();
  ctx.translate(128, 136);
  ctx.fillStyle = "rgba(236,214,180,0.92)";
  ctx.shadowColor = "rgba(236,214,180,0.6)";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.bezierCurveTo(-70, 8, -50, -52, 0, -22);
  ctx.bezierCurveTo(50, -52, 70, 8, 0, 52);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(141,90,43,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(0, 50);
  ctx.stroke();
  ctx.restore();
  // fine bubbles
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 70 + Math.random() * 55;
    ctx.fillStyle = `rgba(220,180,130,${Math.random() * 0.35})`;
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildMug(kit: Kit) {
  const g = new THREE.Group();
  const v2 = (x: number, y: number) => new THREE.Vector2(x, y);

  // ── walnut coffee holder (coaster) with a cork insert ──
  const walnut = new THREE.MeshStandardMaterial({ color: 0x5b3a26, roughness: 0.5, metalness: 0.02 });
  const holder = mesh(
    new THREE.LatheGeometry([v2(0, 0), v2(0.058, 0), v2(0.0615, 0.002), v2(0.062, 0.009), v2(0.0598, 0.0112), v2(0.0572, 0.0102), v2(0.0556, 0.006), v2(0, 0.006)], 64),
    walnut,
  );
  g.add(holder);
  g.add(mesh(new THREE.CircleGeometry(0.0554, 48), new THREE.MeshStandardMaterial({ color: 0xa98257, roughness: 1 }), 0, 0.0062, 0).rotateX(-Math.PI / 2));

  // ── stoneware mug: turned profile with real wall thickness ──
  const mug = new THREE.Group();
  mug.position.y = 0.0064;
  g.add(mug);
  const glaze = new THREE.MeshPhysicalMaterial({ map: stonewareTexture(), roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const profile = [
    v2(0, 0.004),
    v2(0.031, 0.004),
    v2(0.0335, 0.0065),
    v2(0.0372, 0.011),
    v2(0.0392, 0.03),
    v2(0.0402, 0.088),
    v2(0.0404, 0.0965),
    v2(0.0396, 0.0995),
    v2(0.0381, 0.0998),
    v2(0.0368, 0.0975),
    v2(0.0362, 0.09),
    v2(0.0352, 0.02),
    v2(0.033, 0.0125),
    v2(0.028, 0.0105),
    v2(0, 0.0102),
  ];
  const body = mesh(new THREE.LatheGeometry(profile, 72), glaze);
  mug.add(body);
  // unglazed clay foot ring
  const clay = new THREE.MeshStandardMaterial({ color: 0x3a3330, roughness: 0.95 });
  mug.add(mesh(new THREE.LatheGeometry([v2(0.029, 0), v2(0.0335, 0), v2(0.0345, 0.0035), v2(0.0335, 0.0066), v2(0.031, 0.0042), v2(0.029, 0.004)], 64), clay));
  mug.add(mesh(new THREE.CircleGeometry(0.0292, 40), clay, 0, 0.0039, 0).rotateX(Math.PI / 2));

  // looped handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.038, 0.083, 0),
    new THREE.Vector3(0.056, 0.084, 0),
    new THREE.Vector3(0.067, 0.07, 0),
    new THREE.Vector3(0.066, 0.045, 0),
    new THREE.Vector3(0.055, 0.027, 0),
    new THREE.Vector3(0.0385, 0.024, 0),
  ]);
  const handle = mesh(new THREE.TubeGeometry(handleCurve, 48, 0.0058, 14, false), glaze);
  handle.scale.z = 0.8;
  mug.add(handle);

  // coffee with crema + a darker meniscus ring
  const coffee = new THREE.MeshPhysicalMaterial({ map: cremaTexture(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  mug.add(mesh(new THREE.CircleGeometry(0.03595, 56), coffee, 0, 0.083, 0).rotateX(-Math.PI / 2));

  // ── teaspoon resting on the holder ──
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd4, roughness: 0.18, metalness: 1 });
  const spoon = new THREE.Group();
  const bowl = mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), steel);
  bowl.scale.set(0.0085, 0.0035, 0.013);
  bowl.position.y = 0.0036;
  spoon.add(bowl);
  const stem = mesh(new THREE.BoxGeometry(0.0042, 0.0014, 0.07), steel, 0, 0.0052, 0.044);
  stem.rotation.x = -0.09;
  spoon.add(stem);
  spoon.position.set(-0.052, 0.006, 0.04);
  spoon.rotation.y = -0.9;
  g.add(spoon);

  // steam wisps
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const rg = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(255,255,255,0.55)");
  rg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const wisps: THREE.Sprite[] = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.noShadow = true;
    s.scale.setScalar(0.05);
    g.add(s);
    wisps.push(s);
  }
  kit.animated.push((t) => {
    wisps.forEach((s, i) => {
      const p = (t * 0.22 + i / wisps.length) % 1;
      s.position.set(Math.sin(t * 1.1 + i * 2) * 0.014 * p, 0.098 + p * 0.17, Math.cos(t * 0.8 + i) * 0.01 * p);
      s.scale.setScalar(0.025 + p * 0.075);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI) * 0.16;
    });
  });
  return g;
}

export function buildPlant() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.34, 40), new THREE.MeshStandardMaterial({ color: 0x1d2030, roughness: 0.6 }), 0, 0.17, 0));
  g.add(mesh(new THREE.CircleGeometry(0.12, 32), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 1 }), 0, 0.33, 0).rotateX(-Math.PI / 2));
  const greens = [0x2f7d57, 0x3b9468, 0x2a6b4c, 0x4aa676];
  for (let i = 0; i < 13; i++) {
    const h = 0.32 + Math.random() * 0.32;
    const geo = new THREE.SphereGeometry(1, 12, 10);
    geo.scale(0.032, h / 2, 0.009);
    geo.translate(0, h / 2, 0);
    const leaf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.55 }));
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.32, 0);
    pivot.rotation.y = i * 2.4;
    leaf.rotation.x = 0.08 + Math.random() * 0.32;
    leaf.position.z = 0.02 + Math.random() * 0.04;
    pivot.add(leaf);
    g.add(pivot);
  }
  return g;
}

export function buildShelf(kit: Kit) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.66, 0.025, 0.18), kit.mats.wood, 0, 0, 0));
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.62, 0.004, 0.006), glowMat(0x45e6d6, 2.2), 0, -0.015, 0.07)));
  return g;
}

export function buildHexLights(kit: Kit) {
  const g = new THREE.Group();
  const r = 0.115;
  const cells: [number, number][] = [[0, 0], [1, 0], [-1, 1], [0, 1], [1, -1], [-1, 0], [2, -1]];
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x151827, roughness: 0.6 });
  const mats: THREE.MeshStandardMaterial[] = [];
  cells.forEach(([q, s], i) => {
    const x = r * 1.5 * q * 1.02;
    const y = r * Math.sqrt(3) * (s + q / 2) * 1.02;
    const hex = mesh(new THREE.CylinderGeometry(r, r, 0.02, 6), panelMat, x, y, 0.01);
    hex.rotation.set(Math.PI / 2, 0, 0);
    hex.rotation.y = Math.PI / 6;
    g.add(hex);
    const m = glowMat(0x6f6cf7, 1.6);
    mats.push(m);
    const face = noShadow(mesh(new THREE.CircleGeometry(r * 0.86, 6), m, x, y, 0.0205));
    face.rotation.z = Math.PI / 6 + Math.PI / 2;
    g.add(face);
    face.userData.phase = i * 0.55;
  });
  const c = new THREE.Color();
  kit.animated.push((t) => {
    mats.forEach((m, i) => {
      const h = (kit.theme.hex + 0.12 * Math.sin(t * 0.5 + i * 0.7) + 1) % 1;
      m.emissive.copy(c.setHSL(h, 0.85, 0.55));
      m.emissiveIntensity = kit.theme.on ? 0.9 + 0.5 * Math.sin(t * 0.8 + i) : 0.04;
    });
  });
  return g;
}

export function buildNeonSign(kit: Kit, text: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  let day = false;
  const paint = () => {
    ctx.clearRect(0, 0, 1024, 320);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 170px 'Space Grotesk', 'Inter', sans-serif";
    // c = glow colour, core = the lit tube (a light tint, not pure white, so it stays coloured under bloom)
    const parts = [
      { t: "<", c: "#a35cf0", core: "#e3c8ff" },
      { t: text, c: "#2fd3c4", core: "#b9fbf3" },
      { t: "/>", c: "#a35cf0", core: "#e3c8ff" },
    ];
    const widths = parts.map((p) => ctx.measureText(p.t).width);
    let x = 512 - widths.reduce((a, b) => a + b, 0) / 2;
    parts.forEach((p, i) => {
      const cx = x + widths[i] / 2;
      if (day) {
        // lights on: solid coloured acrylic letters with a soft drop shadow
        const solid = i === 1 ? "#2bb5a8" : "#8e55e0";
        ctx.shadowColor = "rgba(20, 24, 48, 0.25)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = solid;
        ctx.fillText(p.t, cx, 165);
        ctx.shadowColor = "transparent";
        ctx.shadowOffsetY = 0;
        x += widths[i];
        return;
      }
      // soft halo (scene bloom adds the rest), then a thin coloured tube
      ctx.shadowColor = p.c;
      ctx.shadowBlur = 22;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = p.c;
      ctx.fillText(p.t, cx, 165);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 6;
      ctx.fillStyle = p.c;
      ctx.fillText(p.t, cx, 165);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = p.core;
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.strokeText(p.t, cx, 165);
      x += widths[i];
    });
    tex.needsUpdate = true;
  };
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const GLOW = 0.62;
  mat.color.setScalar(GLOW);
  const sign = noShadow(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.344), mat));
  paint();
  let flickerUntil = 0;
  kit.animated.push((t) => {
    if (day) return mat.color.setScalar(1);
    if (t > flickerUntil + 6 && Math.random() < 0.004) flickerUntil = t + 0.35;
    const on = t < flickerUntil ? (Math.sin(t * 90) > 0 ? 1 : 0.35) : 1;
    mat.color.setScalar(GLOW * on);
  });
  /** Neon glow at night; solid letters (normal blending) when the room lights are on. */
  const setDay = (v: boolean) => {
    if (v === day) return;
    day = v;
    mat.blending = v ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.toneMapped = v;
    mat.needsUpdate = true;
    paint();
  };
  return { mesh: sign, repaint: paint, setDay };
}

export function buildPoster(kit: Kit, title: string, imageUrl?: string) {
  const c = document.createElement("canvas");
  c.width = 840;
  c.height = 560;
  const ctx = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const paint = (img?: HTMLImageElement) => {
    const g = ctx.createLinearGradient(0, 0, 840, 560);
    g.addColorStop(0, "#1b1f3d");
    g.addColorStop(1, "#0b0e1c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 840, 560);
    if (img) {
      const s = Math.max(840 / img.width, 560 / img.height);
      ctx.drawImage(img, (840 - img.width * s) / 2, (560 - img.height * s) / 2, img.width * s, img.height * s);
    } else {
      // no screenshot available: blueprint grid + monogram
      ctx.strokeStyle = "rgba(150,160,230,0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= 840; x += 40) ctx.strokeRect(x, -1, 0, 562);
      for (let y = 0; y <= 560; y += 40) ctx.strokeRect(-1, y, 842, 0);
      const mono = title.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
      const mg = ctx.createLinearGradient(220, 80, 620, 380);
      mg.addColorStop(0, "#7d7bff");
      mg.addColorStop(1, "#57ecdd");
      ctx.fillStyle = mg;
      ctx.font = "700 220px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(mono, 420, 330);
      ctx.textAlign = "left";
    }
    const fade = ctx.createLinearGradient(0, 300, 0, 560);
    fade.addColorStop(0, "rgba(6,9,19,0)");
    fade.addColorStop(1, "rgba(6,9,19,0.92)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 300, 840, 260);
    ctx.fillStyle = "#57ecdd";
    ctx.font = "500 24px 'Fira Code', monospace";
    ctx.fillText("// featured project", 36, 470);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 40px 'Space Grotesk', sans-serif";
    let t = title;
    while (ctx.measureText(t).width > 770 && t.length > 4) t = t.slice(0, -2);
    ctx.fillText(t === title ? t : t + "…", 36, 522);
    tex.needsUpdate = true;
  };
  paint();
  if (imageUrl) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => paint(img);
    img.src = imageUrl;
  }
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.47, 0.33, 0.022), kit.mats.plastic, 0, 0, 0.011));
  const art = noShadow(mesh(new THREE.PlaneGeometry(0.44, 0.293), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }), 0, 0, 0.0225));
  g.add(art);
  return { group: g, art, repaint: () => paint() };
}

export function buildChair(kit: Kit) {
  const g = new THREE.Group();
  const { metal, plastic, fabric } = kit.mats;
  const accent = new THREE.MeshStandardMaterial({ color: 0x5b57e0, roughness: 0.75 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = mesh(new THREE.BoxGeometry(0.32, 0.03, 0.045), metal, Math.cos(a) * 0.16, 0.07, Math.sin(a) * 0.16);
    leg.rotation.y = -a;
    g.add(leg);
    g.add(mesh(new THREE.SphereGeometry(0.028, 16, 12), plastic, Math.cos(a) * 0.31, 0.028, Math.sin(a) * 0.31));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.3, 20), metal, 0, 0.23, 0));
  g.add(mesh(new RoundedBoxGeometry(0.52, 0.1, 0.5, 3, 0.04), fabric, 0, 0.45, 0));
  for (const s of [-1, 1]) {
    g.add(mesh(new RoundedBoxGeometry(0.09, 0.06, 0.48, 2, 0.025), fabric, s * 0.23, 0.5, 0.0));
    g.add(mesh(new THREE.BoxGeometry(0.035, 0.2, 0.04), metal, s * 0.29, 0.58, 0.02));
    g.add(mesh(new RoundedBoxGeometry(0.08, 0.03, 0.26, 2, 0.012), plastic, s * 0.29, 0.69, 0.03));
  }
  const back = new THREE.Group();
  back.position.set(0, 0.5, -0.24);
  back.rotation.x = -0.14;
  back.add(mesh(new RoundedBoxGeometry(0.5, 0.86, 0.1, 3, 0.04), fabric, 0, 0.45, 0));
  for (const s of [-1, 1]) {
    back.add(mesh(new RoundedBoxGeometry(0.085, 0.74, 0.15, 2, 0.035), fabric, s * 0.23, 0.42, 0.02));
    back.add(mesh(new THREE.BoxGeometry(0.05, 0.66, 0.004), accent, s * 0.12, 0.42, 0.051));
  }
  back.add(mesh(new RoundedBoxGeometry(0.26, 0.12, 0.08, 2, 0.04), fabric, 0, 0.76, 0.07));
  back.add(mesh(new RoundedBoxGeometry(0.3, 0.14, 0.06, 2, 0.03), fabric, 0, 0.12, 0.07));
  g.add(back);
  return g;
}

/** Monitor light bar that clamps on top of the ultrawide; returns its downlight. Origin = bar center. */
export function buildLightBar(kit: Kit) {
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.46, 24), kit.mats.metal, 0, 0, 0.02);
  body.rotation.z = Math.PI / 2;
  g.add(body);
  g.add(mesh(new RoundedBoxGeometry(0.05, 0.03, 0.06, 2, 0.008), kit.mats.plastic, 0, -0.008, -0.012));
  const lens = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffe2bd, emissiveIntensity: 0 });
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.42, 0.003, 0.012), lens, 0, -0.012, 0.024)));
  const light = new THREE.SpotLight(0xffe6c9, 0, 1.6, 0.95, 0.85, 1.4);
  light.position.set(0, -0.015, 0.03);
  g.add(light);
  // generous invisible hit target — the bar itself is thin
  const proxy = noShadow(mesh(new THREE.BoxGeometry(0.52, 0.05, 0.1), new THREE.MeshBasicMaterial({ visible: false }), 0, 0.012, 0.01));
  g.add(proxy);
  return { group: g, light, lens, proxy };
}

function softDot() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const ctx = c.getContext("2d")!;
  const rg = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  rg.addColorStop(0, "rgba(255,255,255,1)");
  rg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/** Slow-drifting dust motes that catch the light. */
export function buildDust(kit: Kit, count = 240) {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = -1.3 + Math.random() * 2.6;
    pos[i * 3 + 1] = 0.75 + Math.random() * 1.5;
    pos[i * 3 + 2] = -0.5 + Math.random() * 1.5;
    seed[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.009,
    map: softDot(),
    color: 0xc9cfff,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = noShadow(new THREE.Points(geo, mat));
  kit.animated.push((t, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const s = seed[i];
      let y = a.getY(i) + dt * (0.012 + 0.01 * Math.sin(s));
      if (y > 2.3) y = 0.75;
      a.setXYZ(i, a.getX(i) + Math.sin(t * 0.3 + s) * dt * 0.01, y, a.getZ(i) + Math.cos(t * 0.25 + s) * dt * 0.01);
    }
    a.needsUpdate = true;
  });
  return { points: pts, material: mat };
}

/** Little ♪ sprites that float off the headphones while the radio plays. */
export function buildMusicNotes(kit: Kit) {
  const make = (glyph: string) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.font = "48px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#57ecdd";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#e8fffb";
    ctx.fillText(glyph, 32, 34);
    return new THREE.CanvasTexture(c);
  };
  const texes = [make("♪"), make("♫")];
  const g = new THREE.Group();
  const sprites = Array.from({ length: 5 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texes[i % 2], transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.noShadow = true;
    s.scale.setScalar(0.04);
    g.add(s);
    return s;
  });
  let level = 0;
  const api = { group: g, playing: false };
  kit.animated.push((t, dt) => {
    level += ((api.playing ? 1 : 0) - level) * Math.min(1, dt * 2);
    sprites.forEach((s, i) => {
      const p = (t * 0.28 + i / sprites.length) % 1;
      s.position.set(Math.sin(t * 1.4 + i * 1.7) * 0.05, 0.25 + p * 0.3, Math.cos(t + i) * 0.03);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI) * 0.9 * level;
    });
  });
  return api;
}

// ───────────────────────────── laptop ─────────────────────────────

/** Keyboard well for the laptop: black keys on a dark tray. */
function laptopKeysTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 420;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1b1d22";
  ctx.fillRect(0, 0, 1024, 420);
  const rows: number[][] = [
    Array(14).fill(1),
    [1, ...Array(12).fill(1), 1.5],
    [1.5, ...Array(12).fill(1), 1],
    [1.8, ...Array(11).fill(1), 1.7],
    [2.3, ...Array(10).fill(1), 2.2],
    [1, 1, 1, 1.3, 5.2, 1.3, 1, 1, 1, 1],
  ];
  const pad = 10;
  const rowH = (420 - pad * 2) / rows.length;
  rows.forEach((row, r) => {
    const total = row.reduce((a, b) => a + b, 0);
    const unit = (1024 - pad * 2) / total;
    let x = pad;
    for (const w of row) {
      const kw = w * unit;
      const kh = r === 0 ? rowH * 0.62 : rowH;
      ctx.fillStyle = "#08090b";
      ctx.beginPath();
      ctx.roundRect(x + 4, pad + r * rowH + 4 + (r === 0 ? rowH * 0.2 : 0), kw - 8, kh - 8, 8);
      ctx.fill();
      x += kw;
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * A 14" aluminium laptop in the MacBook mould: thin unibody base, black
 * keyboard well, glass trackpad and a slim-bezel display on a hinged lid.
 * No logos — the lid back is plain brushed aluminium.
 */
export function buildLaptop(screenTex: THREE.Texture) {
  const W = 0.312;
  const D = 0.221;
  const BASE_T = 0.0095;
  const LID_T = 0.0055;
  const g = new THREE.Group();
  // MacBook Pro 14" (M4) — Space Black anodised aluminium
  const alu = new THREE.MeshStandardMaterial({ color: 0x2c2d31, roughness: 0.4, metalness: 0.82 });
  const aluDark = new THREE.MeshStandardMaterial({ color: 0x232428, roughness: 0.28, metalness: 0.75 });
  const black = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.25, metalness: 0.2 });

  // unibody base
  g.add(mesh(new RoundedBoxGeometry(W, BASE_T, D, 3, 0.004), alu, 0, BASE_T / 2, 0));
  // keyboard well + keys
  const keys = noShadow(
    mesh(new THREE.PlaneGeometry(W * 0.86, D * 0.4), new THREE.MeshStandardMaterial({ map: laptopKeysTexture(), roughness: 0.6 }), 0, BASE_T + 0.0003, -D * 0.12),
  );
  keys.rotation.x = -Math.PI / 2;
  g.add(keys);
  // speaker grilles either side of the keys
  for (const sx of [-1, 1]) {
    const grille = noShadow(mesh(new THREE.PlaneGeometry(0.016, D * 0.4), new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.8, metalness: 0.4 }), sx * W * 0.465, BASE_T + 0.0002, -D * 0.12));
    grille.rotation.x = -Math.PI / 2;
    g.add(grille);
  }
  // trackpad
  // Force Touch trackpad
  const pad = noShadow(mesh(new THREE.PlaneGeometry(0.15, 0.092), aluDark, 0, BASE_T + 0.0002, D * 0.27));
  pad.rotation.x = -Math.PI / 2;
  g.add(pad);
  // rubber feet
  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.0015, 12), black, fx * W * 0.42, -0.0007, fz * D * 0.4));

  // lid, pivoting at the back hinge. Built closed (lying along +z), then opened.
  const lid = new THREE.Group();
  lid.position.set(0, BASE_T, -D / 2 + 0.002);
  lid.add(mesh(new RoundedBoxGeometry(W, LID_T, D, 3, 0.0025), alu, 0, LID_T / 2, D / 2));
  // inner face (faces -y when closed → toward the user when open)
  const bezel = noShadow(mesh(new THREE.PlaneGeometry(W - 0.004, D - 0.004), black, 0, -0.0002, D / 2));
  bezel.rotation.x = Math.PI / 2;
  lid.add(bezel);
  const screen = noShadow(
    mesh(new THREE.PlaneGeometry(W - 0.018, D - 0.024), new THREE.MeshBasicMaterial({ map: screenTex, color: 0xc4c4c4, toneMapped: false }) /* keep the bright UI under the bloom threshold */, 0, -0.0004, D / 2 + 0.002),
  );
  screen.rotation.x = Math.PI / 2;
  lid.add(screen);
  // camera notch at the top-centre of the display
  const notch = noShadow(mesh(new THREE.PlaneGeometry(0.03, 0.0075), black, 0, -0.0006, D - 0.0055));
  notch.rotation.x = Math.PI / 2;
  lid.add(notch);
  // logo on the outer lid (polished, slightly darker than the anodising)
  const logoC = document.createElement("canvas");
  logoC.width = logoC.height = 128;
  const lx = logoC.getContext("2d")!;
  lx.fillStyle = "#fff";
  lx.beginPath();
  lx.ellipse(52, 76, 30, 38, 0, 0, Math.PI * 2);
  lx.ellipse(76, 76, 30, 38, 0, 0, Math.PI * 2);
  lx.fill();
  lx.globalCompositeOperation = "destination-out";
  lx.beginPath();
  lx.arc(112, 62, 16, 0, Math.PI * 2);
  lx.arc(64, 34, 10, 0, Math.PI * 2);
  lx.fill();
  lx.globalCompositeOperation = "source-over";
  lx.beginPath();
  lx.ellipse(72, 24, 9, 17, 0.7, 0, Math.PI * 2);
  lx.fill();
  const logoTex = new THREE.CanvasTexture(logoC);
  const lidLogo = noShadow(mesh(new THREE.PlaneGeometry(0.032, 0.032), new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.12, metalness: 1, alphaMap: logoTex, transparent: true }), 0, LID_T + 0.0002, D / 2));
  lidLogo.rotation.set(-Math.PI / 2, 0, Math.PI);
  lid.add(lidLogo);
  // hinge barrel
  const hinge = mesh(new THREE.CylinderGeometry(0.004, 0.004, W * 0.8, 16), aluDark, 0, 0.001, 0.001);
  hinge.rotation.z = Math.PI / 2;
  lid.add(hinge);
  // closed by default; scene.ts animates it open (~110°) when you pick it up
  const OPEN = -1.92;
  lid.rotation.x = 0;
  g.add(lid);
  let k = 0;
  return {
    group: g,
    screen,
    lid,
    OPEN,
    /** 0 = closed … 1 = open. */
    get openness() {
      return k;
    },
    setOpenness(v: number) {
      k = Math.max(0, Math.min(1, v));
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      lid.rotation.x = OPEN * e;
      screen.visible = k > 0.02;
    },
  };
}
