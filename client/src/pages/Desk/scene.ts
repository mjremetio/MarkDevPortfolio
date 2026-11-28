import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import type { DeskContent } from "./content";
import { PortfolioScreen, type Tab } from "./screenUI";
import { CodeScreen } from "./codeScreen";
import { LofiRadio, Rain, TRACKS, chime } from "./audio";
import { buildAiTopAtom, buildBookRow, buildCactus, buildHackathonAward, buildIPhone, buildSnakePlant, buildTower } from "./hardware";
import { LaptopScreen, type LaptopPage } from "./laptopScreen";
import { KeySynth, SWITCHES, charToKey, keyToChar, type SwitchId } from "./keySynth";
import { award, collect, count } from "./achievements";
import {
  DESK_Y,
  THEMES,
  applyTheme,
  buildChair,
  buildDesk,
  buildDust,
  buildHeadphoneStand,
  buildHexLights,
  buildKeyboard,
  buildLaptop,
  buildLightBar,
  buildMouse,
  buildMug,
  buildMusicNotes,
  buildNeonSign,
  buildShelf,
  buildUltrawide,
  buildVerticalMonitor,
  createKit,
  woodTexture,
} from "./models";

export type HintKind = "screen" | "side" | "poster" | "pc" | "lights" | "headphones" | "laptop" | "keyboard" | null;
export type FocusMode = "none" | "main" | "side" | "laptop" | "keyboard";
export type Spot = "home" | "pc" | "headphones" | "wall";

export interface DeskState {
  theme: string;
  lights: boolean;
  /** Room lights on: bright, clean daytime look. */
  room: boolean;
  music: boolean;
  track: string;
  rain: boolean;
  asmr: AsmrState;
}

export interface AsmrState {
  profile: SwitchId;
  volume: number;
  /** Play switch sounds for every keypress, not only in the ASMR view. */
  everywhere: boolean;
  auto: boolean;
}

export interface DeskCallbacks {
  onFocusChange: (mode: FocusMode) => void;
  onHint: (hint: HintKind) => void;
  onReady: () => void;
  onStateChange: (state: DeskState) => void;
  /** Keystrokes while in the keyboard (ASMR) view. `key` is a char, "Enter", "Backspace" or a modifier name. */
  onKeystroke?: (k: { key: string; clacks: number }) => void;
}

export interface DeskController {
  focusScreen: (tab?: Tab) => void;
  focusSide: () => void;
  focusLaptop: (page?: LaptopPage) => void;
  focusKeyboard: () => void;
  asmr: {
    setProfile: (id: SwitchId) => void;
    setVolume: (v: number) => void;
    setEverywhere: (on: boolean) => void;
    autoType: (on: boolean) => void;
    clacks: () => number;
  };
  /** Save a PNG of the current view. */
  snapshot: () => void;
  exitFocus: () => void;
  setTheme: (id: string) => void;
  cycleTheme: () => void;
  toggleLights: () => void;
  toggleRoom: () => void;
  toggleMusic: () => void;
  nextTrack: () => void;
  toggleRain: () => void;
  /** Tour helpers: fly to a named spot (leaves focus modes). */
  showcase: (spot: Spot) => void;
  setContent: (c: DeskContent) => void;
  dispose: () => void;
}

const SCREEN_CENTER = new THREE.Vector3(0, 1.08, -0.18);
const HOME_TARGET = new THREE.Vector3(0.08, 1.1, -0.15);
const HOME_DIR = new THREE.Vector3(0.3, 0.2, 0.93).normalize();
const THEME_KEY = "desk-rgb-theme";
const ROOM_KEY = "desk-room-lights";
const ASMR_KEY = "desk-asmr";

function savedAsmr(): AsmrState & { clacks: number } {
  const base = { profile: "blue" as SwitchId, volume: 0.7, everywhere: false, auto: false, clacks: 0 };
  try {
    const v = JSON.parse(localStorage.getItem(ASMR_KEY) || "null");
    if (v && typeof v === "object") {
      return {
        ...base,
        profile: SWITCHES.some((s) => s.id === v.profile) ? v.profile : base.profile,
        volume: typeof v.volume === "number" ? v.volume : base.volume,
        everywhere: !!v.everywhere,
        clacks: Number(v.clacks) || 0,
      };
    }
  } catch {
    /* ignore */
  }
  return base;
}

const GHOST_TEXTS = [
  "The quick brown fox jumps over the lazy dog.",
  "const ship = (idea) => design(idea).then(build);",
  "Hello from Mark's desk. Thanks for stopping by!",
  "git commit -m \"polish the little details\"",
  "Lo-fi, rain, and a really good keyboard.",
  "function thock() { return 'creamy'; }",
  "Shipped it. Coffee level: critical.",
];

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const approach = (cur: number, target: number, dt: number, speed = 4) => cur + (target - cur) * Math.min(1, dt * speed);

function openUrl(url: string) {
  if (url.startsWith("mailto:")) window.location.href = url;
  else window.open(url, "_blank", "noopener,noreferrer");
}

function savedRoom() {
  try {
    return localStorage.getItem(ROOM_KEY) === "on";
  } catch {
    return false;
  }
}

function savedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

/** Invisible box used as a generous click target for small/complex models. */
function hitProxy(kind: HintKind, w: number, h: number, d: number, y: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.position.y = y;
  m.userData.noShadow = true;
  m.userData.kind = kind;
  return m;
}

export function createDeskScene(
  container: HTMLElement,
  initial: DeskContent,
  cb: DeskCallbacks,
  reducedMotion: boolean,
): DeskController {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  let pixelRatio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-label", "Interactive 3D gaming desk. The main monitor shows the portfolio.");
  renderer.domElement.setAttribute("role", "img");
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070f);
  scene.fog = new THREE.Fog(0x05070f, 4.5, 10);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 40);

  // ───────── content surfaces ─────────
  const screen = new PortfolioScreen(initial, openUrl);
  screen.texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const code = new CodeScreen(initial);
  code.texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const radio = new LofiRadio();

  // ───────── models ─────────
  const kit = createKit();
  const startTheme = THEMES.find((t) => t.id === savedTheme()) ?? THEMES[0];
  applyTheme(kit, startTheme);
  scene.add(buildDesk(kit));

  const keyboard = buildKeyboard(kit);
  keyboard.group.position.set(-0.04, DESK_Y + 0.004, 0.17);
  keyboard.group.rotation.set(0.05, 0.04, 0);
  scene.add(keyboard.group);
  const kbProxy = hitProxy("keyboard", 0.48, 0.03, 0.155, 0.014);
  keyboard.group.add(kbProxy);
  // the side monitor's typing animation nudges random keys (not while you're at the keyboard)
  code.onKeystroke = () => mode !== "keyboard" && keyboard.ghostPress();

  const mouse = buildMouse(kit);
  mouse.position.set(0.34, DESK_Y + 0.004, 0.17);
  mouse.rotation.y = -0.12;
  scene.add(mouse);

  const main = buildUltrawide(kit, screen.texture);
  main.group.position.copy(SCREEN_CENTER);
  main.screen.userData.kind = "screen";
  scene.add(main.group);

  const lightBar = buildLightBar(kit);
  lightBar.group.position.set(0, SCREEN_CENTER.y + 0.232, SCREEN_CENTER.z + 0.005);
  lightBar.proxy.userData.kind = "lights";
  lightBar.light.target.position.set(0, DESK_Y, 0.22);
  scene.add(lightBar.group, lightBar.light.target);

  const sideY = 1.13;
  const side = buildVerticalMonitor(kit, code.texture, sideY);
  side.group.position.set(0.8, sideY, -0.14);
  side.group.rotation.y = -0.55;
  side.screen.userData.kind = "side";
  scene.add(side.group);

  const pc = buildTower(kit);
  pc.position.set(-0.76, DESK_Y, -0.06);
  pc.rotation.y = -1.0;
  const pcProxy = hitProxy("pc", 0.24, 0.49, 0.44, 0.25);
  pc.add(pcProxy);
  scene.add(pc);

  const hp = buildHeadphoneStand(kit);
  hp.group.position.set(0.86, DESK_Y, 0.2);
  hp.group.rotation.y = -0.6;
  const hpProxy = hitProxy("headphones", 0.14, 0.32, 0.27, 0.16);
  hp.group.add(hpProxy);
  const notes = buildMusicNotes(kit);
  hp.group.add(notes.group);
  scene.add(hp.group);

  const laptopScreen = new LaptopScreen(openUrl);
  const laptop = buildLaptop(laptopScreen.texture);
  laptop.screen.userData.kind = "laptop";
  const laptopProxy = hitProxy("laptop", 0.33, 0.24, 0.32, 0.12);
  laptopProxy.position.z = -0.04;
  laptop.group.add(laptopProxy);
  // far enough left that it stays out of frame when seated at the monitor
  laptop.group.position.set(-0.6, DESK_Y, 0.235);
  laptop.group.rotation.y = 0.55;
  scene.add(laptop.group);

  // GIGABYTE AI TOP ATOM between the ultrawide and the side monitor
  const atom = buildAiTopAtom();
  atom.position.set(0.53, DESK_Y + 0.002, -0.02);
  atom.rotation.y = -0.38;
  scene.add(atom);

  // iPhone 15 Pro Max, face-down above the keyboard
  const phone = buildIPhone();
  phone.position.set(0.3, DESK_Y + 0.0045, 0.035);
  phone.rotation.y = 1.42;
  scene.add(phone);

  const mug = buildMug(kit);
  mug.position.set(0.58, DESK_Y, 0.31);
  mug.rotation.y = 2.4;
  scene.add(mug);

  const chair = buildChair(kit);
  chair.position.set(1.32, 0, 0.42);
  chair.rotation.y = -1.25;
  scene.add(chair);

  const plant = buildSnakePlant();
  plant.position.set(1.5, 0, -0.3);
  scene.add(plant);

  // room
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x0b0d17, roughness: 0.75, metalness: 0.1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.25, 64), new THREE.MeshStandardMaterial({ color: 0x151830, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.3, 0.003, 0.45);
  scene.add(rug);
  const rugMat = rug.material as THREE.MeshStandardMaterial;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x10132a, roughness: 0.92 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), wallMat);
  wall.position.set(0, 2.5, -0.56);
  scene.add(wall);

  const neon = buildNeonSign(kit, "Mark");
  neon.mesh.position.set(0, 1.68, -0.545);
  scene.add(neon.mesh);

  const shelf = buildShelf(kit);
  shelf.position.set(-1.05, 1.42, -0.47);
  scene.add(shelf);

  const hex = buildHexLights(kit);
  hex.position.set(-1.12, 1.86, -0.56);
  scene.add(hex);

  // hackathon award on the display shelf
  const hackathon = buildHackathonAward();
  hackathon.position.set(0.11, 0.0125, 0.005);
  shelf.add(hackathon);
  shelf.add(buildBookRow());
  const cactus = buildCactus();
  cactus.position.set(0.27, 0.0125, 0);
  shelf.add(cactus);

  const dust = buildDust(kit);
  scene.add(dust.points);

  // ───────── lighting ─────────
  RectAreaLightUniformsLib.init();
  const hemi = new THREE.HemisphereLight(0x8a8fff, 0x0a0a14, 0.45);
  scene.add(hemi);
  const key = new THREE.SpotLight(0xdfe4ff, 24, 8, 0.55, 0.65, 1.4);
  key.position.set(1.0, 3.2, 2.2);
  key.target.position.set(0, DESK_Y, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  const screenLight = new THREE.RectAreaLight(0x9aa2ff, 5, 1.0, 0.42);
  screenLight.position.copy(SCREEN_CENTER).add(new THREE.Vector3(0, 0, 0.02));
  screenLight.lookAt(0, 0.9, 1.5);
  scene.add(screenLight);
  const sideLight = new THREE.RectAreaLight(0x57ecdd, 2.5, 0.31, 0.545);
  sideLight.position.copy(side.group.position);
  sideLight.rotation.y = side.group.rotation.y;
  sideLight.translateZ(0.01);
  sideLight.rotateY(Math.PI); // RectAreaLight emits along its -z
  scene.add(sideLight);

  const washA = new THREE.PointLight(0x6f6cf7, 2.2, 2.4, 1.6);
  washA.position.set(-0.55, 0.9, -0.42);
  const washB = new THREE.PointLight(0xc47bff, 2.2, 2.4, 1.6);
  washB.position.set(0.6, 0.9, -0.42);
  const neonLight = new THREE.PointLight(0x57ecdd, 0.9, 2.2, 1.6);
  neonLight.position.set(0, 1.68, -0.35);
  const hexLight = new THREE.PointLight(0x7d7bff, 1.2, 1.8, 1.6);
  hexLight.position.set(-1.1, 1.9, -0.3);
  scene.add(washA, washB, neonLight, hexLight);

  // daylight for the clean, lights-on look (fades in with roomK)
  const sun = new THREE.DirectionalLight(0xfff3e4, 0);
  sun.position.set(-2.2, 4.2, 3.2);
  sun.target.position.set(0, DESK_Y, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -2.2;
  sun.shadow.camera.right = 2.2;
  sun.shadow.camera.top = 2.4;
  sun.shadow.camera.bottom = -1.2;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 10;
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  /** Night (neon) ↔ day (clean) palette for the room surfaces. */
  const darkWood = kit.mats.wood.map;
  const lightWood = woodTexture(true);
  const ROOM = {
    bg: [new THREE.Color(0x05070f), new THREE.Color(0xd6d8de)],
    wall: [new THREE.Color(0x10132a), new THREE.Color(0xd9d5ce)],
    floor: [new THREE.Color(0x0b0d17), new THREE.Color(0xa8947a)],
    rug: [new THREE.Color(0x151830), new THREE.Color(0xc9c4ba)],
    metal: [new THREE.Color(0x2a2e3a), new THREE.Color(0xc8cacf)],
    soft: [new THREE.Color(0x0d0f16), new THREE.Color(0xb9bbc2)],
    fabric: [new THREE.Color(0x171a2b), new THREE.Color(0xa9adb8)],
    hemiSky: [new THREE.Color(0x8a8fff), new THREE.Color(0xffffff)],
    hemiGround: [new THREE.Color(0x0a0a14), new THREE.Color(0x9c9284)],
  };
  let roomK = savedRoom() ? 1 : 0;
  const applyRoom = (k: number) => {
    const mix = (key: keyof typeof ROOM, target: THREE.Color) => target.lerpColors(ROOM[key][0], ROOM[key][1], k);
    mix("bg", scene.background as THREE.Color);
    mix("bg", (scene.fog as THREE.Fog).color);
    (scene.fog as THREE.Fog).near = 4.5 + k * 3;
    (scene.fog as THREE.Fog).far = 10 + k * 8;
    mix("wall", wallMat.color);
    mix("floor", floorMat.color);
    mix("rug", rugMat.color);
    mix("metal", kit.mats.metal.color);
    mix("soft", kit.mats.soft.color);
    mix("fabric", kit.mats.fabric.color);
    mix("hemiSky", hemi.color);
    mix("hemiGround", hemi.groundColor);
    floorMat.roughness = 0.75 - k * 0.2;
    neon.setDay(k > 0.5);
    const wood = k > 0.5 ? lightWood : darkWood;
    if (kit.mats.wood.map !== wood) {
      kit.mats.wood.map = wood;
      kit.mats.wood.needsUpdate = true;
    }
    sun.intensity = k * 1.5;
    renderer.toneMappingExposure = 1.05 - k * 0.27;
  };
  applyRoom(roomK);

  const hue = new THREE.Color();
  kit.animated.push((t, dt) => {
    const th = kit.theme;
    washA.color.copy(hue.setHSL((th.hueA + Math.sin(t * 0.3) * 0.06 + 1) % 1, 0.85, 0.6));
    washB.color.copy(hue.setHSL((th.hueB + Math.sin(t * 0.3 + 1.5) * 0.06 + 1) % 1, 0.85, 0.6));
    hexLight.color.copy(hue.setHSL(th.hex, 0.8, 0.6));
    const k = dt > 0 ? dt : 1;
    const dim = 1 - roomK * 0.7; // daylight washes out the RGB
    washA.intensity = approach(washA.intensity, (th.on ? 2.2 : 0.15) * dim, k);
    washB.intensity = approach(washB.intensity, (th.on ? 2.2 : 0.15) * dim, k);
    hexLight.intensity = approach(hexLight.intensity, (th.on ? 1.2 : 0.05) * dim, k);
  });

  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.noShadow) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  wall.castShadow = false;
  floor.castShadow = false;
  rug.castShadow = false;

  // ───────── state: theme / lights / music ─────────
  const state: DeskState = { theme: startTheme.id, lights: false, room: roomK > 0.5, music: false, track: TRACKS[0].title, rain: false, asmr: { profile: "blue", volume: 0.7, everywhere: false, auto: false } };
  const rain = new Rain();
  const asmrSaved = savedAsmr();
  let clacks = asmrSaved.clacks;
  state.asmr = { profile: asmrSaved.profile, volume: asmrSaved.volume, everywhere: asmrSaved.everywhere, auto: false };
  const synth = new KeySynth();
  synth.profile = state.asmr.profile;
  synth.volume = state.asmr.volume;
  keyboard.setSwitchColor(SWITCHES.find((s) => s.id === state.asmr.profile)?.color ?? "#4aa8ff");
  const saveAsmr = () => {
    try {
      localStorage.setItem(ASMR_KEY, JSON.stringify({ ...state.asmr, auto: undefined, clacks }));
    } catch {
      /* storage unavailable */
    }
  };
  const toggleRain = () => {
    state.rain = rain.toggle();
    if (state.rain) award("rain");
    emit();
  };
  const emit = () => cb.onStateChange({ ...state });
  radio.onTrackChange = () => {
    state.track = radio.track.title;
    state.music = radio.playing;
    if (radio.playing) collect("tracks", radio.track.title, 3, "dj");
    notes.playing = radio.playing;
    emit();
  };
  const setTheme = (id: string) => {
    const th = THEMES.find((t) => t.id === id);
    if (!th) return;
    applyTheme(kit, th);
    state.theme = th.id;
    collect("themes", th.id, THEMES.length, "rgb");
    try {
      localStorage.setItem(THEME_KEY, th.id);
    } catch {
      /* storage unavailable — theme just won't persist */
    }
    emit();
  };
  const cycleTheme = () => {
    const i = THEMES.findIndex((t) => t.id === state.theme);
    setTheme(THEMES[(i + 1) % THEMES.length].id);
  };
  const toggleLights = () => {
    state.lights = !state.lights;
    emit();
  };
  const toggleRoom = () => {
    state.room = !state.room;
    if (state.room) award("daylight");
    try {
      localStorage.setItem(ROOM_KEY, state.room ? "on" : "off");
    } catch {
      /* storage unavailable — preference just won't persist */
    }
    emit();
  };
  const toggleMusic = () => {
    state.music = radio.toggle();
    if (state.music) collect("tracks", radio.track.title, 3, "dj");
    notes.playing = state.music;
    emit();
  };

  let fps = 60;
  screen.hooks = {
    themeIds: () => THEMES.map((t) => t.id),
    setTheme: (id) => {
      if (!THEMES.some((t) => t.id === id)) return false;
      setTheme(id);
      return true;
    },
    cycleTheme: () => cycleTheme(),
    getState: () => ({ ...state }),
    toggleLights: () => toggleLights(),
    toggleRoom: () => toggleRoom(),
    toggleMusic: () => toggleMusic(),
    getFps: () => fps,
    getBeat: () => radio.beat,
    exit: () => exitFocus(),
    tracks: () => TRACKS.map((t) => t.title),
    getTrack: () => ({ index: radio.trackIndex, title: radio.track.title }),
    setTrack: (i) => radio.setTrack(i),
    nextTrack: () => radio.next(),
    prevTrack: () => radio.prev(),
    getRain: () => state.rain,
    toggleRain: () => toggleRain(),
    chime: () => chime(),
  };

  // ───────── post-processing ─────────
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.55, 0.84);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ───────── camera / controls ─────────
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.52;
  controls.minAzimuthAngle = -1.05;
  controls.maxAzimuthAngle = 1.05;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.autoRotateSpeed = 0.35;

  let homeDist = 2.2;
  const homePos = () => HOME_TARGET.clone().addScaledVector(HOME_DIR, homeDist);
  const viewH = () => 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const mainFocusPos = () => {
    const vh = viewH();
    const d = Math.max(0.5 / vh, 1.2 / (vh * camera.aspect));
    return SCREEN_CENTER.clone().add(new THREE.Vector3(0, 0, d));
  };
  const sideCenter = side.group.position.clone();
  const sideNormal = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), side.group.rotation.y);
  const sideFocusPos = () => {
    const vh = viewH();
    const d = Math.max(0.64 / vh, 0.4 / (vh * camera.aspect));
    return sideCenter.clone().addScaledVector(sideNormal, d);
  };

  let mode: FocusMode = "none";
  let tween: { from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; start: number; dur: number; done?: () => void } | null = null;
  const flyTo = (to: THREE.Vector3, target: THREE.Vector3, dur: number, done?: () => void) => {
    if (reducedMotion) dur = 1;
    tween = { from: camera.position.clone(), to, tFrom: controls.target.clone(), tTo: target.clone(), start: performance.now(), dur, done };
    controls.enabled = false;
  };

  const resize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    homeDist = camera.aspect >= 1.3 ? 2.75 : 2.75 * Math.pow(1.3 / camera.aspect, 0.9);
    controls.minDistance = 0.55;
    controls.maxDistance = homeDist * 1.45;
    if (!tween && mode === "main") camera.position.copy(mainFocusPos());
    if (!tween && mode === "side") camera.position.copy(sideFocusPos());
    if (!tween && mode === "laptop") camera.position.copy(laptopFocus().pos);
    if (!tween && mode === "keyboard") camera.position.copy(kbFocus().pos);
  };
  resize();

  // intro: swoop in from wide
  controls.target.copy(HOME_TARGET);
  if (reducedMotion) {
    camera.position.copy(homePos());
  } else {
    camera.position.copy(HOME_TARGET.clone().add(new THREE.Vector3(2.4, 1.4, 3.6)));
    flyTo(homePos(), HOME_TARGET, 2600);
  }
  camera.lookAt(controls.target);

  const setMode = (m: FocusMode) => {
    if (mode === "side" && m !== "side") {
      code.pointer(null, null);
      code.setView("code");
    }
    if (mode === "keyboard" && m !== "keyboard") {
      stopGhost();
      saveAsmr();
    }
    mode = m;
    cb.onFocusChange(m);
    cb.onHint(null);
    controls.autoRotate = false;
  };
  const focusScreen = (tab?: Tab) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (tab) screen.setTab(tab);
    if (mode === "main") return;
    laptopScreen.pointer(null, null);
    award("sit");
    setMode("main");
    flyTo(mainFocusPos(), SCREEN_CENTER, 1200);
  };
  const laptopFocus = () => {
    // frame the screen as it will be once the lid is open
    const rest = laptop.lid.rotation.x;
    laptop.lid.rotation.x = laptop.OPEN;
    laptop.group.updateMatrixWorld(true);
    const c = laptop.screen.getWorldPosition(new THREE.Vector3());
    const n = laptop.screen.getWorldDirection(new THREE.Vector3());
    laptop.lid.rotation.x = rest;
    laptop.group.updateMatrixWorld(true);
    const vh = viewH();
    const d = Math.max(0.215 / vh, 0.33 / (vh * camera.aspect));
    return { pos: c.clone().addScaledVector(n, d), target: c };
  };
  const focusLaptop = (page?: LaptopPage) => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (page) laptopScreen.setPage(page);
    if (mode === "laptop") return;
    screen.pointer(null, null);
    award("laptop");
    setMode("laptop");
    const f = laptopFocus();
    flyTo(f.pos, f.target, 1200);
  };
  // ───────── keyboard ASMR ─────────
  const kbFocus = () => {
    keyboard.group.updateMatrixWorld(true);
    const c = keyboard.group.localToWorld(new THREE.Vector3(0, 0.025, 0.05));
    const dir = new THREE.Vector3(0, 1.3, 0.95).normalize();
    const vh = viewH();
    const d = Math.max(0.56 / (vh * camera.aspect), 0.3 / vh);
    return { pos: c.clone().addScaledVector(dir, d), target: c };
  };
  const focusKeyboard = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (mode === "keyboard") return;
    screen.pointer(null, null);
    laptopScreen.pointer(null, null);
    setMode("keyboard");
    const f = kbFocus();
    flyTo(f.pos, f.target, 1200);
  };
  const sounding = () => mode === "keyboard" || state.asmr.everywhere;
  const keyDown = (code: string, key: string) => {
    keyboard.hold(code);
    if (sounding()) synth.down(code);
    else radio.click();
    clacks++;
    if (clacks % 25 === 0) saveAsmr();
    if (mode === "keyboard") {
      cb.onKeystroke?.({ key, clacks });
      count("asmr-keys", 500, "asmr");
    }
  };
  const keyUp = (code: string) => {
    keyboard.release(code);
    if (sounding()) synth.up(code);
  };

  let ghost: { timer: number; text: string; i: number } | null = null;
  const stopGhost = () => {
    if (!ghost) return;
    window.clearTimeout(ghost.timer);
    ghost = null;
    state.asmr.auto = false;
    emit();
  };
  const nextGhostText = (prev?: string) => {
    const pool = GHOST_TEXTS.filter((t) => t !== prev);
    return pool[(Math.random() * pool.length) | 0];
  };
  const ghostStep = () => {
    const gh = ghost;
    if (!gh) return;
    const later = (ms: number) => (gh.timer = window.setTimeout(ghostStep, ms));
    if (gh.i >= gh.text.length) {
      keyDown("Enter", "Enter");
      window.setTimeout(() => keyUp("Enter"), 95);
      gh.text = nextGhostText(gh.text);
      gh.i = 0;
      later(1100);
      return;
    }
    const ch = gh.text[gh.i++];
    const k = charToKey(ch);
    if (k) {
      if (k.shift) keyDown("ShiftLeft", "Shift");
      keyDown(k.code, ch);
      window.setTimeout(() => {
        keyUp(k.code);
        if (k.shift) keyUp("ShiftLeft");
      }, 45 + Math.random() * 60);
    }
    let wait = 65 + Math.random() * 140;
    if (ch === " ") wait += 35;
    if (/[.,!?;:]/.test(ch)) wait += 230;
    later(wait);
  };
  const startGhost = () => {
    if (ghost) return;
    ghost = { timer: 0, text: nextGhostText(), i: 0 };
    state.asmr.auto = true;
    emit();
    ghost.timer = window.setTimeout(ghostStep, 250);
  };

  // named camera spots for the guided tour
  const SPOTS: Record<Exclude<Spot, "home">, { target: THREE.Vector3; dir: THREE.Vector3; dist: number }> = {
    // targets sit a little below each object so it frames above the tour card
    pc: { target: new THREE.Vector3(-0.7, DESK_Y + 0.1, 0.0), dir: new THREE.Vector3(0.55, 0.3, 1).normalize(), dist: 1.55 },
    headphones: { target: new THREE.Vector3(0.8, DESK_Y + 0.03, 0.2), dir: new THREE.Vector3(-0.3, 0.35, 1).normalize(), dist: 1.05 },
    wall: { target: new THREE.Vector3(0.1, 1.62, -0.5), dir: new THREE.Vector3(0, 0.06, 1).normalize(), dist: 2.1 },
  };
  const showcase = (spot: Spot) => {
    screen.pointer(null, null);
    laptopScreen.pointer(null, null);
    renderer.domElement.style.cursor = "";
    if (mode !== "none") setMode("none");
    controls.autoRotate = false;
    if (spot === "home") {
      flyTo(homePos(), HOME_TARGET, 1300);
      return;
    }
    const s = SPOTS[spot];
    const d = s.dist * Math.max(1, Math.pow(1.4 / camera.aspect, 0.85));
    flyTo(s.target.clone().addScaledVector(s.dir, d), s.target, 1300);
  };
  const focusSide = () => {
    if (mode === "side") return;
    screen.pointer(null, null);
    laptopScreen.pointer(null, null);
    code.setView("quiz");
    setMode("side");
    flyTo(sideFocusPos(), sideCenter, 1200);
  };
  const exitFocus = () => {
    if (mode === "none") return;
    setMode("none");
    screen.pointer(null, null);
    laptopScreen.pointer(null, null);
    renderer.domElement.style.cursor = "";
    flyTo(homePos(), HOME_TARGET, 1200);
  };

  // ───────── pointer interaction ─────────
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickables: THREE.Object3D[] = [main.screen, side.screen, lightBar.proxy, pcProxy, hpProxy, laptop.screen, laptopProxy, kbProxy];
  const pick = (
    e: PointerEvent,
    targets: THREE.Object3D[] = mode === "main"
      ? [main.screen]
      : mode === "laptop"
        ? [laptop.screen]
        : mode === "keyboard"
          ? keyboard.pickTargets
          : mode === "side"
            ? [side.screen]
            : pickables,
  ) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(targets, false)[0];
  };
  const screenCoords = (hit: THREE.Intersection) => (hit.uv ? { x: 1 - hit.uv.x, y: 1 - hit.uv.y } : null);

  let down: { x: number; y: number } | null = null;
  let idleTimer = 0;
  const onMove = (e: PointerEvent) => {
    if (tween) return;
    const hit = pick(e);
    if (mode === "main") {
      const sc = hit && hit.object === main.screen ? screenCoords(hit) : null;
      const over = screen.pointer(sc?.x ?? null, sc?.y ?? null);
      renderer.domElement.style.cursor = over ? "pointer" : "";
      return;
    }
    if (mode === "laptop") {
      const over = laptopScreen.pointer(hit?.uv ? hit.uv.x : null, hit?.uv ? 1 - hit.uv.y : null);
      renderer.domElement.style.cursor = over ? "pointer" : "";
      return;
    }
    if (mode === "keyboard") {
      renderer.domElement.style.cursor = hit ? "pointer" : "";
      return;
    }
    if (mode === "side") {
      const over = hit && hit.object === side.screen && hit.uv ? code.pointer(hit.uv.x, 1 - hit.uv.y) : code.pointer(null, null);
      renderer.domElement.style.cursor = over ? "pointer" : "";
      return;
    }
    const kind: HintKind = (hit?.object.userData.kind as HintKind) ?? null;
    renderer.domElement.style.cursor = kind ? "pointer" : "";
    cb.onHint(kind);
  };
  let mouseKey: string | null = null;
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY };
    if (mode === "keyboard" && !tween) {
      const kh = pick(e);
      const code = keyboard.codeAt(kh?.object, kh?.instanceId);
      if (code) {
        stopGhost();
        mouseKey = code;
        keyDown(code, code === "Enter" ? "Enter" : code === "Backspace" ? "Backspace" : keyToChar(code) ?? code);
      }
    }
    if (mode === "main" && !tween) {
      const hit = pick(e);
      const sc = hit && hit.object === main.screen ? screenCoords(hit) : null;
      if (sc) screen.down(sc.x, sc.y);
    }
  };
  const onDbl = (e: MouseEvent) => {
    if (mode !== "main" || tween) return;
    const hit = pick(e as PointerEvent);
    const sc = hit && hit.object === main.screen ? screenCoords(hit) : null;
    if (sc) screen.dblclick(sc.x, sc.y);
  };
  const onUp = (e: PointerEvent) => {
    screen.up();
    if (mouseKey) {
      keyUp(mouseKey);
      mouseKey = null;
      down = null;
      return;
    }
    if (!down || tween) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 6) return;
    const hit = pick(e);
    if (mode === "main") {
      if (hit && hit.object === main.screen) {
        const sc = screenCoords(hit);
        if (sc) screen.click(sc.x, sc.y);
      } else exitFocus();
      return;
    }
    if (mode === "side") {
      if (hit && hit.object === side.screen && hit.uv) code.click(hit.uv.x, 1 - hit.uv.y);
      else exitFocus();
      return;
    }
    if (mode === "laptop") {
      if (hit?.uv) laptopScreen.click(hit.uv.x, 1 - hit.uv.y);
      else exitFocus();
      return;
    }
    if (mode === "keyboard") {
      if (!hit) exitFocus();
      return;
    }
    switch (hit?.object.userData.kind as HintKind) {
      case "screen":
        focusScreen();
        break;
      case "side":
        focusSide();
        break;
      case "laptop":
        focusLaptop();
        break;
      case "keyboard":
        focusKeyboard();
        break;
      case "pc":
        cycleTheme();
        break;
      case "lights":
        toggleLights();
        break;
      case "headphones":
        toggleMusic();
        break;
    }
  };
  const onWheel = (e: WheelEvent) => {
    if (mode === "main") screen.wheel(e.deltaY);
    else if (mode === "side") code.wheel(e.deltaY);
  };
  const onLeave = () => {
    if (mode === "none") cb.onHint(null);
  };
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (mode === "main" && !tween && screen.key(e)) e.preventDefault();
    else if (mode === "laptop" && !tween && laptopScreen.key(e)) e.preventDefault();
    else if (mode === "side" && !tween && code.key(e)) e.preventDefault();
    else if (e.key === "Escape") {
      exitFocus();
      return;
    }
    if (e.repeat || e.metaKey || e.ctrlKey) return;
    if (mode === "keyboard") {
      e.preventDefault();
      stopGhost();
    }
    keyDown(e.code, e.key);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (mode === "main") screen.keyUp(e);
    keyUp(e.code);
  };
  const onBlur = () => keyboard.releaseAll();
  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData?.getData("text") ?? "";
    if (mode === "side" && text && code.paste(text)) e.preventDefault();
  };
  const onControlStart = () => {
    controls.autoRotate = false;
    window.clearTimeout(idleTimer);
  };
  const onControlEnd = () => {
    window.clearTimeout(idleTimer);
    if (!reducedMotion) idleTimer = window.setTimeout(() => mode === "none" && (controls.autoRotate = true), 7000);
  };

  const el = renderer.domElement;
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("dblclick", onDbl);
  el.addEventListener("pointerleave", onLeave);
  el.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("paste", onPaste);
  controls.addEventListener("start", onControlStart);
  controls.addEventListener("end", onControlEnd);
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  let latest = initial;
  // fonts load async — repaint canvases once they're in
  let disposed = false;
  document.fonts?.ready.then(() => {
    if (disposed) return;
    screen.draw();
    code.setContent(latest);
    neon.repaint();
  });

  // ───────── adaptive quality ─────────
  // Sample frame times shortly after the intro; drop pixel ratio + shadows on slow GPUs.
  let perfSum = 0;
  let perfFrames = 0;
  let perfChecked = false;
  const checkPerf = (t: number, dt: number) => {
    if (perfChecked || document.hidden) return;
    if (t < 3) return;
    perfSum += dt;
    perfFrames++;
    if (t < 6) return;
    perfChecked = true;
    const fps = perfFrames / perfSum;
    if (fps < 40) {
      pixelRatio = Math.min(pixelRatio, 1);
      renderer.setPixelRatio(pixelRatio);
      composer.setPixelRatio(pixelRatio);
      key.castShadow = false;
      dust.points.visible = false;
    }
  };

  // ───────── snapshot ─────────
  // Captured right after a render (same task), so no preserveDrawingBuffer needed.
  let snapPending = false;
  const saveSnapshot = () => {
    const src = renderer.domElement;
    const out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height;
    const c = out.getContext("2d");
    if (!c) return;
    c.drawImage(src, 0, 0);
    const s = out.height / 900;
    const label = `${latest.hero.name.split(" ")[0] || "Mark"}'s desk`;
    const sub = `${window.location.host}/desk · ${new Date().toLocaleDateString()}`;
    c.font = `700 ${Math.round(30 * s)}px 'Space Grotesk', Inter, sans-serif`;
    const w = Math.max(c.measureText(label).width, (c.font = `500 ${Math.round(18 * s)}px Inter, sans-serif`, c.measureText(sub).width)) + 48 * s;
    const x = out.width - w - 28 * s;
    const y = out.height - 108 * s;
    c.fillStyle = state.room ? "rgba(255,255,255,0.78)" : "rgba(8,10,22,0.62)";
    c.beginPath();
    c.roundRect(x, y, w, 80 * s, 18 * s);
    c.fill();
    c.fillStyle = state.room ? "#1c1f2b" : "#f2f4ff";
    c.font = `700 ${Math.round(30 * s)}px 'Space Grotesk', Inter, sans-serif`;
    c.fillText(label, x + 24 * s, y + 38 * s);
    c.fillStyle = state.room ? "#5b6075" : "#a9b2da";
    c.font = `500 ${Math.round(18 * s)}px Inter, sans-serif`;
    c.fillText(sub, x + 24 * s, y + 64 * s);
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    const a = document.createElement("a");
    a.download = `desk-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`;
    a.href = out.toDataURL("image/png");
    a.click();
    award("photo");
  };
  if (new Date().getHours() < 5) award("owl");

  // ───────── loop ─────────
  const clock = new THREE.Clock();
  let raf = 0;
  let readySent = false;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const now = performance.now();

    kit.rainbow.offset.x = (t * (reducedMotion ? 0.02 : 0.09)) % 1;
    // reduced motion: animators still run (so theme colors apply) but time is frozen
    kit.animated.forEach((fn) => fn(reducedMotion ? 0 : t, reducedMotion ? 0 : dt));
    screen.tick(now);
    code.tick(now, reducedMotion);
    keyboard.update(now);
    radio.update();
    checkPerf(t, dt);
    if (dt > 0) fps += (1 / dt - fps) * 0.05;

    // MacBook lid: closed at rest, opens while you're using it
    const lidTarget = mode === "laptop" ? 1 : 0;
    if (laptop.openness !== lidTarget) laptop.setOpenness(laptop.openness + Math.sign(lidTarget - laptop.openness) * Math.min(Math.abs(lidTarget - laptop.openness), dt * 1.5));

    // room lights: ease between the neon night look and the clean day look
    const roomTarget = state.room ? 1 : 0;
    if (roomK !== roomTarget) {
      roomK = Math.abs(roomTarget - roomK) < 0.002 ? roomTarget : approach(roomK, roomTarget, dt, 3);
      applyRoom(roomK);
    }
    kit.rgbMat.emissiveIntensity = (kit.theme.on ? 2.6 : 0) * (1 - roomK * 0.45);
    neonLight.intensity = 0.9 * (1 - roomK * 0.6);
    laptopScreen.tick(now, {
      stops: kit.theme.stops,
      themeLabel: kit.theme.label,
      track: radio.track.title,
      playing: radio.playing,
      name: latest.hero.name,
      title: latest.hero.title,
      projects: latest.projects.projects ?? [],
    });

    // lights + music driven visuals
    const on = state.lights;
    lightBar.light.intensity = approach(lightBar.light.intensity, (on ? 5 : 0) * (1 - roomK * 0.5), dt);
    lightBar.lens.emissiveIntensity = approach(lightBar.lens.emissiveIntensity, on ? 2.4 : 0.05, dt);
    hemi.intensity = approach(hemi.intensity, (on ? 0.9 : 0.45) * (1 - roomK * 0.4) + roomK * 0.55, dt);
    key.intensity = approach(key.intensity, (on ? 34 : 24) * (1 - roomK * 0.45), dt);
    // hide dust while seated so it doesn't float over the screen
    dust.material.opacity = approach(dust.material.opacity, mode !== "none" || state.room ? 0 : on ? 0.6 : 0.32, dt);
    hp.cupGlow.emissiveIntensity = (kit.theme.on ? 2.6 : 0) + radio.beat * 4;

    if (tween) {
      const p = Math.min(1, (now - tween.start) / tween.dur);
      const k = ease(p);
      camera.position.lerpVectors(tween.from, tween.to, k);
      controls.target.lerpVectors(tween.tFrom, tween.tTo, k);
      camera.lookAt(controls.target);
      if (p >= 1) {
        const done = tween.done;
        tween = null;
        if (mode === "none") {
          controls.enabled = true;
          onControlEnd();
        }
        done?.();
      }
    } else if (mode === "none") {
      // bounce auto-rotate between the azimuth limits
      const az = controls.getAzimuthalAngle();
      if (controls.autoRotate && Math.abs(az) > 0.6) controls.autoRotateSpeed = Math.sign(az) * 0.35;
      controls.update();
    }

    bloom.strength = approach(bloom.strength, (mode === "none" ? 0.6 : 0.15) * (1 - roomK * 0.7), dt);

    composer.render(dt);
    if (snapPending) {
      snapPending = false;
      saveSnapshot();
    }
    if (!readySent) {
      readySent = true;
      cb.onReady();
      emit();
    }
  };
  frame();

  return {
    focusScreen,
    focusSide,
    focusLaptop,
    focusKeyboard,
    asmr: {
      setProfile(id) {
        synth.profile = id;
        keyboard.setSwitchColor(SWITCHES.find((s) => s.id === id)?.color ?? "#4aa8ff");
        state.asmr.profile = id;
        saveAsmr();
        emit();
      },
      setVolume(v) {
        keyboard.turnKnob((v - synth.volume) * 5);
        synth.volume = v;
        state.asmr.volume = synth.volume;
        saveAsmr();
        emit();
      },
      setEverywhere(on) {
        state.asmr.everywhere = on;
        saveAsmr();
        emit();
      },
      autoType(on) {
        if (on) startGhost();
        else stopGhost();
      },
      clacks: () => clacks,
    },
    snapshot: () => {
      snapPending = true;
    },
    exitFocus,
    setTheme,
    cycleTheme,
    toggleLights,
    toggleRoom,
    toggleMusic,
    nextTrack: () => radio.next(),
    toggleRain,
    showcase,
    setContent(c) {
      latest = c;
      screen.setContent(c);
      code.setContent(c);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(idleTimer);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("dblclick", onDbl);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("paste", onPaste);
      if (ghost) window.clearTimeout(ghost.timer);
      saveAsmr();
      synth.dispose();
      controls.removeEventListener("start", onControlStart);
      controls.removeEventListener("end", onControlEnd);
      controls.dispose();
      radio.dispose();
      rain.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => {
          Object.values(mat).forEach((v) => v instanceof THREE.Texture && v.dispose());
          mat.dispose();
        });
      });
      screen.dispose();
      code.dispose();
      laptopScreen.dispose();
      (roomK > 0.5 ? darkWood : lightWood)?.dispose();
      kit.rainbow.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
