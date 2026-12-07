// "Why He Froze His Own Attic" (p18, 2026-12-06, master prompt v38). ONE set file, two zones far apart (local metres, y up):
//  THE STREET (around the origin, FROSTBITE LANE): the street runs along x (z 9..15), north sidewalk z 7..9.
//   THE HERO'S HOUSE (narrow, tall, blue) x 2..8, z -7..0, ridge along z at x 5 (a steep 47 deg gable facing the street, +z).
//     Its ATTIC is built inside it (floor = the wall top FZ.HW): rafters, the front gable vent (louvers open with c.ventO), the
//     floor hatch (FZ.HATCH), joists filled with PINK CLOUD rolls (c.insul 0..1), the roll stack with its 30 ROLLS tag, the caged
//     bulb, a king post with the thermometer, the frozen web with two spiders in scarves (FZ.WEB). Frost grows with c.frostA.
//     Outside: the ladder at the front gable (FZ.LADDER), soffit vents under the west eave that pop open (c.soffit 0..12).
//   THE NEIGHBOUR'S HOUSE (wide, low, yellow) x -12..-4.2, z -8..0, ridge along z at x -8.1; its EAST eave (FZ.NEX, FZ.NEY) runs
//     over the side driveway where the red BIGHORN pickup parks (FZ.TRUCK). His KITCHEN is the back-east room (x -8..-4.2,
//     z -8..-3.6): side door on the east wall (FZ.DOOR_N), the east window, the round wall thermostat, the radiator, the table
//     with the soup under the hanging ceiling light, the stove, the wall clock, the cat. His ATTIC above it: tomato planters,
//     the hot-air duct, the thermometer, a desk fan, a grow lamp. The roof snow melts from below (c.meltN), steams (c.steamN),
//     the rear sheet slides off (c.slideN); icicles grow on the east eave (c.iceN), the ice dam builds (c.damN), the slab over
//     the cab falls (c.slab), the rest of the dam and the gutter crash down (c.drop), the cab crushes (c.crush 0..2).
//   Between them the picket fence at x 0.75; the streetlight (FZ.LAMP) by the driveway; mailboxes, the snow stake (3 FT), the
//   kids' SNOWMAN, the lawn chair. Across the street (south) granny's house and five more; pines, hills, a water tower, the storm.
//  THE SLICES (x 300..340): two dollhouse cutaways of the houses (the mechanism world), cut face at z 0, camera on +z.
//   SL_H (x 300): the hero's house: a warm living room under a thick pink layer, a frosty attic, even snow, no icicles.
//   SL_N (x 330): the neighbour's: the kitchen (table, soup, the light) under a thin layer, a hot attic with tomatoes, snow
//     melting from below, the meltwater run (c.drop1 0..1 one drop down the deck), the ice dam (c.damS), the pond behind it
//     (c.pond), the leak path under the shingles into the light (c.leak 0..1), the brass key on its red string (c.keyT).
import * as THREE from "three";
import { ctex } from "../paint";
import { glow, mist } from "../setkit";
import { NOINK } from "../ink";
import { phModel, type PhModel } from "../ph";
import { MB, TAU, cl, sm, hsh, col, mat, cylM, signTex, signBoard } from "./mailkit";
import { pickup } from "./pickup";
import { snowfall } from "./snowkit";
import type { SetDef, V3 } from "./types";

// ---------------------------------------------------------------- layout ----------------------------------------------------------------
const HX0 = 2.0, HX1 = 8.0, HZ0 = -7.0, HZ1 = 0.0, HFL = 0.35, HW = 3.3, HRISE = 3.2, HOV = 0.45, HXR = 5.0;
const NX0 = -12.0, NX1 = -4.2, NZ0 = -8.0, NZ1 = 0.0, NFL = 0.3, NW = 3.4, NRISE = 2.4, NOV = 1.1, NXR = -8.1;
const NEX = NX1 + NOV, NEY = NW - (NRISE * NOV) / ((NX1 - NX0) / 2);
const HEY = HW - (HRISE * HOV) / ((HX1 - HX0) / 2);
export const FZ = {
  HX0, HX1, HZ0, HZ1, HFL, HW, HRISE, HXR, NX0, NX1, NZ0, NZ1, NFL, NW, NRISE, NXR, NEX, NEY, HEY,
  VENT: [HXR, 4.72, 0.0] as V3,                 // the front gable vent's centre (outer face z 0)
  LADDER_FOOT: [5.55, 0, 1.5] as V3, LADDER_TOP: [5.55, 4.3, 0.1] as V3,
  HERO_LADDER: [5.2, 3.05, 0.78] as V3,         // the hero's feet on the ladder (facing -z), fan held at the vent
  HATCH: [HXR, HW, -5.4] as V3,                 // the attic hatch centre (0.76 m square)
  WEB: [2.75, HW + 0.62, -0.35] as V3,          // the frozen web in the front-west corner of the attic
  STACK: [6.4, HW, -6.1] as V3,                 // the PINK CLOUD roll stack
  BULB: [HXR, HW + 2.25, -3.2] as V3,
  THERMO_H: [HXR, HW + 1.15, -3.55] as V3,      // the attic thermometer (on the king post, facing +z)
  KITCHEN: { x0: -8.0, x1: NX1, z0: NZ0, z1: -3.6 },
  TABLE: [-5.6, NFL, -5.9] as V3, LIGHT: [-5.85, NW - 0.62, -5.9] as V3, SOUP: [-5.85, NFL + 0.8, -5.9] as V3, SEAT_N: [-6.4, NFL, -5.9] as V3,
  THERMOSTAT: [NX1 - 0.09, NFL + 1.5, -5.25] as V3, CLOCK_K: [-7.92, NFL + 2.25, -5.9] as V3, WIN_N: [NX1, NFL + 1.65, -4.4] as V3,
  DOOR_N: [NX1, NFL, -7.05] as V3,               // the side door (east wall), the mailman's door
  N_ATTIC: { x0: NX0, x1: NX1, z0: NZ0, z1: NZ1, y: NW },
  TOMATO: [-8.1, NW, -4.0] as V3, DUCT: [-6.0, NW, -2.6] as V3, THERMO_N: [-8.1, NW + 1.3, -6.6] as V3,
  TRUCK: [-2.15, 0, -2.6] as V3,                // the pickup's parked spot (nose toward the house: forward = -z)
  CAB_Z: -2.72,                                  // the cab's centre z when parked (cab roof ~1.86 m)
  PORCH_CLOCK: [-8.1, NW + 0.55, 0.08] as V3, PORCH: [-10.2, NFL + 0.1, 0.9] as V3,
  FENCE_X: 0.75, LAMP: [0.25, 0, 7.45] as V3, CHAIR: [-1.25, 0, 2.9] as V3,
  SNOWMAN: [2.3, 0, 2.7] as V3, STAKE: [8.35, 0, 6.9] as V3, MAIL_H: [7.55, 0, 6.9] as V3, MAIL_N: [-0.7, 0, 6.9] as V3,
  HERO_WALK: [3.2, 0, 2.6] as V3,                // where he shovels his front walk
  GRANNY: [-1.8, 0, 16.6] as V3,
  // the slices
  SLH: [300, 0, 0] as V3, SLN: [330, 0, 0] as V3,
};
const WT = 0.14;
/** an extrusion WITH its two lids: three r175 builds no lids when bevelEnabled is false (every flat gable came out see-through) */
const extr = (shp: THREE.Shape, depth: number) => new THREE.ExtrudeGeometry(shp, { depth, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0, bevelSegments: 1 });

export const frost = (): SetDef => {
  const root = new THREE.Group(); root.name = "frost";
  const mb = new MB();
  const sp = (a: V3, b: V3, m: THREE.Material, B: MB = mb) => B.span([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])], m);
  const add = <T extends THREE.Object3D>(o: T, p: V3, yaw = 0, parent: THREE.Object3D = root): T => { o.position.set(...p); o.rotation.y = yaw; parent.add(o); return o; };
  const ph = (n: PhModel, p: V3, yaw = 0, o: { h?: number; s?: number; filt?: string; env?: number; noCast?: boolean } = {}, parent: THREE.Object3D = root) => add(phModel(n, { center: true, ...o }), p, yaw, parent);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: V3, parent: THREE.Object3D = root, cast = true) => { const me = new THREE.Mesh(g, m); me.position.set(...p); me.castShadow = cast; me.receiveShadow = true; parent.add(me); return me; };

  // ================================================================ MATERIALS ================================================================
  // v38 CLEAN snow: the photo snow's albedo read as grey grit and its drifts as rocks: keep only a soft normal for surface shape,
  // a clean bright white with a faint cool glow so banks never go stone-grey in shade
  const snowM = (mat("snow_02", 2.4, "#ffffff", { rough: 0.8, env: 1.0, nor: 0.3 }) as THREE.MeshStandardMaterial).clone();
  snowM.map = null; snowM.aoMap = null; snowM.color.set("#f5f8fd"); snowM.emissive.set("#dbe5f3"); snowM.emissiveIntensity = 0.14; snowM.needsUpdate = true;
  // clean roof snow (v38 CLEAN: no grey speckle): a smooth white with a faint cool glow so it never goes grey in shade
  const snowRoof = new THREE.MeshStandardMaterial({ color: "#f8fbff", roughness: 0.72, envMapIntensity: 0.9, emissive: "#dfe8f6", emissiveIntensity: 0.1 });
  const road = mat("asphalt_snow", 3.0, "#e8ecf4", { rough: 0.8 }), walk = mat("concrete_pavement", 1.2, "#d6dae2"), drive = mat("concrete_pavement", 1.6, "#c8ccd4");
  const clap = (key: string, base: string, line = 0.32) => {
    const tex = ctex("fzClap_" + key, 512, 512, (g, r) => {
      g.fillStyle = base; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 16; i++) { const y = i * 32; const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(0.75, "rgba(0,0,0,0)"); gr.addColorStop(0.9, "rgba(0,0,0,0.10)"); gr.addColorStop(1, `rgba(0,0,0,${line})`);
        g.fillStyle = gr; g.fillRect(0, y, 512, 32); }
      for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${0.012 + r() * 0.025})`; g.fillRect(r() * 512, r() * 512, 6 + r() * 40, 1); } });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1 / 1.92, 1 / 1.92); tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, envMapIntensity: 0.6 });
  };
  const sideH = clap("hero", "#4f7fc0"), sideN = clap("nbr", "#f0c450");
  const sideOthers = [clap("w", "#ece6da"), clap("g", "#8fb88a"), clap("r", "#d8877a"), clap("p", "#a8a2d6"), clap("t", "#7fc0b8"), clap("o", "#e8a45c")];
  const trim = col("#f6f4ee", 0.55), trimDark = col("#2c3448", 0.6);
  const shingleTex = (key: string, base: string, edge: string) => { const t = ctex("fzShingle_" + key, 512, 512, (g, r) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++) { const y = row * 32, off = (row % 2) * 24;
      for (let i = -1; i < 12; i++) { const x = i * 48 + off; const l = 0.88 + r() * 0.2; g.fillStyle = `rgba(${Math.round(255 * l)},${Math.round(255 * l)},${Math.round(255 * l)},0.08)`; g.fillRect(x + 2, y, 44, 30); g.fillStyle = edge; g.fillRect(x, y, 2, 30); }
      g.fillStyle = edge; g.fillRect(0, y + 29, 512, 3); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 1.6, 1 / 1.6); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const roofH = new THREE.MeshStandardMaterial({ map: shingleTex("h", "#4a4e5c", "#2a2c36"), roughness: 0.85 });
  const roofN = new THREE.MeshStandardMaterial({ map: shingleTex("n", "#7a4a3a", "#4a2a22"), roughness: 0.85 });
  const roofWet = new THREE.MeshStandardMaterial({ map: shingleTex("nw", "#5a3428", "#2e1a14"), roughness: 0.3, envMapIntensity: 1.4 });
  const roofO = new THREE.MeshStandardMaterial({ map: shingleTex("o", "#5c6070", "#363844"), roughness: 0.85 });
  const raftM = mat("rough_wood", 0.9, "#c89a66"), deckIn = mat("roof_planks", 1.2, "#b88a5a"), joistM = mat("rough_wood", 0.9, "#d2a670");
  const pinkTex = ctex("fzPink", 256, 256, (g, r) => { g.fillStyle = "#f2a2b4"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(255,220,228,${0.25 + r() * 0.3})` : `rgba(200,110,130,${0.12 + r() * 0.15})`; g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 7, 0, TAU); g.fill(); } });
  pinkTex.wrapS = pinkTex.wrapT = THREE.RepeatWrapping; pinkTex.repeat.set(1 / 0.5, 1 / 0.5);
  const pinkM = new THREE.MeshStandardMaterial({ map: pinkTex, roughness: 0.95, envMapIntensity: 0.5 });
  const iceM = new THREE.MeshStandardMaterial({ color: "#dff2ff", roughness: 0.08, metalness: 0.0, transparent: true, opacity: 0.82, envMapIntensity: 2.0, emissive: "#6a8cb0", emissiveIntensity: 0.18 });
  // v38 CLEAN frost: a soft white bloom with a few big, crisp six-armed crystals (the old 1600 random scratches read as noise)
  const frostTex = ctex("fzFrost", 256, 256, (g, r) => { g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 12; i++) { const x = r() * 256, y = r() * 256, R = 40 + r() * 60, gr = g.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(244,250,255,${0.35 + r() * 0.2})`); gr.addColorStop(1, "rgba(244,250,255,0)"); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
    g.strokeStyle = "rgba(250,253,255,0.9)"; g.lineCap = "round";
    for (let i = 0; i < 5; i++) { const x = 28 + r() * 200, y = 28 + r() * 200, L = 14 + r() * 12, a0 = r(); g.lineWidth = 2.2;
      for (let k = 0; k < 6; k++) { const a = a0 + (k * TAU) / 6, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
        for (const s of [-1, 1]) { const mx = x + Math.cos(a) * L * 0.6, my = y + Math.sin(a) * L * 0.6, b = a + s * 0.7; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(b) * L * 0.35, my + Math.sin(b) * L * 0.35); g.stroke(); } } } });
  frostTex.wrapS = frostTex.wrapT = THREE.RepeatWrapping;
  const glassDark = new THREE.MeshStandardMaterial({ color: "#2a3650", roughness: 0.05, metalness: 0.2, envMapIntensity: 1.5 });
  const wood = mat("weathered_planks", 1.0, "#a87a52");
  const chrome = col("#dfe4ea", 0.16, 1.0, 1.3), steel = col("#b8bec6", 0.3, 0.9, 1.2), blackM = col("#22242a", 0.5);

  // ================================================================ GROUND ================================================================
  mb.span([-48, -0.05, -40], [48, 0, 7], snowM);
  mb.span([-48, -0.05, 7], [48, 0.06, 9], walk);
  mb.span([-48, -0.05, 9], [48, 0.01, 15], road);
  mb.span([-48, -0.05, 15], [48, 0.06, 17], walk);
  mb.span([-48, -0.05, 17], [48, 0, 50], snowM);
  sp([-3.6, 0, -8.2], [-0.2, 0.012, 7], drive);                         // the neighbour's side driveway
  sp([2.7, 0, 0.6], [3.7, 0.014, 7], walk);                             // the hero's front walk
  const bank = new THREE.SphereGeometry(1, 16, 9, 0, TAU, 0, Math.PI / 2);
  for (let i = 0; i < 36; i++) { const x = -44 + i * 2.5 + (hsh(i, 3) - 0.5); if (x > -4 && x < 0) continue; for (const z of [9.15, 14.85]) mb.add(bank, snowM, [x, 0, z], [0, hsh(i, z) * 3, 0], [1.4 + hsh(i, 5) * 0.8, 0.32 + hsh(i, 7) * 0.22, 0.55]); }
  for (let i = 0; i < 22; i++) { const x = -40 + hsh(i, 11) * 80, z = -30 + hsh(i, 13) * 22; if (x > -13 && x < 9 && z > -9) continue; mb.add(bank, snowM, [x, 0, z], [0, i, 0], [1 + hsh(i, 2), 0.16 + hsh(i, 4) * 0.2, 0.8 + hsh(i, 6)]); }
  // the deep drifts of the morning after (c.deep scales them up out of the ground)
  const deepG = new THREE.Group(); root.add(deepG);
  { const b2 = new MB(); for (let i = 0; i < 30; i++) { const x = -30 + hsh(i, 41) * 60, z = hsh(i, 43) < 0.55 ? 1 + hsh(i, 45) * 6 : 17.5 + hsh(i, 47) * 6; if (x > -3.7 && x < -0.1 && z < 9) continue; if (x > 2.6 && x < 3.8 && z < 7) continue;
      b2.add(bank, snowM, [x, 0, z], [0, i, 0], [1.2 + hsh(i, 49) * 1.4, 0.55 + hsh(i, 51) * 0.35, 0.9 + hsh(i, 53)]); }
    b2.add(bank, snowM, [8.3, 0, 6.95], [0, 0.7, 0], [1.6, 0.92, 1.4]);   // the drift round the snow stake and the mailbox: snow right up to the 3 FT mark
    b2.add(bank, snowM, [1.35, 0, -0.1], [0, 0.4, 0], [0.95, 1.35, 0.7]); b2.add(bank, snowM, [2.4, 0, -0.25], [0, 1.1, 0], [0.8, 1.15, 0.65]);   // the snow wall he shovels against (behind him, against the house)
    b2.flush(deepG); }

  // ================================================================ A SIMPLE HOUSE (others along the street) ================================================================
  const simpleHouse = (x0: number, x1: number, z0: number, z1: number, side: THREE.Material, facing: 1 | -1, rise = 1.6, h = 3.0, roof = roofO) => {
    const zm = (z0 + z1) / 2, hd = (z1 - z0) / 2, ov = 0.45, runO = hd + ov, L = Math.hypot(runO, (rise * runO) / hd), a = Math.atan2(rise, hd), cy = h + rise - (rise * runO) / (2 * hd);
    sp([x0, 0, z0], [x1, h, z1], side);
    for (const s of [-1, 1]) {
      mb.add(new THREE.BoxGeometry(x1 - x0 + 0.8, 0.08, L), roof, [(x0 + x1) / 2, cy, zm + s * (runO / 2)], [s * a, 0, 0]);
      mb.add(new THREE.BoxGeometry(x1 - x0 + 0.7, 0.16, L * 0.96), snowRoof, [(x0 + x1) / 2, cy + 0.1 * Math.cos(a), zm + s * (runO / 2) + s * 0.1 * Math.sin(a)], [s * a, 0, 0]);
    }
    for (const x of [x0, x1]) { const shp = new THREE.Shape([new THREE.Vector2(z0 - zm, 0), new THREE.Vector2(z1 - zm, 0), new THREE.Vector2(0, rise)]);
      const eg = extr(shp, 0.14); eg.rotateY(Math.PI / 2); mb.add(eg, side, [x - 0.07, h, zm]); }
    const fz = facing > 0 ? z1 : z0, cx = (x0 + x1) / 2;
    sp([cx - 0.45, 0.2, fz - 0.03], [cx + 0.45, 2.25, fz + 0.03 * facing + 0.02], col(["#7a3a2a", "#2a4a5a", "#3a5a2a"][Math.floor(hsh(x0, 2) * 3)], 0.6));
    sp([cx - 1.4, 0, fz], [cx + 1.4, 0.22, fz + facing * 1.3], wood);
    const win: [number, number][] = [];
    for (const wx of [x0 + 1.2, x1 - 1.2]) { win.push([wx, fz]); sp([wx - 0.62, 1.05, fz - 0.04], [wx + 0.62, 2.15, fz + 0.04], trim); }
    sp([x1 - 1.6, h + 0.5, zm - 0.5], [x1 - 1.0, h + rise + 0.4, zm + 0.1], mat("red_brick_03", 0.6, "#a85a48"));
    return win;
  };
  const glowWins: { m: THREE.Mesh; order: number }[] = [];
  const glowPane = (p: V3, w: number, h: number, yaw: number, order: number, color = "#ffcf80") => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })); m.position.set(...p); m.rotation.y = yaw; m.layers.set(NOINK); root.add(m); glowWins.push({ m, order }); return m;
  };
  let wo = 0;
  for (const [x0, x1, si, rise] of [[12, 19, 0, 1.7], [21, 27, 1, 1.4], [-20, -14, 2, 1.6], [-28, -22, 3, 1.5], [30, 36, 4, 1.6], [-36, -30, 5, 1.4]] as [number, number, number, number][])
    for (const [wx, fz] of simpleHouse(x0, x1, -7, -1, sideOthers[si], 1, rise)) glowPane([wx, 1.6, fz + 0.06], 1.16, 1.02, 0, wo++);
  for (const [x0, x1, si, rise] of [[-6, 2, 0, 1.7], [4, 11, 3, 1.5], [13, 20, 5, 1.6], [-14, -8, 1, 1.5], [-23, -16, 4, 1.7], [22, 29, 2, 1.4]] as [number, number, number, number][])
    for (const [wx, fz] of simpleHouse(x0, x1, 18, 25, sideOthers[si], -1, rise)) glowPane([wx, 1.6, fz - 0.06], 1.16, 1.02, Math.PI, wo++);
  // granny's porch light + a wreath on her door
  mb.add(new THREE.TorusGeometry(0.2, 0.06, 8, 20), col("#2e6a3a", 0.8), [-2.0, 1.65, 17.94]);

  // ================================================================ THE HERO'S HOUSE ================================================================
  type Hole = { axis: "x" | "z"; at: number; a0: number; a1: number; y0: number; y1: number };
  /** a wall along an axis with rectangular holes, both faces in the same material (inner faces get `inner` if given) */
  const wallH = (axis: "x" | "z", at: number, a0: number, a1: number, y0: number, y1: number, side: THREE.Material, holes: Hole[], B: MB = mb) => {
    const hs = holes.filter((h) => h.axis === axis && Math.abs(h.at - at) < 0.01).sort((p, q) => p.a0 - q.a0);
    const span = (u0: number, u1: number, v0: number, v1: number) => { if (u1 - u0 < 0.01 || v1 - v0 < 0.01) return; if (axis === "x") B.span([at - WT / 2, v0, u0], [at + WT / 2, v1, u1], side); else B.span([u0, v0, at - WT / 2], [u1, v1, at + WT / 2], side); };
    let u = a0;
    for (const h of hs) { span(u, h.a0, y0, y1); span(h.a0, h.a1, y0, h.y0); span(h.a0, h.a1, h.y1, y1); u = h.a1;
      if (axis === "z") { sp([h.a0 - 0.08, h.y1, at - 0.1], [h.a1 + 0.08, h.y1 + 0.08, at + 0.1], trim, B); if (h.y0 > 0.5) sp([h.a0 - 0.08, h.y0 - 0.06, at - 0.1], [h.a1 + 0.08, h.y0, at + 0.1], trim, B);
        for (const a of [h.a0 - 0.08, h.a1]) sp([a, h.y0, at - 0.1], [a + 0.08, h.y1, at + 0.1], trim, B); }
      else { sp([at - 0.1, h.y1, h.a0 - 0.08], [at + 0.1, h.y1 + 0.08, h.a1 + 0.08], trim, B); if (h.y0 > 0.5) sp([at - 0.1, h.y0 - 0.06, h.a0 - 0.08], [at + 0.1, h.y0, h.a1 + 0.08], trim, B);
        for (const a of [h.a0 - 0.08, h.a1]) sp([at - 0.1, h.y0, a], [at + 0.1, h.y1, a + 0.08], trim, B); } }
    span(u, a1, y0, y1);
  };
  /** a gable triangle (ridge along z, triangle in the x-y plane at z) with a rectangular hole */
  const gableZ = (zAt: number, x0: number, x1: number, yb: number, rise: number, side: THREE.Material, hole?: { x0: number; x1: number; y0: number; y1: number }, B: MB = mb, depth = WT, zOff = -WT / 2) => {
    // built from hole-free polygons (a shape with a hole came out with inverted caps: the gable was invisible from outside)
    const xm = (x0 + x1) / 2, hw = (x1 - x0) / 2, w = (y: number) => hw * (1 - y / rise);
    const poly = (pts: [number, number][]) => { const shp = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); B.add(extr(shp, depth), side, [xm, yb, zAt + zOff]); };
    if (!hole) { poly([[-hw, 0], [hw, 0], [0, rise]]); return; }
    const h0 = hole.y0 - yb, h1 = hole.y1 - yb, hx0 = hole.x0 - xm, hx1 = hole.x1 - xm;
    poly([[-hw, 0], [hw, 0], [w(h0), h0], [-w(h0), h0]]);
    poly([[-w(h0), h0], [hx0, h0], [hx0, h1], [-w(h1), h1]]);
    poly([[hx1, h0], [w(h0), h0], [w(h1), h1], [hx1, h1]]);
    poly([[-w(h1), h1], [w(h1), h1], [0, rise]]);
  };
  /** a roof with the ridge along z: two planes, returns the plane meshes' params */
  const roofZ = (x0: number, x1: number, z0: number, z1: number, wallTop: number, rise: number, ov: number, ovEnd: number, m: THREE.Material, inner: THREE.Material, B: MB = mb) => {
    const xm = (x0 + x1) / 2, hw = (x1 - x0) / 2, a = Math.atan2(rise, hw), runO = hw + ov, L = Math.hypot(runO, (rise * runO) / hw), Lz = z1 - z0 + 2 * ovEnd;
    const planes: { s: number; cx: number; cy: number; a: number; L: number; Lz: number; zm: number }[] = [];
    for (const s of [-1, 1]) {
      const cx = xm + s * (runO / 2), cy = wallTop + rise - (rise * runO) / (2 * hw);
      B.add(new THREE.BoxGeometry(L, 0.07, Lz), m, [cx + s * 0.035 * Math.sin(a), cy + 0.035 * Math.cos(a), (z0 + z1) / 2], [0, 0, -s * a]);
      B.add(new THREE.BoxGeometry(L, 0.03, Lz), inner, [cx - s * 0.02 * Math.sin(a), cy - 0.02 * Math.cos(a), (z0 + z1) / 2], [0, 0, -s * a]);   // the deck boards' underside (seen from the attic)
      // fascia board at the eave
      const ex = xm + s * runO, ey = wallTop - (rise * ov) / hw;
      B.add(new THREE.BoxGeometry(0.05, 0.2, Lz), trim, [ex + s * 0.02, ey - 0.05, (z0 + z1) / 2]);
      planes.push({ s, cx, cy, a, L, Lz, zm: (z0 + z1) / 2 });
    }
    // rake boards along the gable edges
    for (const z of [z0 - ovEnd, z1 + ovEnd]) for (const s of [-1, 1]) { const cx = xm + s * (runO / 2), cy = wallTop + rise - (rise * runO) / (2 * hw);
      B.add(new THREE.BoxGeometry(L + 0.06, 0.2, 0.06), trim, [cx, cy - 0.02, z], [0, 0, -s * a]); }
    return planes;
  };
  // --- hero walls: front (z 0) with the door and a window, back, two sides; ground floor windows on the sides
  const hHoles: Hole[] = [
    { axis: "z", at: HZ1, a0: 2.75, a1: 3.65, y0: HFL, y1: HFL + 2.05 },          // front door
    { axis: "z", at: HZ1, a0: 5.9, a1: 7.2, y0: 1.2, y1: 2.35 },                  // front window
    { axis: "x", at: HX0, a0: -2.6, a1: -1.4, y0: 1.2, y1: 2.35 }, { axis: "x", at: HX0, a0: -5.6, a1: -4.4, y0: 1.2, y1: 2.35 },
    { axis: "x", at: HX1, a0: -3.6, a1: -2.4, y0: 1.2, y1: 2.35 },
  ];
  wallH("z", HZ1, HX0, HX1, 0, HW, sideH, hHoles); wallH("z", HZ0, HX0, HX1, 0, HW, sideH, hHoles);
  wallH("x", HX0, HZ0, HZ1, 0, HW, sideH, hHoles); wallH("x", HX1, HZ0, HZ1, 0, HW, sideH, hHoles);
  for (const x of [HX0, HX1]) for (const z of [HZ0, HZ1]) sp([x - 0.1, 0, z - 0.1], [x + 0.1, HW, z + 0.1], trim);
  sp([HX0, 0, HZ0], [HX1, 0.3, HZ1], col("#8a8a92", 0.9));
  const VW = 0.8, VH = 0.56, vy0 = FZ.VENT[1] - VH / 2, vy1 = FZ.VENT[1] + VH / 2;
  gableZ(HZ1, HX0, HX1, HW, HRISE, sideH, { x0: HXR - VW / 2, x1: HXR + VW / 2, y0: vy0, y1: vy1 });
  gableZ(HZ0, HX0, HX1, HW, HRISE, sideH);
  // vent frame (trim) on the front gable
  for (const [a, b] of [[[HXR - VW / 2 - 0.08, vy0 - 0.08], [HXR + VW / 2 + 0.08, vy0]], [[HXR - VW / 2 - 0.08, vy1], [HXR + VW / 2 + 0.08, vy1 + 0.08]], [[HXR - VW / 2 - 0.08, vy0], [HXR - VW / 2, vy1]], [[HXR + VW / 2, vy0], [HXR + VW / 2 + 0.08, vy1]]] as [[number, number], [number, number]][])
    sp([a[0], a[1], HZ1 - 0.09], [b[0], b[1], HZ1 + 0.1], trim);
  const heroPlanes = roofZ(HX0, HX1, HZ0, HZ1, HW, HRISE, HOV, 0.3, roofH, deckIn);
  // the louvers (5 slats) that open: each slat rotates about its long (x) axis
  const louvers: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const m = mesh(new THREE.BoxGeometry(VW - 0.02, 0.1, 0.02), trim, [HXR, vy0 + 0.06 + i * 0.105, HZ1 + 0.02]); louvers.push(m); }
  // a little brass plate on the vent (name of nothing: just a detail) and the front door details
  sp([2.75, HFL, HZ1 - 0.03], [3.65, HFL + 2.05, HZ1 + 0.03], col("#c8463a", 0.55));
  mesh(new THREE.SphereGeometry(0.035, 10, 8), col("#d2a642", 0.3, 0.8), [3.52, HFL + 1.0, HZ1 + 0.06]);
  sp([2.5, 0, HZ1], [3.9, HFL, HZ1 + 1.0], wood); sp([2.6, 0, HZ1 + 1.0], [3.8, HFL * 0.5, HZ1 + 1.3], wood);
  // glass + warm glow (downstairs is warm)
  const hGlass: [V3, number, number, number][] = [[[6.55, 1.78, HZ1 + 0.02], 1.3, 1.15, 0], [[HX0 - 0.02, 1.78, -2.0], 1.2, 1.15, -Math.PI / 2], [[HX0 - 0.02, 1.78, -5.0], 1.2, 1.15, -Math.PI / 2], [[HX1 + 0.02, 1.78, -3.0], 1.2, 1.15, Math.PI / 2]];
  for (const [p, w, h, yaw] of hGlass) { mesh(new THREE.PlaneGeometry(w, h), glassDark, p, root, false).rotation.y = yaw; glowPane([p[0] + Math.sin(yaw) * 0.01, p[1], p[2] + Math.cos(yaw) * 0.01], w * 0.96, h * 0.96, yaw, -1, "#ffc874"); }
  // hero chimney (small, a thin trail of woodsmoke: his downstairs is warm)
  sp([6.4, HW + 1.2, -5.4], [7.0, HW + HRISE + 0.6, -4.8], mat("red_brick_03", 0.6, "#9a4a3c"));
  // the soffit vents under the west eave (12 flaps that pop open, c.soffit)
  const soffit: THREE.Group[] = [];
  for (let i = 0; i < 12; i++) { const z = -6.6 + i * 0.58, g = new THREE.Group(); g.position.set(HX0 - HOV * 0.5, HEY - 0.02, z); root.add(g);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.36).translate(0.13, 0, 0), trim); flap.castShadow = true; g.add(flap); soffit.push(g);
    sp([HX0 - HOV * 0.5 - 0.02, HEY - 0.03, z - 0.2], [HX0 - HOV * 0.5 + 0.28, HEY - 0.025, z + 0.2], blackM); }
  // soffit board under the west + east eaves
  for (const s of [-1, 1]) { const ex = s < 0 ? HX0 - HOV : HX1; sp([ex, HEY - 0.02, HZ0 - 0.3], [ex + HOV, HEY + 0.02, HZ1 + 0.3], trim); }
  // gutters on both hero eaves (no icicles ever)
  for (const x of [HX0 - HOV + 0.04, HX1 + HOV - 0.04]) mesh(cylM(0.06, 0.06, HZ1 - HZ0 + 0.6, 10, true).rotateX(Math.PI / 2), col("#e8eaee", 0.4, 0.4), [x, HEY - 0.12, (HZ0 + HZ1) / 2]);

  // ---------------- THE HERO'S ATTIC (inside his roof) ----------------
  const atticG = new THREE.Group(); atticG.name = "heroAttic"; root.add(atticG);
  const ab = new MB();
  // the attic floor: ceiling boards under the joists, joists along x every 0.4 m, the floor between them (insulation fills it)
  { const cm = col("#e8e0d0", 0.9), hx0 = FZ.HATCH[0] - 0.38, hx1 = FZ.HATCH[0] + 0.38, hz0 = FZ.HATCH[2] - 0.38, hz1 = FZ.HATCH[2] + 0.38;
    sp([HX0 + 0.07, HW - 0.24, HZ0 + 0.07], [HX1 - 0.07, HW - 0.2, hz0], cm, ab); sp([HX0 + 0.07, HW - 0.24, hz1], [HX1 - 0.07, HW - 0.2, HZ1 - 0.07], cm, ab);
    sp([HX0 + 0.07, HW - 0.24, hz0], [hx0, HW - 0.2, hz1], cm, ab); sp([hx1, HW - 0.24, hz0], [HX1 - 0.07, HW - 0.2, hz1], cm, ab); }
  sp([HX0 + 0.07, HFL - 0.02, HZ0 + 0.07], [HX1 - 0.07, HFL, HZ1 - 0.07], mat("wood_floor_worn", 1.2, "#b88a5a"), ab);   // downstairs (seen through the hatch)
  { const hl = new THREE.PointLight("#ffc070", 3.0, 5, 1.5); hl.position.set(FZ.HATCH[0] + 0.6, HW - 0.9, FZ.HATCH[2] + 0.8); atticG.add(hl); }
  const JZ: number[] = []; for (let z = HZ0 + 0.25; z < HZ1 - 0.1; z += 0.4) JZ.push(z);
  for (const z of JZ) sp([HX0 + 0.07, HW - 0.2, z - 0.025], [HX1 - 0.07, HW, z + 0.025], joistM, ab);
  // the hatch frame (an opening between two joists) + its lid propped open
  const hx0 = FZ.HATCH[0] - 0.38, hx1 = FZ.HATCH[0] + 0.38, hz0 = FZ.HATCH[2] - 0.38, hz1 = FZ.HATCH[2] + 0.38;
  for (const [a, b] of [[[hx0 - 0.06, hz0 - 0.06], [hx1 + 0.06, hz0]], [[hx0 - 0.06, hz1], [hx1 + 0.06, hz1 + 0.06]], [[hx0 - 0.06, hz0], [hx0, hz1]], [[hx1, hz0], [hx1 + 0.06, hz1]]] as [[number, number], [number, number]][])
    sp([a[0], HW - 0.24, a[1]], [b[0], HW + 0.04, b[1]], joistM, ab);
  // rafters (inside the deck) every 0.6 m and the collar ties + the king post with the thermometer
  for (let z = HZ0 + 0.2; z <= HZ1 - 0.1; z += 0.6) for (const s of [-1, 1]) {
    const hw = (HX1 - HX0) / 2, a = Math.atan2(HRISE, hw), L = Math.hypot(hw, HRISE);
    ab.add(new THREE.BoxGeometry(L, 0.16, 0.05), raftM, [HXR + s * hw / 2 - s * 0.06 * Math.sin(a), HW + HRISE / 2 - 0.09 * Math.cos(a), z], [0, 0, -s * a]);
  }
  sp([HXR - 0.03, HW + HRISE - 0.1, HZ0 + 0.2], [HXR + 0.03, HW + HRISE - 0.02, HZ1 - 0.1], raftM, ab);   // the ridge board
  sp([HXR - 0.05, HW, -3.62], [HXR + 0.05, HW + HRISE - 0.1, -3.52], raftM, ab);                            // the king post
  // the gable walls' inside faces: bare sheathing boards
  gableZ(HZ1, HX0, HX1, HW, HRISE, deckIn, { x0: HXR - VW / 2, x1: HXR + VW / 2, y0: vy0, y1: vy1 }, ab, 0.01, -WT / 2 - 0.012);
  gableZ(HZ0, HX0, HX1, HW, HRISE, deckIn, undefined, ab, 0.01, WT / 2 + 0.002);
  ab.flush(atticG);
  // insulation in the bays: 16 bays, each a pink slab that fills up (c.insul) and fluffs (c.fluff)
  const bays: THREE.Mesh[] = [];
  for (let i = 0; i < JZ.length - 1; i++) { const z0 = JZ[i] + 0.025, z1 = JZ[i + 1] - 0.025, onHatch = z1 > hz0 - 0.05 && z0 < hz1 + 0.05;
    for (const [x0, x1] of onHatch ? [[HX0 + 0.1, hx0 - 0.06], [hx1 + 0.06, HX1 - 0.1]] : [[HX0 + 0.1, HX1 - 0.1]]) {
      const m = mesh(new THREE.BoxGeometry(x1 - x0, 1, z1 - z0).translate(0, 0.5, 0), pinkM, [(x0 + x1) / 2, HW - 0.2, (z0 + z1) / 2], atticG); m.scale.y = 0.001; m.userData.i = i; bays.push(m); } }
  // the roll stack (PINK CLOUD) and its tag
  const rollG = new THREE.Group(); add(rollG, FZ.STACK);
  const rollTex = ctex("fzRoll", 512, 256, (g, r) => { g.fillStyle = "#f6f2ea"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#e8467a"; g.fillRect(0, 70, 512, 116);
    g.fillStyle = "#ffffff"; g.font = "900 66px Arial Black, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PINK CLOUD", 256, 128);
    g.fillStyle = "#e8467a"; g.font = "700 30px Arial, sans-serif"; g.fillText("R-49  ATTIC BATTS", 256, 220); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.04})`; g.fillRect(r() * 512, r() * 256, 4, 2); } });
  const rollM = new THREE.MeshStandardMaterial({ map: rollTex, roughness: 0.6 });
  const rollEnd = new THREE.MeshStandardMaterial({ map: pinkTex, roughness: 0.95 });
  const rolls: THREE.Mesh[] = [];
  for (let i = 0; i < 9; i++) { const lay = i < 4 ? 0 : i < 7 ? 1 : 2, k = i < 4 ? i : i < 7 ? i - 4 : i - 7, n = lay === 0 ? 4 : lay === 1 ? 3 : 2;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 20), [rollM, rollEnd, rollEnd]); m.rotation.z = Math.PI / 2;
    m.position.set(0, 0.2 + lay * 0.36, (k - (n - 1) / 2) * 0.41); m.castShadow = true; m.receiveShadow = true; rollG.add(m); rolls.push(m); }
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshStandardMaterial({ map: signTex("fzTag", ["30 ROLLS", "DELIVERED: FROSTBITE LN"], { w: 512, h: 320, bg: "#f4e8a8", fg: "#2a2418", edge: "#c8463a", sub: 0.5, worn: false }), roughness: 0.7 }));
  tag.position.set(-0.56, 0.62, 0.1); tag.rotation.y = -Math.PI / 2; tag.rotation.z = 0.08; rollG.add(tag);
  // the bulb, the thermometer, a few boxes and the frozen web
  ph("caged_hanging_light", [FZ.BULB[0], FZ.BULB[1] - 0.25, FZ.BULB[2]], 0, { h: 0.35 }, atticG);
  const bulbL = new THREE.PointLight("#ffc070", 4.0, 9, 1.6); bulbL.position.set(FZ.BULB[0], FZ.BULB[1] - 0.35, FZ.BULB[2]); atticG.add(bulbL);
  const bulbGlow = glow(atticG, [FZ.BULB[0], FZ.BULB[1] - 0.33, FZ.BULB[2]], "#ffc070", 0.45);
  const dial = (key: string, label: string, warm: boolean) => ctex("fzDial" + key, 256, 256, (g) => {
    g.fillStyle = "#f4f0e4"; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill(); g.lineWidth = 12; g.strokeStyle = "#3a3a44"; g.stroke();
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5; g.strokeStyle = "#3a3a44"; g.lineWidth = 4; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); g.stroke(); }
    const grd = g.createLinearGradient(40, 0, 216, 0); grd.addColorStop(0, "#3a7ad8"); grd.addColorStop(1, "#e8463a"); g.strokeStyle = grd; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 78, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.fillStyle = warm ? "#c8302a" : "#2a5ab8"; g.font = "900 64px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, 128, 170); });
  const thermoDial = (key: string, label: string, warm: boolean, p: V3, yaw: number, r: number, parent: THREE.Object3D) => {
    const g = new THREE.Group(); add(g, p, yaw, parent);
    mesh(new THREE.CylinderGeometry(r, r, 0.03, 32).rotateX(Math.PI / 2), col("#c8ccd4", 0.3, 0.8), [0, 0, 0.0], g);
    const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 32), new THREE.MeshStandardMaterial({ map: dial(key, label, warm), roughness: 0.5 })); face.position.z = 0.017; g.add(face);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(r * 0.08, r * 0.75, 0.005).translate(0, r * 0.35, 0), col("#1a1a1e", 0.4)); needle.position.z = 0.022; g.add(needle);
    return { g, needle };
  };
  const thH = thermoDial("h", "-5°", false, [FZ.THERMO_H[0], FZ.THERMO_H[1], FZ.THERMO_H[2] + 0.06], 0, 0.15, atticG);
  ph("cardboard_box_01", [3.0, HW, -6.0], 0.3, { h: 0.45 }, atticG); ph("cardboard_box_01", [3.4, HW, -6.4], -0.2, { h: 0.38 }, atticG); ph("wooden_crate_01", [7.2, HW, -1.4], 0.5, { h: 0.42 }, atticG);
  ph("vintage_suitcase" as PhModel, [6.9, HW, -0.8], 0.2, { h: 0.2 }, atticG);
  // the frozen web: radial threads + spiral, glittering frost (a flat card in the corner)
  const webTex = ctex("fzWeb", 512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.strokeStyle = "rgba(236,246,255,0.95)"; g.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250); g.stroke(); }
    g.lineWidth = 2.4; for (let k = 1; k < 14; k++) { g.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * TAU, r = k * 17 + 4 * Math.sin(i * 1.7); const x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    g.fillStyle = "rgba(255,255,255,0.95)"; for (let i = 0; i < 60; i++) { const a = (i * 2.4) % TAU, r = 30 + ((i * 37) % 210); g.beginPath(); g.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 4, 0, TAU); g.fill(); } });
  const webG = new THREE.Group(); add(webG, FZ.WEB, 0, atticG);
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: webTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); w.layers.set(NOINK); w.rotation.y = 0.5; webG.add(w); }
  // frost on the attic's rafters / boards (decal planes that fade in, c.frostA)
  const frostPlanes: THREE.Mesh[] = [];
  const frostM = new THREE.MeshBasicMaterial({ map: frostTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const hw = 3, a = Math.atan2(HRISE, hw), L = Math.hypot(hw, HRISE);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, HZ1 - HZ0 - 0.3), frostM); m.position.set(HXR + s * hw / 2 - s * 0.1 * Math.sin(a), HW + HRISE / 2 - 0.12 * Math.cos(a), (HZ0 + HZ1) / 2);
    m.rotation.set(Math.PI / 2, -s * a, 0, "ZYX"); m.rotation.set(-Math.PI / 2, 0, 0); m.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -s * a); m.layers.set(NOINK); atticG.add(m); frostPlanes.push(m); }
  frostTex.repeat.set(2, 2);
  // frost crystals on nail tips (small white spikes along the rafters) that grow with c.frostA
  const nailN = 160, nails = new THREE.InstancedMesh(new THREE.ConeGeometry(0.012, 1, 5).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: "#f4faff", roughness: 0.3, emissive: "#9ab8d8", emissiveIntensity: 0.25 }), nailN);
  const nailP: { p: V3; d: V3 }[] = [];
  for (let i = 0; i < nailN; i++) { const s = i % 2 ? 1 : -1, u = hsh(i, 61) * 0.9 + 0.05, z = HZ0 + 0.3 + hsh(i, 63) * (HZ1 - HZ0 - 0.6), hw = 3, a = Math.atan2(HRISE, hw);
    const x = HXR + s * hw * (1 - u), y = HW + HRISE * u - 0.1; nailP.push({ p: [x - s * 0.08 * Math.sin(a), y - 0.08 * Math.cos(a), z], d: [-s * Math.sin(a) * 0.3, -Math.cos(a), 0] }); }
  atticG.add(nails);

  // ---------------- the ladder, the fan (held), the snowman, mailboxes, stake, fence, streetlight ----------------
  { const foot = FZ.LADDER_FOOT, top = FZ.LADDER_TOP, L = Math.hypot(top[1] - foot[1], top[2] - foot[2]), a = Math.atan2(foot[2] - top[2], top[1] - foot[1]);
    const lg = new THREE.Group(); lg.position.set(foot[0], 0, foot[2]); lg.rotation.x = -a; root.add(lg);
    const al = col("#c8ccd4", 0.35, 0.8);
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.05, L, 0.08).translate(0, L / 2, 0), al, [s * 0.24, 0, 0], lg);
    for (let i = 1; i < 14; i++) mesh(cylM(0.018, 0.018, 0.48, 8).rotateZ(Math.PI / 2), al, [0, i * (L / 14), 0], lg); }
  // the fan (the GALE FORCE 3000): a group the acts place (c.fanX..), with a spinning blade
  const fanG = new THREE.Group(); fanG.name = "fan"; root.add(fanG);
  const fanBlades = new THREE.Group();
  // p18 final: a running fan reads as a cartoon spin blur (a soft disc with three smeared arcs) plus faint blades turning ~11 deg a frame;
  // the real 76 deg a frame strobed and clean_scan flagged it as one-frame blips (frames 80-83, 525-542)
  const fanBladeMat = new THREE.MeshStandardMaterial({ color: "#e8eaee", roughness: 0.3, metalness: 0.5, transparent: true });
  const fanBlurMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0,
    map: ctex("fzFanBlur", 256, 256, (g) => { const m = 128;
      const gr = g.createRadialGradient(m, m, 8, m, m, 124); gr.addColorStop(0, "rgba(236,239,245,0.95)"); gr.addColorStop(0.7, "rgba(222,228,238,0.6)"); gr.addColorStop(1, "rgba(222,228,238,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(m, m, 124, 0, TAU); g.fill();
      for (let k = 0; k < 3; k++) { const a0 = (k / 3) * TAU, ar = g.createRadialGradient(m, m, 16, m, m, 118); ar.addColorStop(0, "rgba(255,255,255,0.0)"); ar.addColorStop(0.5, "rgba(255,255,255,0.45)"); ar.addColorStop(1, "rgba(255,255,255,0.1)");
        g.fillStyle = ar; g.beginPath(); g.moveTo(m, m); g.arc(m, m, 118, a0, a0 + 1.0); g.closePath(); g.fill(); } }) });
  const fanBlur = new THREE.Mesh(new THREE.CircleGeometry(0.27, 48), fanBlurMat);
  { const red = col("#d8322a", 0.35, 0.3), dark = col("#26282e", 0.5);
    mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 32), red, [0, 0, 0], fanG);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; mesh(new THREE.BoxGeometry(0.008, 0.6, 0.008), dark, [0, 0, 0.04], fanG).rotation.z = a; }
    mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 20).rotateX(Math.PI / 2), red, [0, 0, -0.12], fanG);
    fanG.add(fanBlades);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.01).translate(0, 0.14, 0), fanBladeMat); b.rotation.z = (i / 3) * TAU; b.rotation.y = 0.35; b.castShadow = true; fanBlades.add(b); }
    fanBlur.position.z = 0.015; fanG.add(fanBlur);
    mesh(new THREE.BoxGeometry(0.34, 0.06, 0.06), dark, [0, -0.36, -0.08], fanG);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.09), new THREE.MeshStandardMaterial({ map: signTex("fzFan", ["GALE FORCE 3000"], { w: 512, h: 128, bg: "#d8322a", fg: "#ffffff", worn: false, font: "900 %spx Arial Black, Arial, sans-serif" }), roughness: 0.5 }));
    lbl.position.set(0, -0.16, -0.205); lbl.rotation.y = Math.PI; fanG.add(lbl);
    const lbl2 = lbl.clone(); lbl2.position.set(0, 0.34, 0.03); lbl2.rotation.y = 0; fanG.add(lbl2); }
  // the frost plume (soft puffs riding out of the fan along its axis, c.plume 0..1)
  const plume: THREE.Sprite[] = []; for (let i = 0; i < 14; i++) plume.push(mist(root, [0, -50, 0], 0.5, "#f4faff", 0));
  // the snowman the kids built (orange beanie, a toy fan, the SNOWMAN sign)
  const smG = new THREE.Group(); add(smG, FZ.SNOWMAN, 0.75);
  { const w = col("#f8faff", 0.75);
    mesh(new THREE.SphereGeometry(0.46, 24, 16), w, [0, 0.42, 0], smG); mesh(new THREE.SphereGeometry(0.34, 24, 16), w, [0, 1.02, 0], smG); mesh(new THREE.SphereGeometry(0.24, 24, 16), w, [0, 1.48, 0], smG);
    mesh(new THREE.SphereGeometry(0.255, 20, 12, 0, TAU, 0, Math.PI / 2), col("#e8722c", 0.8), [0, 1.56, 0], smG); mesh(new THREE.SphereGeometry(0.08, 10, 8), col("#3a8a8a", 0.8), [0, 1.84, 0], smG);
    mesh(new THREE.ConeGeometry(0.04, 0.2, 10).rotateX(Math.PI / 2), col("#f08a30", 0.6), [0, 1.48, 0.3], smG);
    for (const x of [-0.08, 0.08]) mesh(new THREE.SphereGeometry(0.03, 8, 6), blackM, [x, 1.56, 0.21], smG);
    for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.035, 8, 6), blackM, [0, 0.9 + i * 0.13, 0.33 - i * 0.02], smG);
    for (const s of [-1, 1]) mesh(cylM(0.015, 0.012, 0.55, 6).rotateZ(s * 1.0), col("#5a3a22", 0.9), [s * 0.5, 1.15, 0], smG);
    const tf = new THREE.Group(); tf.position.set(0.66, 1.32, 0.06); tf.scale.setScalar(0.32); smG.add(tf);
    mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 24), col("#3a9ad8", 0.5), [0, 0, 0], tf); for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.1, 0.26, 0.01).translate(0, 0.13, 0), col("#ffffff", 0.4), [0, 0, 0], tf).rotation.z = (i / 3) * TAU;
    const signT = signTex("fzSnowman", ["SNOWMAN"], { w: 512, h: 160, bg: "#f4f0e2", fg: "#c8302a", edge: "#2a2a2a", worn: false, font: "900 %spx Arial Black, Arial, sans-serif" });
    const sg = new THREE.Group(); sg.position.set(-0.62, 0, 0.2); smG.add(sg);
    mesh(new THREE.BoxGeometry(0.04, 1.0, 0.04).translate(0, 0.5, 0), col("#6a4a32", 0.9), [0, 0, 0], sg);
    const face = mesh(new THREE.BoxGeometry(0.66, 0.22, 0.03), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.8 }), [0, 1.02, 0.02], sg); face.rotation.z = 0.06; }
  // mailboxes + the snow stake (3 FT mark)
  const mailbox = (p: V3, c: string) => { const g = new THREE.Group(); add(g, p); mesh(new THREE.BoxGeometry(0.08, 1.05, 0.08).translate(0, 0.52, 0), col("#4a3a2a", 0.9), [0, 0, 0], g);
    mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), col(c, 0.4, 0.3), [0, 1.12, 0], g);
    mesh(new THREE.BoxGeometry(0.28, 0.14, 0.46), col(c, 0.4, 0.3), [0, 1.05, 0], g); const fl = mesh(new THREE.BoxGeometry(0.02, 0.2, 0.06), col("#d8322a", 0.5), [0.15, 1.18, -0.12], g); fl.rotation.x = 0.2; return g; };
  mailbox(FZ.MAIL_H, "#3a5a8a"); mailbox(FZ.MAIL_N, "#2a2a2e");
  const stakeG = new THREE.Group(); add(stakeG, FZ.STAKE);
  { const stT = ctex("fzStake", 64, 512, (g) => { g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, 64, 512); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#d8322a" : "#f6f2e6"; g.fillRect(0, 512 - (i + 1) * 128, 64, 128); }
      g.fillStyle = "#1a1a1e"; for (let i = 1; i <= 4; i++) { g.fillRect(0, 512 - i * 128, 64, 4); } g.font = "900 34px Arial Black, Arial"; g.textAlign = "center"; g.save(); g.translate(32, 512 - 3 * 128 + 30); g.fillStyle = "#ffffff"; g.fillText("3", 0, 12); g.restore(); });
    mesh(new THREE.BoxGeometry(0.07, 1.4, 0.07).translate(0, 0.7, 0), new THREE.MeshStandardMaterial({ map: stT, roughness: 0.7 }), [0, 0, 0], stakeG);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.2), new THREE.MeshStandardMaterial({ map: signTex("fz3ft", ["3 FT"], { w: 256, h: 140, bg: "#ffd23a", fg: "#1a1a1e", worn: false, font: "900 %spx Arial Black, Arial, sans-serif" }), roughness: 0.6 }));
    lab.position.set(0, 1.03, 0.04); stakeG.add(lab); }
  // the picket fence between the yards
  { const fx = FZ.FENCE_X, white = col("#f4f2ec", 0.6);
    for (let z = -7.4; z <= 4.0; z += 0.16) mb.add(new THREE.BoxGeometry(0.03, 0.95, 0.09), white, [fx, 0.475, z]);
    for (const y of [0.3, 0.75]) sp([fx - 0.04, y, -7.45], [fx + 0.04, y + 0.07, 4.05], white);
    for (let z = -7.4; z <= 4.0; z += 0.16) mb.add(new THREE.ConeGeometry(0.05, 0.08, 4), white, [fx, 0.99, z]); }
  // the streetlight (orange, on at night; lights the driveway and the pickup)
  const lampG = ph("street_lamp_01", FZ.LAMP, Math.PI * 0.75, { h: 4.6 });
  const streetL = new THREE.PointLight("#ffa24a", 0, 18, 1.5); streetL.position.set(FZ.LAMP[0] - 0.9, 4.3, FZ.LAMP[2] - 0.9); root.add(streetL);
  const streetGlow = glow(root, [FZ.LAMP[0] - 0.9, 4.32, FZ.LAMP[2] - 0.9], "#ffa24a", 1.1, 0);
  void lampG;
  // FROSTBITE LANE street sign on the lamp post
  { const t = signTex("fzLane", ["FROSTBITE LN"], { w: 512, h: 110, bg: "#1f6a3a", fg: "#ffffff", edge: "#ffffff", worn: false, font: "800 %spx Arial, sans-serif" });
    for (const yaw of [0, Math.PI]) { const m = mesh(new THREE.PlaneGeometry(0.8, 0.17), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), [FZ.LAMP[0], 2.75, FZ.LAMP[2] + (yaw ? -0.02 : 0.02)]); m.rotation.y = yaw; } }

  // ================================================================ THE NEIGHBOUR'S HOUSE ================================================================
  const K = FZ.KITCHEN;
  const nHoles: Hole[] = [
    { axis: "x", at: NX1, a0: FZ.DOOR_N[2] - 0.45, a1: FZ.DOOR_N[2] + 0.45, y0: NFL, y1: NFL + 2.08 },      // the side door
    { axis: "x", at: NX1, a0: FZ.WIN_N[2] - 0.6, a1: FZ.WIN_N[2] + 0.6, y0: NFL + 1.05, y1: NFL + 2.2 },   // the kitchen window
    { axis: "x", at: NX1, a0: -2.2, a1: -1.0, y0: NFL + 1.05, y1: NFL + 2.2 },                              // the living-room side window
    { axis: "z", at: NZ1, a0: -10.65, a1: -9.75, y0: NFL, y1: NFL + 2.08 },                                 // the front door
    { axis: "z", at: NZ1, a0: -7.4, a1: -5.6, y0: NFL + 1.0, y1: NFL + 2.2 },                               // the front window
    { axis: "x", at: NX0, a0: -5.0, a1: -3.8, y0: NFL + 1.05, y1: NFL + 2.2 },
  ];
  wallH("z", NZ1, NX0, NX1, 0, NW, sideN, nHoles); wallH("z", NZ0, NX0, NX1, 0, NW, sideN, nHoles);
  wallH("x", NX0, NZ0, NZ1, 0, NW, sideN, nHoles); wallH("x", NX1, NZ0, NZ1, 0, NW, sideN, nHoles);
  for (const x of [NX0, NX1]) for (const z of [NZ0, NZ1]) sp([x - 0.1, 0, z - 0.1], [x + 0.1, NW, z + 0.1], trim);
  sp([NX0, 0, NZ0], [NX1, NFL - 0.02, NZ1], col("#8a847a", 0.9));
  gableZ(NZ1, NX0, NX1, NW, NRISE, sideN); gableZ(NZ0, NX0, NX1, NW, NRISE, sideN);
  // the neighbour's roof: the WEST plane static (shingles + snow), the EAST plane built in parts so its snow can melt/slide
  const nPlanes = roofZ(NX0, NX1, NZ0, NZ1, NW, NRISE, NOV, 0.35, roofN, deckIn);
  const nEast = nPlanes.find((p) => p.s > 0)!, nWest = nPlanes.find((p) => p.s < 0)!;
  const wetPlane = new THREE.Mesh(new THREE.BoxGeometry(nEast.L, 0.01, nEast.Lz), roofWet); wetPlane.position.set(nEast.cx + 0.075 * Math.sin(nEast.a), nEast.cy + 0.075 * Math.cos(nEast.a), nEast.zm); wetPlane.rotation.z = -nEast.a; wetPlane.visible = false; root.add(wetPlane);
  // snow slabs on the planes: west (static thickness, c.roofN), east front + east rear (melt/slide)
  const snowSlab = (pl: typeof nEast, z0: number, z1: number) => { const g = new THREE.Group(); g.position.set(pl.cx + 0.07 * Math.sin(pl.a) * pl.s, pl.cy + 0.07 * Math.cos(pl.a), (z0 + z1) / 2); g.rotation.z = -pl.s * pl.a; root.add(g);
    const m = new THREE.Mesh(new THREE.BoxGeometry(pl.L * 0.97, 1, z1 - z0).translate(0, 0.5, 0), snowRoof); m.castShadow = true; m.receiveShadow = true; g.add(m); return { g, m }; };
  const nSnowW = snowSlab(nWest, NZ0 - 0.3, NZ1 + 0.3), nSnowEF = snowSlab(nEast, -3.4, NZ1 + 0.3), nSnowER = snowSlab(nEast, NZ0 - 0.3, -3.4);
  // p18 final: the front east sheet melts by fading (its own material) instead of thinning to a white skin that vanished in one frame at 28.1 s
  const nSnowEFMat = (snowRoof as THREE.MeshStandardMaterial).clone(); nSnowEFMat.transparent = true; nSnowEF.m.material = nSnowEFMat;
  const hSnow = heroPlanes.map((pl) => snowSlab(pl, HZ0 - 0.25, HZ1 + 0.25));
  // the hero's gable rakes get a little snow lip so the thick roof reads from the front
  // gutter on the east eave (it bends and falls, c.drop) + a static west gutter
  const gutterG = new THREE.Group(); gutterG.position.set(NEX - 0.02, NEY - 0.14, (NZ0 + NZ1) / 2); root.add(gutterG);
  { const gm = col("#e8eaee", 0.4, 0.4); const tr = new THREE.Mesh(cylM(0.075, 0.075, NZ1 - NZ0 + 0.7, 12, true).rotateX(Math.PI / 2), gm); tr.castShadow = true; gutterG.add(tr);
    for (let z = NZ0; z <= NZ1; z += 1.2) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.03), gm); br.position.set(-0.06, 0.06, z - (NZ0 + NZ1) / 2); gutterG.add(br); }
    const dn = new THREE.Mesh(cylM(0.045, 0.045, NEY - 0.2, 10), gm); dn.position.set(0.0, -(NEY - 0.2) / 2, NZ1 - (NZ0 + NZ1) / 2 + 0.25); gutterG.add(dn); }
  mesh(cylM(0.075, 0.075, NZ1 - NZ0 + 0.7, 12, true).rotateX(Math.PI / 2), col("#e8eaee", 0.4, 0.4), [NX0 - NOV + 0.04, NEY - 0.14, (NZ0 + NZ1) / 2]);
  for (const s of [-1, 1]) { const ex = s < 0 ? NX0 - NOV : NX1; sp([ex, NEY - 0.03, NZ0 - 0.35], [ex + NOV, NEY + 0.01, NZ1 + 0.35], trim); }
  // front porch (gable side): deck, steps, posts, the porch clock, the front door
  sp([-11.4, 0, NZ1], [-8.6, NFL + 0.1, NZ1 + 1.6], wood); sp([-10.8, 0, NZ1 + 1.6], [-9.6, NFL * 0.5, NZ1 + 1.9], wood);
  for (const x of [-11.3, -8.7]) sp([x - 0.06, NFL, NZ1 + 1.45], [x + 0.06, 2.6, NZ1 + 1.57], trim);
  mb.add(new THREE.BoxGeometry(3.0, 0.08, 1.8), roofO, [-10.0, 2.62, NZ1 + 0.85], [0.18, 0, 0]);
  sp([-10.65, NFL, NZ1 - 0.03], [-9.75, NFL + 2.08, NZ1 + 0.03], col("#2a5a3a", 0.55));
  const clockFace = ctex("fzClockFace", 256, 256, (g) => { g.fillStyle = "#f8f4e8"; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.fill(); g.lineWidth = 10; g.strokeStyle = "#2a2a30"; g.stroke();
    g.fillStyle = "#2a2a30"; g.font = "700 36px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU - Math.PI / 2; g.fillText(String(i), 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); } });
  const clockAt = (p: V3, yaw: number, r: number, parent: THREE.Object3D = root) => { const g = new THREE.Group(); add(g, p, yaw, parent);
    mesh(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.05, 32).rotateX(Math.PI / 2), col("#2a2a30", 0.4, 0.5), [0, 0, 0], g);
    const f = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshStandardMaterial({ map: clockFace, roughness: 0.5 })); f.position.z = 0.027; g.add(f);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(r * 0.09, r * 0.55, 0.01).translate(0, r * 0.25, 0), col("#1a1a1e", 0.4)); hh.position.z = 0.035; g.add(hh);
    const mh = new THREE.Mesh(new THREE.BoxGeometry(r * 0.06, r * 0.82, 0.01).translate(0, r * 0.38, 0), col("#1a1a1e", 0.4)); mh.position.z = 0.04; g.add(mh);
    const digi = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.9, r * 0.32), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })); digi.position.set(0, -r * 0.42, 0.045); g.add(digi);
    return { g, hh, mh, digi }; };
  const porchClock = clockAt(FZ.PORCH_CLOCK, 0, 0.46);
  // windows: glass + warm glow (his house is HOT: oranger, brighter)
  const nGlass: [V3, number, number, number][] = [[[NX1 + 0.02, NFL + 1.62, FZ.WIN_N[2]], 1.2, 1.15, Math.PI / 2], [[NX1 + 0.02, NFL + 1.62, -1.6], 1.2, 1.15, Math.PI / 2], [[-6.5, NFL + 1.6, NZ1 + 0.02], 1.8, 1.2, 0], [[NX0 - 0.02, NFL + 1.62, -4.4], 1.2, 1.15, -Math.PI / 2]];
  const nGlow: THREE.Mesh[] = [];
  for (const [p, w, h, yaw] of nGlass) { mesh(new THREE.PlaneGeometry(w, h), glassDark, p, root, false).rotation.y = yaw; nGlow.push(glowPane([p[0] + Math.sin(yaw) * 0.012, p[1], p[2] + Math.cos(yaw) * 0.012], w * 0.96, h * 0.96, yaw, -2, "#ffb060")); }
  // the side door (red) and a mail slot; a doormat
  sp([NX1 - 0.03, NFL, FZ.DOOR_N[2] - 0.45], [NX1 + 0.03, NFL + 2.08, FZ.DOOR_N[2] + 0.45], col("#b83a2a", 0.55));
  sp([NX1 + 0.03, NFL + 1.0, FZ.DOOR_N[2] - 0.15], [NX1 + 0.04, NFL + 1.06, FZ.DOOR_N[2] + 0.15], chrome);
  sp([NX1, 0, FZ.DOOR_N[2] - 0.6], [NX1 + 0.4, NFL, FZ.DOOR_N[2] + 0.6], wood);
  // his chimney puffs warm smoke
  sp([-10.4, NW + 0.6, -6.2], [-9.8, NW + NRISE + 0.7, -5.6], mat("red_brick_03", 0.6, "#a85a48"));
  const smoke: THREE.Sprite[] = []; for (let i = 0; i < 6; i++) smoke.push(mist(root, [-10.1, NW + NRISE + 1.0, -5.9], 0.9, "#e8e4ee", 0));
  // the hero's chimney: a thin trail of woodsmoke (his downstairs is warm), c.heroSmoke 0..1
  const hSmoke: THREE.Sprite[] = []; for (let i = 0; i < 5; i++) hSmoke.push(mist(root, [6.7, HW + HRISE + 0.9, -5.1], 0.6, "#ecebf2", 0));
  // a few birds crossing the sky (sunset), c.birds 0..1 with c.birdX; simple dark gull-wing silhouettes that flap
  const birdMat = new THREE.MeshBasicMaterial({ color: "#2e2a36", side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const birds: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) { const sh = new THREE.Shape(); sh.moveTo(-0.32, 0.06); sh.quadraticCurveTo(-0.16, 0.12, 0, 0); sh.quadraticCurveTo(0.16, 0.12, 0.32, 0.06); sh.quadraticCurveTo(0.16, 0.06, 0, -0.03); sh.quadraticCurveTo(-0.16, 0.06, -0.32, 0.06);
    const b = new THREE.Mesh(new THREE.ShapeGeometry(sh), birdMat); b.visible = false; root.add(b); birds.push(b); }

  // ---------------- THE NEIGHBOUR'S KITCHEN ----------------
  const kb = new MB(), paperN = ctex("fzPaperN", 256, 256, (g, r) => { g.fillStyle = "#f0d48a"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(i * 32 + 6, 0, 10, 256); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 64 + 32, cy = j * 64 + (i % 2) * 32 + 16; g.fillStyle = "#e8743a"; g.beginPath(); g.arc(cx, cy, 6, 0, TAU); g.fill(); g.fillStyle = "#6a9a3a"; g.beginPath(); g.arc(cx + 7, cy + 5, 3, 0, TAU); g.fill(); }
    void r; });   /* CLEAN: no grit speckle on the wallpaper */
  paperN.wrapS = paperN.wrapT = THREE.RepeatWrapping; paperN.repeat.set(1 / 0.6, 1 / 0.6);
  const wallK = new THREE.MeshStandardMaterial({ map: paperN, color: "#d4bf9c", roughness: 0.9, envMapIntensity: 0.5 });
  const tileK = mat("floor_tiles_06", 0.6, "#e8d8c0");
  sp([K.x0, NFL - 0.02, K.z0 + 0.07], [K.x1 - 0.07, NFL, K.z1], tileK, kb);
  sp([NX0 + 0.07, NFL - 0.02, K.z1], [NX1 - 0.07, NFL, NZ1 - 0.07], mat("wood_floor_worn", 1.2, "#c89a6a"), kb);
  sp([NX0 + 0.07, NW - 0.05, NZ0 + 0.07], [NX1 - 0.07, NW, NZ1 - 0.07], col("#f6f0e0", 0.85), kb);   // the kitchen ceiling (the attic floor underside)
  // inner paint on the kitchen's outer walls (east x NX1, north z NZ0) and the two partitions (x -8 with a doorway, z -3.6)
  const paint = (axis: "x" | "z", at: number, a0: number, a1: number, holes: [number, number, number, number][] = []) => {
    const s = (u0: number, u1: number, y0: number, y1: number) => { if (u1 - u0 < 0.01) return; axis === "x" ? sp([at - 0.005, y0, u0], [at + 0.005, y1, u1], wallK, kb) : sp([u0, y0, at - 0.005], [u1, y1, at + 0.005], wallK, kb); };
    let u = a0; for (const [h0, h1, y0, y1] of holes.sort((a, b) => a[0] - b[0])) { s(u, h0, NFL, NW - 0.05); s(h0, h1, NFL, y0); s(h0, h1, y1, NW - 0.05); u = h1; } s(u, a1, NFL, NW - 0.05); };
  paint("x", NX1 - WT / 2 - 0.006, K.z0, K.z1, [[FZ.DOOR_N[2] - 0.45, FZ.DOOR_N[2] + 0.45, NFL, NFL + 2.08], [FZ.WIN_N[2] - 0.6, FZ.WIN_N[2] + 0.6, NFL + 1.05, NFL + 2.2]]);
  paint("z", NZ0 + WT / 2 + 0.006, K.x0, K.x1);
  sp([K.x0 - 0.05, NFL, K.z0], [K.x0 + 0.05, NW, -6.9], wallK, kb); sp([K.x0 - 0.05, NFL, -5.9], [K.x0 + 0.05, NW, K.z1], wallK, kb); sp([K.x0 - 0.05, NFL + 2.1, -6.9], [K.x0 + 0.05, NW, -5.9], wallK, kb);
  sp([K.x0, NFL, K.z1 - 0.05], [-6.0, NW, K.z1 + 0.05], wallK, kb); sp([-5.1, NFL, K.z1 - 0.05], [K.x1, NW, K.z1 + 0.05], wallK, kb); sp([-6.0, NFL + 2.1, K.z1 - 0.05], [-5.1, NW, K.z1 + 0.05], wallK, kb);
  for (const [a, b] of [[[K.x0 + 0.05, NZ0 + 0.08], [K.x1 - 0.08, NZ0 + 0.1]]] as [[number, number], [number, number]][]) sp([a[0], NFL, a[1]], [b[0], NFL + 0.1, b[1]], trim, kb);
  // counter + stove + upper cabinets on the north wall, a fridge in the corner
  const cabK = col("#3f7a8a", 0.55), ctop = col("#f2eee4", 0.35);
  sp([K.x0 + 0.1, NFL, NZ0 + 0.1], [-5.2, NFL + 0.9, NZ0 + 0.72], cabK, kb); sp([K.x0 + 0.08, NFL + 0.9, NZ0 + 0.08], [-5.18, NFL + 0.95, NZ0 + 0.74], ctop, kb);
  sp([K.x0 + 0.1, NFL + 1.55, NZ0 + 0.1], [-7.0, NFL + 2.2, NZ0 + 0.42], cabK, kb); sp([-6.0, NFL + 1.55, NZ0 + 0.1], [-5.2, NFL + 2.2, NZ0 + 0.42], cabK, kb);
  sp([-6.85, NFL + 1.75, NZ0 + 0.1], [-5.8, NFL + 1.95, NZ0 + 0.55], col("#c8ccd2", 0.3, 0.8), kb);   // the range hood over the stove
  for (let x = K.x0 + 0.4; x < -5.3; x += 0.6) kb.add(new THREE.SphereGeometry(0.02, 6, 4), chrome, [x, NFL + 0.75, NZ0 + 0.74]);
  for (const x of [-7.7, -7.25, -5.8, -5.4]) kb.add(new THREE.SphereGeometry(0.02, 6, 4), chrome, [x, NFL + 1.62, NZ0 + 0.44]);
  sp([-6.7, NFL, NZ0 + 0.1], [-5.95, NFL + 0.92, NZ0 + 0.74], col("#ececf0", 0.3, 0.2), kb);   // the stove
  for (const [x, z] of [[-6.5, NZ0 + 0.3], [-6.15, NZ0 + 0.3], [-6.5, NZ0 + 0.58], [-6.15, NZ0 + 0.58]]) kb.add(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 16), blackM, [x, NFL + 0.93, z]);
  sp([-5.1, NFL, NZ0 + 0.1], [-4.4, NFL + 1.95, NZ0 + 0.8], col("#f2f2f0", 0.3, 0.1), kb);       // the fridge
  ph("pot_enamel_01", [-6.5, NFL + 0.93, NZ0 + 0.58], 0, { h: 0.2 });
  ph("vintage_electric_kettle" as PhModel, [-7.4, NFL + 0.95, NZ0 + 0.4], 0.4, { h: 0.26 });
  // the radiator under the window (glows orange with c.heat)
  const radM = new THREE.MeshStandardMaterial({ color: "#e8e4dc", roughness: 0.4, metalness: 0.4, emissive: "#ff6a20", emissiveIntensity: 0 });
  for (let i = 0; i < 9; i++) kb.add(new THREE.BoxGeometry(0.08, 0.62, 0.12), radM, [NX1 - 0.17, NFL + 0.42, FZ.WIN_N[2] - 0.5 + i * 0.125]);
  kb.flush(root);
  // the table, the chair, the soup bowl, the spoon, the hanging ceiling light (drips), the wall clock, the thermostat, the cat
  const table = (p: V3, parent: THREE.Object3D) => { const g = new THREE.Group(); add(g, p, 0, parent); const tw = mat("wood_table_worn", 0.8, "#c89060");
    mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 36), tw, [0, 0.76, 0], g); mesh(cylM(0.05, 0.07, 0.72, 12), col("#4a3426", 0.6), [0, 0.37, 0], g); mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.04, 24), col("#4a3426", 0.6), [0, 0.02, 0], g);
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.12, 36, 1, true), new THREE.MeshStandardMaterial({ map: ctex("fzCloth", 128, 128, (gg) => { gg.fillStyle = "#f4f0e8"; gg.fillRect(0, 0, 128, 128); gg.fillStyle = "#d8463a"; for (let i = 0; i < 8; i++) { gg.fillRect(i * 16, 0, 8, 128); gg.fillRect(0, i * 16, 128, 8); } }), roughness: 0.9, side: THREE.DoubleSide })); cloth.position.y = 0.73; g.add(cloth);
    mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.008, 36), new THREE.MeshStandardMaterial({ map: (cloth.material as THREE.MeshStandardMaterial).map, roughness: 0.9 }), [0, 0.79, 0], g); return g; };
  table(FZ.TABLE, root);
  ph("dining_chair_02", [FZ.TABLE[0] + 0.72, NFL, FZ.TABLE[2]], -Math.PI / 2, { h: 0.95 });
  ph("dining_chair_02", [FZ.TABLE[0] - 0.75, NFL, FZ.TABLE[2] + 0.1], Math.PI / 2, { h: 0.95 });
  const bowlG = new THREE.Group(); add(bowlG, FZ.SOUP);
  { const prof = [new THREE.Vector2(0, 0), new THREE.Vector2(0.06, 0), new THREE.Vector2(0.1, 0.03), new THREE.Vector2(0.13, 0.08), new THREE.Vector2(0.135, 0.085)];
    mesh(new THREE.LatheGeometry(prof, 28), new THREE.MeshStandardMaterial({ color: "#f4f2ee", roughness: 0.3, side: THREE.DoubleSide }), [0, 0, 0], bowlG); }
  const soupM = new THREE.MeshStandardMaterial({ color: "#e8902e", roughness: 0.25, envMapIntensity: 1.2 });
  const soupTop = mesh(new THREE.CircleGeometry(0.118, 28).rotateX(-Math.PI / 2), soupM, [0, 0.066, 0], bowlG);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.03, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffd8a0", transparent: true, opacity: 0, depthWrite: false })); ripple.position.y = 0.068; ripple.layers.set(NOINK); bowlG.add(ripple);
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.03, 0.008, 0.02), col(i % 2 ? "#e8d8a0" : "#6aa040", 0.7), [Math.cos(i * 2.2) * 0.06, 0.07, Math.sin(i * 2.2) * 0.06], bowlG);
  const spoon = mesh(new THREE.BoxGeometry(0.02, 0.008, 0.2), chrome, [0.15, 0.002 - 0.0, 0.02], bowlG); spoon.rotation.y = 0.5;
  const lightG = new THREE.Group(); add(lightG, FZ.LIGHT);
  { mesh(cylM(0.008, 0.008, 0.6, 6).translate(0, 0.3, 0), blackM, [0, 0, 0], lightG);
    const shade = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.03, 0.12), new THREE.Vector2(0.08, 0.1), new THREE.Vector2(0.2, 0.0), new THREE.Vector2(0.205, -0.01)], 28), new THREE.MeshStandardMaterial({ color: "#2e7a5a", roughness: 0.45, side: THREE.DoubleSide })); shade.castShadow = true; lightG.add(shade);
    mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.1) }), [0, 0.02, 0], lightG, false); }
  const kLight = new THREE.PointLight("#ffc880", 5.5, 8, 1.4); kLight.position.set(FZ.LIGHT[0], FZ.LIGHT[1] - 0.1, FZ.LIGHT[2]); root.add(kLight);
  glow(root, [FZ.LIGHT[0], FZ.LIGHT[1] - 0.02, FZ.LIGHT[2]], "#ffc880", 0.5);
  const dropM = new THREE.MeshStandardMaterial({ color: "#cfeaff", roughness: 0.05, transparent: true, opacity: 0.85, envMapIntensity: 2 });
  const kDrop = mesh(new THREE.SphereGeometry(0.022, 12, 10), dropM, [FZ.LIGHT[0], FZ.LIGHT[1] - 0.04, FZ.LIGHT[2]], root, false); kDrop.visible = false;
  const kitClock = clockAt([FZ.CLOCK_K[0] + 0.03, FZ.CLOCK_K[1], FZ.CLOCK_K[2]], Math.PI / 2, 0.2);
  const pend = new THREE.Group(); pend.position.set(FZ.CLOCK_K[0] + 0.05, FZ.CLOCK_K[1] - 0.22, FZ.CLOCK_K[2]); root.add(pend);
  mesh(new THREE.BoxGeometry(0.01, 0.3, 0.01).translate(0, -0.15, 0), col("#c8a040", 0.3, 0.8), [0, 0, 0], pend); mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 16).rotateZ(Math.PI / 2), col("#c8a040", 0.3, 0.8), [0, -0.3, 0], pend);
  const tstat = new THREE.Group(); add(tstat, FZ.THERMOSTAT, -Math.PI / 2); tstat.scale.setScalar(1.6);   // a big chunky round dial (reads at MCU size)
  { mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 32).rotateX(Math.PI / 2), col("#e8e6e0", 0.35), [0, 0, 0], tstat);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.085, 32), new THREE.MeshStandardMaterial({ map: dial("tstat", "90°", true), roughness: 0.5 })); face.position.z = 0.02; tstat.add(face); }
  const tstatRing = new THREE.Group(); tstat.add(tstatRing);
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 32), col("#c8ccd4", 0.25, 0.9)); ring.position.z = 0.015; tstatRing.add(ring);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.01), col("#c8302a", 0.4)); tick.position.set(0, 0.1, 0.03); tstatRing.add(tick); }
  // the cat on the counter (a simple toy-like cat: body, head, ears, a tail that fans)
  const catG = new THREE.Group(); add(catG, [-7.5, NFL + 0.95, NZ0 + 0.45], 0.6);
  const catTail = new THREE.Group();
  { const fur = col("#e89a4a", 0.8); mesh(new THREE.SphereGeometry(0.13, 16, 12), fur, [0, 0.11, 0], catG).scale.set(1.4, 0.9, 0.9); mesh(new THREE.SphereGeometry(0.1, 16, 12), fur, [0.17, 0.22, 0], catG);
    for (const z of [-0.05, 0.05]) mesh(new THREE.ConeGeometry(0.035, 0.07, 4), fur, [0.18, 0.32, z], catG);
    for (const z of [-0.035, 0.035]) mesh(new THREE.SphereGeometry(0.014, 8, 6), blackM, [0.26, 0.24, z], catG);
    catTail.position.set(-0.17, 0.12, 0); catG.add(catTail); mesh(cylM(0.022, 0.016, 0.26, 8).translate(0, 0.13, 0), fur, [0, 0, 0], catTail).rotation.z = 0.4; }
  // the outside through the kitchen window: a dusk card (the driveway, the pickup are really there; this is the sky behind)

  // ---------------- THE NEIGHBOUR'S ATTIC ----------------
  const natG = new THREE.Group(); natG.name = "nbrAttic"; root.add(natG);
  const nb = new MB();
  sp([NX0 + 0.07, NW, NZ0 + 0.07], [NX1 - 0.07, NW + 0.02, NZ1 - 0.07], mat("plywood", 1.2, "#d8b080"), nb);
  for (let z = NZ0 + 0.2; z <= NZ1 - 0.1; z += 0.6) for (const s of [-1, 1]) { const hw = (NX1 - NX0) / 2, a = Math.atan2(NRISE, hw), L = Math.hypot(hw, NRISE);
    nb.add(new THREE.BoxGeometry(L, 0.15, 0.05), raftM, [NXR + s * hw / 2 - s * 0.06 * Math.sin(a), NW + NRISE / 2 - 0.09 * Math.cos(a), z], [0, 0, -s * a]); }
  sp([NXR - 0.03, NW + NRISE - 0.1, NZ0 + 0.2], [NXR + 0.03, NW + NRISE - 0.02, NZ1 - 0.1], raftM, nb);
  for (const zAt of [NZ0, NZ1]) { const shp = new THREE.Shape([new THREE.Vector2(-3.9, 0), new THREE.Vector2(3.9, 0), new THREE.Vector2(0, NRISE)]); nb.add(extr(shp, 0.01), deckIn, [NXR, NW, zAt + (zAt < -1 ? WT / 2 + 0.002 : -WT / 2 - 0.012)]); }
  sp([NXR - 0.05, NW, -6.66], [NXR + 0.05, NW + NRISE - 0.1, -6.56], raftM, nb);
  nb.flush(natG);
  // planter boxes with tomato plants (stems, leaves, red tomatoes that swell with c.ripe)
  const leafM = col("#3e8a3a", 0.75), stemM = col("#4a7a2a", 0.8), tomM = new THREE.MeshStandardMaterial({ color: "#e0301e", roughness: 0.3, envMapIntensity: 1.3 });
  const tomatoes: { m: THREE.Mesh; r: number }[] = [];
  for (const [bz, n] of [[-5.6, 4], [-2.6, 4]] as [number, number][]) {
    sp([NXR - 0.35, NW, bz - 1.2], [NXR + 0.35, NW + 0.32, bz + 1.2], mat("weathered_planks", 0.6, "#9a6a40"));
    sp([NXR - 0.31, NW + 0.3, bz - 1.16], [NXR + 0.31, NW + 0.31, bz + 1.16], col("#4a3426", 0.95));
    for (let i = 0; i < n; i++) { const z = bz - 0.9 + i * 0.6, x = NXR + (i % 2 ? 0.08 : -0.08), h = 1.15 + hsh(i, bz) * 0.3;
      mesh(cylM(0.015, 0.02, h, 6), stemM, [x, NW + 0.31 + h / 2, z], natG);
      mesh(cylM(0.01, 0.01, h + 0.2, 4), col("#c8a06a", 0.9), [x + 0.06, NW + 0.31 + (h + 0.2) / 2, z], natG);   // the stake
      for (let k = 0; k < 7; k++) { const y = NW + 0.5 + (k / 7) * h, a = k * 2.3 + i; const lf = mesh(new THREE.IcosahedronGeometry(0.11, 0), leafM, [x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12], natG); lf.scale.set(1.3, 0.55, 1.0); lf.rotation.set(0.3, a, 0.2); }
      for (let k = 0; k < 3; k++) { const y = NW + 0.55 + (k / 3) * h * 0.8, a = k * 2.1 + i * 1.3, r = 0.055 + 0.02 * hsh(k, i + bz);
        const t = mesh(new THREE.SphereGeometry(1, 16, 12), tomM, [x + Math.cos(a) * 0.15, y, z + Math.sin(a) * 0.15], natG); t.scale.setScalar(r); tomatoes.push({ m: t, r }); } } }
  const water = ph("watering_can_metal_01" as PhModel, [-7.0, NW, -4.0], 0, { h: 0.34 }, natG);
  // the hot-air duct (silver flex duct out of the floor), the thermometer, a desk fan on a crate, a grow lamp
  { const duct = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(FZ.DUCT[0], NW, FZ.DUCT[2]), new THREE.Vector3(FZ.DUCT[0], NW + 0.4, FZ.DUCT[2]), new THREE.Vector3(FZ.DUCT[0] - 0.2, NW + 0.62, FZ.DUCT[2] - 0.2), new THREE.Vector3(FZ.DUCT[0] - 0.55, NW + 0.6, FZ.DUCT[2] - 0.4)]), 24, 0.14, 14, false);
    mesh(duct, col("#c8ccd2", 0.3, 0.9), [0, 0, 0], natG); }
  const ductGlow = glow(natG, [FZ.DUCT[0] - 0.6, NW + 0.6, FZ.DUCT[2] - 0.42], "#ff8a3a", 0.9, 0.6);
  const thN = thermoDial("n", "95°", true, [FZ.THERMO_N[0], FZ.THERMO_N[1], FZ.THERMO_N[2] + 0.06], 0, 0.15, natG);
  ph("wooden_crate_01", [-10.3, NW, -3.0], 0.3, { h: 0.42 }, natG);
  const dfan = new THREE.Group(); add(dfan, [-10.3, NW + 0.42, -3.0], 0.9, natG);
  const dfanBl = new THREE.Group(); { mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.04, 16), col("#3a6ab0", 0.4), [0, 0.02, 0], dfan); mesh(cylM(0.015, 0.015, 0.3, 6), col("#3a6ab0", 0.4), [0, 0.18, 0], dfan);
    mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 24), col("#d8dce2", 0.3, 0.8), [0, 0.38, 0.04], dfan); dfanBl.position.set(0, 0.38, 0.03); dfan.add(dfanBl);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.008).translate(0, 0.08, 0), col("#e8eaee", 0.3, 0.4)); b.rotation.z = (i / 3) * TAU; dfanBl.add(b); } }
  ph("caged_hanging_light", [NXR, NW + NRISE - 0.6, -4.0], 0, { h: 0.32 }, natG);
  const natL = new THREE.PointLight("#ff9a48", 5, 10, 1.5); natL.position.set(NXR, NW + NRISE - 0.75, -4.0); natG.add(natL);
  glow(natG, [NXR, NW + NRISE - 0.72, -4.0], "#ffa050", 0.5);
  // heat shimmer + steam leaking up between the roof boards (soft puffs)
  const natSteam: THREE.Sprite[] = []; for (let i = 0; i < 8; i++) natSteam.push(mist(natG, [NXR + (i % 2 ? 1.2 : -1.4), NW + NRISE - 0.4, -6.5 + i * 0.8], 0.6, "#fff4e8", 0));

  const chairG = ph("plastic_monobloc_chair_01", FZ.CHAIR, -Math.PI / 2 - 0.4, { h: 0.82 });
  // ================================================================ THE PICKUP (BIGHORN) ================================================================
  const truckG = new THREE.Group(); root.add(truckG);
  const pk = pickup(truckG, { paint: "#d8282a", cab: true });
  pk.g.position.set(0, 0, 0);
  const crushG = pk.body;   // the body group squashes on the crush
  // the dealer bow on the hood, the NEW sticker, the BIGHORN badge on the tailgate
  const bowG = new THREE.Group(); bowG.position.set(...pk.HOOD); bowG.position.y += 0.06; bowG.position.z -= 0.35; crushG.add(bowG);
  { const ribbon = col("#2a6ad8", 0.35, 0.2);
    for (const s of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 10, 24), ribbon); loop.scale.set(1, 0.75, 0.5); loop.position.set(s * 0.17, 0.12, 0); loop.rotation.set(0, 0, s * 0.5); loop.castShadow = true; bowG.add(loop); }
    mesh(new THREE.SphereGeometry(0.07, 12, 10), ribbon, [0, 0.1, 0], bowG);
    mesh(new THREE.BoxGeometry(0.1, 0.012, 1.3), ribbon, [0, -0.04, -0.2], bowG); }
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.16), new THREE.MeshStandardMaterial({ map: signTex("fzBighorn", ["BIGHORN"], { w: 512, h: 118, bg: "#cfd4da", fg: "#1a1a1e", worn: false, font: "900 %spx Arial Black, Arial, sans-serif" }), roughness: 0.25, metalness: 0.6 }));
  badge.position.set(0, 0.78, -2.77); badge.rotation.y = Math.PI; crushG.add(badge);
  const badge2 = badge.clone(); badge2.scale.setScalar(0.6); badge2.position.set(0, 0.7, 2.47); badge2.rotation.y = 0; crushG.add(badge2);
  const newSt = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), new THREE.MeshBasicMaterial({ map: signTex("fzNew", ["NEW!"], { w: 256, h: 128, bg: "#ffe23a", fg: "#d8282a", worn: false, font: "900 %spx Arial Black, Arial, sans-serif" }) }));
  newSt.position.set(0.5, 1.45, 0.95); newSt.rotation.x = -0.45; crushG.add(newSt);
  // cab snow hat (the comparison: the roof keeps its snow) is attached in the ICE section
  // the truck's alarm lights (flash on the crash, c.alarm)
  const alarmL = new THREE.PointLight("#ffb040", 0, 10, 1.4); alarmL.position.set(0, 0.9, 2.6); truckG.add(alarmL);
  const alarmGlows = [glow(truckG, [0.65, 0.85, 2.5], "#ffb040", 0.6, 0), glow(truckG, [-0.65, 0.85, 2.5], "#ffb040", 0.6, 0), glow(truckG, [0.7, 0.9, -2.75], "#ff3020", 0.6, 0), glow(truckG, [-0.7, 0.9, -2.75], "#ff3020", 0.6, 0)];

  // ---- the two spiders in scarves (on the frozen web) ----
  const spiders: THREE.Group[] = [];
  { const scarfT = ctex("fzScarf", 64, 16, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f0e8" : (spiders.length ? "#2a6ad8" : "#d8322a"); g.fillRect(i * 8, 0, 8, 16); } });
    const scarfT2 = ctex("fzScarf2", 64, 16, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f0e8" : "#2a8a4a"; g.fillRect(i * 8, 0, 8, 16); } });
    const bodyM = col("#2a2430", 0.45), eyeW = col("#ffffff", 0.3);
    for (const [k, off] of [[0, [-0.07, 0.06, 0.02]], [1, [0.1, -0.08, 0.02]]] as [number, V3][]) {
      const g = new THREE.Group(); webG.add(g); g.position.set(off[0] * 1.4, off[1] * 1.4, off[2] + 0.03); g.rotation.y = 0.5; g.scale.setScalar(k ? 1.9 : 2.1);
      mesh(new THREE.SphereGeometry(0.034, 16, 12), bodyM, [0, -0.03, 0], g, false).scale.set(1, 1.2, 0.8);
      mesh(new THREE.SphereGeometry(0.024, 14, 10), bodyM, [0, 0.02, 0.006], g, false);
      for (const x of [-0.01, 0.01]) { mesh(new THREE.SphereGeometry(0.009, 10, 8), eyeW, [x, 0.028, 0.026], g, false); mesh(new THREE.SphereGeometry(0.004, 8, 6), blackM, [x, 0.028, 0.034], g, false); }
      for (let i = 0; i < 8; i++) { const sd = i < 4 ? -1 : 1, j = i % 4, a = (j - 1.5) * 0.45; const leg = new THREE.Group(); leg.position.set(sd * 0.02, -0.02, 0); leg.rotation.z = sd * (0.9 + a * 0.2); leg.rotation.y = a * sd; g.add(leg);
        mesh(cylM(0.0035, 0.003, 0.05, 5).translate(0, 0.025, 0), bodyM, [0, 0, 0], leg, false).rotation.z = 0; const knee = new THREE.Group(); knee.position.y = 0.05; knee.rotation.z = sd * 1.6; leg.add(knee); mesh(cylM(0.003, 0.002, 0.045, 5).translate(0, 0.022, 0), bodyM, [0, 0, 0], knee, false); }
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.008, 8, 20), new THREE.MeshStandardMaterial({ map: k ? scarfT2 : scarfT, roughness: 0.9 })); scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.0; g.add(scarf);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.004), new THREE.MeshStandardMaterial({ map: k ? scarfT2 : scarfT, roughness: 0.9 })); tail.position.set(0.016, -0.018, 0.02); tail.rotation.z = 0.3; g.add(tail);
      spiders.push(g); } }
  { const wl = new THREE.PointLight("#cfe4ff", 1.6, 1.6, 1.5); wl.position.set(0.25, 0.1, 0.5); webG.add(wl); }
  // one big clean snowflake drifting past the web in the draft (S14, c.flakeT = frames since the shot began, < 0 = hidden)
  const flakeT = ctex("fzFlake", 96, 96, (g) => { g.clearRect(0, 0, 96, 96); g.strokeStyle = "#f6fbff"; g.lineCap = "round"; g.lineWidth = 5;
    for (let k = 0; k < 6; k++) { const a = (k * TAU) / 6, ex = 48 + Math.cos(a) * 40, ey = 48 + Math.sin(a) * 40; g.beginPath(); g.moveTo(48, 48); g.lineTo(ex, ey); g.stroke();
      for (const s of [-1, 1]) { const mx = 48 + Math.cos(a) * 24, my = 48 + Math.sin(a) * 24, b = a + s * 0.75; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(b) * 13, my + Math.sin(b) * 13); g.stroke(); } } });
  const flake = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), new THREE.MeshBasicMaterial({ map: flakeT, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  flake.layers.set(NOINK); flake.visible = false; root.add(flake);
  // ---- a second ladder at the hero's west eave (the builder's), the snow hat on the cab, hood steam, the hero's porch light, the kid's sled ----
  const ladder2 = new THREE.Group(); root.add(ladder2);
  { const foot: V3 = [0.95, 0, -1.6], topY = 2.95, topX = 1.55, L = Math.hypot(topY, topX - foot[0]), a = Math.atan2(topX - foot[0], topY);
    const lg = new THREE.Group(); lg.position.set(...foot); lg.rotation.z = -a; ladder2.add(lg); const al = col("#c8ccd4", 0.35, 0.8);
    for (const zz of [-0.24, 0.24]) mesh(new THREE.BoxGeometry(0.08, L, 0.05).translate(0, L / 2, 0), al, [0, 0, zz], lg);
    for (let i = 1; i < 10; i++) mesh(cylM(0.018, 0.018, 0.48, 8).rotateX(Math.PI / 2), al, [0, i * (L / 10), 0], lg); }
  const cabSnow = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), snowRoof); cabSnow.scale.set(0.82, 0.2, 0.62); cabSnow.castShadow = true;
  const hoodSteam: THREE.Sprite[] = []; for (let i = 0; i < 7; i++) hoodSteam.push(mist(root, [0, -50, 0], 0.5, "#f4f6fa", 0));
  const porchH = new THREE.PointLight("#ffc070", 0, 7, 1.5); porchH.position.set(3.2, HFL + 2.5, HZ1 + 0.4); root.add(porchH);
  const porchHG = glow(root, [3.2, HFL + 2.45, HZ1 + 0.12], "#ffc070", 0.5, 0);
  mesh(new THREE.BoxGeometry(0.16, 0.22, 0.1), col("#2a2a30", 0.4, 0.5), [3.2, HFL + 2.45, HZ1 + 0.06]);
  const sled = new THREE.Group(); root.add(sled);
  { const red = col("#d8322a", 0.45); mesh(new THREE.BoxGeometry(0.5, 0.05, 1.0), red, [0, 0.14, 0], sled); for (const x of [-0.22, 0.22]) mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 12, Math.PI).rotateY(Math.PI / 2), col("#c8ccd4", 0.3, 0.8), [x, 0.1, 0.45], sled);
    for (const x of [-0.22, 0.22]) mesh(new THREE.BoxGeometry(0.02, 0.02, 1.0), col("#c8ccd4", 0.3, 0.8), [x, 0.02, 0], sled); }
  // ================================================================ ICE: icicles, the dam, the slab ================================================================
  // icicles along the neighbour's east eave (c.iceN scales length; each has its own max length; the ones over the cab are short)
  const iceSpots: { z: number; l: number; x: number }[] = [];
  for (let i = 0; i < 46; i++) { const z = NZ0 - 0.2 + i * 0.185 + (hsh(i, 71) - 0.5) * 0.06; const overCab = z > FZ.CAB_Z - 0.75 && z < FZ.CAB_Z + 0.75;
    const base = overCab ? 0.55 : z > FZ.DOOR_N[2] - 0.75 && z < FZ.DOOR_N[2] + 0.75 ? 2.15 : 0.9 + hsh(i, 73) * 0.7; iceSpots.push({ z, l: base * (0.75 + 0.35 * hsh(i, 75)), x: NEX + 0.02 + (hsh(i, 77) - 0.5) * 0.06 }); }
  const icicles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.045, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0), iceM, iceSpots.length); icicles.castShadow = true; root.add(icicles);
  // the ice dam: a lumpy ridge of ice along the eave edge on the roof (c.damN 0..1); the slab = the part over the cab (falls, c.slab)
  const damG = new THREE.Group(); root.add(damG);
  const damSegs: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) { const z = NZ0 + 0.3 + i * 0.6; if (z > FZ.CAB_Z - 1.2 && z < FZ.CAB_Z + 1.2) continue;
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 6, 12).rotateX(Math.PI / 2), iceM); m.position.set(NEX - 0.25, NEY + 0.12, z); m.rotation.z = -nEast.a; m.castShadow = true; damG.add(m); damSegs.push(m); }
  const slabG = new THREE.Group(); root.add(slabG);
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 2.3, 4, 2, 6), iceM); const pos = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + 0.05 * Math.sin(pos.getZ(i) * 7 + pos.getX(i) * 3)); m.geometry.computeVertexNormals(); m.castShadow = true; slabG.add(m);
    for (let i = 0; i < 9; i++) { const ic = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4 + hsh(i, 81) * 0.35, 7).rotateX(Math.PI), iceM); ic.position.set(0.38, -0.35 - hsh(i, 81) * 0.15, -1.0 + i * 0.25); slabG.add(ic); } }
  const SLAB0: V3 = [NEX - 0.1, NEY + 0.05, FZ.CAB_Z];
  // ice chunks for the crash (instanced, c.crushT drives a burst)
  const chunkN = 40, chunks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), iceM, chunkN); chunks.castShadow = true; root.add(chunks);
  // steam off the neighbour's east roof (soft puffs, c.steamN), the thaw drips from his gutter
  const roofSteam: THREE.Sprite[] = []; for (let i = 0; i < 14; i++) roofSteam.push(mist(root, [0, -50, 0], 1.4, "#f2f4f8", 0));
  const dripN = 24, drips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6), dropM, dripN); root.add(drips);

  crushG.add(cabSnow); cabSnow.position.set(0, 1.86, 0.12);
  // ================================================================ SKY THINGS: snowfall, the storm wall, hills, pines, water tower ================================================================
  const snow = snowfall(1600, [[-16, 0, -12], [16, 14, 22]], 3, 1.6, 2.2, 4.5); root.add(snow.mesh);
  const snowIn = snowfall(260, [[2.2, 3.3, -6.8], [7.8, 6.3, -0.2]], 9, 0.8, 0.7, 1.6); root.add(snowIn.mesh);   // flakes blown into the attic
  const stormG = new THREE.Group(); root.add(stormG); stormG.rotation.y = Math.PI / 2; stormG.position.z = -60;   // the blizzard rolls in from the west, down the street
  { const sm2 = new THREE.MeshStandardMaterial({ color: "#3a4258", roughness: 1, emissive: "#20263a", emissiveIntensity: 0.4, fog: false });   // far beyond the fog: draw it unfogged or it vanishes into the sky
    for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), sm2); m.position.set(-120 + i * 10 + hsh(i, 91) * 6, 28 + hsh(i, 93) * 26, -150 - hsh(i, 95) * 30); m.scale.set(16 + hsh(i, 97) * 10, 10 + hsh(i, 99) * 8, 10); stormG.add(m); }
    for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), sm2); m.position.set(-110 + i * 11, 12 + hsh(i, 101) * 6, -135); m.scale.set(14, 9, 8); stormG.add(m); } }
  const lightning = new THREE.PointLight("#c8d8ff", 0, 260, 1.0); lightning.position.set(-120, 40, 20); root.add(lightning);
  { const hm = mat("snow_02", 20, "#eef2fa", { rough: 0.9 });
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), hm); m.position.set(-160 + i * 40, -2, -110 - hsh(i, 111) * 40); m.scale.set(45 + hsh(i, 113) * 30, 10 + hsh(i, 115) * 14, 30); m.receiveShadow = true; root.add(m); } }
  for (let i = 0; i < 34; i++) { const x = -45 + hsh(i, 121) * 90, z = -14 - hsh(i, 123) * 40; if (x > -14 && x < 10 && z > -12) continue; ph(hsh(i, 125) < 0.6 ? "pine_bare" : "oak_lite", [x, 0, z], hsh(i, 127) * 6, { h: 6 + hsh(i, 129) * 6 }); }
  { const tw = new THREE.Group(); add(tw, [-34, 0, -58]); const tm = col("#a8b8c8", 0.5, 0.4);
    for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) mesh(cylM(0.18, 0.18, 14, 8).translate(0, 7, 0), tm, [x, 0, z], tw);
    mesh(new THREE.CylinderGeometry(4, 4, 5, 24), tm, [0, 16.5, 0], tw); mesh(new THREE.ConeGeometry(4.3, 2.2, 24), tm, [0, 20.1, 0], tw);
    const tt = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.3), new THREE.MeshStandardMaterial({ map: signTex("fzTower", ["FROSTBITE"], { w: 512, h: 110, bg: "#a8b8c8", fg: "#2a3a5a", worn: false, font: "900 %spx Arial Black, Arial, sans-serif" }), roughness: 0.6, transparent: true })); tt.position.set(0, 16.6, 4.02); tw.add(tt); }

  mb.flush(root);

  // ================================================================ THE SLICES (the mechanism world) ================================================================
  const slices = new THREE.Group(); slices.name = "slices"; root.add(slices);
  const sb = new MB();
  const cutFace = col("#f4eee2", 0.85), cutDark = col("#5a4a3a", 0.9);
  const deckCut = col("#b07a44", 0.8), shingleCut = col("#3a3f4c", 0.7);
  /** a dollhouse slice of a gable house cut at z = 0 (depth D toward -z): returns the inside y levels */
  const slice = (X: number, w: number, wallH0: number, rise: number, ov: number, fl: number, roofM: THREE.Material, wallM: THREE.Material, inner: THREE.Material, insT: number) => {
    const D = 3.2, x0 = X - w / 2, x1 = X + w / 2, hw = w / 2, a = Math.atan2(rise, hw), runO = hw + ov, L = Math.hypot(runO, (rise * runO) / hw);
    // ground (snow) in front and around, a floor slab, the back wall (inner paint), side walls (cut at z 0: their cut faces show)
    sp([X - 9, -0.4, -D - 2], [X + 9, 0, 3.5], snowM, sb);
    sp([x0, 0, -D], [x1, fl, 0], col("#8a847a", 0.9), sb);
    sp([x0 + 0.14, fl, -D], [x1 - 0.14, wallH0 - 0.3, -D + 0.08], inner, sb);
    for (const x of [x0, x1 - 0.14]) { sp([x, 0, -D], [x + 0.14, wallH0, 0], wallM, sb); sp([x, 0, -0.01], [x + 0.14, wallH0, 0.0], cutFace, sb); }
    // the ceiling / attic floor with its insulation (pink, thickness insT) and the ceiling paint under it
    sp([x0 + 0.14, wallH0 - 0.3, -D], [x1 - 0.14, wallH0 - 0.25, 0], col("#f6f0e2", 0.85), sb);
    for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.4) sp([x - 0.025, wallH0 - 0.25, -D], [x + 0.025, wallH0 - 0.05, 0], joistM, sb);
    sp([x0 + 0.14, wallH0 - 0.25, -D], [x1 - 0.14, wallH0 - 0.25 + insT, 0], pinkM, sb);
    // the roof: rafters cut at z 0 (their ends show), the deck, shingles; gable back wall in the attic (sheathing)
    for (const s of [-1, 1]) {
      const cx = X + s * (runO / 2), cy = wallH0 + rise - (rise * runO) / (2 * hw);
      sb.add(new THREE.BoxGeometry(L, 0.06, D), deckIn, [cx, cy, -D / 2], [0, 0, -s * a]);
      sb.add(new THREE.BoxGeometry(L, 0.035, D), roofM, [cx + s * 0.045 * Math.sin(a), cy + 0.045 * Math.cos(a), -D / 2], [0, 0, -s * a]);
      // the cut shows the layers: wood deck, then dark shingles (the water sneaks "under his shingles"), then the snow
      sb.add(new THREE.BoxGeometry(L, 0.06, 0.012), deckCut, [cx, cy, 0.0], [0, 0, -s * a]);
      sb.add(new THREE.BoxGeometry(L, 0.04, 0.012), shingleCut, [cx + s * 0.05 * Math.sin(a), cy + 0.05 * Math.cos(a), 0.0], [0, 0, -s * a]);
      for (let z = -D + 0.2; z < 0; z += 0.6) sb.add(new THREE.BoxGeometry(L - 0.2, 0.14, 0.05), raftM, [X + s * hw / 2 - s * 0.08 * Math.sin(a), wallH0 + rise / 2 - 0.1 * Math.cos(a), z], [0, 0, -s * a]);
      sb.add(new THREE.BoxGeometry(0.05, 0.18, D), trim, [X + s * runO + s * 0.02, wallH0 - (rise * ov) / hw - 0.05, -D / 2]);
    }
    const shp = new THREE.Shape([new THREE.Vector2(-hw, 0), new THREE.Vector2(hw, 0), new THREE.Vector2(0, rise)]);
    sb.add(extr(shp, 0.04), deckIn, [X, wallH0, -D]);
    return { D, x0, x1, a, runO, L, hw, eaveY: wallH0 - (rise * ov) / hw };
  };
  // ---- SL_H: the hero's house (tall, cold attic, thick pink layer) ----
  const SH = FZ.SLH, sh = slice(SH[0], 6, 3.3, 3.2, 0.45, 0.3, roofH, sideH, new THREE.MeshStandardMaterial({ map: paperN, roughness: 0.9, color: "#cfe0f0" }), 0.42);
  // living room: fireplace with fire, an armchair, a rug, a lamp, a picture
  sp([SH[0] - 0.8, 0.3, -sh.D + 0.08], [SH[0] + 0.8, 1.6, -sh.D + 0.5], mat("red_brick_03", 0.5, "#b0604a"), sb);
  sp([SH[0] - 0.5, 0.3, -sh.D + 0.3], [SH[0] + 0.5, 1.0, -sh.D + 0.52], col("#1a1410", 0.9), sb);
  sp([SH[0] - 0.95, 1.6, -sh.D + 0.08], [SH[0] + 0.95, 1.7, -sh.D + 0.6], wood, sb);
  const fireS = mist(slices, [SH[0], 0.6, -sh.D + 0.5], 0.7, "#ffa040", 0.9); fireS.material.blending = THREE.AdditiveBlending;
  const fireL = new THREE.PointLight("#ff9a40", 6, 9, 1.5); fireL.position.set(SH[0], 0.8, -sh.D + 1.0); slices.add(fireL);
  ph("ArmChair_01" as PhModel, [SH[0] + 1.5, 0.3, -1.6], -0.7, { h: 0.95 }, slices);
  sp([SH[0] - 2.0, 0.3, -2.6], [SH[0] + 2.0, 0.312, -0.6], col("#b8463a", 0.95), sb);
  // frost spikes hanging from the hero slice's rafters + a little icicle row inside the cold attic (no frost decal: it read as static)
  for (let i = 0; i < 26; i++) { const s2 = i % 2 ? 1 : -1, u = 0.12 + hsh(i, 171) * 0.75, x = SH[0] + s2 * sh.hw * (1 - u), y = 3.3 + 3.2 * u - 0.16;
    const ic = mesh(new THREE.ConeGeometry(0.025, 0.12 + hsh(i, 173) * 0.16, 6).rotateX(Math.PI), iceM, [x, y - 0.1, -0.25 - hsh(i, 175) * 2.6], slices, false); void ic; }
  const shCold = new THREE.PointLight("#8ab8ff", 2.5, 6, 1.5); shCold.position.set(SH[0], 4.5, -1.0); slices.add(shCold);
  // snow on the hero slice's roof: thick and even
  for (const s of [-1, 1]) { const cx = SH[0] + s * (sh.runO / 2), cy = 3.3 + 3.2 - (3.2 * sh.runO) / (2 * sh.hw); const g = new THREE.Mesh(new THREE.BoxGeometry(sh.L * 0.97, 0.42, sh.D + 0.05).translate(0, 0.21, 0), snowRoof); g.position.set(cx + s * 0.07 * Math.sin(sh.a), cy + 0.07 * Math.cos(sh.a), -sh.D / 2); g.rotation.z = -s * sh.a; g.castShadow = true; slices.add(g); }
  // heat waves downstairs (soft orange cards that rise and stop under the pink layer)
  const heatH: THREE.Sprite[] = []; for (let i = 0; i < 6; i++) { const m = mist(slices, [SH[0] - 1.8 + i * 0.7, 1.4, -0.8], 0.9, "#ffb070", 0); m.material.blending = THREE.AdditiveBlending; heatH.push(m); }
  // ---- SL_N: the neighbour's house (wide low, hot attic, thin layer, the ice dam on the east eave) ----
  const SN = FZ.SLN, sn = slice(SN[0], 7.8, 3.4, 2.4, 1.1, 0.3, roofN, sideN, wallK, 0.08);
  const SNX1 = sn.x1;   // the east wall's outer face
  // behind both slices: snowy ground and a loose row of pines, so the sky behind the cutaway is not empty
  for (const X of [SH[0], SN[0]]) { sp([X - 16, -0.4, -18], [X + 16, 0, -5.2], snowM, sb);
    for (let i = 0; i < 9; i++) { const x = X - 13 + i * 3.2 + (hsh(i + X, 331) - 0.5) * 1.6, z = -8 - hsh(i + X, 333) * 7; ph(hsh(i + X, 335) < 0.6 ? "pine_bare" : "oak_lite", [x, 0, z], hsh(i + X, 337) * 6, { h: 5 + hsh(i + X, 339) * 4 }); } }
  // the kitchen in the slice: table near the east wall, the light over it, soup, a chair, the window on the east wall (cut)
  const ST: V3 = [SNX1 - 1.25, 0.3, -1.3], SLIGHT: V3 = [ST[0], 3.4 - 0.75, ST[2]], SSOUP: V3 = [ST[0] + 0.12, 0.3 + 0.8, ST[2] + 0.18];
  table(ST, slices); ph("dining_chair_02", [ST[0] - 0.75, 0.3, ST[2]], Math.PI / 2, { h: 0.95 }, slices);
  const sBowl = new THREE.Group(); add(sBowl, SSOUP, 0, slices);
  mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.06, 0), new THREE.Vector2(0.1, 0.03), new THREE.Vector2(0.13, 0.08), new THREE.Vector2(0.135, 0.085)], 28), new THREE.MeshStandardMaterial({ color: "#f4f2ee", roughness: 0.3, side: THREE.DoubleSide }), [0, 0, 0], sBowl);
  mesh(new THREE.CircleGeometry(0.118, 28).rotateX(-Math.PI / 2), soupM, [0, 0.066, 0], sBowl);
  const sLightG = new THREE.Group(); add(sLightG, SLIGHT, 0, slices);
  mesh(cylM(0.008, 0.008, 0.48, 6).translate(0, 0.24, 0), blackM, [0, 0, 0], sLightG);
  { const shade = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.03, 0.12), new THREE.Vector2(0.08, 0.1), new THREE.Vector2(0.2, 0.0), new THREE.Vector2(0.205, -0.01)], 28), new THREE.MeshStandardMaterial({ color: "#2e7a5a", roughness: 0.45, side: THREE.DoubleSide })); sLightG.add(shade);
    mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.1) }), [0, 0.02, 0], sLightG, false); }
  const sKL = new THREE.PointLight("#ffc880", 5, 7, 1.4); sKL.position.set(SLIGHT[0], SLIGHT[1] - 0.15, SLIGHT[2]); slices.add(sKL);
  sp([SN[0] - 3.6, 0.3, -sn.D + 0.08], [SN[0] - 1.8, 1.2, -sn.D + 0.7], cabK, sb); sp([SN[0] - 3.62, 1.2, -sn.D + 0.06], [SN[0] - 1.78, 1.25, -sn.D + 0.72], ctop, sb);
  ph("pot_enamel_01", [SN[0] - 2.4, 1.25, -sn.D + 0.4], 0, { h: 0.2 }, slices);
  // the hot attic: tomatoes (a short row), the duct glow, orange light
  for (let i = 0; i < 3; i++) { const x = SN[0] - 1.5 + i * 0.9; sp([x - 0.3, 3.48, -2.2], [x + 0.3, 3.75, -1.2], mat("weathered_planks", 0.6, "#9a6a40"), sb);
    mesh(cylM(0.015, 0.02, 1.0, 6), stemM, [x, 3.75 + 0.5, -1.7], slices);
    for (let k = 0; k < 5; k++) { const lf = mesh(new THREE.IcosahedronGeometry(0.1, 0), leafM, [x + Math.cos(k * 2.3) * 0.11, 3.95 + k * 0.15, -1.7 + Math.sin(k * 2.3) * 0.11], slices); lf.scale.set(1.3, 0.55, 1); }
    for (let k = 0; k < 2; k++) mesh(new THREE.SphereGeometry(0.06, 14, 10), tomM, [x + (k ? 0.12 : -0.1), 4.05 + k * 0.25, -1.55], slices); }
  const sHot = new THREE.PointLight("#ff8a3a", 6, 7, 1.4); sHot.position.set(SN[0], 4.4, -1.2); slices.add(sHot);
  const heatN: THREE.Sprite[] = []; for (let i = 0; i < 8; i++) { const m = mist(slices, [SN[0] - 2.4 + i * 0.7, 4.0, -0.6], 0.8, "#ffa050", 0); m.material.blending = THREE.AdditiveBlending; heatN.push(m); }
  // the neighbour's slice roof snow: east plane in pieces that melt from below (c.meltS), the west plane plain
  const snE: { cx: number; cy: number } = { cx: SN[0] + sn.runO / 2, cy: 3.4 + 2.4 - (2.4 * sn.runO) / (2 * sn.hw) };
  const sSnowE = new THREE.Group(); sSnowE.position.set(snE.cx + 0.07 * Math.sin(sn.a), snE.cy + 0.07 * Math.cos(sn.a), -sn.D / 2); sSnowE.rotation.z = -sn.a; slices.add(sSnowE);
  const sSnowEm = new THREE.Mesh(new THREE.BoxGeometry(sn.L * 0.95, 0.4, sn.D + 0.05).translate(0, 0.2, 0), snowRoof); sSnowEm.castShadow = true; sSnowE.add(sSnowEm);
  const sMelt = new THREE.Mesh(new THREE.BoxGeometry(sn.L * 0.95, 0.05, sn.D + 0.12).translate(0, 0.025, 0), new THREE.MeshStandardMaterial({ color: "#3f9ff0", roughness: 0.05, transparent: true, opacity: 0.9, envMapIntensity: 2, emissive: "#1d5fa8", emissiveIntensity: 0.35 })); sSnowE.add(sMelt);   // the water film under the snow, showing at the cut
  { const snW = { cx: SN[0] - sn.runO / 2, cy: snE.cy }; const g = new THREE.Mesh(new THREE.BoxGeometry(sn.L * 0.95, 0.4, sn.D + 0.05).translate(0, 0.2, 0), snowRoof); g.position.set(snW.cx - 0.07 * Math.sin(sn.a), snW.cy + 0.07 * Math.cos(sn.a), -sn.D / 2); g.rotation.z = sn.a; g.castShadow = true; slices.add(g); }
  // the eave on the slice: gutter, the ice dam (grows), icicles (grow), the pond behind the dam, thermometers on the deck
  const SEX = SN[0] + sn.runO, SEY = sn.eaveY;
  mesh(cylM(0.075, 0.075, sn.D + 0.2, 12, true).rotateX(Math.PI / 2), col("#e8eaee", 0.4, 0.4), [SEX + 0.02, SEY - 0.14, -sn.D / 2], slices);
  const sDam = new THREE.Group(); { const x0 = SEX - 0.25, y0 = 3.4 + 2.4 * (1 - (x0 - SN[0]) / sn.hw); sDam.position.set(x0, y0, -sn.D / 2); } sDam.rotation.z = -sn.a; slices.add(sDam);   // origin on the roof deck line
  const damShape = new THREE.Shape(); damShape.moveTo(-0.62, 0.07); damShape.lineTo(0.24, 0.07); damShape.lineTo(0.24, 0.44); damShape.quadraticCurveTo(0.02, 0.48, -0.62, 0.1); damShape.closePath();
  const damIce = new THREE.MeshStandardMaterial({ color: "#a6dbff", roughness: 0.3, envMapIntensity: 1.6, emissive: "#3a78b8", emissiveIntensity: 0.3 });   // opaque: a clean block of blue ice, not glass
  const sDamM = new THREE.Mesh(new THREE.ExtrudeGeometry(damShape, { depth: sn.D + 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }).translate(0, 0, -(sn.D + 0.1) / 2), damIce); sDamM.castShadow = true; sDam.add(sDamM);   // a wedge of blue ice, deepest at the edge
  const sIce = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0), iceM, 14); slices.add(sIce);
  const sPond = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, sn.D + 0.1), new THREE.MeshStandardMaterial({ color: "#2a8af0", roughness: 0.08, envMapIntensity: 2.0, emissive: "#1a5aa0", emissiveIntensity: 0.45 })); slices.add(sPond);
  const thS1 = thermoDial("s1", "40°", true, [0, 0, 0], 0, 0.18, slices), thS2 = thermoDial("s2", "10°", false, [0, 0, 0], 0, 0.18, slices);
  { const u = 0.42, px = SN[0] + sn.hw * (1 - u) * 0 + (sn.hw * u), py = 3.4 + 2.4 * (1 - u); thS1.g.position.set(px, py + 0.32, 0.02); thS2.g.position.set(SEX - 0.35, SEY + 0.7, 0.02); }
  // the meltwater drop that rides down the deck (c.drop1 0..1 along the slope, then freezes), the leak drops (c.leak)
  const sDrop = mesh(new THREE.SphereGeometry(0.085, 18, 14), new THREE.MeshStandardMaterial({ color: "#2f8ff0", roughness: 0.06, envMapIntensity: 2.2, emissive: "#1a5fb0", emissiveIntensity: 0.5 }), [0, 0, 0], slices, false);
  const sLeak = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), dropM, 16); slices.add(sLeak);
  // the brass key on its red string, hung on a nail at the slice's cut edge (the loophole key), c.keyT = seconds since it turns
  // p18 final: hung from a nail under the roof deck, right of the neighbour and below the 40 deg dial, so it is IN the reveal's frame (the old spot by the east wall was outside it)
  const keyG = new THREE.Group(); keyG.position.set(SN[0] + 2.2, 3.4 + 2.4 * (1 - 2.2 / 3.9) - 0.16, 0.05); slices.add(keyG);
  const keyPiv = new THREE.Group(); keyG.add(keyPiv);
  { const brass = new THREE.MeshStandardMaterial({ color: "#d2a642", roughness: 0.28, metalness: 0.9, envMapIntensity: 1.4 }), red = new THREE.MeshStandardMaterial({ color: "#c81e1e", roughness: 0.7 });
    mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6).rotateX(Math.PI / 2), steel, [0, 0, -0.03], keyG);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 5).translate(0, -0.07, 0), red); keyPiv.add(str);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 18), brass); bow.position.y = -0.17; keyPiv.add(bow);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.12, 0.01), brass); shaft.position.y = -0.26; keyPiv.add(shaft);
    for (const [y, w] of [[-0.3, 0.034], [-0.32, 0.022]] as [number, number][]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.014, 0.01), brass); b.position.set(w / 2, y, 0); keyPiv.add(b); }
    keyPiv.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); }
  // outside the slices: a dark blue backdrop wall far behind (the night) and snowfall
  const slSnow = snowfall(500, [[293, 0, -3], [340, 9, 4]], 17, 1.4, 1.8, 3.5); slices.add(slSnow.mesh);
  sb.flush(slices);

  // ================================================================ POSE ================================================================
  const IM = new THREE.Matrix4(), IP = new THREE.Vector3(), IQ = new THREE.Quaternion(), IS = new THREE.Vector3(), E = new THREE.Euler();
  const fanAxis = new THREE.Vector3();
  const pose = (t: number, c: Record<string, number>, light?: string) => {
    const night = light ? /Night|3am|Storm|Attic|Kit3/.test(light) : false;
    const dusk = light ? /Dusk|Sunset|Kit$/.test(light) : false;
    // windows: the street's warm windows at dusk/night; the neighbour's brighter (hot house)
    const winK = c.winLit ?? (night ? 1 : dusk ? 0.75 : 0.0);
    for (const w of glowWins) { const o = w.order < 0 ? (w.order === -2 ? (night || dusk ? Math.max(0.6, winK) : 0) : winK) : winK * (w.order < 8 ? 1 : 0.8);
      (w.m.material as THREE.MeshBasicMaterial).opacity = o * (w.order === -2 ? 0.95 : 0.75); w.m.visible = o > 0.01; }
    // the streetlight
    const sl = c.streetL ?? (night ? 1 : dusk ? 0.6 : 0); streetL.intensity = 14 * sl; (streetGlow.material as THREE.SpriteMaterial).opacity = sl; streetGlow.visible = sl > 0.01;
    // snowfall + attic flakes
    snow.set(t, c.snow ?? 0, 0, c.snowStreak ?? 0); snowIn.set(t * 1.6, c.snowIn ?? 0);
    slSnow.set(t, c.slSnow ?? 0);
    // the deep morning drifts
    const deep = c.deep ?? 0; deepG.visible = deep > 0.01; deepG.scale.set(1, Math.max(0.01, deep), 1);
    // hero roof snow (thin before the storm, thick after)
    const rh = c.roofH ?? 0.12; for (const s of hSnow) s.m.scale.y = 0.04 + 0.42 * rh;
    // neighbour roof: west plane + east front/rear; melt from below lowers the snow, steam, slide
    const rn = c.roofN ?? 0.12, melt = c.meltN ?? 0, slide = c.slideN ?? 0;
    nSnowW.m.scale.y = 0.04 + 0.42 * rn * (1 - 0.85 * melt);
    nSnowEF.m.scale.y = Math.max(0.001, (0.04 + 0.42 * rn) * (1 - melt)); nSnowEF.g.visible = melt < 0.995;
    { const q = cl((melt - 0.45) / 0.55, 0, 1); nSnowEFMat.opacity = 1 - q * q * (3 - 2 * q); nSnowEF.m.castShadow = melt < 0.45; }
    nSnowER.m.scale.y = Math.max(0.001, (0.04 + 0.42 * rn) * (1 - 0.4 * melt)); nSnowER.m.position.x = slide * (nEast.L * 1.1); nSnowER.g.visible = slide < 0.995 && melt < 0.995;
    nSnowER.m.position.y = -slide * slide * 3.2;
    wetPlane.visible = melt > 0.05;
    // steam off the neighbour's east roof (and from his chimney)
    const st = c.steamN ?? 0;
    roofSteam.forEach((m, i) => { const ph = ((t * 0.18 + i / roofSteam.length) % 1), u = (i * 0.37) % 1, z = NZ0 + 0.4 + u * (NZ1 - NZ0 - 0.8), along = 0.25 + 0.6 * ((i * 0.53) % 1);
      const x = NXR + (NEX - NXR) * along, y = NW + NRISE * (1 - along) + 0.2 + ph * 1.6; m.position.set(x + Math.sin(t * 0.7 + i) * 0.15, y, z); m.scale.set(1.2 + ph * 1.4, (1.2 + ph * 1.4) * 0.7, 1);
      m.material.opacity = st * 0.32 * Math.sin(Math.PI * ph); m.visible = st > 0.01; });
    hSmoke.forEach((m, i) => { const ph = (t * 0.18 + i / hSmoke.length) % 1; m.position.set(6.7 - ph * 0.6, HW + HRISE + 0.85 + ph * 1.8, -5.1 + ph * 0.2); m.scale.set(0.4 + ph * 0.9, (0.4 + ph * 0.9) * 0.7, 1); m.material.opacity = (c.heroSmoke ?? 0) * 0.2 * Math.sin(Math.PI * ph); m.visible = (c.heroSmoke ?? 0) > 0.01; });
    birds.forEach((b, i) => { const on = (c.birds ?? 0) > 0.5, x = (c.birdX ?? 0) + [0, -0.9, -1.6, 0.7][i], y = 7.0 + [0, 0.35, -0.2, 0.5][i] + 0.08 * Math.sin(t * 2 + i), flap = 0.55 + 0.45 * Math.sin(t * 9 + i * 1.7);
      b.visible = on; b.position.set(x, y, (c.birdZ ?? -14) + [0, 0.6, -0.4, 0.3][i]); b.scale.set(1, flap, 1); b.lookAt(x, y, 20); });
    smoke.forEach((m, i) => { const ph = (t * 0.22 + i / smoke.length) % 1; m.position.set(-10.1 + ph * 0.8, NW + NRISE + 0.9 + ph * 2.2, -5.9 - ph * 0.3); m.scale.set(0.6 + ph * 1.2, (0.6 + ph * 1.2) * 0.7, 1); m.material.opacity = (c.chimney ?? 1) * 0.28 * Math.sin(Math.PI * ph); });
    // icicles (neighbour's east eave)
    const iceN = c.iceN ?? 0, fallen = c.drop ?? 0;
    iceSpots.forEach((q, k) => { const L = Math.max(0.001, q.l * iceN); const overCab = q.z > FZ.CAB_Z - 0.75 && q.z < FZ.CAB_Z + 0.75; const goneK = overCab ? cl((c.slab ?? 0) * 3) : 0;
      const fy = fallen > 0 ? -2.6 * fallen * fallen : 0; IP.set(q.x + (fallen > 0 ? 0.3 * fallen : 0), NEY - 0.12 + fy, q.z); IQ.setFromEuler(E.set(0, 0, fallen * (hsh(k, 3) - 0.5) * 1.5));
      IS.set(1 + 0.6 * iceN, (goneK > 0.5 || (fallen > 0.55)) ? 0.001 : L, 1 + 0.6 * iceN); IM.compose(IP, IQ, IS); icicles.setMatrixAt(k, IM); });
    icicles.instanceMatrix.needsUpdate = true; icicles.visible = iceN > 0.005;
    // the ice dam segments + the slab over the cab
    const dam = c.damN ?? 0; damG.visible = dam > 0.01 && fallen < 0.6;
    damSegs.forEach((m, i) => { m.scale.set(0.3 + 0.7 * dam, 0.3 + 0.9 * dam, 1); m.position.y = NEY + 0.08 + 0.06 * dam - 2.6 * fallen * fallen; m.position.x = NEX - 0.25 + 0.4 * fallen + 0.02 * Math.sin(i); });
    const slab = c.slab ?? 0, sk = c.slabCreep ?? 0;
    slabG.visible = dam > 0.05;
    { const s0 = 0.35 + 0.65 * dam;
      if (slab <= 0) { slabG.position.set(SLAB0[0] + 0.12 * sk, SLAB0[1] - 0.02 * sk, SLAB0[2]); slabG.rotation.set(0, 0, -nEast.a + 0.18 * sk); }
      else { const u = cl(slab), y1 = 1.86 + 0.2 + 0.0; const fy = SLAB0[1] + (y1 - SLAB0[1]) * u * u, fx = SLAB0[0] + (FZ.TRUCK[0] + 0.15 - SLAB0[0]) * u;
        slabG.position.set(fx, slab >= 1 ? y1 - 0.18 * cl((c.crush ?? 0) - 0) : fy, SLAB0[2]); slabG.rotation.set(0, 0, (-nEast.a + 0.18) * (1 - u) + 0.05 * u); }
      slabG.scale.set(s0, s0, 1); }
    gutterG.position.y = NEY - 0.14 - 2.4 * fallen * fallen; gutterG.position.x = NEX - 0.02 + 0.5 * fallen; gutterG.rotation.x = 0.06 * fallen;
    chairG.visible = (c.chairOn ?? 0) > 0.5;
    // the pickup: position, bob, crush, bow, alarm
    const tz = c.truckZ ?? FZ.TRUCK[2]; truckG.position.set(FZ.TRUCK[0], 0, tz); truckG.rotation.y = Math.PI; truckG.visible = (c.truckOn ?? 1) > 0.5;
    pk.set({ dist: tz * -1, t, bob: c.truckBob ?? 0, doorL: c.doorL ?? 0, lamps: c.truckLamps ?? 0 });
    const cr = c.crush ?? 0; const sq = cr <= 1 ? 1 - 0.22 * cl(cr) : 0.78 - 0.36 * cl(cr - 1); crushG.scale.set(1 + 0.08 * (1 - sq), sq, 1 + 0.02 * (1 - sq));
    const bk = c.bowPop ?? 0; bowG.position.y = pk.HOOD[1] + 0.06 + 2.2 * bk - 3.0 * bk * bk; bowG.rotation.z = 6 * bk; bowG.visible = (c.bowOn ?? 1) > 0.5;
    const al = c.alarm ?? 0, blink = al > 0 ? (Math.floor(t * 5) % 2 ? 1 : 0.15) : 0;
    alarmL.intensity = 6 * al * blink; alarmGlows.forEach((g) => { (g.material as THREE.SpriteMaterial).opacity = al * blink; g.visible = al > 0.01; });
    // ice chunks of the crash (c.crushT seconds since the final hit)
    const ct = c.crushT ?? -1; chunks.visible = ct >= 0 && ct < 1.2;
    if (chunks.visible) { for (let i = 0; i < chunkN; i++) { const a = hsh(i, 131) * TAU, v = 0.8 + hsh(i, 133) * 1.8, up = 1.5 + hsh(i, 135) * 2.6, tt = Math.min(ct, 0.9);
        IP.set(FZ.TRUCK[0] + Math.cos(a) * v * tt, Math.max(0.06, 2.1 + up * tt - 4.9 * tt * tt), FZ.CAB_Z + Math.sin(a) * v * tt);
        IQ.setFromEuler(E.set(tt * 5 * hsh(i, 2), tt * 4, tt * 3)); const s = 0.04 + 0.07 * hsh(i, 137); IS.set(s, s * 0.8, s); IM.compose(IP, IQ, IS); chunks.setMatrixAt(i, IM); }
      chunks.instanceMatrix.needsUpdate = true; }
    // thaw drips from the neighbour's gutter (c.thaw)
    const th = c.thaw ?? 0; drips.visible = th > 0.01;
    if (drips.visible) { for (let i = 0; i < dripN; i++) { const ph = (t * 0.9 + hsh(i, 141)) % 1, z = NZ0 + 0.3 + hsh(i, 143) * (NZ1 - NZ0 - 0.6), y = NEY - 0.2 - 2.4 * ph * ph; IP.set(NEX + 0.02, Math.max(0.02, y), z); IQ.identity(); IS.setScalar(th); IM.compose(IP, IQ, IS); drips.setMatrixAt(i, IM); } drips.instanceMatrix.needsUpdate = true; }
    // hero: vent louvers, soffit flaps, the attic: insulation, frost, bulb sway, spiders' web tremble
    const vo = c.ventO ?? 0; louvers.forEach((m) => { m.rotation.x = -1.2 * vo; });
    const so = c.soffit ?? 0; soffit.forEach((g, i) => { const k = cl(so - (soffit.length - 1 - i)), ov = k < 1 ? Math.sin(k * Math.PI) * 0.3 : 0; g.rotation.z = -(1.25 * k + ov); });
    const ins = c.insul ?? 0, fl = c.fluff ?? 0;
    bays.forEach((m) => { const i = m.userData.i as number, k = cl(ins * (bays.length / 2) - (JZ.length - 2 - i) * 0.5); m.scale.y = Math.max(0.001, 0.19 * k * (1 + 0.6 * fl * k)); m.visible = k > 0.01; });
    const nRolls = Math.round(9 * (1 - cl(c.rollsUsed ?? 0))); rolls.forEach((m, i) => { m.visible = i < nRolls; });
    const fa = c.frostA ?? 0; frostM.opacity = 0.65 * fa;
    nailP.forEach((q, i) => { const L = Math.max(0.001, 0.05 * fa * (0.5 + hsh(i, 151))); IP.set(...q.p); IQ.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...q.d).normalize()); IS.set(1, L, 1); IM.compose(IP, IQ, IS); nails.setMatrixAt(i, IM); });
    nails.instanceMatrix.needsUpdate = true; nails.visible = fa > 0.01;
    thH.needle.rotation.z = 1.9 - 0.9 * fa;
    bulbL.intensity = c.bulb ?? 4; (bulbGlow.material as THREE.SpriteMaterial).opacity = cl((c.bulb ?? 4) / 4);
    webG.rotation.z = 0.04 * Math.sin(t * 9) * (c.webShake ?? 0.3);
    // the fan (placed by the act: fanX/Y/Z + yaw/pitch), spinning, the frost plume along its axis
    const fanOn = c.fanOn ?? 0; fanG.visible = (c.fanShow ?? 0) > 0.5;
    if (fanG.visible) { fanG.position.set(c.fanX ?? 0, c.fanY ?? 0, c.fanZ ?? 0); fanG.rotation.set(c.fanPitch ?? 0, c.fanYaw ?? 0, 0, "YXZ"); fanBlades.rotation.z = -t * 6 * fanOn; fanBlur.rotation.z = -t * 6 * fanOn; fanBladeMat.opacity = 1 - 0.78 * fanOn; (fanBlur.material as THREE.Material).opacity = fanOn; }   // realify() swaps the disc to a lit copy, so drive the mesh's own material
    fanAxis.set(0, 0, 1).applyEuler(fanG.rotation);
    const pl = c.plume ?? 0;
    plume.forEach((m, i) => { const ph = ((t * 1.4 + i / plume.length) % 1); const d = 0.1 + ph * (c.plumeLen ?? 1.1);
      m.position.set(fanG.position.x + fanAxis.x * d + Math.sin(i * 1.7 + t * 3) * 0.04 * d, fanG.position.y + fanAxis.y * d + Math.cos(i * 2.3 + t * 3) * 0.04 * d, fanG.position.z + fanAxis.z * d);
      const s = 0.22 + ph * 0.55; m.scale.set(s, s * 0.7, 1); m.material.opacity = pl * 0.55 * Math.sin(Math.PI * ph) * (1 - 0.3 * ph); m.visible = pl > 0.01 && fanG.visible; });
    // the neighbour's kitchen: thermostat ring, radiator glow, the ceiling light drip, soup ripple, the clock, the cat's tail
    tstatRing.rotation.z = -(c.tstat ?? 0) * 4.2;
    radM.emissiveIntensity = 0.9 * (c.heat ?? 0);
    const dT = c.dripT ?? -1; kDrop.visible = dT >= -0.5 && dT < 0.6;
    if (kDrop.visible) { if (dT < 0) { kDrop.position.set(FZ.LIGHT[0] + 0.12, FZ.LIGHT[1] - 0.02, FZ.LIGHT[2]); kDrop.scale.setScalar(0.5 + (dT + 0.5) * 1.4); }
      else { const u = cl(dT / 0.42); kDrop.position.set(FZ.LIGHT[0] + 0.12 + (FZ.SOUP[0] - FZ.LIGHT[0] - 0.12) * u, FZ.LIGHT[1] - 0.02 - (FZ.LIGHT[1] - FZ.SOUP[1] - 0.06) * u * u, FZ.LIGHT[2] + (FZ.SOUP[2] - FZ.LIGHT[2]) * u); kDrop.scale.setScalar(1.2); kDrop.visible = u < 1; } }
    const rp = c.rippleT ?? -1; ripple.visible = rp >= 0 && rp < 0.8; if (ripple.visible) { ripple.scale.setScalar(1 + rp * 5); (ripple.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - rp / 0.8); }
    soupTop.position.y = 0.066 + 0.004 * Math.sin(t * 8) * (rp >= 0 && rp < 0.8 ? 1 - rp / 0.8 : 0);
    const hrs = c.clockH ?? 18; for (const ck of [kitClock, porchClock]) { ck.hh.rotation.z = -((hrs % 12) / 12) * TAU; ck.mh.rotation.z = -((hrs % 1) * TAU); }
    pend.rotation.x = 0.25 * Math.sin(t * 3.1); catTail.rotation.x = 0.5 * Math.sin(t * 4.0);
    kLight.intensity = c.kLight ?? 5.5;
    // the neighbour's attic: tomatoes swell, thermometer, steam, the desk fan
    const rip = c.ripe ?? 1; tomatoes.forEach((q, i) => { q.m.scale.setScalar(q.r * (0.6 + 0.4 * rip + (i === 3 ? 0.35 * cl((c.swell ?? 0)) : 0))); });
    thN.needle.rotation.z = -1.4; dfanBl.rotation.z = -t * 18;
    natSteam.forEach((m, i) => { const ph = (t * 0.25 + i / natSteam.length) % 1; m.position.y = NW + NRISE - 0.9 + ph * 0.8; m.material.opacity = (c.natSteam ?? 0.6) * 0.3 * Math.sin(Math.PI * ph); });
    (ductGlow.material as THREE.SpriteMaterial).opacity = 0.6 + 0.2 * Math.sin(t * 5);
    void water;
    // the storm wall and lightning
    const sk2 = c.storm ?? 0; stormG.visible = sk2 > 0.01; stormG.position.z = 40 * (1 - sk2);
    lightning.intensity = sk2 > 0 ? 40 * sk2 * (Math.sin(t * 7.3) > 0.985 || Math.sin(t * 3.1 + 1) > 0.992 ? 1 : 0) : 0;
    // spiders shiver, the second ladder, cab snow, hood steam, the hero's porch light, the sled
    { const u = c.flakeT ?? -1; flake.visible = u >= 0; if (u >= 0) { const a = 0.15 - 0.004 * u, b = 0.18 - 0.004 * u + 0.015 * Math.sin(u / 9); flake.position.set(FZ.WEB[0] + 0.088 + 0.66 * a, FZ.WEB[1] + 0.016 + b, FZ.WEB[2] - 0.079 + 0.73 * a); /* across the web, just in front of it */ flake.rotation.set(0, 0.6, u * 0.035); } }
    spiders.forEach((g, i) => { const sh2 = c.shiver ?? 0.5; g.position.x += 0; g.rotation.z = sh2 * 0.12 * Math.sin(t * 38 + i * 2); g.children[0].scale.y = 1.2 + 0.05 * Math.sin(t * 30 + i); });
    ladder2.visible = (c.ladder2 ?? 0) > 0.5;
    cabSnow.visible = (c.cabSnow ?? 0) > 0.01; cabSnow.scale.y = 0.2 * Math.max(0.01, c.cabSnow ?? 0);
    const hs = c.hoodSteam ?? 0;
    hoodSteam.forEach((m, i) => { const ph = (t * 0.5 + i / hoodSteam.length) % 1, wx = FZ.TRUCK[0] + (hsh(i, 181) - 0.5) * 1.2, wz = (c.truckZ ?? FZ.TRUCK[2]) - 1.7 - hsh(i, 183) * 0.9;
      m.position.set(wx, 1.3 + ph * 0.9, wz); m.scale.set(0.35 + ph * 0.6, (0.35 + ph * 0.6) * 0.7, 1); m.material.opacity = hs * 0.45 * Math.sin(Math.PI * ph); m.visible = hs > 0.01; });
    const pl2 = c.porchH ?? 0; porchH.intensity = 5 * pl2; (porchHG.material as THREE.SpriteMaterial).opacity = pl2; porchHG.visible = pl2 > 0.01;
    sled.visible = (c.sledOn ?? 0) > 0.5; sled.position.set(c.sledX ?? 9.6, 0, c.sledZ ?? 3.0); sled.rotation.y = c.sledYaw ?? 0;
    // the slices: heat waves, melt, the drop, the dam, the pond, the leak, icicles, the key
    heatH.forEach((m, i) => { const ph = (t * 0.35 + i / heatH.length) % 1; m.position.y = 0.9 + ph * 1.75; m.material.opacity = (c.heatH ?? 0.5) * 0.3 * Math.sin(Math.PI * ph); });
    heatN.forEach((m, i) => { const ph = (t * 0.4 + i / heatN.length) % 1; m.position.y = 3.5 + ph * 1.6; m.position.x = SN[0] - 2.4 + i * 0.7 + Math.sin(t + i) * 0.1; m.material.opacity = (c.heatS ?? 0.6) * 0.34 * Math.sin(Math.PI * ph); });
    const ms = c.meltS ?? 0; sSnowEm.scale.y = 1 - 0.35 * ms; sSnowEm.position.y = 0.03 * ms; sMelt.visible = ms > 0.02; (sMelt.material as THREE.MeshStandardMaterial).opacity = 0.75 * cl(ms * 2);
    const d1 = c.drop1 ?? -1; sDrop.visible = d1 >= 0 && d1 < 1.6;
    if (sDrop.visible) { const u = cl(d1), x = SN[0] + 0.8 + (SEX - 0.45 - SN[0] - 0.8) * u, y = 3.4 + 2.4 * (1 - (x - SN[0]) / sn.hw) + 0.1; sDrop.position.set(Math.min(x, SEX - 0.45), d1 <= 1 ? y : SEY + 0.25, 0.04);   // in the cut face, so it shows against the snow
      const fz = cl((d1 - 1) / 0.5), dm = sDrop.material as THREE.MeshStandardMaterial; dm.color.set(fz > 0.5 ? "#bfe6ff" : "#2f8ff0"); dm.emissiveIntensity = fz > 0.5 ? 0.15 : 0.5; sDrop.scale.set(1 + 0.3 * fz, 1 - 0.2 * fz, 1); }
    const ds = c.damS ?? 0.3; sDam.scale.set(0.55 + 0.45 * ds, 0.3 + 0.7 * ds, 1);
    for (let i = 0; i < 14; i++) { const z = -0.15 - (i / 14) * (sn.D - 0.3), L = Math.max(0.001, (0.35 + 0.55 * hsh(i, 161)) * (c.iceS ?? 0.5)); IP.set(SEX + 0.04, SEY - 0.18, z); IQ.identity(); IS.set(1, L, 1); IM.compose(IP, IQ, IS); sIce.setMatrixAt(i, IM); }
    sIce.instanceMatrix.needsUpdate = true;
    const pd = c.pond ?? 0; sPond.visible = pd > 0.02; { const x = SEX - 0.95, y = 3.4 + 2.4 * (1 - (x - SN[0]) / sn.hw) + 0.08; const th = 0.05 * (1 + 4 * pd), off = 0.07 + th / 2; sPond.position.set(x + off * Math.sin(sn.a), y - 0.08 + off * Math.cos(sn.a), -sn.D / 2); sPond.rotation.z = -sn.a; sPond.scale.set(0.5 + 0.6 * pd, 1 + 4 * pd, 1); }   // a pool lying on the deck behind the dam
    const lk = c.leak ?? -1; sLeak.visible = lk >= 0;
    if (sLeak.visible) { const path = [new THREE.Vector3(SEX - 0.95, 3.4 + 2.4 * (1 - (SEX - 0.95 - SN[0]) / sn.hw), -0.2), new THREE.Vector3(SNX1 - 0.25, 3.42, -0.25), new THREE.Vector3(SLIGHT[0] + 0.1, 3.3, -0.3), new THREE.Vector3(SLIGHT[0] + 0.1, SLIGHT[1] + 0.05, SLIGHT[2]), new THREE.Vector3(SSOUP[0], SSOUP[1] + 0.07, SSOUP[2])];
      const cur = new THREE.CatmullRomCurve3(path); for (let i = 0; i < 16; i++) { const u = cl(lk - i * 0.06); if (u <= 0 || u >= 1) { IS.setScalar(0.001); } else { cur.getPoint(u, IP); IS.setScalar(i === 0 ? 1.3 : 0.9); } IQ.identity(); IM.compose(IP, IQ, IS); sLeak.setMatrixAt(i, IM); }
      sLeak.instanceMatrix.needsUpdate = true; }
    const kt = c.keyT ?? -1; keyPiv.rotation.set(0, kt >= 0 ? Math.min(Math.PI, kt * 9) : 0, kt >= 0 ? 0.35 * Math.sin(kt * 7) * Math.exp(-kt * 1.6) : 0.04 * Math.sin(t * 1.3));
    fireS.material.opacity = 0.75 + 0.2 * Math.sin(t * 11); fireL.intensity = 6 + 1.2 * Math.sin(t * 13) * Math.sin(t * 7);
  };

  const marks: Record<string, V3> = {
    heroLadder: FZ.HERO_LADDER, heroWalk: FZ.HERO_WALK, fenceN: [FZ.FENCE_X - 0.5, 0, 1.4], fenceH: [FZ.FENCE_X + 0.55, 0, 1.4],
    chair: FZ.CHAIR, porch: FZ.PORCH, doorN: [NX1 + 0.6, NFL * 0, FZ.DOOR_N[2]], thermostat: [NX1 - 0.55, NFL, -5.55], tableN: [FZ.TABLE[0] + 0.72, NFL, FZ.TABLE[2]],
    tomatoes: [NXR + 0.75, NW, -4.0], hatch: [FZ.HATCH[0], HW - 1.1, FZ.HATCH[2]], atticFloor: [4.0, HW, -3.0], granny: FZ.GRANNY, kid: [5.2, 0, 5.0],
    truckSide: [FZ.TRUCK[0] + 1.35, 0, FZ.TRUCK[2] + 1.6], builder: [1.3, 0, -2.0],
  };
  const cams: Record<string, { pos: V3; look: V3; fov?: number }> = {
    hook: { pos: [6.6, 2.4, 3.8], look: [5.3, 4.3, 0.2], fov: 44 },
    street: { pos: [3.0, 3.0, 13.0], look: [-1.5, 2.2, -1.5], fov: 50 },
    twoHouses: { pos: [1.5, 4.0, 17.5], look: [-1.5, 2.6, -2.5], fov: 54 },
    heroAttic: { pos: [6.6, 4.8, -0.8], look: [4.0, 4.0, -5.0], fov: 60 },
    kitchen: { pos: [-4.9, 1.75, -4.1], look: [-6.4, 1.2, -6.4], fov: 52 },
    nAttic: { pos: [-6.0, 4.6, -1.0], look: [-8.1, 4.1, -4.2], fov: 58 },
    truck: { pos: [1.2, 1.8, 4.5], look: [-2.4, 1.6, -1.4], fov: 46 },
    sliceH: { pos: [300, 3.4, 12.5], look: [300, 3.2, -1.5], fov: 44 },
    sliceN: { pos: [330.5, 3.2, 13.0], look: [330.5, 3.1, -1.5], fov: 46 },
  };
  const env: Record<string, { hdri: string; i: number }> = {
    fzDusk: { hdri: "winter_evening", i: 0.55 }, fzSunset: { hdri: "winter_evening", i: 0.55 }, fzMorn: { hdri: "snowy_field", i: 0.6 }, fzNoon: { hdri: "snowy_field", i: 0.65 }, fzAft: { hdri: "snowy_field", i: 0.6 },
    fzNight: { hdri: "rogland_moonlit_night", i: 0.5 }, fzStorm: { hdri: "rogland_moonlit_night", i: 0.5 }, fz3am: { hdri: "rogland_moonlit_night", i: 0.4 },
    fzAttic: { hdri: "rogland_moonlit_night", i: 0.45 }, fzAtticHot: { hdri: "warm_restaurant", i: 0.45 }, fzKit: { hdri: "warm_restaurant", i: 0.4 }, fzKit3: { hdri: "warm_restaurant", i: 0.2 }, fzSlice: { hdri: "warm_restaurant", i: 0.45 } };
  return { name: "frost", root, marks, cams, pose, env };
};
