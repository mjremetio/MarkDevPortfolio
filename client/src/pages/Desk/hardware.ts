import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildFan, glowMat, mesh, noShadow, type Kit } from "./models";

/**
 * Detailed desk hardware: a realistic glass-panel PC tower and a compact
 * GIGABYTE AI TOP ATOM (150 × 150 × 50.5 mm desktop AI supercomputer).
 */

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Brushed-metal streaks (used as a roughness-ish albedo variation). */
function brushed(base: string, w = 256, h = 256) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 600; i++) {
      c.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
      c.fillRect(0, Math.random() * h, w, Math.random() * 1.2);
    }
  });
}

// ───────────────────────────── PC tower ─────────────────────────────

/** ATX motherboard art: 488 × 610 px (2 px per mm). Canvas left = case front. */
function motherboardTexture() {
  return canvasTex(488, 610, (c) => {
    c.fillStyle = "#14161d";
    c.fillRect(0, 0, 488, 610);
    // faint copper traces
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = `rgba(${90 + Math.random() * 40},${100 + Math.random() * 40},${140 + Math.random() * 40},${0.05 + Math.random() * 0.07})`;
      c.lineWidth = Math.random() < 0.8 ? 1 : 2;
      let x = Math.random() * 488;
      let y = Math.random() * 610;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        if (Math.random() < 0.5) x += (Math.random() - 0.5) * 140;
        else y += (Math.random() - 0.5) * 140;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    // armour plating sweep
    const g = c.createLinearGradient(0, 0, 488, 610);
    g.addColorStop(0, "rgba(255,255,255,0.03)");
    g.addColorStop(1, "rgba(0,0,0,0.12)");
    c.fillStyle = g;
    c.fillRect(0, 0, 488, 610);
    // CPU socket (under the pump) + retention frame
    c.fillStyle = "#2a2d36";
    c.fillRect(262, 112, 78, 78);
    c.strokeStyle = "#8d93a3";
    c.lineWidth = 3;
    c.strokeRect(258, 108, 86, 86);
    // DIMM slots
    for (let i = 0; i < 4; i++) {
      const x = 152 + i * 14;
      c.fillStyle = "#0b0c10";
      c.fillRect(x, 26, 10, 274);
      c.fillStyle = "#3a3d48";
      c.fillRect(x, 22, 10, 6);
      c.fillRect(x, 296, 10, 6);
    }
    // PCIe slots: x16 armoured, then a x4
    const slot = (y: number, x0: number, x1: number, armour: boolean) => {
      c.fillStyle = "#0b0c10";
      c.fillRect(x0, y, x1 - x0, 12);
      if (armour) {
        c.strokeStyle = "#9aa0b0";
        c.lineWidth = 2;
        c.strokeRect(x0 - 2, y - 2, x1 - x0 + 4, 16);
      }
    };
    slot(354, 120, 470, true);
    slot(474, 300, 470, false);
    slot(534, 120, 470, true);
    // capacitors around the VRM
    for (let i = 0; i < 10; i++) {
      c.fillStyle = "#3b3f4b";
      c.beginPath();
      c.arc(222 + i * 18, 96, 5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#9aa0b0";
      c.beginPath();
      c.arc(222 + i * 18, 96, 2, 0, Math.PI * 2);
      c.fill();
    }
    // 24-pin + EPS headers
    c.fillStyle = "#0b0c10";
    c.fillRect(6, 150, 18, 110);
    c.fillRect(30, 6, 60, 16);
    // mounting holes
    for (const [x, y] of [[20, 20], [246, 20], [470, 20], [20, 330], [246, 330], [470, 330], [20, 590], [246, 590], [470, 590]]) {
      c.fillStyle = "#b9bcc6";
      c.beginPath();
      c.arc(x, y, 7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#14161d";
      c.beginPath();
      c.arc(x, y, 3.5, 0, Math.PI * 2);
      c.fill();
    }
    // silkscreen
    c.fillStyle = "rgba(230,232,240,0.6)";
    c.font = "600 10px 'Fira Code', monospace";
    c.fillText("CPU_FAN", 270, 206);
    c.fillText("DDR5_A1  A2  B1  B2", 140, 316);
    c.fillText("PCIEX16_1", 130, 348);
    c.fillText("ATX_24P", 2, 144);
    c.fillText("M.2_1", 160, 396);
    c.font = "700 16px 'Space Grotesk', sans-serif";
    c.fillStyle = "rgba(230,232,240,0.45)";
    c.fillText("MARK Z890 ELITE", 40, 600);
  });
}

/** Round pump LCD (redrawn a couple of times a second). */
function pumpLcd() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const c = cv.getContext("2d")!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  let temp = 41;
  const draw = (t: number, color: string) => {
    temp += (38 + Math.sin(t * 0.35) * 6 + Math.random() * 1.5 - temp) * 0.3;
    c.fillStyle = "#05060a";
    c.fillRect(0, 0, 256, 256);
    c.lineCap = "round";
    c.lineWidth = 14;
    c.strokeStyle = "rgba(255,255,255,0.1)";
    c.beginPath();
    c.arc(128, 128, 96, Math.PI * 0.75, Math.PI * 2.25);
    c.stroke();
    c.strokeStyle = color;
    c.shadowColor = color;
    c.shadowBlur = 16;
    c.beginPath();
    c.arc(128, 128, 96, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, temp / 90));
    c.stroke();
    c.shadowBlur = 0;
    c.fillStyle = "#f2f4ff";
    c.textAlign = "center";
    c.font = "700 64px 'Space Grotesk', sans-serif";
    c.fillText(`${Math.round(temp)}°`, 128, 146);
    c.fillStyle = "rgba(242,244,255,0.6)";
    c.font = "600 18px 'Fira Code', monospace";
    c.fillText("CPU", 128, 182);
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

/** GPU outer edge art (faces the glass): angular shroud lines + model plate. */
function gpuEdgeTexture() {
  return canvasTex(620, 270, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 270);
    g.addColorStop(0, "#2b2f3b");
    g.addColorStop(1, "#151821");
    c.fillStyle = g;
    c.fillRect(0, 0, 620, 270);
    c.strokeStyle = "rgba(255,255,255,0.12)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 190);
    c.lineTo(180, 190);
    c.lineTo(220, 140);
    c.lineTo(420, 140);
    c.lineTo(460, 190);
    c.lineTo(620, 190);
    c.stroke();
    c.fillStyle = "rgba(0,0,0,0.35)";
    for (let i = 0; i < 18; i++) c.fillRect(470 + i * 8, 205, 4, 46);
    c.fillStyle = "rgba(242,244,255,0.85)";
    c.font = "700 44px 'Space Grotesk', sans-serif";
    c.fillText("VOID", 236, 112);
    c.fillStyle = "rgba(242,244,255,0.45)";
    c.font = "600 22px 'Fira Code', monospace";
    c.fillText("X9 · 24G", 350, 110);
  });
}

/** Perforated steel (top filter, shroud vents). */
function perforated(w: number, h: number, pitch = 10) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = "#1a1c24";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#050609";
    for (let y = pitch / 2; y < h; y += pitch) {
      const off = Math.round(y / pitch) % 2 ? pitch / 2 : 0;
      for (let x = pitch / 2 + off; x < w; x += pitch) {
        c.beginPath();
        c.arc(x, y, pitch * 0.32, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
}

export function buildTower(kit: Kit) {
  const W = 0.22;
  const H = 0.46;
  const D = 0.42;
  const b = 0.014; // feet
  const g = new THREE.Group();
  const { plastic } = kit.mats;
  // lightly smoked tempered glass — clear enough to show the build
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xd8dcef, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false });
  const frame = new THREE.MeshStandardMaterial({ map: brushed("#1d2029"), roughness: 0.34, metalness: 0.8 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.62, metalness: 0.35 });
  const gunmetal = new THREE.MeshStandardMaterial({ map: brushed("#2a2e39"), roughness: 0.3, metalness: 0.85 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: 0.95 });
  const frit = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.3, metalness: 0.2 });

  // ── chassis ──
  for (const sx of [-1, 1]) {
    g.add(mesh(new RoundedBoxGeometry(0.024, b, D - 0.01, 2, 0.003), frame, sx * (W / 2 - 0.02), b / 2, 0));
    for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.004, 16), rubber, sx * (W / 2 - 0.02), 0.002, sz * (D / 2 - 0.04)));
  }
  g.add(mesh(new THREE.BoxGeometry(W, 0.008, D), steel, 0, b + 0.004, 0)); // floor
  g.add(mesh(new THREE.BoxGeometry(0.008, H, D), steel, -W / 2 + 0.004, b + H / 2, 0)); // tray side
  g.add(mesh(new THREE.BoxGeometry(W, H, 0.008), steel, 0, b + H / 2, -D / 2 + 0.004)); // back
  // top panel: frame + perforated dust filter
  g.add(mesh(new RoundedBoxGeometry(W, 0.014, D, 2, 0.004), frame, 0, b + H - 0.007, 0));
  const topFilter = noShadow(mesh(new THREE.PlaneGeometry(W - 0.05, D - 0.1), new THREE.MeshStandardMaterial({ map: perforated(240, 400, 9), roughness: 0.6, metalness: 0.5 }), 0, b + H + 0.0002, -0.02));
  topFilter.rotation.x = -Math.PI / 2;
  g.add(topFilter);
  // aluminium corner pillars
  for (const [x, z] of [[W / 2 - 0.007, D / 2 - 0.007], [-W / 2 + 0.007, D / 2 - 0.007], [W / 2 - 0.007, -D / 2 + 0.007]]) {
    g.add(mesh(new RoundedBoxGeometry(0.014, H, 0.014, 2, 0.004), frame, x, b + H / 2, z));
  }

  // tempered glass: side + front, each with a black ceramic frit border
  const sideGlass = noShadow(mesh(new THREE.BoxGeometry(0.004, H - 0.016, D - 0.016), glass, W / 2 - 0.002, b + H / 2, 0));
  const frontGlass = noShadow(mesh(new THREE.BoxGeometry(W - 0.016, H - 0.016, 0.004), glass, 0, b + H / 2, D / 2 - 0.002));
  g.add(sideGlass, frontGlass);
  const band = 0.009;
  for (const sy of [-1, 1]) {
    g.add(noShadow(mesh(new THREE.BoxGeometry(0.0045, band, D - 0.016), frit, W / 2 - 0.002, b + H / 2 + sy * (H / 2 - 0.008 - band / 2), 0)));
    g.add(noShadow(mesh(new THREE.BoxGeometry(W - 0.016, band, 0.0045), frit, 0, b + H / 2 + sy * (H / 2 - 0.008 - band / 2), D / 2 - 0.002)));
  }
  for (const sz of [-1, 1]) g.add(noShadow(mesh(new THREE.BoxGeometry(0.0045, H - 0.016, band), frit, W / 2 - 0.002, b + H / 2, sz * (D / 2 - 0.008 - band / 2))));

  // front I/O on the top edge: power button with LED ring, USB-C, 2× USB-A, audio
  const ioY = b + H + 0.0004;
  const ioZ = D / 2 - 0.028;
  g.add(mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.003, 28), gunmetal, -0.055, ioY, ioZ));
  const pwrRing = noShadow(mesh(new THREE.TorusGeometry(0.0082, 0.0009, 8, 32), kit.rgbMat, -0.055, ioY + 0.0012, ioZ));
  pwrRing.rotation.x = Math.PI / 2;
  g.add(pwrRing);
  const portMat = new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 0.8 });
  const port = (x: number, w: number, d: number) => {
    const p = noShadow(mesh(new THREE.PlaneGeometry(w, d), portMat, x, ioY + 0.0002, ioZ));
    p.rotation.x = -Math.PI / 2;
    g.add(p);
  };
  port(-0.028, 0.009, 0.0035); // USB-C
  port(-0.008, 0.013, 0.0055);
  port(0.012, 0.013, 0.0055);
  port(0.032, 0.0045, 0.0045); // audio

  // ── motherboard ──
  const xb = -W / 2 + 0.012; // board surface
  const MBW = 0.244;
  const MBH = 0.305;
  const zc = -D / 2 + 0.022 + MBW / 2;
  const yc = b + H - 0.024 - MBH / 2;
  const zOf = (px: number) => zc + MBW / 2 - px / 2000;
  const yOf = (py: number) => yc + MBH / 2 - py / 2000;
  const board = mesh(new THREE.PlaneGeometry(MBW, MBH), new THREE.MeshStandardMaterial({ map: motherboardTexture(), roughness: 0.55, metalness: 0.25 }), xb, yc, zc);
  board.rotation.y = Math.PI / 2;
  g.add(board);
  /** Box standing out of the board: canvas rect → world. */
  const onBoard = (x0: number, y0: number, x1: number, y1: number, depth: number, mat: THREE.Material) => {
    const m = mesh(new THREE.BoxGeometry(depth, (y1 - y0) / 2000, (x1 - x0) / 2000), mat, xb + depth / 2, yOf((y0 + y1) / 2), zOf((x0 + x1) / 2));
    g.add(m);
    return m;
  };
  // rear I/O shroud with an RGB accent
  onBoard(424, 14, 488, 300, 0.03, gunmetal);
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.002, (300 - 40) / 2000, 0.003), kit.rgbMat, xb + 0.031, yOf(170), zOf(432))));
  // VRM heatsinks (finned)
  onBoard(206, 28, 418, 80, 0.022, gunmetal);
  for (let i = 0; i < 9; i++) onBoard(214 + i * 23, 30, 220 + i * 23, 78, 0.026, gunmetal);
  onBoard(360, 80, 418, 300, 0.02, gunmetal);
  // chipset + M.2 heatsinks
  const chipset = onBoard(26, 404, 142, 566, 0.012, gunmetal);
  chipset.material = gunmetal;
  onBoard(150, 404, 410, 446, 0.008, gunmetal);
  onBoard(150, 560, 410, 596, 0.008, gunmetal);
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.0015, 0.004, 0.04), glowMat(0x45e6d6, 1.8), xb + 0.0125, yOf(485), zOf(84))));
  // 24-pin socket
  onBoard(6, 150, 24, 260, 0.016, plastic);

  // DDR5 sticks with lit diffusers
  const ramMat = new THREE.MeshStandardMaterial({ map: brushed("#2b2e38"), roughness: 0.3, metalness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const z = zOf(157 + i * 14);
    g.add(mesh(new THREE.BoxGeometry(0.032, 0.133, 0.0065), ramMat, xb + 0.016, yOf(163), z));
    g.add(noShadow(mesh(new THREE.BoxGeometry(0.006, 0.131, 0.007), kit.rgbMat, xb + 0.035, yOf(163), z)));
  }

  // AIO pump with a live LCD + RGB halo
  const pumpZ = zOf(301);
  const pumpY = yOf(151);
  const pump = mesh(new THREE.CylinderGeometry(0.033, 0.035, 0.03, 40), gunmetal, xb + 0.015, pumpY, pumpZ);
  pump.rotation.z = Math.PI / 2;
  g.add(pump);
  const lcd = pumpLcd();
  const screen = noShadow(mesh(new THREE.CircleGeometry(0.0285, 40), new THREE.MeshBasicMaterial({ map: lcd.tex, toneMapped: false }), xb + 0.0305, pumpY, pumpZ));
  screen.rotation.y = Math.PI / 2;
  g.add(screen);
  const halo = noShadow(mesh(new THREE.TorusGeometry(0.0335, 0.0022, 8, 48), kit.rgbMat, xb + 0.0295, pumpY, pumpZ));
  halo.rotation.y = Math.PI / 2;
  g.add(halo);

  // 360 radiator under the roof, fans blowing up through it
  const radX = 0.028;
  const radZ = -0.012;
  const radY = b + H - 0.014 - 0.014;
  g.add(mesh(new THREE.BoxGeometry(0.124, 0.027, 0.38), steel, radX, radY, radZ));
  const finTex = canvasTex(64, 256, (c) => {
    c.fillStyle = "#0e1016";
    c.fillRect(0, 0, 64, 256);
    c.fillStyle = "#3a3f4c";
    for (let y = 0; y < 256; y += 3) c.fillRect(0, y, 64, 1);
  });
  finTex.wrapS = finTex.wrapT = THREE.RepeatWrapping;
  const fins = noShadow(mesh(new THREE.PlaneGeometry(0.38, 0.023), new THREE.MeshStandardMaterial({ map: finTex, roughness: 0.6, metalness: 0.6 }), radX + 0.0625, radY, radZ));
  fins.rotation.y = Math.PI / 2;
  g.add(fins);
  const rotors: { r: THREE.Group; speed: number }[] = [];
  for (const dz of [-0.12, 0, 0.12]) {
    const f = buildFan(kit, 0.052);
    f.group.rotation.x = Math.PI / 2;
    f.group.position.set(radX, radY - 0.026, radZ + dz);
    g.add(f.group);
    rotors.push({ r: f.rotor, speed: 10 });
  }
  // sleeved coolant hoses: pump → radiator
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x0b0c11, roughness: 0.75 });
  for (const dz of [-0.011, 0.011]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xb + 0.028, pumpY + 0.026, pumpZ + dz),
      new THREE.Vector3(xb + 0.05, pumpY + 0.06, pumpZ + 0.04 + dz),
      new THREE.Vector3(radX - 0.02, radY - 0.03, 0.12 + dz),
      new THREE.Vector3(radX - 0.02, radY - 0.012, 0.16 + dz),
    ]);
    g.add(mesh(new THREE.TubeGeometry(curve, 40, 0.0055, 10), hoseMat));
  }

  // ── graphics card in the top x16 slot ──
  const slotY = yOf(360);
  const gpuL = 0.31;
  const gpuZ = -D / 2 + 0.012 + gpuL / 2;
  const gpuOut = 0.132;
  const gpuMat = new THREE.MeshStandardMaterial({ color: 0x1c1f29, roughness: 0.32, metalness: 0.75 });
  g.add(mesh(new RoundedBoxGeometry(gpuOut, 0.048, gpuL, 3, 0.006), gpuMat, xb + gpuOut / 2 + 0.002, slotY - 0.028, gpuZ));
  // backplate (top) with a print
  const backplate = mesh(
    new THREE.BoxGeometry(gpuOut - 0.004, 0.003, gpuL - 0.004),
    new THREE.MeshStandardMaterial({
      map: canvasTex(260, 620, (c) => {
        c.fillStyle = "#23262f";
        c.fillRect(0, 0, 260, 620);
        c.strokeStyle = "rgba(255,255,255,0.08)";
        c.lineWidth = 2;
        for (let i = 0; i < 6; i++) c.strokeRect(20 + i * 6, 20 + i * 6, 220 - i * 12, 580 - i * 12);
        c.save();
        c.translate(140, 310);
        c.rotate(-Math.PI / 2);
        c.fillStyle = "rgba(242,244,255,0.5)";
        c.font = "700 46px 'Space Grotesk', sans-serif";
        c.textAlign = "center";
        c.fillText("MARK.DEV", 0, 16);
        c.restore();
      }),
      roughness: 0.35,
      metalness: 0.8,
    }),
    xb + gpuOut / 2 + 0.002,
    slotY - 0.0025,
    gpuZ,
  );
  g.add(backplate);
  // outer edge art + RGB strip, facing the glass
  const edge = noShadow(mesh(new THREE.PlaneGeometry(gpuL - 0.01, 0.044), new THREE.MeshStandardMaterial({ map: gpuEdgeTexture(), roughness: 0.4, metalness: 0.6 }), xb + gpuOut + 0.0025, slotY - 0.028, gpuZ));
  edge.rotation.y = Math.PI / 2;
  g.add(edge);
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.002, 0.004, gpuL * 0.55), kit.rgbMat, xb + gpuOut + 0.003, slotY - 0.007, gpuZ + 0.04)));
  // three axial fans underneath
  for (const dz of [-0.098, 0, 0.098]) {
    const f = buildFan(kit, 0.04);
    f.group.rotation.x = Math.PI / 2;
    f.group.position.set(xb + gpuOut / 2 + 0.002, slotY - 0.054, gpuZ + dz);
    g.add(f.group);
    rotors.push({ r: f.rotor, speed: 7 });
  }
  // PCIe bracket on the back wall + 12V-2x6 power lead from the shroud
  g.add(mesh(new THREE.BoxGeometry(0.02, 0.06, 0.002), gunmetal, xb + 0.01, slotY - 0.025, -D / 2 + 0.009));
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const o = (i - 2.5) * 0.0032;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xb + gpuOut - 0.012, slotY - 0.004, gpuZ + 0.02 + o),
      new THREE.Vector3(xb + gpuOut + 0.004, slotY + 0.012, gpuZ + 0.05 + o),
      new THREE.Vector3(xb + gpuOut - 0.004, slotY - 0.02, gpuZ + 0.18 + o),
      new THREE.Vector3(0.03, b + 0.14, 0.13 + o),
      new THREE.Vector3(0.02, b + 0.1, 0.12 + o),
    ]);
    g.add(mesh(new THREE.TubeGeometry(curve, 40, 0.0015, 6), cableMat));
  }
  // anti-sag support pillar
  g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, slotY - 0.056 - (b + 0.1), 12), gunmetal, xb + 0.09, (slotY - 0.056 + b + 0.1) / 2, gpuZ + gpuL / 2 - 0.03));

  // 24-pin: sleeved ribbon from a rubber grommet into the board
  const grommetZ = zc + MBW / 2 + 0.035;
  g.add(mesh(new RoundedBoxGeometry(0.004, 0.07, 0.016, 2, 0.004), rubber, -W / 2 + 0.009, yOf(205), grommetZ));
  for (let i = 0; i < 12; i++) {
    const y = yOf(155) - i * 0.0042;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-W / 2 + 0.01, y, grommetZ),
      new THREE.Vector3(xb + 0.03, y, grommetZ - 0.004),
      new THREE.Vector3(xb + 0.03, y, zOf(14) + 0.012),
      new THREE.Vector3(xb + 0.016, y, zOf(14)),
    ]);
    g.add(mesh(new THREE.TubeGeometry(curve, 20, 0.0017, 6), cableMat));
  }

  // ── PSU shroud: vents, engraved badge, 2.5" SSD on top ──
  const shH = 0.088;
  const shL = D - 0.07;
  const shZ = -D / 2 + 0.008 + shL / 2;
  g.add(mesh(new THREE.BoxGeometry(W - 0.02, shH, shL), steel, 0, b + 0.008 + shH / 2, shZ));
  const vent = noShadow(mesh(new THREE.PlaneGeometry(0.11, 0.07), new THREE.MeshStandardMaterial({ map: perforated(220, 140, 10), roughness: 0.6, metalness: 0.5 }), 0.02, b + 0.008 + shH + 0.0003, shZ + shL / 2 - 0.05));
  vent.rotation.x = -Math.PI / 2;
  g.add(vent);
  const badge = noShadow(
    mesh(
      new THREE.PlaneGeometry(0.2, 0.05),
      new THREE.MeshStandardMaterial({
        map: canvasTex(400, 100, (c) => {
          c.fillStyle = "#101218";
          c.fillRect(0, 0, 400, 100);
          c.fillStyle = "rgba(242,244,255,0.32)";
          c.font = "700 34px 'Space Grotesk', sans-serif";
          c.fillText("MARK.DEV", 24, 62);
          c.fillStyle = "rgba(242,244,255,0.18)";
          c.font = "500 16px 'Fira Code', monospace";
          c.fillText("1000W · 80+ PLATINUM", 200, 60);
        }),
        roughness: 0.5,
        metalness: 0.4,
      }),
      W / 2 - 0.0095,
      b + 0.008 + shH / 2,
      shZ,
    ),
  );
  badge.rotation.y = Math.PI / 2;
  g.add(badge);
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.002, 0.004, 0.2), glowMat(0x45e6d6, 2), W / 2 - 0.009, b + 0.008 + shH - 0.012, shZ)));
  const ssd = mesh(
    new THREE.BoxGeometry(0.07, 0.007, 0.1),
    new THREE.MeshStandardMaterial({
      map: canvasTex(140, 200, (c) => {
        c.fillStyle = "#2a2d36";
        c.fillRect(0, 0, 140, 200);
        c.fillStyle = "#e9eaf0";
        c.fillRect(12, 50, 116, 80);
        c.fillStyle = "#1a1c24";
        c.font = "700 18px 'Space Grotesk', sans-serif";
        c.fillText("SSD 4TB", 26, 98);
      }),
      roughness: 0.45,
      metalness: 0.5,
    }),
    -0.045,
    b + 0.008 + shH + 0.0035,
    shZ - 0.06,
  );
  g.add(ssd);

  // ── airflow: three front intakes + rear exhaust ──
  for (const y of [0.1, 0.225, 0.35]) {
    const f = buildFan(kit, 0.052);
    f.group.position.set(0.004, b + y, D / 2 - 0.03);
    g.add(f.group);
    rotors.push({ r: f.rotor, speed: 9 });
  }
  const rear = buildFan(kit, 0.048);
  rear.group.position.set(0.025, b + H - 0.13, -D / 2 + 0.03);
  g.add(rear.group);
  rotors.push({ r: rear.rotor, speed: 13 });
  // PCIe slot covers on the back
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.BoxGeometry(0.018, 0.0045, 0.002), gunmetal, xb + 0.012, slotY - 0.01 - i * 0.02, -D / 2 - 0.001));

  // inner glow + an LED strip along the roof edge
  g.add(noShadow(mesh(new THREE.BoxGeometry(0.004, 0.004, D - 0.06), kit.rgbMat, W / 2 - 0.012, b + H - 0.02, 0)));
  const inner = new THREE.PointLight(0xc47bff, 0.5, 0.7, 2);
  inner.position.set(0.02, b + H / 2, 0.05);
  g.add(inner);
  const hue = new THREE.Color();
  let lcdT = 0;
  kit.animated.push((t, dt) => {
    rotors.forEach(({ r, speed }) => (r.rotation.z -= dt * speed));
    hue.setHSL((kit.theme.hex + Math.sin(t * 0.4) * 0.08 + 1) % 1, 0.8, 0.6);
    inner.color.copy(hue);
    inner.intensity = kit.theme.on ? 0.5 : 0;
    if (t - lcdT > 0.5) {
      lcdT = t;
      lcd.draw(t, `#${hue.getHexString()}`);
    }
  });
  return g;
}

// ───────────────────────────── GIGABYTE AI TOP ATOM ─────────────────────────────

export function buildAiTopAtom() {
  const S = 0.15;
  const H = 0.0505;
  const lift = 0.003; // rubber feet
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ map: brushed("#16171c", 256, 256), roughness: 0.62, metalness: 0.4 });
  g.add(mesh(new RoundedBoxGeometry(S, H, S, 3, 0.005), shell, 0, lift + H / 2, 0));
  const rubber = new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.95 });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, lift, 16), rubber, x * 0.055, lift / 2, z * 0.055));

  // front: wave pattern behind horizontal slats, logo in the lower corner
  const fw = S - 0.01;
  const fh = H - 0.008;
  const front = noShadow(
    mesh(
      new THREE.PlaneGeometry(fw, fh),
      new THREE.MeshStandardMaterial({
        map: canvasTex(560, 160, (c) => {
          c.fillStyle = "#08090b";
          c.fillRect(0, 0, 560, 160);
          for (let i = 0; i < 26; i++) {
            c.strokeStyle = `rgba(160,170,200,${0.05 + (i % 3) * 0.02})`;
            c.lineWidth = 1.5;
            c.beginPath();
            for (let x = 0; x <= 560; x += 8) {
              const y = i * 7 - 10 + Math.sin(x / 70 + i * 0.35) * 9;
              if (x === 0) c.moveTo(x, y);
              else c.lineTo(x, y);
            }
            c.stroke();
          }
          // logo strip
          c.fillStyle = "#0c0d10";
          c.fillRect(0, 128, 560, 32);
          c.fillStyle = "rgba(235,238,245,0.78)";
          c.font = "700 19px 'Inter', sans-serif";
          c.textAlign = "right";
          c.fillText("GIGABYTE", 540, 151);
        }),
        roughness: 0.55,
        metalness: 0.3,
      }),
      0,
      lift + H / 2,
      S / 2 + 0.0004,
    ),
  );
  g.add(front);
  const slat = new THREE.MeshStandardMaterial({ color: 0x1e2027, roughness: 0.4, metalness: 0.7 });
  const slatTop = lift + 0.004 + fh;
  for (let i = 0; i < 8; i++) {
    g.add(mesh(new THREE.BoxGeometry(fw, 0.0014, 0.0035), slat, 0, slatTop - 0.003 - i * 0.0042, S / 2 + 0.0018));
  }

  // top: low-contrast engraving
  const top = noShadow(
    mesh(
      new THREE.PlaneGeometry(S - 0.012, S - 0.012),
      new THREE.MeshStandardMaterial({
        map: canvasTex(400, 400, (c) => {
          c.fillStyle = "#15161b";
          c.fillRect(0, 0, 400, 400);
          for (let i = 0; i < 500; i++) {
            c.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
            c.fillRect(0, Math.random() * 400, 400, 1);
          }
          c.fillStyle = "rgba(235,238,245,0.16)";
          c.font = "700 30px 'Space Grotesk', sans-serif";
          c.fillText("AI TOP", 28, 372);
          c.font = "500 18px 'Inter', sans-serif";
          c.fillText("ATOM", 140, 372);
        }),
        roughness: 0.6,
        metalness: 0.4,
      }),
      0,
      lift + H + 0.0003,
      0,
    ),
  );
  top.rotation.x = -Math.PI / 2;
  g.add(top);

  // rear I/O: power, 4× USB-C, HDMI, 10GbE, 2× QSFP
  const rear = noShadow(
    mesh(
      new THREE.PlaneGeometry(S - 0.01, H - 0.01),
      new THREE.MeshStandardMaterial({
        map: canvasTex(560, 150, (c) => {
          c.fillStyle = "#101116";
          c.fillRect(0, 0, 560, 150);
          c.fillStyle = "#020203";
          const r = (x: number, y: number, w: number, h: number) => {
            c.beginPath();
            c.roundRect(x, y, w, h, 4);
            c.fill();
          };
          c.beginPath();
          c.arc(36, 75, 13, 0, Math.PI * 2);
          c.fill();
          for (let i = 0; i < 4; i++) r(70 + i * 40, 66, 30, 12);
          r(240, 60, 52, 24);
          r(310, 54, 40, 36);
          r(370, 48, 76, 48);
          r(460, 48, 76, 48);
        }),
        roughness: 0.7,
      }),
      0,
      lift + H / 2,
      -S / 2 - 0.0004,
    ),
  );
  rear.rotation.y = Math.PI;
  g.add(rear);
  return g;
}

// ───────────────────────────── hackathon award ─────────────────────────────

/** Peaked acrylic plaque outline (fractions of width/height, y down). */
const AWARD_OUTLINE: [number, number][] = [
  [0, 1],
  [0, 0.3],
  [0.56, 0],
  [1, 0.26],
  [1, 1],
];

function awardArt(W: number, H: number) {
  return canvasTex(W, H, (c) => {
    c.save();
    c.beginPath();
    AWARD_OUTLINE.forEach(([x, y], i) => (i ? c.lineTo(x * W, y * H) : c.moveTo(x * W, y * H)));
    c.closePath();
    c.clip();
    // red print with angular facets
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#d3142f");
    bg.addColorStop(1, "#9c0b20");
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    const poly = (pts: [number, number][], fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x * W, y * H) : c.moveTo(x * W, y * H)));
      c.closePath();
      c.fill();
    };
    poly([[0.2, 0.08], [0.56, 0], [0.9, 0.2], [0.62, 0.45], [0.32, 0.45]], "rgba(28,6,10,0.88)"); // dark top
    poly([[0.12, 0.26], [0.3, 0.26], [0.3, 0.9], [0.12, 0.9]], "rgba(120,8,24,0.55)");
    poly([[0.62, 0.3], [0.86, 0.3], [0.86, 0.9], [0.62, 0.9]], "rgba(120,8,24,0.45)");
    poly([[0.3, 0.6], [0.95, 0.38], [1, 0.5], [0.42, 0.72]], "rgba(240,60,80,0.45)"); // light diagonal band
    poly([[0.36, 0.72], [0.66, 0.72], [0.66, 1], [0.36, 1]], "rgba(18,4,8,0.92)"); // dark lower panel
    c.textAlign = "center";
    c.fillStyle = "#ffffff";
    // RELX | REED ELSEVIER
    c.font = `700 ${W * 0.06}px 'Inter', sans-serif`;
    c.fillText("RELX", W * 0.47, H * 0.13);
    c.fillRect(W * 0.565, H * 0.098, 2, H * 0.04);
    c.font = `700 ${W * 0.026}px 'Inter', sans-serif`;
    c.textAlign = "left";
    c.fillText("REED", W * 0.585, H * 0.112);
    c.fillText("ELSEVIER", W * 0.585, H * 0.135);
    c.textAlign = "center";
    // AI SUMMIT [2026]
    c.font = `500 ${W * 0.07}px 'Inter', sans-serif`;
    c.fillText("AI SUMMIT", W * 0.45, H * 0.235);
    c.fillStyle = "#f28a1e";
    c.fillRect(W * 0.68, H * 0.192, W * 0.15, H * 0.054);
    c.fillStyle = "#ffffff";
    c.font = `600 ${W * 0.055}px 'Inter', sans-serif`;
    c.fillText("2026", W * 0.755, H * 0.233);
    // HACKATHON
    c.font = `800 ${W * 0.118}px 'Space Grotesk', 'Inter', sans-serif`;
    c.fillText("HACKATHON", W * 0.5, H * 0.335);
    c.font = `700 ${W * 0.031}px 'Inter', sans-serif`;
    c.fillText("BUILD AI SOLUTIONS. CREATE REAL IMPACT", W * 0.5, H * 0.38);
    // 1ST RUNNER-UP (frosted)
    c.fillStyle = "rgba(255,255,255,0.92)";
    c.shadowColor = "rgba(255,255,255,0.5)";
    c.shadowBlur = 8;
    c.font = `800 ${W * 0.085}px 'Inter', sans-serif`;
    c.fillText("1ST RUNNER-UP", W * 0.5, H * 0.555);
    c.shadowBlur = 0;
    // bottom badge
    c.fillStyle = "#ffffff";
    c.textAlign = "left";
    c.lineWidth = W * 0.008;
    c.strokeStyle = "#ffffff";
    for (const dx of [0, 0.045]) {
      c.beginPath();
      c.arc(W * (0.405 + dx), H * 0.9, W * 0.022, 0, Math.PI * 2);
      c.stroke();
    }
    c.font = `600 ${W * 0.022}px 'Inter', sans-serif`;
    c.fillText("RELX", W * 0.485, H * 0.875);
    c.font = `800 ${W * 0.026}px 'Inter', sans-serif`;
    c.fillText("DIGITAL EXCELLENCE", W * 0.485, H * 0.9);
    c.fillText("AND OPTIMIZATION", W * 0.485, H * 0.925);
    c.restore();
  });
}

/** AI Summit 2026 Hackathon — 1st Runner-Up acrylic award on a black glass base. */
export function buildHackathonAward() {
  const w = 0.12;
  const h = 0.16;
  const thick = 0.008;
  const g = new THREE.Group();
  // black glass base with a clear top plate
  const blackGlass = new THREE.MeshPhysicalMaterial({ color: 0x050507, roughness: 0.08, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  g.add(mesh(new RoundedBoxGeometry(0.14, 0.02, 0.05, 2, 0.003), blackGlass, 0, 0.01, 0));
  const clear = new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, roughness: 0.04, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false });
  g.add(noShadow(mesh(new RoundedBoxGeometry(0.145, 0.006, 0.055, 2, 0.002), clear, 0, 0.023, 0)));

  // plaque outline in metres, origin at bottom-centre
  const shape = new THREE.Shape();
  AWARD_OUTLINE.forEach(([fx, fy], i) => {
    const x = (fx - 0.5) * w;
    const y = (1 - fy) * h;
    if (i) shape.lineTo(x, y);
    else shape.moveTo(x, y);
  });
  shape.closePath();
  const plaque = new THREE.Group();
  plaque.position.y = 0.026;
  g.add(plaque);
  // clear acrylic slab with polished edges
  const slab = noShadow(
    mesh(
      new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 2 }),
      new THREE.MeshPhysicalMaterial({ color: 0xffe9ec, roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false }),
      0,
      0,
      -thick / 2,
    ),
  );
  // printed artwork layer just inside the front face
  const art = new THREE.ShapeGeometry(shape);
  const pos = art.attributes.position;
  const uv = art.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h);
  uv.needsUpdate = true;
  const print = mesh(art, new THREE.MeshPhysicalMaterial({ map: awardArt(600, 800), roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.05 }), 0, 0, thick / 2 - 0.0015);
  plaque.add(print, slab);
  return g;
}

// ───────────────────────────── bookshelf ─────────────────────────────

interface BookSpec {
  title: string;
  /** Optional second spine line under the title. */
  sub?: string;
  author: string;
  bg: string;
  ink: string;
  accent: string;
  /** Thickness, height, depth (m). */
  t: number;
  h: number;
  d: number;
  gloss?: boolean;
}

const BOOKS: BookSpec[] = [
  { title: "ATOMIC HABITS", author: "JAMES CLEAR", bg: "#f1ebdd", ink: "#1b1b1b", accent: "#c89b3c", t: 0.031, h: 0.235, d: 0.158 },
  { title: "BECOMING", sub: "AI NATIVE", author: "NATE HERK", bg: "#0f1730", ink: "#ffffff", accent: "#57ecdd", t: 0.022, h: 0.229, d: 0.152, gloss: true },
  { title: "RICH DAD POOR DAD", author: "ROBERT T. KIYOSAKI", bg: "#5a2a86", ink: "#f6d43c", accent: "#ffffff", t: 0.025, h: 0.214, d: 0.138, gloss: true },
  { title: "ESSENTIALISM", sub: "The Disciplined Pursuit of Less", author: "GREG McKEOWN", bg: "#f6f5f1", ink: "#222222", accent: "#b0302c", t: 0.024, h: 0.236, d: 0.156 },
  { title: "EAT THAT FROG!", author: "BRIAN TRACY", bg: "#2e8a3c", ink: "#ffffff", accent: "#f2d64b", t: 0.016, h: 0.205, d: 0.135 },
];

const PX = 2400; // texture pixels per metre

function spineTexture(b: BookSpec) {
  const w = Math.round(b.t * PX);
  const h = Math.round(b.h * PX);
  return canvasTex(w, h, (c) => {
    c.fillStyle = b.bg;
    c.fillRect(0, 0, w, h);
    // subtle wear + the crease lines of a paperback spine
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(0,0,0,0.18)");
    g.addColorStop(0.12, "rgba(0,0,0,0)");
    g.addColorStop(0.88, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.18)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = b.accent;
    c.fillRect(0, h * 0.04, w, 3);
    c.fillRect(0, h * 0.96 - 3, w, 3);
    // top-to-bottom spine text (glyph tops toward the front cover)
    c.save();
    c.translate(w / 2, 0);
    c.rotate(Math.PI / 2);
    c.textBaseline = "middle";
    const fit = (text: string, weight: number, size: number, maxLen: number) => {
      c.font = `${weight} ${size}px 'Space Grotesk', 'Inter', sans-serif`;
      while (c.measureText(text).width > maxLen && size > 8) {
        size -= 1;
        c.font = `${weight} ${size}px 'Space Grotesk', 'Inter', sans-serif`;
      }
    };
    const tsize = w * (b.sub ? 0.36 : 0.5);
    c.fillStyle = b.ink;
    fit(b.title, 800, tsize, h * 0.56);
    if (b.sub) {
      c.fillText(b.title, h * 0.08, -w * 0.17);
      c.fillStyle = b.accent;
      fit(b.sub, b.sub.length > 12 ? 500 : 800, tsize * (b.sub.length > 12 ? 0.62 : 1), h * 0.56);
      c.fillText(b.sub, h * 0.08, w * 0.2);
    } else c.fillText(b.title, h * 0.08, 0);
    c.fillStyle = b.ink;
    c.globalAlpha = 0.85;
    fit(b.author, 600, w * 0.3, h * 0.26);
    c.textAlign = "right";
    c.fillText(b.author, h * 0.9, 0);
    c.restore();
  });
}

function coverTexture(b: BookSpec) {
  const w = Math.round(b.d * PX * 0.5);
  const h = Math.round(b.h * PX * 0.5);
  return canvasTex(w, h, (c) => {
    c.fillStyle = b.bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = b.accent;
    c.fillRect(w * 0.1, h * 0.12, w * 0.8, 3);
    c.fillStyle = b.ink;
    c.textAlign = "center";
    let size = w * 0.12;
    c.font = `800 ${size}px 'Space Grotesk', 'Inter', sans-serif`;
    while (c.measureText(b.title).width > w * 0.84 && size > 8) c.font = `800 ${--size}px 'Space Grotesk', 'Inter', sans-serif`;
    c.fillText(b.title, w / 2, h * 0.3);
    if (b.sub) {
      c.fillStyle = b.accent;
      c.font = `600 ${w * 0.06}px 'Inter', sans-serif`;
      c.fillText(b.sub, w / 2, h * 0.38);
    }
    c.fillStyle = b.ink;
    c.font = `600 ${w * 0.065}px 'Inter', sans-serif`;
    c.fillText(b.author, w / 2, h * 0.88);
  });
}

/** Page block: cream paper with fine page lines and the cover edge. */
function pagesTexture(across: boolean) {
  return canvasTex(256, 256, (c) => {
    c.fillStyle = "#efe7d4";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 2) {
      c.fillStyle = `rgba(120,100,70,${0.05 + Math.random() * 0.08})`;
      if (across) c.fillRect(i, 0, 1, 256);
      else c.fillRect(0, i, 256, 1);
    }
  });
}

/** The real reading list, standing on the shelf (spines facing the room). */
export function buildBookRow() {
  const g = new THREE.Group();
  const topPages = pagesTexture(true);
  const edgePages = pagesTexture(false);
  const shelfTop = 0.0125;
  let x = -0.3;
  BOOKS.forEach((b, i) => {
    const mk = (map: THREE.Texture, rough = 0.6) =>
      b.gloss ? new THREE.MeshPhysicalMaterial({ map, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 }) : new THREE.MeshStandardMaterial({ map, roughness: rough });
    const cover = mk(coverTexture(b));
    const pagesTop = new THREE.MeshStandardMaterial({ map: topPages, roughness: 0.9 });
    const pagesEdge = new THREE.MeshStandardMaterial({ map: edgePages, roughness: 0.9 });
    // order: +x front cover, -x back cover, +y top, -y bottom, +z spine, -z fore-edge
    const book = new THREE.Mesh(new THREE.BoxGeometry(b.t, b.h, b.d), [cover, cover, pagesTop, pagesTop, mk(spineTexture(b), 0.55), pagesEdge]);
    // covers overhang the page block a touch: thin boards on each side
    const boardMat = mk(coverTexture(b));
    for (const s of [-1, 1]) {
      const board = mesh(new THREE.BoxGeometry(0.0012, b.h + 0.002, b.d + 0.0015), boardMat, s * (b.t / 2 - 0.0004), 0, 0.0004);
      book.add(board);
    }
    const lean = i === BOOKS.length - 1;
    if (lean) {
      // leaning against the previous book
      const th = 0.27;
      book.rotation.z = th;
      book.position.set(x + (b.t / 2) * Math.cos(th) + (b.h / 2) * Math.sin(th), shelfTop + (b.t / 2) * Math.sin(th) + (b.h / 2) * Math.cos(th), 0.004);
    } else {
      book.position.set(x + b.t / 2, shelfTop + b.h / 2, (0.16 - b.d) / 2 - 0.006 + (i % 2) * 0.004);
      book.rotation.y = (i % 2 ? 1 : -1) * 0.012;
      x += b.t + 0.0015;
    }
    g.add(book);
  });
  return g;
}

// ───────────────────────────── plants ─────────────────────────────

function noiseTex(base: string, spots: string, n: number, w = 256, h = 256) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      c.fillStyle = spots.replace("A", (0.05 + Math.random() * 0.12).toFixed(3));
      c.beginPath();
      c.arc(Math.random() * w, Math.random() * h, 0.5 + Math.random() * 2.5, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** Columnar cactus in a terracotta pot (shelf size). */
export function buildCactus() {
  const g = new THREE.Group();
  const v2 = (x: number, y: number) => new THREE.Vector2(x, y);
  // terracotta pot with a rolled lip
  const clay = new THREE.MeshStandardMaterial({ map: noiseTex("#b8613a", "rgba(60,25,10,A)", 900), roughness: 0.92 });
  g.add(
    mesh(
      new THREE.LatheGeometry(
        [v2(0, 0), v2(0.024, 0), v2(0.0255, 0.002), v2(0.0295, 0.04), v2(0.0322, 0.0405), v2(0.0328, 0.052), v2(0.0305, 0.0525), v2(0.029, 0.047), v2(0, 0.047)],
        48,
      ),
      clay,
    ),
  );
  // soil + pebbles
  g.add(mesh(new THREE.CircleGeometry(0.029, 32), new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 1 }), 0, 0.0472, 0).rotateX(-Math.PI / 2));
  const pebble = new THREE.MeshStandardMaterial({ color: 0xbdb6aa, roughness: 0.8 });
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.017 + Math.random() * 0.01;
    const p = mesh(new THREE.SphereGeometry(0.0022 + Math.random() * 0.0015, 8, 6), pebble, Math.cos(a) * r, 0.048, Math.sin(a) * r);
    p.scale.y = 0.6;
    g.add(p);
  }

  // ribbed body (8 ribs), lighter new growth at the crown
  const ribbed = (h: number, r: number, ribs: number) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const y = t * h;
      const crown = t > 0.8 ? Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2)) : 1;
      pts.push(v2(r * (0.92 + 0.08 * Math.sin(t * Math.PI * 0.9)) * crown + 0.0001, y));
    }
    pts.push(v2(0, h));
    const geo = new THREE.LatheGeometry(pts, 96);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const dark = new THREE.Color(0x24502f);
    const mid = new THREE.Color(0x3f7f4c);
    const tip = new THREE.Color(0x8fb35a);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const th = Math.atan2(x, z);
      const ridge = Math.pow(0.5 + 0.5 * Math.cos(ribs * th), 1.6);
      const f = 0.84 + 0.2 * ridge;
      pos.setX(i, x * f);
      pos.setZ(i, z * f);
      c.copy(dark).lerp(mid, ridge).lerp(tip, Math.max(0, (y / h - 0.78) / 0.22) * 0.8);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  };
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
  const BODY_H = 0.088;
  const BODY_R = 0.0175;
  g.add(mesh(ribbed(BODY_H, BODY_R, 8), skin, 0, 0.046, 0));
  // a small pup off the side
  const pup = mesh(ribbed(0.03, 0.009, 7), skin, 0.019, 0.05, 0.004);
  pup.rotation.z = -0.5;
  g.add(pup);

  // areoles with radiating spines along each rib
  const fuzz = new THREE.MeshStandardMaterial({ color: 0xece6d2, roughness: 1 });
  const spineMat = new THREE.MeshStandardMaterial({ color: 0xf2e7b8, roughness: 0.6 });
  const areoles: THREE.Vector3[] = [];
  for (let k = 0; k < 8; k++) {
    const th = (k / 8) * Math.PI * 2;
    for (let y = 0.012; y < BODY_H * 0.92; y += 0.0085) {
      const t = y / BODY_H;
      const crown = t > 0.8 ? Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2)) : 1;
      const r = BODY_R * (0.92 + 0.08 * Math.sin(t * Math.PI * 0.9)) * crown * 1.04;
      areoles.push(new THREE.Vector3(Math.sin(th) * r, 0.046 + y, Math.cos(th) * r));
    }
  }
  const aIm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0011, 6, 4), fuzz, areoles.length);
  const coneGeo = new THREE.ConeGeometry(0.00022, 0.0045, 4);
  coneGeo.translate(0, 0.00225, 0);
  const sIm = new THREE.InstancedMesh(coneGeo, spineMat, areoles.length * 3);
  const d = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  areoles.forEach((p, i) => {
    d.position.copy(p);
    d.rotation.set(0, 0, 0);
    d.scale.setScalar(1);
    d.updateMatrix();
    aIm.setMatrixAt(i, d.matrix);
    const out = new THREE.Vector3(p.x, 0, p.z).normalize();
    for (let j = 0; j < 3; j++) {
      const dir = out.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.9, (j - 1) * 0.5, (Math.random() - 0.5) * 0.9)).normalize();
      d.position.copy(p);
      d.quaternion.setFromUnitVectors(up, dir);
      d.updateMatrix();
      sIm.setMatrixAt(i * 3 + j, d.matrix);
    }
  });
  g.add(noShadow(aIm), noShadow(sIm));
  return g;
}

/** Sansevieria "Laurentii" leaf texture: banded green with yellow margins. */
function snakeLeafTexture() {
  return canvasTex(128, 512, (c) => {
    const base = c.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, "#2a5a34");
    base.addColorStop(1, "#1d4528");
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 512);
    // zig-zag cross bands
    for (let y = 0; y < 512; y += 9 + Math.random() * 10) {
      c.strokeStyle = Math.random() < 0.5 ? `rgba(120,165,110,${0.25 + Math.random() * 0.25})` : `rgba(10,35,18,${0.3 + Math.random() * 0.3})`;
      c.lineWidth = 2 + Math.random() * 4;
      c.beginPath();
      for (let x = 0; x <= 128; x += 8) {
        const yy = y + Math.sin(x / 9 + y) * 3 + (Math.random() - 0.5) * 2;
        if (x === 0) c.moveTo(x, yy);
        else c.lineTo(x, yy);
      }
      c.stroke();
    }
    // golden margins
    for (const x0 of [0, 128 - 13]) {
      const m = c.createLinearGradient(x0, 0, x0 + 13, 0);
      const outer = x0 === 0;
      m.addColorStop(outer ? 0 : 1, "rgba(214,196,92,1)");
      m.addColorStop(outer ? 0.7 : 0.3, "rgba(196,184,86,0.85)");
      m.addColorStop(outer ? 1 : 0, "rgba(196,184,86,0)");
      c.fillStyle = m;
      c.fillRect(x0, 0, 13, 512);
    }
  });
}

/** One thick, U-folded sword leaf. Base at the origin, growing +y, curving toward +z. */
function swordLeaf(h: number, w: number, bend: number) {
  const ST = 28;
  const SS = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= ST; i++) {
    const t = i / ST;
    const width = w * (t < 0.15 ? 0.5 + (t / 0.15) * 0.5 : t < 0.6 ? 1 : Math.max(0, 1 - ((t - 0.6) / 0.4) ** 1.7));
    const y = h * t;
    const zb = bend * h * t * t;
    for (let j = 0; j <= SS; j++) {
      const s = (j / SS) * 2 - 1;
      pos.push(s * width * 0.5, y, zb - s * s * width * 0.22);
      uv.push(j / SS, t);
    }
  }
  for (let i = 0; i < ST; i++)
    for (let j = 0; j < SS; j++) {
      const a = i * (SS + 1) + j;
      const b = a + SS + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Floor-standing snake plant in a matte ceramic planter. */
export function buildSnakePlant() {
  const g = new THREE.Group();
  const v2 = (x: number, y: number) => new THREE.Vector2(x, y);
  const ceramic = new THREE.MeshStandardMaterial({ map: noiseTex("#2b2d33", "rgba(255,255,255,A)", 500), roughness: 0.78, metalness: 0.05 });
  g.add(
    mesh(
      new THREE.LatheGeometry([v2(0, 0), v2(0.1, 0), v2(0.104, 0.006), v2(0.128, 0.3), v2(0.131, 0.322), v2(0.125, 0.324), v2(0.121, 0.31), v2(0, 0.31)], 64),
      ceramic,
    ),
  );
  // soil + bark mulch
  g.add(mesh(new THREE.CircleGeometry(0.121, 40), new THREE.MeshStandardMaterial({ color: 0x23170f, roughness: 1 }), 0, 0.305, 0).rotateX(-Math.PI / 2));
  const bark = new THREE.MeshStandardMaterial({ color: 0x5a3b26, roughness: 0.95 });
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.11;
    const chip = mesh(new THREE.BoxGeometry(0.012 + Math.random() * 0.01, 0.003, 0.008 + Math.random() * 0.006), bark, Math.cos(a) * r, 0.307, Math.sin(a) * r);
    chip.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, (Math.random() - 0.5) * 0.4);
    g.add(chip);
  }
  // leaves in three clumps
  const leafMat = new THREE.MeshStandardMaterial({ map: snakeLeafTexture(), roughness: 0.42, metalness: 0, side: THREE.DoubleSide });
  const clumps = [[0, 0], [0.04, 0.035], [-0.045, 0.02]];
  let n = 0;
  for (const [cx, cz] of clumps) {
    const count = 5 + (n++ % 2);
    for (let i = 0; i < count; i++) {
      const h = 0.38 + Math.random() * 0.36;
      const leaf = mesh(swordLeaf(h, 0.045 + Math.random() * 0.02, 0.05 + Math.random() * 0.12), leafMat);
      const pivot = new THREE.Group();
      pivot.position.set(cx + (Math.random() - 0.5) * 0.02, 0.3, cz + (Math.random() - 0.5) * 0.02);
      pivot.rotation.y = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      leaf.rotation.set(0.04 + Math.random() * 0.2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.12);
      leaf.position.z = 0.008;
      pivot.add(leaf);
      g.add(pivot);
    }
  }
  return g;
}

// ───────────────────────────── iPhone 15 Pro Max ─────────────────────────────

/** iPhone 15 Pro Max (159.9 × 76.7 × 8.25 mm), Black Titanium, lying face-down. */
export function buildIPhone() {
  const W = 0.0767;
  const L = 0.1599;
  const T = 0.00825;
  const R = 0.0118;
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2 + R, -L / 2);
  shape.lineTo(W / 2 - R, -L / 2);
  shape.quadraticCurveTo(W / 2, -L / 2, W / 2, -L / 2 + R);
  shape.lineTo(W / 2, L / 2 - R);
  shape.quadraticCurveTo(W / 2, L / 2, W / 2 - R, L / 2);
  shape.lineTo(-W / 2 + R, L / 2);
  shape.quadraticCurveTo(-W / 2, L / 2, -W / 2, L / 2 - R);
  shape.lineTo(-W / 2, -L / 2 + R);
  shape.quadraticCurveTo(-W / 2, -L / 2, -W / 2 + R, -L / 2);
  const bevel = 0.0012;
  const body = new THREE.ExtrudeGeometry(shape, { depth: T - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 12 });
  body.translate(0, 0, bevel);
  body.rotateX(-Math.PI / 2); // depth → +y, phone top → -z
  const backGlass = new THREE.MeshPhysicalMaterial({ color: 0x2b2c30, roughness: 0.55, metalness: 0.1, clearcoat: 0.3, clearcoatRoughness: 0.6 });
  const titanium = new THREE.MeshStandardMaterial({ map: brushed("#3a3b3f"), roughness: 0.32, metalness: 0.95 });
  g.add(new THREE.Mesh(body, [backGlass, titanium]));

  // camera plateau (top-left of the back)
  const topY = T;
  const plateS = 0.0365;
  const plate = new THREE.Shape();
  const pr = 0.0075;
  plate.moveTo(-plateS / 2 + pr, -plateS / 2);
  plate.lineTo(plateS / 2 - pr, -plateS / 2);
  plate.quadraticCurveTo(plateS / 2, -plateS / 2, plateS / 2, -plateS / 2 + pr);
  plate.lineTo(plateS / 2, plateS / 2 - pr);
  plate.quadraticCurveTo(plateS / 2, plateS / 2, plateS / 2 - pr, plateS / 2);
  plate.lineTo(-plateS / 2 + pr, plateS / 2);
  plate.quadraticCurveTo(-plateS / 2, plateS / 2, -plateS / 2, plateS / 2 - pr);
  plate.lineTo(-plateS / 2, -plateS / 2 + pr);
  plate.quadraticCurveTo(-plateS / 2, -plateS / 2, -plateS / 2 + pr, -plateS / 2);
  const plateGeo = new THREE.ExtrudeGeometry(plate, { depth: 0.0008, bevelEnabled: true, bevelThickness: 0.0003, bevelSize: 0.0003, bevelSegments: 2 });
  plateGeo.rotateX(-Math.PI / 2);
  const pcx = -W / 2 + 0.0035 + plateS / 2;
  const pcz = -L / 2 + 0.0035 + plateS / 2;
  g.add(mesh(plateGeo, new THREE.MeshPhysicalMaterial({ color: 0x232427, roughness: 0.18, clearcoat: 1 }), pcx, topY, pcz));
  const plateTop = topY + 0.0011;
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x2f3034, roughness: 0.25, metalness: 1 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x07080d, roughness: 0.05, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, sheen: 1, sheenColor: new THREE.Color(0x3a4cff) });
  const lens = (x: number, z: number) => {
    g.add(mesh(new THREE.CylinderGeometry(0.0074, 0.0078, 0.0024, 40), ringMat, pcx + x, plateTop + 0.0012, pcz + z));
    g.add(noShadow(mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0004, 40), lensMat, pcx + x, plateTop + 0.0026, pcz + z)));
    g.add(noShadow(mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0002, 24), new THREE.MeshPhysicalMaterial({ color: 0x1a2a6a, roughness: 0, clearcoat: 1 }), pcx + x, plateTop + 0.0029, pcz + z)));
  };
  lens(-0.0085, -0.0085); // main
  lens(-0.0085, 0.0085); // ultra wide
  lens(0.0085, 0); // 5× telephoto
  // flash + LiDAR
  g.add(noShadow(mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0003, 20), new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.3 }), pcx + 0.0095, plateTop + 0.0002, pcz - 0.0105)));
  g.add(noShadow(mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.0003, 20), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.2 }), pcx + 0.0095, plateTop + 0.0002, pcz + 0.0105)));
  // centred logo (polished)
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
  const logo = noShadow(mesh(new THREE.PlaneGeometry(0.014, 0.014), new THREE.MeshStandardMaterial({ color: 0x4a4b50, roughness: 0.1, metalness: 1, alphaMap: new THREE.CanvasTexture(logoC), transparent: true }), 0, topY + 0.00005, 0.004));
  logo.rotation.x = -Math.PI / 2;
  g.add(logo);
  // side buttons: action + volume (left), side button (right)
  const btn = (x: number, z: number, len: number) => g.add(mesh(new RoundedBoxGeometry(0.0012, 0.0028, len, 2, 0.0005), titanium, x, T / 2, z));
  btn(-W / 2 - 0.0004, -0.047, 0.008);
  btn(-W / 2 - 0.0004, -0.03, 0.013);
  btn(-W / 2 - 0.0004, -0.012, 0.013);
  btn(W / 2 + 0.0004, -0.024, 0.02);
  return g;
}
