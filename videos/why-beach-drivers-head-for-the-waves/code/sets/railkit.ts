// p16 "Why He Kept His Tracks on Fire All Night" (2026-11-28, master prompt v35): modelled rail-yard story objects.
//  trackRun()   ties + ballast + two rails along a polyline (static, into a Batch)
//  switchPoints()  the two moving point rails of a switch (pivot at the heel), with an ice wedge for the frozen one
//  loco()       a diesel locomotive (yard snowplow or commuter): hollow cab with see-through glass, a driver mark, two trucks
//               of flanged wheels that can be steered apart (the split-switch derailment), a plow blade
//  boxcar(), coach()  parked boxcars and a commuter coach (lit windows)
//  coffeePot(), heater(), switchStand(), padlock + brass key
// Local frames: rail vehicles run along local +x, ground (top of rail) y = 0 at the rail head; the gauge is 1.435 m.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Batch } from "../build";
import { boxM, phMat } from "../ph";
import { std, canvasTex, hsh, cl, sm, TAU } from "./harborkit";
import { glow } from "../setkit";
import { fitText } from "./screens";
import type { V3 } from "./types";

export const GAUGE = 1.435, RH = 0.16;   // rail head height above the tie tops
export const TIE_TOP = 0.18;             // tie tops above the ground plane (ballast shoulder)
export const RAIL_Y = TIE_TOP + RH;      // top of rail

const M4 = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(sx, sy, sz));
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const LUMP = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);

export type Mats = { tie: THREE.Material; rail: THREE.Material; railSide: THREE.Material; ballast: THREE.Material; plate: THREE.Material; snow: THREE.Material };
export const railMats = (): Mats => ({
  tie: phMat("dark_wooden_planks", 1 / 1.2, 1 / 1.2, { tint: "#4a3c32", rough: 0.95, key: "rkTie" }),
  rail: std("#c8ccd2", 0.28, 0.95, { envMapIntensity: 1.4 }),
  railSide: phMat("rusty_metal", 1 / 0.8, 1 / 0.8, { tint: "#8a6a58", rough: 0.75, metal: 0.4, key: "rkRailSide" }),
  ballast: phMat("gravel_road", 1 / 1.6, 1 / 1.6, { tint: "#7a7a82", rough: 0.95, key: "rkBallast" }),
  plate: std("#3a3634", 0.6, 0.6),
  snow: phMat("snow_02", 1 / 2.0, 1 / 2.0, { tint: "#f2f6ff", rough: 0.85, env: 0.9, key: "rkSnow" }),
});

/** one rail (head + web + foot) from a to b (x/z), into the batch */
export const railSeg = (b: Batch, M: Mats, a: [number, number], c: [number, number]) => {
  const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), yaw = -Math.atan2(dz, dx), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
  b.add(UNIT, M.rail, M4(mx, TIE_TOP + RH - 0.03, mz, yaw, L + 0.002, 0.06, 0.075));
  b.add(UNIT, M.railSide, M4(mx, TIE_TOP + 0.06, mz, yaw, L + 0.002, 0.09, 0.022));
  b.add(UNIT, M.railSide, M4(mx, TIE_TOP + 0.01, mz, yaw, L + 0.002, 0.02, 0.15));
};
/** a track along the polyline pts (centre line, x/z): ballast bed, ties every 0.6 m, tie plates, two rails. skipRails: the
 *  [x0, x1] spans (by arc length) where the rails are left out (switch points are separate meshes). snowK 0..1 drifts. */
export const trackRun = (b: Batch, M: Mats, pts: [number, number][], o: { ties?: boolean; rails?: boolean; ballast?: boolean; snowK?: number; seed?: number; noRailBetween?: [number, number] } = {}) => {
  const seed = o.seed ?? 1;
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux, yaw = -Math.atan2(dz, dx);
    if (o.ballast !== false) { b.add(UNIT, M.ballast, M4((a[0] + c[0]) / 2, (TIE_TOP - 0.04) / 2 - 0.02, (a[1] + c[1]) / 2, yaw, L + 0.05, TIE_TOP - 0.04, 3.6));
      // snow lying between the ties (their tops stand 3 cm proud of it), thinner over the shoulders
      b.add(UNIT, M.snow, M4((a[0] + c[0]) / 2, TIE_TOP - 0.045, (a[1] + c[1]) / 2, yaw, L + 0.05, 0.03, 3.3)); }
    if (o.ties !== false) for (let d = (0.6 - (s % 0.6)) % 0.6; d < L; d += 0.6) {
      const x = a[0] + ux * d, z = a[1] + uz * d, k = hsh(seed + s + d);
      b.add(UNIT, M.tie, M4(x, TIE_TOP - 0.07, z, yaw + 0.03 * (k - 0.5), 0.24, 0.15, 2.6));
      for (const sd of [-1, 1]) b.add(UNIT, M.plate, M4(x + nx * sd * GAUGE / 2, TIE_TOP + 0.005, z + nz * sd * GAUGE / 2, yaw, 0.2, 0.02, 0.34));
      if ((o.snowK ?? 0.5) > hsh(seed * 3 + s + d)) { const off = (hsh(d + seed) - 0.5) * 1.8; b.add(LUMP, M.snow, M4(x + nx * off + ux * 0.1, TIE_TOP - 0.01, z + nz * off + uz * 0.1, yaw, 0.18 + 0.2 * hsh(d * 1.7 + seed), 0.05, 0.14 + 0.25 * hsh(d * 1.3 + seed))); }
    }
    if (o.rails !== false) for (const sd of [-1, 1]) {
      const skip = o.noRailBetween; const sa = s, sb = s + L;
      const seg = (t0: number, t1: number) => railSeg(b, M, [a[0] + ux * t0 + nx * sd * GAUGE / 2, a[1] + uz * t0 + nz * sd * GAUGE / 2], [a[0] + ux * t1 + nx * sd * GAUGE / 2, a[1] + uz * t1 + nz * sd * GAUGE / 2]);
      if (!skip || sb <= skip[0] || sa >= skip[1]) seg(0, L);
      else { if (skip[0] > sa) seg(0, skip[0] - sa); if (skip[1] < sb) seg(skip[1] - sa, L); }
    }
    s += L;
  }
};
/** points along a curve x -> z (sampled every step metres) */
export const curvePts = (x0: number, x1: number, f: (x: number) => number, step = 0.5): [number, number][] => { const out: [number, number][] = []; for (let x = x0; x <= x1 + 1e-6; x += step) out.push([x, f(x)]); return out; };

/** the two point rails of a switch: tips at x = tipX, heels at x = tipX + len, along a straight track at z = tz.
 *  side -1/+1 = which way the diverging route goes (+1 = +z). set(throw 0..1, gapM) moves them: throw 0 = straight route
 *  (the far-side point closed against its stock rail), 1 = diverging. gapM keeps the closing point open by that many metres
 *  (ice). Returns the ice wedge mesh too (shown when ice > 0). */
export type Points = { g: THREE.Group; set: (thr: number, gap?: number, ice?: number) => void; tip: (sd: -1 | 1) => V3 };
export const switchPoints = (parent: THREE.Object3D, tipX: number, tz: number, side: 1 | -1, len = 5.5, M: Mats = railMats()): Points => {
  const g = new THREE.Group(); parent.add(g);
  const THROW = 0.13;   // lateral travel of the tips (m)
  const mk = (sd: -1 | 1) => { const piv = new THREE.Group(); piv.position.set(tipX + len, 0, tz + sd * (GAUGE / 2 - 0.085)); g.add(piv);
    const head = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.07), M.rail); head.geometry.translate(-len / 2, TIE_TOP + RH - 0.03, 0); piv.add(head);
    const web = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.03), M.railSide); web.geometry.translate(-len / 2, TIE_TOP + 0.06, 0); piv.add(web);
    const pos = head.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) if (pos.getX(i) < -len + 0.01) pos.setZ(i, pos.getZ(i) * 0.25); pos.needsUpdate = true;
    head.castShadow = true; web.castShadow = true; return piv; };
  const P = { [-1]: mk(-1), [1]: mk(1) } as Record<number, THREE.Group>;
  // the slide chairs under the points + the throw rod to the stand
  const chairM = std("#4a4644", 0.5, 0.6);
  for (let i = 0; i < 6; i++) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, GAUGE + 0.3), chairM); ch.position.set(tipX + 0.3 + i * 0.9, TIE_TOP + 0.015, tz); ch.receiveShadow = true; g.add(ch); }
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, GAUGE + 1.4), std("#5a5450", 0.45, 0.7)); rod.position.set(tipX + 0.25, TIE_TOP + 0.04, tz - side * 0.45); rod.castShadow = true; g.add(rod);
  const iceM = new THREE.MeshStandardMaterial({ color: "#cfe6f4", roughness: 0.15, metalness: 0, transparent: true, opacity: 0.82, envMapIntensity: 1.6 });
  const ice = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.15), iceM); ice.visible = false; g.add(ice);
  const snowM = phMat("snow_03", 1 / 0.6, 1 / 0.6, { tint: "#eef4ff", rough: 0.8, key: "rkPtSnow" });
  const pack = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.2), snowM); pack.visible = false; g.add(pack);
  const set = (thr: number, gap = 0, iceK = 0) => {
    const t = cl(thr);
    // throw 0 = straight route: the point on the diverging side is open, the other one closed against its stock rail;
    // both points move together (one rod). gap holds the CLOSED point that far off its stock rail (ice packed behind it).
    for (const sd of [-1, 1] as const) {
      const closed = sd === side ? t : 1 - t, open = (1 - closed) * THROW + closed * gap;
      P[sd].rotation.y = Math.asin(cl(sd * (0.045 - open) / len, -0.2, 0.2));
    }
    ice.visible = iceK > 0.01; pack.visible = iceK > 0.01;
    if (iceK > 0.01) { const sd = -side, w = Math.max(0.01, gap), zz = tz + sd * (GAUGE / 2 - 0.04 - w / 2);
      ice.scale.set(0.35 + 1.2 * iceK, 0.1 + 0.08 * iceK, w + 0.012); ice.position.set(tipX + 0.45 + 0.6 * iceK, TIE_TOP + RH - 0.06, zz);
      pack.scale.set(1.4 + 3 * iceK, 0.05 + 0.2 * iceK, GAUGE * 0.9); pack.position.set(tipX + 1.6 + 1.2 * iceK, TIE_TOP + 0.02 + 0.08 * iceK, tz); }
  };
  set(0);
  const tip = (sd: -1 | 1): V3 => { const piv = P[sd]; const v = new THREE.Vector3(-len, TIE_TOP + RH, 0).applyMatrix4(piv.matrix); return [v.x, v.y, v.z]; };
  return { g, set, tip };
};

// ------------------------------------------------------------------ switch stand --------------------------------------------
/** a ground switch stand: a cast base, a short mast with a round red/green target, the throw lever (lever 0..1) and a
 *  padlock on the hasp (lock 0 = locked .. 1 = popped open). label: the number plate. */
export type Stand = { g: THREE.Group; set: (o: { lever?: number; lock?: number; t?: number }) => void; LOCK: V3; LEVER: V3 };
export const switchStand = (parent: THREE.Object3D, at: V3, yaw: number, label: string): Stand => {
  const g = new THREE.Group(); g.position.set(...at); g.rotation.y = yaw; parent.add(g);
  const green = std("#2f6a3e", 0.55, 0.3), dark = std("#2a2a2c", 0.5, 0.6), brass = std("#c9a24a", 0.25, 0.95, { envMapIntensity: 1.6 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.36, 0.4, 3, 0.05), green); base.position.y = 0.18; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.1, 14), green); mast.position.y = 0.9; mast.castShadow = true; g.add(mast);
  const tgt = new THREE.Group(); tgt.position.y = 1.35; g.add(tgt);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.025, 32), std("#c8342a", 0.5)); disc.rotation.x = Math.PI / 2; disc.castShadow = true; tgt.add(disc);
  const disc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.026, 32), std("#f2efe6", 0.5)); disc2.rotation.x = Math.PI / 2; disc2.scale.set(0.5, 1, 0.5); tgt.add(disc2);
  const lever = new THREE.Group(); lever.position.set(0, 0.36, 0); g.add(lever);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.85, 10), dark); arm.position.set(0, 0.42, 0); arm.castShadow = true; lever.add(arm);
  const grip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), std("#c8342a", 0.5)); grip.position.y = 0.86; lever.add(grip);
  // hasp + padlock on the base front (+z)
  const hasp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.03), dark); hasp.position.set(0.12, 0.24, 0.215); g.add(hasp);
  const lock = new THREE.Group(); lock.position.set(0.12, 0.13, 0.23); g.add(lock);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.1, 0.045, 3, 0.015), brass); lock.add(body);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 8, 20, Math.PI), std("#b8bcc2", 0.2, 1)); shackle.position.y = 0.05; lock.add(shackle);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshStandardMaterial({ map: canvasTex("swPlate" + label, 340, 120, (c) => { c.fillStyle = "#f2efe6"; c.fillRect(0, 0, 340, 120); c.strokeStyle = "#1e1e1e"; c.lineWidth = 8; c.strokeRect(6, 6, 328, 108); c.fillStyle = "#1e1e1e"; fitText(c, label, 170, 62, 300, 72, "900"); }), roughness: 0.6 }));
  plate.position.set(-0.05, 0.2, 0.202); g.add(plate);
  const set: Stand["set"] = (o) => {
    const lv = cl(o.lever ?? 0); lever.rotation.z = (-0.9 + 1.8 * sm(lv)); tgt.rotation.y = sm(lv) * Math.PI / 2;
    const lk = cl(o.lock ?? 0); shackle.position.y = 0.05 + 0.03 * sm(lk); shackle.rotation.y = 0.9 * sm(lk, 0.3, 1);
  };
  set({});
  const W = (v: V3): V3 => { const p = new THREE.Vector3(...v).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); return [p.x + at[0], p.y + at[1], p.z + at[2]]; };
  return { g, set, LOCK: W([0.12, 0.13, 0.26]), LEVER: W([0, 1.2, 0]) };
};

// ------------------------------------------------------------------ locomotive -----------------------------------------------
export type Loco = { g: THREE.Group; body: THREE.Group; front: THREE.Group; rear: THREE.Group; LEN: number; SEAT: V3; CAB: V3;
  set: (o: { dist?: number; t?: number; bob?: number; lights?: number; frontYaw?: number; rearYaw?: number }) => void };
/** kind "plow": a yellow yard switcher with a long hood forward, the cab at the rear and a wedge plow on the nose (driver looks
 *  forward over the hood through the cab's front windows). kind "commuter": a blue-and-silver cab-forward commuter locomotive. */
export const loco = (parent: THREE.Object3D, kind: "plow" | "commuter", name: string): Loco => {
  const g = new THREE.Group(); parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const plow = kind === "plow";
  const paintC = plow ? "#f2b81e" : "#2f5aa8", LEN = plow ? 15.5 : 18;
  const paint = new THREE.MeshStandardMaterial({ color: paintC, roughness: 0.45, metalness: 0.3, envMapIntensity: 1.1 });
  const dark = std("#26262a", 0.55, 0.4), stripeM = std(plow ? "#1e1e22" : "#d8dde2", 0.5, 0.3), silver = std("#c4c8ce", 0.3, 0.85, { envMapIntensity: 1.4 });
  const glass = new THREE.MeshStandardMaterial({ color: "#8aa4c0", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, envMapIntensity: 2.0, depthWrite: false });
  const DECK = 1.25;   // deck height above the rail
  const deck = new THREE.Mesh(boxM(LEN, 0.28, 3.0), dark); deck.position.y = DECK; deck.castShadow = true; deck.receiveShadow = true; body.add(deck);
  for (const sd of [-1, 1]) { const st = new THREE.Mesh(boxM(LEN, 0.12, 0.04), stripeM); st.position.set(0, DECK + 0.02, sd * 1.52); body.add(st); }
  if (plow) {
    // long hood (forward = +x), the cab at the rear
    const hood = new THREE.Mesh(new RoundedBoxGeometry(9.4, 2.3, 2.3, 4, 0.18), paint); hood.position.set(1.9, DECK + 0.14 + 1.15, 0); hood.castShadow = true; hood.receiveShadow = true; body.add(hood);
    for (let i = 0; i < 8; i++) { const lv = new THREE.Mesh(boxM(0.5, 1.1, 0.02), dark); lv.position.set(-1.8 + i * 1.1, DECK + 1.2, 1.16); body.add(lv); const lv2 = lv.clone(); lv2.position.z = -1.16; body.add(lv2); }
    // black-and-yellow chevrons on the nose + the plow wedge
    const chev = canvasTex("plowChev", 256, 128, (c) => { c.fillStyle = "#f2b81e"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#1e1e22"; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 40, 128); c.lineTo(i * 40 + 20, 128); c.lineTo(i * 40 + 84, 0); c.lineTo(i * 40 + 64, 0); c.fill(); } });
    const nose = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.3), new THREE.MeshStandardMaterial({ map: chev, roughness: 0.5 })); nose.position.set(6.61, DECK + 0.95, 0); nose.rotation.y = Math.PI / 2; body.add(nose);
    const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(1.7, 0); wedge.lineTo(0, 1.6); wedge.closePath();
    for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: 1.7, bevelEnabled: false }), paint); w.position.set(LEN / 2 - 0.3, 0.08, 0); w.rotation.y = sd > 0 ? -0.75 : Math.PI + 0.75; w.scale.set(1, 1, sd > 0 ? 1 : -1); w.castShadow = true; body.add(w); }
    const blade = new THREE.Mesh(boxM(0.2, 1.0, 3.2), dark); blade.position.set(LEN / 2 + 0.9, 0.55, 0); body.add(blade);
    // the cab: hollow (floor, walls with window holes, roof), the driver seat inside
    const CX0 = -7.3, CX1 = -3.1, CY0 = DECK + 0.14, CY1 = CY0 + 2.9;
    const wall = (x0: number, x1: number, z0: number, z1: number, y0 = CY0, y1 = CY1) => { const m = new THREE.Mesh(boxM(x1 - x0, y1 - y0, z1 - z0), paint); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; body.add(m); };
    const WY0 = CY0 + 1.35, WY1 = CY0 + 2.35;
    // front wall (x = CX1) with two windows over the hood
    wall(CX1 - 0.08, CX1, -1.5, 1.5, CY0, WY0); wall(CX1 - 0.08, CX1, -1.5, 1.5, WY1, CY1); wall(CX1 - 0.08, CX1, -1.5, -1.3, WY0, WY1); wall(CX1 - 0.08, CX1, -0.12, 0.12, WY0, WY1); wall(CX1 - 0.08, CX1, 1.3, 1.5, WY0, WY1);
    for (const z of [-0.71, 0.71]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.15, WY1 - WY0), glass); gl.position.set(CX1 + 0.01, (WY0 + WY1) / 2, z); gl.rotation.y = Math.PI / 2; gl.renderOrder = 6; body.add(gl); }
    // side walls with a window each, back wall, roof
    for (const sd of [-1, 1]) { const z0 = sd * 1.5 - 0.04, z1 = sd * 1.5 + 0.04; wall(CX0, CX1, z0, z1, CY0, WY0); wall(CX0, CX1, z0, z1, WY1, CY1); wall(CX0, CX0 + 0.5, z0, z1, WY0, WY1); wall(CX1 - 1.4, CX1, z0, z1, WY0, WY1);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(CX1 - 1.4 - CX0 - 0.5, WY1 - WY0), glass); gl.position.set((CX0 + 0.5 + CX1 - 1.4) / 2, (WY0 + WY1) / 2, sd * 1.5); gl.renderOrder = 6; body.add(gl); }
    wall(CX0, CX0 + 0.08, -1.5, 1.5); const roof = new THREE.Mesh(new RoundedBoxGeometry(CX1 - CX0 + 0.3, 0.18, 3.2, 3, 0.06), paint); roof.position.set((CX0 + CX1) / 2, CY1 + 0.09, 0); roof.castShadow = true; body.add(roof);
    const floor = new THREE.Mesh(boxM(CX1 - CX0, 0.05, 3.0), std("#3a3a3e", 0.8)); floor.position.set((CX0 + CX1) / 2, CY0 + 0.03, 0); body.add(floor);
    const console0 = new THREE.Mesh(boxM(0.6, 1.0, 2.6), std("#4a4e56", 0.6, 0.3)); console0.position.set(CX1 - 0.4, CY0 + 0.5, 0); body.add(console0);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.12, 0.55, 2, 0.04), std("#3a2a22", 0.8)); seat.position.set(CX1 - 1.3, CY0 + 0.55, 0.65); body.add(seat);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 20), std("#f4f0e0", 0.2, 0, { emissive: "#fff2c8", emissiveIntensity: 2 })); lamp.rotation.z = Math.PI / 2; lamp.position.set(LEN / 2 - 1.3 + 0.02, DECK + 2.0, 0); body.add(lamp);
    glow(body, [LEN / 2 - 1.1, DECK + 2.0, 0], "#fff0c8", 1.4, 1);
    // number boards
    for (const sd of [-1, 1]) { const nb = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.55), new THREE.MeshStandardMaterial({ map: canvasTex("locoName" + name, 680, 110, (c) => { c.fillStyle = paintC; c.fillRect(0, 0, 680, 110); c.fillStyle = "#1e1e22"; fitText(c, name, 340, 58, 640, 80, "900"); }), roughness: 0.5 }));
      nb.position.set(1.0, DECK + 1.75, sd * 1.162); nb.rotation.y = sd > 0 ? 0 : Math.PI; body.add(nb); }
    (body as THREE.Group).userData.cab = [CX0, CX1, CY0, CY1];
  } else {
    // commuter: a full-width carbody, cab windows at the front (+x), a side window the engineer leans out of
    const carb = new THREE.Mesh(new RoundedBoxGeometry(LEN - 0.4, 3.0, 3.0, 4, 0.35), paint); carb.position.set(-0.2, DECK + 0.14 + 1.5, 0); carb.castShadow = true; carb.receiveShadow = true; body.add(carb);
    for (const sd of [-1, 1]) { const st = new THREE.Mesh(boxM(LEN - 1, 0.35, 0.02), silver); st.position.set(-0.4, DECK + 1.0, sd * 1.51); body.add(st);
      const nb = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.5), new THREE.MeshStandardMaterial({ map: canvasTex("locoName" + name, 800, 100, (c) => { c.fillStyle = paintC; c.fillRect(0, 0, 800, 100); c.fillStyle = "#f2f2f4"; fitText(c, name, 400, 52, 760, 72, "900"); }), roughness: 0.5 }));
      nb.position.set(-2.5, DECK + 2.4, sd * 1.511); nb.rotation.y = sd > 0 ? 0 : Math.PI; body.add(nb);
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.8), std("#1a2030", 0.2, 0.3)); sw.position.set(LEN / 2 - 2.2, DECK + 2.25, sd * 1.512); sw.rotation.y = sd > 0 ? 0 : Math.PI; body.add(sw); }
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.95), new THREE.MeshStandardMaterial({ color: "#2a3a50", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, envMapIntensity: 2.0 })); ws.position.set(LEN / 2 - 0.39, DECK + 2.3, 0); ws.rotation.y = Math.PI / 2; body.add(ws);
    for (const sd of [-1, 1]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), std("#fff6d8", 0.2, 0, { emissive: "#fff2c8", emissiveIntensity: 2.4 })); hl.position.set(LEN / 2 - 0.38, DECK + 0.95, sd * 0.8); hl.rotation.y = Math.PI / 2; body.add(hl); glow(body, [LEN / 2 - 0.2, DECK + 0.95, sd * 0.8], "#fff0c8", 1.1, 1); }
    (body as THREE.Group).userData.cab = [LEN / 2 - 3, LEN / 2 - 0.4, DECK + 0.14, DECK + 3.1];
  }
  // trucks (bogies): two axles of flanged wheels each, frames, springs; they yaw independently
  const truck = (x: number) => { const tg = new THREE.Group(); tg.position.set(x, 0, 0); g.add(tg);
    const fr = new THREE.Mesh(boxM(3.2, 0.5, 2.5), dark); fr.position.y = 0.75; fr.castShadow = true; tg.add(fr);
    const wheels: THREE.Group[] = [];
    for (const ax of [-0.95, 0.95]) { const wa = new THREE.Group(); wa.position.set(ax, 0.48, 0); tg.add(wa); wheels.push(wa);
      for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.13, 28), std("#3a3836", 0.4, 0.8)); w.rotation.x = Math.PI / 2; w.position.z = sd * (GAUGE / 2); w.castShadow = true; wa.add(w);
        const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.03, 28), std("#4a4644", 0.35, 0.85)); fl.rotation.x = Math.PI / 2; fl.position.z = sd * (GAUGE / 2 - 0.08); wa.add(fl);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16), std("#c8342a", 0.5, 0.3)); hub.rotation.x = Math.PI / 2; hub.position.z = sd * (GAUGE / 2 + 0.04); wa.add(hub); }
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, GAUGE, 10), dark); axle.rotation.x = Math.PI / 2; wa.add(axle); }
    for (const sd of [-1, 1]) for (const ax of [-0.95, 0.95]) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.35, 10), std("#b8342a", 0.5, 0.4)); sp.position.set(ax, 0.95, sd * 1.1); tg.add(sp); }
    tg.userData.wheels = wheels; return tg; };
  const TX = LEN / 2 - 3.0, front = truck(TX), rear = truck(-TX);
  const CAB = (body.userData.cab as number[]);
  const SEAT: V3 = plow ? [CAB[1] - 1.3, CAB[2] + 0.61, 0.65] : [CAB[0] + 1.2, CAB[2] + 0.6, 0.6];
  const set: Loco["set"] = (o) => {
    const t = o.t ?? 0, bob = o.bob ?? 0, d = o.dist ?? 0;
    body.position.y = RAIL_Y + 0.012 * bob * Math.sin(t * 23) + 0.006 * bob * Math.sin(t * 7.1);
    for (const tg of [front, rear]) { tg.position.y = RAIL_Y - 0.02; (tg.userData.wheels as THREE.Group[]).forEach((w) => (w.rotation.z = -d / 0.46)); }
    front.rotation.y = o.frontYaw ?? 0; rear.rotation.y = o.rearYaw ?? 0;
  };
  // trucks sit with wheel bottoms on the rail top: wheel centre at RAIL_Y + 0.46 -> group y = RAIL_Y - 0.02 (wheel group at 0.48)
  set({});
  return { g, body, front, rear, LEN, SEAT, CAB: [CAB[0], CAB[1], CAB[2]] as V3, set };
};

/** a parked boxcar (14 m) with ribs, a sliding door, roof walk, trucks and painted reporting marks */
export const boxcar = (parent: THREE.Object3D, at: V3, yaw: number, colr: string, mark: string, seed: number) => {
  const g = new THREE.Group(); g.position.set(...at); g.rotation.y = yaw; parent.add(g);
  const paint = phMat("rusty_metal", 1 / 2.2, 1 / 2.2, { tint: colr, rough: 0.8, metal: 0.3, key: "rkBox" + colr });
  const B = new THREE.Mesh(boxM(14, 3.3, 3.0), paint); B.position.y = 1.2 + 1.65 + RAIL_Y; B.castShadow = true; B.receiveShadow = true; g.add(B);
  const rib = std(colr, 0.75, 0.3); for (let i = 0; i < 15; i++) { if (i === 7 || i === 8) continue; for (const sd of [-1, 1]) { const r = new THREE.Mesh(boxM(0.07, 3.2, 0.05), rib); r.position.set(-6.7 + i * 0.96, 2.85 + RAIL_Y, sd * 1.52); g.add(r); } }
  for (const sd of [-1, 1]) { const dr = new THREE.Mesh(boxM(2.0, 2.9, 0.06), std(colr, 0.7, 0.3)); dr.position.set(0.3, 2.75 + RAIL_Y, sd * 1.54); dr.castShadow = true; g.add(dr);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.7), new THREE.MeshStandardMaterial({ map: canvasTex("bx" + mark, 800, 140, (c) => { c.clearRect(0, 0, 800, 140); c.fillStyle = "rgba(240,236,226,0.92)"; fitText(c, mark, 400, 74, 760, 100, "900"); }), transparent: true, roughness: 0.8 }));
    lab.position.set(-4.0, 3.4 + RAIL_Y, sd * 1.555); lab.rotation.y = sd > 0 ? 0 : Math.PI; g.add(lab); }
  const sn = new THREE.Mesh(boxM(14.1, 0.16, 3.1), phMat("snow_03", 1 / 1.8, 1 / 1.8, { tint: "#f6f9ff", rough: 0.8, env: 0.9, key: "rkBoxSnow" })); sn.position.y = 4.6 + RAIL_Y; sn.castShadow = true; g.add(sn);
  const dark = std("#26262a", 0.6, 0.4);
  const ul = new THREE.Mesh(boxM(13, 0.3, 2.4), dark); ul.position.y = 1.05 + RAIL_Y; g.add(ul);
  for (const x of [-5, 5]) { const tg = new THREE.Mesh(boxM(2.8, 0.6, 2.2), dark); tg.position.set(x, 0.62 + RAIL_Y - 0.3, 0); g.add(tg);
    for (const ax of [-0.85, 0.85]) for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 20), std("#3a3634", 0.5, 0.7)); w.rotation.x = Math.PI / 2; w.position.set(x + ax, RAIL_Y + 0.42 - 0.16, sd * GAUGE / 2); g.add(w); } }
  void seed; return g;
};

/** a commuter coach (18 m): silver with a blue band, a row of lit windows */
export const coach = (parent: THREE.Object3D, name: string) => {
  const g = new THREE.Group(); parent.add(g);
  const sil = std("#c4c8ce", 0.32, 0.85, { envMapIntensity: 1.4 });
  const B = new THREE.Mesh(new RoundedBoxGeometry(18, 3.2, 3.0, 4, 0.3), sil); B.position.y = RAIL_Y + 1.4 + 1.6; B.castShadow = true; g.add(B);
  for (const sd of [-1, 1]) { const band = new THREE.Mesh(boxM(17.6, 0.35, 0.02), std("#2f5aa8", 0.5, 0.3)); band.position.set(0, RAIL_Y + 1.95, sd * 1.505); g.add(band);
    for (let i = 0; i < 9; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.85), new THREE.MeshStandardMaterial({ color: "#2a2418", emissive: "#ffd89a", emissiveIntensity: 1.3, roughness: 0.2 })); w.position.set(-7.6 + i * 1.9, RAIL_Y + 3.15, sd * 1.506); w.rotation.y = sd > 0 ? 0 : Math.PI; g.add(w); }
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.36), new THREE.MeshStandardMaterial({ map: canvasTex("coach" + name, 680, 72, (c) => { c.fillStyle = "#2f5aa8"; c.fillRect(0, 0, 680, 72); c.fillStyle = "#f2f2f4"; fitText(c, name, 340, 38, 640, 52, "900"); }), roughness: 0.5 }));
    lab.position.set(5.5, RAIL_Y + 1.95, sd * 1.51); lab.rotation.y = sd > 0 ? 0 : Math.PI; g.add(lab); }
  const dark = std("#26262a", 0.6, 0.4);
  for (const x of [-6.5, 6.5]) { const tg = new THREE.Mesh(boxM(2.8, 0.6, 2.2), dark); tg.position.set(x, RAIL_Y + 0.4, 0); g.add(tg);
    for (const ax of [-0.85, 0.85]) for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 20), std("#3a3634", 0.5, 0.7)); w.rotation.x = Math.PI / 2; w.position.set(x + ax, RAIL_Y + 0.42 - 0.16, sd * GAUGE / 2); g.add(w); } }
  return g;
};

// ------------------------------------------------------------------ small story props ---------------------------------------
/** an enamel coffeepot (speckled blue, black rim, spout, handle, glass knob lid that rattles: set({ rattle })) */
export const coffeePot = (parent: THREE.Object3D) => {
  const g = new THREE.Group(); parent.add(g);
  const tex = canvasTex("speckle", 256, 256, (c) => { c.fillStyle = "#2f5a96"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { c.fillStyle = hsh(i) < 0.5 ? "rgba(255,255,255,0.75)" : "rgba(20,30,60,0.5)"; c.beginPath(); c.arc(hsh(i + 0.3) * 256, hsh(i + 0.7) * 256, 0.8 + 1.6 * hsh(i + 1.1), 0, TAU); c.fill(); } });
  const enamel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.05, envMapIntensity: 1.3 }), rim = std("#1e1e22", 0.35, 0.3);
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const y = i / 12 * 0.24; pts.push(new THREE.Vector2(0.085 - 0.03 * (y / 0.24) ** 1.4, y)); }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), enamel); body.castShadow = true; g.add(body);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.087, 0.012, 32), rim); base.position.y = 0.006; g.add(base);
  const lid = new THREE.Group(); lid.position.y = 0.24; g.add(lid);
  const lt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.057, 0.02, 28), rim); lid.add(lt);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10), new THREE.MeshStandardMaterial({ color: "#d8ecf4", roughness: 0.05, transparent: true, opacity: 0.85 })); knob.position.y = 0.022; lid.add(knob);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.13, 12), enamel); sp.position.set(0.085, 0.13, 0); sp.rotation.z = -0.75; g.add(sp);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 18, Math.PI * 1.1), rim); hd.position.set(-0.09, 0.13, 0); hd.rotation.z = Math.PI / 2 + 0.2; g.add(hd);
  const set = (o: { t?: number; rattle?: number }) => { const r = o.rattle ?? 0, t = o.t ?? 0; lid.position.y = 0.24 + r * 0.008 * Math.max(0, Math.sin(t * 31)); lid.rotation.z = r * 0.06 * Math.sin(t * 27); };
  return { g, set, SPOUT: [0.15, 0.2, 0] as V3, TOP: 0.26 };
};

/** a glowing electric space heater (cream case, orange coils, set({ on })) */
export const heater = (parent: THREE.Object3D, at: V3, yaw: number) => {
  const g = new THREE.Group(); g.position.set(...at); g.rotation.y = yaw; parent.add(g);
  const cas = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.55, 0.22, 3, 0.04), std("#e8dcc0", 0.5, 0.2)); cas.position.y = 0.32; cas.castShadow = true; g.add(cas);
  const coilM = new THREE.MeshStandardMaterial({ color: "#5a1a08", emissive: "#ff6a18", emissiveIntensity: 2.2, roughness: 0.5 });
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 10), coilM); c.rotation.z = Math.PI / 2; c.position.set(0, 0.2 + i * 0.075, 0.105); g.add(c); }
  const grill = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.36), new THREE.MeshStandardMaterial({ map: canvasTex("grill", 64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = "rgba(60,50,40,0.9)"; c.lineWidth = 2; for (let x = 4; x < 64; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 64); c.stroke(); } }), transparent: true, roughness: 0.5 })); grill.position.set(0, 0.31, 0.112); g.add(grill);
  for (const sd of [-1, 1]) { const ft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), std("#3a3634", 0.5, 0.6)); ft.position.set(sd * 0.16, 0.025, 0); g.add(ft); }
  const L = new THREE.PointLight("#ff8a3a", 2.2, 3.5, 1.6); L.position.set(0, 0.35, 0.35); g.add(L);
  const gl = glow(g, [0, 0.32, 0.2], "#ff8a3a", 0.6, 1);
  const set = (on: number, t = 0) => { coilM.emissiveIntensity = 2.2 * on * (0.96 + 0.04 * Math.sin(t * 13)); L.intensity = 2.2 * on; gl.visible = on > 0.05; };
  return { g, set };
};

/** a short yellow pencil (for the gap insert) */
export const pencil = (parent: THREE.Object3D) => {
  const g = new THREE.Group(); parent.add(g);
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 6), std("#f2c230", 0.5)); bd.rotation.z = Math.PI / 2; g.add(bd);
  const tp = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.02, 6), std("#e8c8a0", 0.7)); tp.rotation.z = -Math.PI / 2; tp.position.x = 0.085; g.add(tp);
  const er = new THREE.Mesh(new THREE.CylinderGeometry(0.0047, 0.0047, 0.014, 8), std("#e88aa0", 0.7)); er.rotation.z = Math.PI / 2; er.position.x = -0.082; g.add(er);
  return g;
};
