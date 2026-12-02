// "Why He Kept His Tracks on Fire All Night" (p16, 2026-11-28, master prompt v35). ONE set: a snowy city rail yard, set-local
// metres (y up). Track A runs along x at z 0, track B parallel at z RP.TB, boxcars parked on track C (z RP.TC).
//  THE HERO'S SWITCH (place "switch", home base): SWITCH 7, points tip x RP.SW7 (heel +5.5), diverging toward +z into track B.
//    The gas heater pipe runs outside the near rail (z RP.PIPE_Z, x RP.PIPE_X0..PIPE_X1) with a burner every 0.6 m; the
//    enamel coffeepot sits on a grate over a burner (RP.POT); a wire of a dozen hot dogs hangs over the flames (RP.DOGS);
//    his little tin shed with a stovepipe (RP.SHED, door toward +z, the HOT DOG STAND sign over it); the switch stand with
//    the padlock and lever (RP.STAND7). Sweepers work the switches on track B.
//  THE YARD (place "yard"): the yard office across the tracks (x -20..-8, z -17..-11, floor RP.OF raised on a concrete base,
//    the big window x -15..-11 facing +z, a door at x -18.1 with steps, the giant wall thermometer RP.THERMO, the office clock),
//    the boss's pickup (RP.PICKUP), sodium lamp posts, a floodlight mast, signals, parked boxcars, the city skyline.
//  THE OFFICE (place "office", INSIDE the same building, seen through the real window): desk, radio, two space heaters,
//    the boss's chair (RP.CHAIR), timetables, a track diagram, filing cabinets.
//  THE BOSS'S SWITCH (place "boss_switch"): SWITCH 8 at x RP.SW8 on track A, diverging toward -z into the office siding;
//    no burners, drifts, a frozen broom, a lamp post clock (RP.CLOCK8).
// Controls (pose c.*): f7front / f7gust (x of the lit flame front / of the blow-out front; burner x <= front is lit unless
//  x <= gust), fireK (global flame size), sw7 0..1 + lock7 0..1 + lever7, sw8 + gap8 (m) + ice8 0..1 + drift8 0..1, potRattle,
//  dogs 0/1 + dogSwing, hdSign 0..1 (HOT DOG STAND painted), therm (deg F), frost, clock (hours, e.g. 2 -> 2:00), snow 0..1,
//  wind (sideways snow), win 0..1 (office window sash up), heat 0/1 (heaters), pkDoor 0..1 (the pickup's driver door),
//  plow 0/1 + plX/plZ/plYaw/plDist/plFront/plRear/plBob (the snowplow loco), spark 0..1, plowSnow 0..1, crash 0..1 (the
//  office wall bursts), com 0/1 + comX (the commuter train on track A) / comB 0/1 + comBX (one on track B), cityFire 0..1, dawn.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { phModel, phMat, boxM, planeM, type PhModel } from "../ph";
import { Batch } from "../build";
import { TAU, cl, sm, hsh, std, canvasTex } from "./harborkit";
import { glow, mist } from "../setkit";
import { LiveSign, fitText } from "./screens";
import { pickup } from "./pickup";
import { flames, snow as snowFx, type Flames } from "./bistrokit";
import { railMats, trackRun, curvePts, switchPoints, switchStand, loco, boxcar, coach, coffeePot, heater, pencil, GAUGE, TIE_TOP, RAIL_Y } from "./railkit";
import type { SetDef, V3, Ctl } from "./types";

export const RP = {
  TB: 4.6, TC: 10.6, SW7: 0, SW8: -24, PIPE_Z: -1.0, PIPE_X0: -5.6, PIPE_X1: 7.0, PIPE_Y: TIE_TOP + 0.06,
  STAND7: [1.2, 0, -2.0] as V3, STAND8: [-25.4, 0, 2.0] as V3, SHED: [4.6, 0, -3.6] as V3, POT: [-1.4, 0, -1.0] as V3, POT_Y: 0.42,
  DOGS: [2.2, 4.2] as [number, number], DOG_Y: 0.82, DOG_Z: -1.06,
  OF: 1.0, OX0: -20, OX1: -8, OZ0: -17, OZ1: -11, WIN: [-15, -11, 2.1, 3.5] as [number, number, number, number], DOOR_X: -18.1,
  THERMO: [-9.0, 2.2, -10.92] as V3, CHAIR: [-12.6, 1.0, -13.5] as V3, DESK: [-13.6, 1.0, -11.75] as V3,
  PICKUP: [-4.8, 0, -8.4] as V3, CLOCK8: [-27.5, 0, -2.6] as V3,
};
export const RAIL_SEATS: [number, number, number, number, number][] = [];
const SANS = `"DejaVu Sans", Arial, sans-serif`;

export const rail = (): SetDef => {
  const root = new THREE.Group(); root.name = "rail";
  const add = <T extends THREE.Object3D>(o: T, p: V3, yaw = 0, par: THREE.Object3D = root): T => { o.position.set(...p); o.rotation.y = yaw; par.add(o); return o; };
  const ph = (n: PhModel, p: V3, yaw = 0, o: { h?: number; s?: number; filt?: string } = {}, par: THREE.Object3D = root) => add(phModel(n, { center: true, ...o }), p, yaw, par);
  const box = (w: number, h: number, d: number, m: THREE.Material, p: V3, yaw = 0, par: THREE.Object3D = root, cast = true) => { const me = new THREE.Mesh(boxM(w, h, d), m); me.castShadow = cast; me.receiveShadow = true; return add(me, p, yaw, par); };
  const span = (a: V3, b: V3, m: THREE.Material, par: THREE.Object3D = root) => box(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]), m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], 0, par);
  const plane = (w: number, h: number, m: THREE.Material, p: V3, ry = 0, rx = 0, par: THREE.Object3D = root) => { const me = new THREE.Mesh(planeM(w, h), m); me.position.set(...p); me.rotation.set(rx, ry, 0); me.receiveShadow = true; par.add(me); return me; };
  const cyl = (r0: number, r1: number, h: number, m: THREE.Material, p: V3, n = 16, par: THREE.Object3D = root) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m); me.castShadow = true; me.receiveShadow = true; return add(me, p, 0, par); };
  const anim: ((t: number, c: Ctl, light: string) => void)[] = [];
  const label = (key: string, w: number, h: number, bg: string, fg: string, lines: [string, number][], p: V3, yaw = 0, par: THREE.Object3D = root, o: { emis?: number; border?: string; font?: string } = {}) => {
    const PX = 1024, PH = Math.round(PX * h / w);
    const tex = canvasTex("rl_" + key, PX, PH, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, PX, PH);
      for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${i % 2 ? "0,0,0" : "255,255,255"},${0.03 + 0.04 * hsh(i)})`; g.fillRect(hsh(i + 0.3) * PX, hsh(i + 0.8) * PH, 3 + 10 * hsh(i + 1.3), 2); }
      if (o.border) { g.strokeStyle = o.border; g.lineWidth = PH * 0.07; g.strokeRect(PH * 0.06, PH * 0.06, PX - PH * 0.12, PH - PH * 0.12); }
      g.fillStyle = fg; const tot = lines.reduce((s, l) => s + l[1], 0); let y = (PH - tot * PH * 1.05) / 2;
      for (const [t, s] of lines) { y += s * PH * 1.05 / 2; fitText(g, t, PX / 2, y, PX * 0.84, s * PH, "900", o.font ?? SANS); y += s * PH * 1.05 / 2; }
    });
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, emissive: o.emis ? "#ffffff" : "#000000", emissiveMap: o.emis ? tex : null, emissiveIntensity: o.emis ?? 0 });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.receiveShadow = true; return add(me, p, yaw, par);
  };

  // ===================== MATERIALS =====================
  const M = railMats();
  const snowM = phMat("snow_02", 1 / 2.4, 1 / 2.4, { tint: "#f2f6ff", rough: 0.85, env: 0.9, key: "rlSnow" });
  const snowRoof = phMat("snow_03", 1 / 1.8, 1 / 1.8, { tint: "#f6f9ff", rough: 0.8, env: 0.9, key: "rlSnowR" });
  const brick = phMat("red_brick_03", 1 / 1.6, 1 / 1.6, { tint: "#b0705a", rough: 0.9, key: "rlBrick" });
  const conc = phMat("concrete_wall_008", 1 / 2.0, 1 / 2.0, { tint: "#a8a8aa", rough: 0.9, key: "rlConc" });
  const tin = phMat("rusty_corrugated_iron", 1 / 1.2, 1 / 1.2, { tint: "#9aa0a6", rough: 0.6, metal: 0.4, key: "rlTin" });
  const trim = std("#e8e2d0", 0.7), darkTrim = std("#2e2a28", 0.75), steelM = std("#6a6e74", 0.45, 0.7);
  const wallIn = phMat("painted_plaster_wall", 1 / 2.0, 1 / 2.0, { tint: "#d8c8a0", rough: 0.9, key: "rlWallIn" });
  const floorIn = phMat("old_linoleum_flooring_01", 1 / 1.6, 1 / 1.6, { tint: "#a89a80", rough: 0.8, key: "rlFloorIn" });
  const deskM = phMat("wood_table_worn", 1 / 1.4, 1 / 1.4, { tint: "#9a6a42", rough: 0.7, key: "rlDesk" });

  // ===================== GROUND + TRACKS =====================
  plane(260, 200, snowM, [-10, 0, 0], 0, -Math.PI / 2);
  const B = new Batch();
  // track A (long), track B, track C (boxcars); switch 7 crossover A -> B; switch 8 siding A -> office
  trackRun(B, M, [[-95, 0], [70, 0]], { seed: 1, noRailBetween: undefined });
  trackRun(B, M, [[-70, RP.TB], [70, RP.TB]], { seed: 2 });
  trackRun(B, M, [[-70, RP.TC], [70, RP.TC]], { seed: 3, snowK: 0.9 });
  const div7 = (x: number) => RP.TB * sm(x, RP.SW7 + 5.5, RP.SW7 + 26);
  trackRun(B, M, curvePts(RP.SW7 + 5.5, RP.SW7 + 26, div7, 0.6), { seed: 4, ballast: false });
  const div8 = (x: number) => -3.7 * sm(x, RP.SW8 + 5.5, RP.SW8 + 15);
  trackRun(B, M, [...curvePts(RP.SW8 + 5.5, RP.SW8 + 15, div8, 0.6), [-6.5, -3.7]], { seed: 5, ballast: true, snowK: 0.85 });
  // the end bumper of the siding (a buffer stop with a red lamp)
  { const bs = new THREE.Group(); add(bs, [-6.2, 0, -3.7]); const bm = std("#c8342a", 0.6, 0.3); const b1 = new THREE.Mesh(boxM(0.5, 0.9, 2.2), bm); b1.position.y = 0.75; b1.castShadow = true; bs.add(b1); for (const sd of [-1, 1]) { const st = new THREE.Mesh(boxM(1.5, 0.12, 0.14), steelM); st.position.set(-0.5, 0.5, sd * 0.72); st.rotation.z = 0.5; bs.add(st); } glow(bs, [0.1, 1.35, 0], "#ff3a2a", 0.5, 1); }
  B.build(root);
  const pts7 = switchPoints(root, RP.SW7, 0, 1, 5.5, M), pts8 = switchPoints(root, RP.SW8, 0, -1, 5.5, M);
  // the sweepers' switches on track B (stands only) + ballast shoulders of snow along the tracks
  const st7 = switchStand(root, RP.STAND7, 0, "SWITCH 7"), st8 = switchStand(root, RP.STAND8, Math.PI, "SWITCH 8");
  const stB = [switchStand(root, [-7.2, 0, RP.TB + 2.0], Math.PI, "SWITCH 5"), switchStand(root, [9.5, 0, RP.TB + 2.0], Math.PI, "SWITCH 6")];
  const bank = new THREE.SphereGeometry(1, 16, 9, 0, TAU, 0, Math.PI / 2);
  const bankAt = (x: number, z: number, sx: number, sy: number, sz: number, yaw = 0) => { const me = new THREE.Mesh(bank, snowM); me.scale.set(sx, sy, sz); me.castShadow = true; me.receiveShadow = true; add(me, [x, 0, z], yaw); return me; };
  for (let i = 0; i < 34; i++) { const x = -70 + i * 4 + hsh(i) * 2; if (x > -30 && x < 12) continue; bankAt(x, -2.3 - hsh(i + 3) * 0.4, 1.6 + hsh(i + 5), 0.35 + 0.25 * hsh(i + 7), 0.7, i); }
  for (let i = 0; i < 30; i++) { const x = -70 + i * 4.6 + hsh(i + 9) * 2; bankAt(x, 7.6 + hsh(i + 13) * 0.5, 1.8 + hsh(i + 15), 0.4 + 0.3 * hsh(i + 17), 0.9, i); }
  for (let i = 0; i < 30; i++) { const x = -70 + i * 4.6 + hsh(i + 19) * 2; bankAt(x, 13.6 + hsh(i + 23) * 0.6, 2.0 + hsh(i + 25), 0.5 + 0.4 * hsh(i + 27), 1.2, i); }
  // drifts at the boss's switch (grow with drift8) + the frozen broom
  const drifts: THREE.Mesh[] = []; for (let i = 0; i < 7; i++) drifts.push(bankAt(RP.SW8 - 1 + i * 1.1, (i % 2 ? 1 : -1) * (0.25 + 0.3 * hsh(i)), 0.9 + 0.4 * hsh(i + 2), 0.3, 0.8, i));
  const broom8 = ph("wooden_broom", [RP.SW8 + 2.6, 0.62, 1.25], 0.4, { h: 1.35 }); broom8.rotation.z = 0.08;

  // ===================== THE GAS HEATER PIPE + BURNERS (hero's switch) =====================
  const pipeM = std("#3e4a3c", 0.45, 0.7);
  { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, RP.PIPE_X1 - RP.PIPE_X0, 16), pipeM); pl.rotation.z = Math.PI / 2; pl.position.set((RP.PIPE_X0 + RP.PIPE_X1) / 2, RP.PIPE_Y, RP.PIPE_Z); pl.castShadow = true; root.add(pl);
    // feed pipe + valve wheel at the west end, brackets on stakes
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 14), pipeM); feed.rotation.x = Math.PI / 2; feed.position.set(RP.PIPE_X0, RP.PIPE_Y, RP.PIPE_Z - 1.3); root.add(feed);
    const vw = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 20), std("#c8342a", 0.5, 0.3)); vw.position.set(RP.PIPE_X0, RP.PIPE_Y + 0.32, RP.PIPE_Z - 0.9); vw.rotation.x = Math.PI / 2; root.add(vw);
    cyl(0.02, 0.02, 0.3, steelM, [RP.PIPE_X0, RP.PIPE_Y + 0.16, RP.PIPE_Z - 0.9], 8);
    label("gasTag", 0.5, 0.24, "#f2c230", "#1e1e22", [["GAS", 0.6]], [RP.PIPE_X0 + 0.01, RP.PIPE_Y + 0.55, RP.PIPE_Z - 0.6], Math.PI / 2);
    cyl(0.02, 0.02, 0.6, steelM, [RP.PIPE_X0, RP.PIPE_Y + 0.25, RP.PIPE_Z - 0.6], 8);
    for (let x = RP.PIPE_X0 + 0.3; x < RP.PIPE_X1; x += 1.8) cyl(0.02, 0.025, 0.3, steelM, [x, 0.12, RP.PIPE_Z - 0.06], 8); }
  const burners: { x: number; f: Flames; nz: THREE.Mesh }[] = [];
  for (let x = RP.PIPE_X0 + 0.4, i = 0; x < RP.PIPE_X1 - 0.1; x += 0.6, i++) {
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.09, 10), std("#2a2a2c", 0.5, 0.7)); nz.position.set(x, RP.PIPE_Y + 0.06, RP.PIPE_Z + 0.03); nz.rotation.x = 0.5; root.add(nz);
    const f = flames(22, 3 + i * 1.7, 0.4); root.add(f.mesh); f.set(0, 1, [x, RP.PIPE_Y + 0.09, RP.PIPE_Z + 0.06], 0.07, 0.34);
    burners.push({ x, f, nz });
  }
  const fireLs = [-3.5, -0.2, 3.2, 6.0].map((x) => { const L = new THREE.PointLight("#ff8a2a", 0, 9, 1.5); L.position.set(x, 0.9, RP.PIPE_Z + 0.4); root.add(L); return { L, x }; });
  const fireGl = [-4.5, -2.5, -0.5, 1.5, 3.5, 5.5].map((x) => ({ x, s: glow(root, [x, 0.42, RP.PIPE_Z + 0.08], "#ff9a3a", 1.6, 0.9) }));
  const fireSmoke: THREE.Sprite[] = []; for (let i = 0; i < 10; i++) fireSmoke.push(mist(root, [0, 1, RP.PIPE_Z], 1.0, "#9a9aa0", 0));
  // the coffeepot on its grate over a burner, the hot dog wire
  { const gr = new THREE.Group(); add(gr, [RP.POT[0], 0, RP.POT[2]]); for (const sd of [-1, 1]) for (const sz of [-1, 1]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, RP.POT_Y, 6), darkTrim); lg.position.set(sd * 0.11, RP.POT_Y / 2, sz * 0.11); gr.add(lg); }
    for (let i = -2; i <= 2; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.008, 0.008), darkTrim); bar.position.set(0, RP.POT_Y, i * 0.05); gr.add(bar); } }
  const pot = coffeePot(root); pot.g.position.set(RP.POT[0], RP.POT_Y, RP.POT[2]); pot.g.rotation.y = -0.4;
  const potSteam: THREE.Sprite[] = []; for (let i = 0; i < 5; i++) potSteam.push(mist(root, [RP.POT[0], 0.8, RP.POT[2]], 0.25, "#f0f2f6", 0));
  const dogs = new THREE.Group(); root.add(dogs);
  { for (const x of RP.DOGS) { cyl(0.012, 0.012, RP.DOG_Y + 0.05, darkTrim, [x, (RP.DOG_Y + 0.05) / 2, RP.DOG_Z - 0.06], 8, dogs); }
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, RP.DOGS[1] - RP.DOGS[0], 6), steelM); wire.rotation.z = Math.PI / 2; wire.position.set((RP.DOGS[0] + RP.DOGS[1]) / 2, RP.DOG_Y, RP.DOG_Z); dogs.add(wire); }
  const dogM = std("#b8442a", 0.45, 0.05, { envMapIntensity: 1.2 });
  const dogList: THREE.Group[] = []; for (let i = 0; i < 12; i++) { const hg = new THREE.Group(); hg.position.set(RP.DOGS[0] + 0.12 + i * 0.16, RP.DOG_Y, RP.DOG_Z); dogs.add(hg);
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 5), steelM); hook.position.y = -0.03; hg.add(hook);
    const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.11, 6, 10), dogM); d.position.y = -0.12; d.rotation.z = 0.12 * (hsh(i) - 0.5); d.castShadow = true; hg.add(d); dogList.push(hg); }
  // a wooden box of hot dogs (12 painted on it) by the shed
  { const bx = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.26, 0.3, 2, 0.02), phMat("weathered_planks", 1 / 0.6, 1 / 0.6, { tint: "#c89a6a", rough: 0.85, key: "rlDogBox" })); add(bx, [3.0, 0.13, -1.75], 0.2); bx.castShadow = true;
    label("dogBox", 0.34, 0.16, "#c89a6a", "#8a2a22", [["12", 0.5], ["FRANKS", 0.3]], [3.0 + 0.02, 0.15, -1.75 + 0.152], 0.2); }

  // ===================== THE HERO'S SHED =====================
  const SH = RP.SHED, shW = 2.2, shD = 1.8, shH = 2.3;
  const hdSign = new LiveSign(1.4, 0.34, (g, v, W, H) => { const k = Number(v); g.fillStyle = "#3a2a1e"; g.fillRect(0, 0, W, H); g.strokeStyle = "#1e140c"; g.lineWidth = H * 0.06; g.strokeRect(0, 0, W, H);
      if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, W * Math.min(1, k * 1.02), H); g.clip(); g.fillStyle = "#f2e04a"; fitText(g, "HOT DOG STAND", W / 2, H * 0.55, W * 0.9, H * 0.62, "900", `"Comic Sans MS", "DejaVu Sans", Arial, sans-serif`);
        for (let i = 0; i < 6; i++) { g.fillStyle = "#f2e04a"; g.fillRect(W * (0.08 + 0.15 * i), H * (0.82 + 0.06 * hsh(i)), 3, H * (0.08 + 0.12 * hsh(i + 2))); } g.restore(); } }, { px: 768 });
  { const shG = new THREE.Group(); add(shG, SH);
    const w = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => span([x0, y0, z0], [x1, y1, z1], tin, shG);
    // front wall (z = +shD/2) with a door hole x -0.9..-0.1 and a window x 0.3..0.9
    const fz = shD / 2; w(-shW / 2, -0.9, fz - 0.05, fz, 0, shH); w(-0.1, 0.3, fz - 0.05, fz, 0, shH); w(0.9, shW / 2, fz - 0.05, fz, 0, shH); w(-0.9, -0.1, fz - 0.05, fz, 1.95, shH); w(0.3, 0.9, fz - 0.05, fz, 0, 1.0); w(0.3, 0.9, fz - 0.05, fz, 1.7, shH);
    w(-shW / 2, shW / 2, -fz, -fz + 0.05, 0, shH + 0.3); w(-shW / 2, -shW / 2 + 0.05, -fz, fz, 0, shH + 0.2); w(shW / 2 - 0.05, shW / 2, -fz, fz, 0, shH + 0.2);
    const rf = new THREE.Mesh(boxM(shW + 0.4, 0.06, shD + 0.5), tin); rf.position.set(0, shH + 0.18, 0); rf.rotation.x = -0.14; rf.castShadow = true; shG.add(rf);
    const rs = new THREE.Mesh(boxM(shW + 0.4, 0.12, shD + 0.5), snowRoof); rs.position.set(0, shH + 0.27, 0); rs.rotation.x = -0.14; rs.castShadow = true; shG.add(rs);
    const flr = new THREE.Mesh(boxM(shW - 0.1, 0.04, shD - 0.1), phMat("weathered_planks", 1 / 1.2, 1 / 1.2, { tint: "#8a6a4a", rough: 0.9, key: "rlShedFl" })); flr.position.y = 0.02; shG.add(flr);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshStandardMaterial({ color: "#3a2a1a", emissive: "#ffb060", emissiveIntensity: 1.1, roughness: 0.2 })); pane.position.set(0.6, 1.35, fz - 0.03); shG.add(pane);
    for (const [a, b2, y0, y1] of [[-0.95, -0.05, 0, 1.97], [0.25, 0.95, 0.98, 1.72]] as number[][]) { span([a, y1, fz], [b2, y1 + 0.06, fz + 0.04], darkTrim, shG); for (const xx of [a, b2 - 0.05]) span([xx, y0, fz], [xx + 0.05, y1, fz + 0.04], darkTrim, shG); }
    // inside: warm lantern, a stool, a kettle shelf
    const lan = new THREE.PointLight("#ffb060", 3.2, 4.5, 1.6); lan.position.set(-0.2, 1.8, 0); shG.add(lan); ph("Lantern_01", [-0.2, 1.55, -0.3], 0, { h: 0.32 }, shG);
    ph("wooden_stool_01", [-0.4, 0, -0.3], 0.4, { h: 0.5 }, shG); ph("metal_jug", [0.6, 1.0, -0.75], 0, { h: 0.2 }, shG);
    span([0.2, 0.95, -0.85], [1.0, 0.98, -0.6], darkTrim, shG);
    // the stovepipe + smoke
    cyl(0.07, 0.07, 1.3, std("#2a2a2c", 0.5, 0.6), [0.6, shH + 0.75, -0.5], 12, shG);
    hdSign.place(shG, [-0.2, 2.13, fz + 0.03], 0);
    label("shedNum", 0.5, 0.2, "#f2efe6", "#1e1e22", [["No. 7", 0.6]], [0.6, 1.88, fz + 0.01], 0, shG, { border: "#1e1e22" }); }
  const shedSmoke: THREE.Sprite[] = []; for (let i = 0; i < 6; i++) shedSmoke.push(mist(root, [SH[0] + 0.6, 3.4, SH[2] - 0.5], 0.8, "#c8ccd4", 0.4));
  ph("Barrel_01", [SH[0] + 1.5, 0, SH[2] + 0.4], 0.5, { h: 0.9 }); ph("rusted_spade_01", [SH[0] - 1.25, 0.6, SH[2] + 0.75], 0.2, { h: 1.25 }); ph("wooden_crate_01", [SH[0] + 1.6, 0, SH[2] - 0.7], 0.3, { h: 0.5 });
  ph("metal_jerrycan", [SH[0] - 1.4, 0, SH[2] - 0.2], 0.9, { h: 0.45 });

  // ===================== THE YARD OFFICE (outside + inside) =====================
  const { OX0, OX1, OZ0, OZ1, OF } = RP, OH = 3.2, [WX0, WX1, WY0, WY1] = RP.WIN;
  span([OX0 - 0.2, 0, OZ0 - 0.2], [OX1 + 0.2, OF, OZ1 + 0.2], conc);   // concrete base
  // the front wall (z = OZ1) as breakable chunks around the window and the door; the payoff knocks them in
  const chunks: { m: THREE.Mesh; p0: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3 }[] = [];
  const DX0 = RP.DOOR_X - 0.5, DX1 = RP.DOOR_X + 0.5;
  { const xe = [OX0, -19.3, DX0, DX1, -16.3, WX0, -14, -13, -12, WX1, -10, -9, OX1], ye = [OF, WY0, (WY0 + WY1) / 2, OF + 2.1, WY1, OF + OH + 0.4].sort((a, b) => a - b);
    for (let i = 0; i < xe.length - 1; i++) for (let j = 0; j < ye.length - 1; j++) { const x = xe[i], x1 = xe[i + 1], y = ye[j], y1 = ye[j + 1];
      const cx = (x + x1) / 2, cy = (y + y1) / 2;
      if (cx > WX0 && cx < WX1 && cy > WY0 && cy < WY1) continue;   // the window
      if (cx > DX0 && cx < DX1 && cy < OF + 2.1) continue;          // the door
      const me = new THREE.Mesh(boxM(x1 - x, y1 - y, 0.2), brick); me.castShadow = true; me.receiveShadow = true; me.position.set(cx, cy, OZ1 - 0.1); root.add(me);
      const k = hsh(x * 3.1 + y * 7.7); chunks.push({ m: me, p0: me.position.clone(), v: new THREE.Vector3((k - 0.5) * 3, 2 + 3 * hsh(x + y), -6 - 5 * hsh(x * 1.7 + y)), w: new THREE.Vector3(hsh(x) * 6 - 3, hsh(y) * 6 - 3, hsh(x + 2 * y) * 6 - 3) }); } }
  span([OX0, OF, OZ0], [OX1, OF + OH + 0.4, OZ0 + 0.2], brick); span([OX0, OF, OZ0], [OX0 + 0.2, OF + OH + 0.4, OZ1], brick); span([OX1 - 0.2, OF, OZ0], [OX1, OF + OH + 0.4, OZ1], brick);
  span([OX0 - 0.3, OF + OH + 0.4, OZ0 - 0.3], [OX1 + 0.3, OF + OH + 0.55, OZ1 + 0.3], darkTrim);
  span([OX0 - 0.3, OF + OH + 0.55, OZ0 - 0.3], [OX1 + 0.3, OF + OH + 0.75, OZ1 + 0.3], snowRoof);
  // window frame, sash (slides up), glass; door; steps; sign; antenna
  span([WX0 - 0.12, WY0 - 0.14, OZ1], [WX1 + 0.12, WY0, OZ1 + 0.12], trim); span([WX0 - 0.12, WY1, OZ1], [WX1 + 0.12, WY1 + 0.1, OZ1 + 0.06], trim);
  for (const xx of [WX0 - 0.12, WX1]) span([xx, WY0, OZ1 - 0.2], [xx + 0.12, WY1, OZ1 + 0.06], trim);
  span([(WX0 + WX1) / 2 - 0.04, WY0, OZ1 - 0.16], [(WX0 + WX1) / 2 + 0.04, WY1, OZ1 - 0.08], trim);
  const winGlass = new THREE.MeshStandardMaterial({ color: "#a8c0d8", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, envMapIntensity: 1.8, depthWrite: false });
  const fixedPane = new THREE.Mesh(new THREE.PlaneGeometry((WX1 - WX0) / 2 - 0.05, WY1 - WY0), winGlass); fixedPane.position.set(WX0 + (WX1 - WX0) / 4, (WY0 + WY1) / 2, OZ1 - 0.15); fixedPane.renderOrder = 6; root.add(fixedPane);
  const sash = new THREE.Group(); sash.position.set(WX1 - (WX1 - WX0) / 4, (WY0 + WY1) / 2, OZ1 - 0.06); root.add(sash);
  { const sp = new THREE.Mesh(new THREE.PlaneGeometry((WX1 - WX0) / 2 - 0.05, WY1 - WY0 - 0.04), winGlass); sp.renderOrder = 6; sash.add(sp); const fr = trim; for (const yy of [-(WY1 - WY0) / 2 + 0.03, (WY1 - WY0) / 2 - 0.03]) { const b2 = new THREE.Mesh(new THREE.BoxGeometry((WX1 - WX0) / 2, 0.06, 0.05), fr); b2.position.y = yy; sash.add(b2); } }
  span([DX0 - 0.1, OF + 2.1, OZ1], [DX1 + 0.1, OF + 2.22, OZ1 + 0.08], trim);
  { const dr = new THREE.Mesh(boxM(1.0, 2.1, 0.06), std("#2f5a3e", 0.6, 0.2)); dr.position.set(RP.DOOR_X, OF + 1.05, OZ1 - 0.05); dr.castShadow = true; root.add(dr); const kn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std("#c9a24a", 0.3, 0.9)); kn.position.set(RP.DOOR_X + 0.36, OF + 1.05, OZ1 - 0.0); root.add(kn); }
  for (let i = 0; i < 4; i++) span([RP.DOOR_X - 0.7, 0, OZ1 + 0.3 * (3 - i)], [RP.DOOR_X + 0.7, OF * (i + 1) / 4, OZ1 + 0.3 * (4 - i)], conc);
  for (const sd of [-1, 1]) cyl(0.025, 0.025, 1.0, steelM, [RP.DOOR_X + sd * 0.72, OF + 0.5, OZ1 + 0.6], 8);
  label("yardOffice", 3.6, 0.55, "#2f5a3e", "#f2e6c8", [["YARD OFFICE", 0.62]], [(WX0 + WX1) / 2, WY1 + 0.42, OZ1 + 0.13], 0, root, { border: "#f2e6c8" });
  { const lamp = new THREE.PointLight("#ffc890", 6, 9, 1.5); lamp.position.set(RP.DOOR_X, OF + 2.6, OZ1 + 0.6); root.add(lamp); ph("industrial_wall_lamp", [RP.DOOR_X, OF + 2.45, OZ1 + 0.12], 0, { h: 0.35 }); glow(root, [RP.DOOR_X, OF + 2.4, OZ1 + 0.35], "#ffd8a0", 0.8, 1); }
  cyl(0.03, 0.03, 3.5, steelM, [OX0 + 1.0, OF + OH + 2.3, OZ0 + 1.0], 8); glow(root, [OX0 + 1.0, OF + OH + 4.1, OZ0 + 1.0], "#ff3a2a", 0.35, 1);
  // the giant thermometer (2.6 m) on the front wall, right of the window: value "temp|frost"
  const thermo = new LiveSign(0.55, 2.6, (g, v, W, H) => {
    const [ts, fs] = String(v).split("|"), T = Number(ts), F = Number(fs);
    g.fillStyle = "#f4f1e8"; g.fillRect(0, 0, W, H); g.strokeStyle = "#b3261e"; g.lineWidth = W * 0.06; g.strokeRect(W * 0.04, W * 0.04, W * 0.92, H - W * 0.08);
    g.fillStyle = "#b3261e"; fitText(g, "TEMP", W / 2, H * 0.045, W * 0.8, W * 0.17, "900");
    const top = H * 0.09, bot = H * 0.84, tx = W * 0.58, y = (t: number) => bot - (bot - top) * ((t + 40) / 80);
    g.fillStyle = "#1b1b1b"; g.textAlign = "right";
    for (let t = -40; t <= 40; t += 10) { g.fillRect(tx - W * 0.2, y(t) - 2, W * 0.12, 4); fitText(g, (t > 0 ? "+" : "") + t, W * 0.25, y(t), W * 0.36, W * 0.15, "900"); }
    g.fillStyle = "#cfd8dc"; g.fillRect(tx - W * 0.06, top, W * 0.12, bot - top);
    g.fillStyle = "#d42a1e"; g.fillRect(tx - W * 0.045, y(T), W * 0.09, bot - y(T)); g.beginPath(); g.arc(tx, bot + W * 0.12, W * 0.14, 0, 6.3); g.fill();
    if (T <= -18) { g.fillStyle = "#1e3a8a"; g.globalAlpha = 0.9; fitText(g, `${T}`, W * 0.5, H * 0.955, W * 0.8, W * 0.2, "900"); g.globalAlpha = 1; }
    g.fillStyle = "#1b1b1b"; fitText(g, "°F", W * 0.84, bot, W * 0.3, W * 0.13, "900");
    if (F > 0) { g.globalAlpha = Math.min(1, F); for (let i = 0; i < 1400; i++) { const fx = hsh(i) * W, fy = hsh(i + 0.4) * H, fr = 1 + 4 * hsh(i + 0.8); if (Math.abs(fx - tx) < W * 0.12 && fy > top && fy < bot) continue; g.fillStyle = `rgba(225,240,255,${0.3 + 0.5 * hsh(i + 1.3)})`; g.beginPath(); g.arc(fx, fy, fr, 0, 6.3); g.fill(); } g.globalAlpha = 1; }
  }, { px: 256, frame: "#9aa3a8" }).place(root, RP.THERMO, 0);
  const icicles: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) { const ic = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.4, 6), new THREE.MeshStandardMaterial({ color: "#dff0ff", roughness: 0.08, transparent: true, opacity: 0.85 })); ic.rotation.x = Math.PI; ic.position.set(RP.THERMO[0] - 0.25 + i * 0.1, RP.THERMO[1] - 1.32, RP.THERMO[2] + 0.06); root.add(ic); icicles.push(ic); }
  // clocks (office corner + the boss's switch lamp post): value hours
  const clockDraw = (g: CanvasRenderingContext2D, v: number | string, W: number, H: number) => { const h = Number(v); g.fillStyle = "#f4f1e8"; g.beginPath(); g.arc(W / 2, H / 2, W * 0.47, 0, 6.3); g.fill(); g.strokeStyle = "#1e1e1e"; g.lineWidth = W * 0.05; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(W / 2 + Math.sin(a) * W * 0.38 - 2, H / 2 - Math.cos(a) * H * 0.38 - 2, 5, 5); }
    g.fillStyle = "#1e1e1e"; fitText(g, `${((Math.round(h) + 11) % 12) + 1}:00`, W / 2, H * 0.7, W * 0.5, W * 0.13, "900");
    const ah = (h % 12) / 12 * 6.283, am = (h % 1) * 6.283; g.lineCap = "round"; g.lineWidth = W * 0.05; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.sin(ah) * W * 0.22, H / 2 - Math.cos(ah) * W * 0.22); g.stroke();
    g.lineWidth = W * 0.03; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.sin(am) * W * 0.34, H / 2 - Math.cos(am) * W * 0.34); g.stroke(); };
  const clockO = new LiveSign(0.8, 0.8, clockDraw, { px: 256, frame: "#2e2a28" }).place(root, [OX1 - 0.9, OF + OH - 0.3, OZ1 + 0.02], 0);
  const C8 = RP.CLOCK8; cyl(0.06, 0.08, 3.6, std("#2a2a2c", 0.5, 0.6), [C8[0], 1.8, C8[2]], 12);
  const clock8 = new LiveSign(0.7, 0.7, clockDraw, { px: 256, frame: "#2e2a28" }).place(root, [C8[0], 3.0, C8[2] + 0.08], 0);
  { const L = new THREE.PointLight("#ffbf70", 9, 11, 1.5); L.position.set(C8[0], 3.9, C8[2] + 0.5); root.add(L); ph("street_lamp_02", [C8[0], 3.55, C8[2] + 0.2], 0, { h: 0.9 }); glow(root, [C8[0], 3.75, C8[2] + 0.4], "#ffcf8a", 1.2, 1); }
  // INSIDE (floor OF): linoleum, plaster walls, ceiling, desk at the window, radio, chair, heaters, cabinets, timetables
  span([OX0 + 0.2, OF, OZ0 + 0.2], [OX1 - 0.2, OF + 0.02, OZ1 - 0.2], floorIn);
  for (const [a, b2] of [[[OX0 + 0.2, OF, OZ0 + 0.2], [OX1 - 0.2, OF + OH + 0.4, OZ0 + 0.22]], [[OX0 + 0.2, OF, OZ0 + 0.2], [OX0 + 0.22, OF + OH + 0.4, OZ1 - 0.2]], [[OX1 - 0.22, OF, OZ0 + 0.2], [OX1 - 0.2, OF + OH + 0.4, OZ1 - 0.2]]] as [V3, V3][]) span(a, b2, wallIn);
  span([OX0 + 0.2, OF + OH + 0.35, OZ0 + 0.2], [OX1 - 0.2, OF + OH + 0.4, OZ1 - 0.2], std("#e8e2d0", 0.9));
  const D = RP.DESK; span([D[0] - 1.1, OF + 0.74, D[2] - 0.38], [D[0] + 1.1, OF + 0.78, D[2] + 0.38], deskM);
  for (const sx of [-1, 1]) span([D[0] + sx * 1.0 - 0.06, OF, D[2] - 0.34], [D[0] + sx * 1.0 + 0.06, OF + 0.74, D[2] + 0.34], deskM);
  ph("vintage_telephone_wall_clock", [D[0] - 0.7, OF + 0.78, D[2] - 0.05], 0.3, { h: 0.25 });
  ph("office_notepads", [D[0] + 0.2, OF + 0.78, D[2]], 0.2, { h: 0.06 });
  // the radio set (a box with dials + a handset on a cord)
  { const rg = new THREE.Group(); add(rg, [D[0] + 0.75, OF + 0.78, D[2] - 0.1], -0.3); const rb = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.26, 0.3, 2, 0.03), std("#4a5a4a", 0.6, 0.3)); rb.position.y = 0.13; rb.castShadow = true; rg.add(rb);
    for (let i = 0; i < 3; i++) { const d2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 14), std("#1e1e1e", 0.5)); d2.rotation.x = Math.PI / 2; d2.position.set(-0.12 + i * 0.12, 0.12, 0.155); rg.add(d2); }
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.06), std("#2a1a08", 0.3, 0, { emissive: "#ffb040", emissiveIntensity: 1.4 })); scr.position.set(0, 0.2, 0.152); rg.add(scr); }
  const chair = new THREE.Group(); add(chair, RP.CHAIR, 0);
  { const seat = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.08, 0.5, 2, 0.03), std("#5a3a2a", 0.8)); seat.position.y = 0.47; chair.add(seat); const back = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.55, 0.07, 2, 0.03), std("#5a3a2a", 0.8)); back.position.set(0, 0.8, -0.24); chair.add(back);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), steelM); post.position.y = 0.22; chair.add(post); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.04), steelM); leg.position.set(Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15); leg.rotation.y = -a; chair.add(leg); } }
  RAIL_SEATS.push([RP.CHAIR[0], RP.CHAIR[1] + 0.51, RP.CHAIR[2], 0.25, 0.25]);
  const stool = new THREE.Group(); add(stool, [RP.CHAIR[0], OF, RP.CHAIR[2] + 0.85]); { const top = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.06, 0.36, 2, 0.02), deskM); top.position.y = 0.45; stool.add(top); for (const [x, z] of [[-0.16, -0.14], [0.16, -0.14], [-0.16, 0.14], [0.16, 0.14]]) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), deskM); lg.position.set(x, 0.225, z); stool.add(lg); } }
  const heaters = [heater(root, [RP.CHAIR[0] - 0.8, OF, RP.CHAIR[2] + 0.35], Math.PI / 2 - 0.3), heater(root, [RP.CHAIR[0] + 0.8, OF, RP.CHAIR[2] + 0.35], -Math.PI / 2 + 0.3)];
  ph("drawer_cabinet", [OX0 + 0.6, OF, OZ0 + 0.7], Math.PI / 2, { h: 1.3 }); ph("drawer_cabinet", [OX0 + 0.6, OF, OZ0 + 1.5], Math.PI / 2, { h: 1.3 });
  ph("steel_frame_shelves_01", [OX1 - 0.6, OF, OZ0 + 1.2], -Math.PI / 2, { h: 1.9 }); ph("wall_clock", [OX1 - 0.25, OF + 2.4, OZ0 + 3.0], -Math.PI / 2, { h: 0.4 });
  label("timetable", 1.6, 1.0, "#f2efe6", "#1e1e22", [["TIMETABLE", 0.13], ["5:40  COMMUTER 12", 0.08], ["6:15  COMMUTER 14", 0.08], ["6:30  PLOW 9", 0.08], ["7:05  FREIGHT 88", 0.08]], [-14.5, OF + 2.0, OZ0 + 0.23], 0, root, { border: "#1e1e22" });
  { const tex = canvasTex("trackDiag", 1024, 512, (g) => { g.fillStyle = "#e8e4d6"; g.fillRect(0, 0, 1024, 512); g.strokeStyle = "#1e1e22"; g.lineWidth = 8; for (const y of [140, 260, 380]) { g.beginPath(); g.moveTo(40, y); g.lineTo(984, y); g.stroke(); }
      g.beginPath(); g.moveTo(420, 260); g.bezierCurveTo(520, 260, 560, 140, 660, 140); g.stroke(); g.beginPath(); g.moveTo(260, 260); g.bezierCurveTo(340, 260, 360, 380, 440, 380); g.stroke();
      g.fillStyle = "#b3261e"; g.font = "900 40px sans-serif"; g.fillText("7", 420, 230); g.fillText("8", 250, 230); g.fillStyle = "#1e1e22"; g.font = "900 48px sans-serif"; g.fillText("WEST YARD", 40, 70); });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); add(me, [-11.0, OF + 2.1, OZ0 + 0.23]); }
  // more dressing: venetian blinds pulled half up, a bulletin board, a calendar, a coat rack with a coat, a desk lamp, a plant,
  // a framed locomotive photo, a water cooler, a safety poster
  for (let i = 0; i < 9; i++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(WX1 - WX0 - 0.1, 0.012, 0.05), std("#e8e2cc", 0.6)); sl.position.set((WX0 + WX1) / 2, WY1 - 0.04 - i * 0.045, OZ1 - 0.32); sl.rotation.x = 0.5; root.add(sl); }
  span([WX0, WY1 - 0.45, OZ1 - 0.34], [WX1, WY1 - 0.43, OZ1 - 0.3], std("#d8d2bc", 0.6));
  { const tex = canvasTex("bboard", 512, 384, (g) => { g.fillStyle = "#b08a5a"; g.fillRect(0, 0, 512, 384); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(80,50,20,${0.1 + 0.2 * hsh(i)})`; g.fillRect(hsh(i + 0.2) * 512, hsh(i + 0.7) * 384, 3, 3); }
      const notes: [number, number, number, number, string, string][] = [[20, 20, 150, 110, "#f4f2ec", "SAFETY"], [190, 30, 130, 150, "#f2e8a0", "SHIFTS"], [340, 20, 150, 120, "#f4f2ec", "MEMO"], [30, 160, 170, 130, "#cfe4f4", "SNOW PLAN"], [220, 200, 120, 150, "#f4d0c8", "No. 9"], [360, 170, 130, 110, "#f4f2ec", "RULES"]];
      for (const [x, y, w, h, c, t] of notes) { g.fillStyle = c; g.fillRect(x, y, w, h); g.fillStyle = "#c8342a"; g.beginPath(); g.arc(x + w / 2, y + 8, 6, 0, 6.3); g.fill(); g.fillStyle = "#1e1e22"; g.font = "900 22px sans-serif"; g.fillText(t, x + 10, y + 40); for (let k = 0; k < 4; k++) g.fillRect(x + 10, y + 56 + k * 16, w - 20 - 30 * hsh(x + k), 4); } });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.05), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); add(me, [OX0 + 0.23, OF + 1.9, -13.6], Math.PI / 2); }
  label("calendar", 0.5, 0.65, "#f4f2ec", "#b3261e", [["DECEMBER", 0.12], ["1  2  3  4  5", 0.08], ["6  7  8  9 10", 0.08], ["11 12 13 14 15", 0.08]], [OX1 - 0.23, OF + 1.9, -14.4], -Math.PI / 2, root, { border: "#1e1e22" });
  { const rk = new THREE.Group(); add(rk, [OX0 + 0.7, OF, -12.0]); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.8, 10), deskM); pole.position.y = 0.9; rk.add(pole);
    for (let i = 0; i < 4; i++) { const ft = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.04), deskM); ft.position.y = 0.02; ft.rotation.y = i * Math.PI / 4; rk.add(ft); }
    const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.7, 6, 12), std("#3d6e4e", 0.8)); coat.position.set(0.12, 1.25, 0); coat.scale.set(1, 1, 0.55); coat.castShadow = true; rk.add(coat);
    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 16), std("#b3261e", 0.85)); sc.position.set(-0.1, 1.6, 0.05); sc.rotation.x = 1.2; rk.add(sc); }
  { const lp = new THREE.Group(); add(lp, [D[0] - 0.95, OF + 0.78, D[2] - 0.15]); const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 18), std("#2f5a3e", 0.4, 0.4)); lp.add(bs);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), std("#2f5a3e", 0.4, 0.4)); arm.position.set(0.05, 0.2, 0); arm.rotation.z = -0.3; lp.add(arm);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.13, 20, 1, true), std("#2f5a3e", 0.4, 0.4, { side: THREE.DoubleSide })); sh.position.set(0.14, 0.4, 0); sh.rotation.z = 0.5; lp.add(sh);
    const bl = new THREE.PointLight("#ffd08a", 2.2, 3, 1.6); bl.position.set(0.16, 0.32, 0); lp.add(bl); glow(lp, [0.16, 0.34, 0], "#ffd8a0", 0.35, 1); }
  { const pt = new THREE.Group(); add(pt, [OX1 - 0.6, OF, -11.6]); const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 16), std("#b0603a", 0.8)); pot2.position.y = 0.15; pt.add(pot2);
    for (let i = 0; i < 9; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), std("#3a7a3a", 0.8)); lf.scale.set(0.5, 1.4, 0.25); lf.position.set(0.1 * Math.cos(i * 0.7), 0.45 + 0.05 * i, 0.1 * Math.sin(i * 0.7)); lf.rotation.set(0.4 * Math.sin(i), i, 0.5 * Math.cos(i)); pt.add(lf); } }
  { const tex = canvasTex("locoPhoto", 384, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#c8b89a"); gr.addColorStop(1, "#8a7a5a"); g.fillStyle = gr; g.fillRect(0, 0, 384, 256);
      g.fillStyle = "#2a2420"; g.fillRect(60, 110, 240, 80); g.fillRect(250, 80, 60, 60); g.fillRect(90, 90, 20, 30); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(100 + i * 55, 195, 22, 0, 6.3); g.fill(); } g.fillStyle = "#5a4a3a"; g.fillRect(0, 210, 384, 8); });
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.03), std("#3a2a1e", 0.6)); add(fr, [-17.0, OF + 2.2, OZ0 + 0.24]); const ph2 = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.38), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); add(ph2, [-17.0, OF + 2.2, OZ0 + 0.26]); }
  { const wc = new THREE.Group(); add(wc, [OX1 - 0.55, OF, -16.3]); const bd = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.95, 0.34, 2, 0.03), std("#e8e4da", 0.5)); bd.position.y = 0.48; wc.add(bd);
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 20), new THREE.MeshStandardMaterial({ color: "#8ab8e8", roughness: 0.05, transparent: true, opacity: 0.6 })); jug.position.y = 1.18; wc.add(jug); }
  label("safetyP", 0.6, 0.8, "#f2c230", "#1e1e22", [["SAFETY", 0.14], ["FIRST", 0.14], ["LOOK BOTH", 0.08], ["WAYS", 0.08]], [-9.5, OF + 2.0, OZ0 + 0.23], 0, root, { border: "#1e1e22" });
  ph("caged_hanging_light", [-13.0, OF + OH + 0.1, -13.5], 0, { h: 0.4 }); const offL = new THREE.PointLight("#ffc890", 8, 10, 1.5); offL.position.set(-13.0, OF + OH - 0.4, -13.2); root.add(offL);
  const offL2 = new THREE.PointLight("#ffb070", 4, 8, 1.6); offL2.position.set(-16.5, OF + 2.6, -14.5); root.add(offL2);
  const mug = new THREE.Group(); add(mug, [D[0] - 0.2, OF + 0.78, D[2] + 0.1]); { const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 18), std("#f2efe6", 0.3)); mb.position.y = 0.05; mug.add(mb); const mh = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14), std("#f2efe6", 0.3)); mh.position.set(0.05, 0.05, 0); mug.add(mh); }
  const papers: THREE.Mesh[] = []; for (let i = 0; i < 14; i++) { const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), std(i % 3 ? "#f4f2ec" : "#f2e8b0", 0.9, 0, { side: THREE.DoubleSide })); pp.rotation.x = -Math.PI / 2; pp.position.set(D[0] - 0.6 + 0.1 * (i % 7), OF + 0.785 + 0.002 * i, D[2] - 0.1 + 0.05 * Math.floor(i / 7)); root.add(pp); papers.push(pp); }
  const paperP0 = papers.map((p) => p.position.clone());

  // ===================== THE BOSS'S PICKUP =====================
  const pk = pickup(root, { paint: "#7a2a24" }); pk.g.position.set(...RP.PICKUP); pk.g.rotation.y = -Math.PI / 2 + 0.25;
  const pkFrost = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.05, 2.0), new THREE.MeshStandardMaterial({ color: "#eef4ff", roughness: 0.8, transparent: true, opacity: 0.8 })); pkFrost.position.set(0, 1.9, -0.2); pk.body.add(pkFrost);

  // ===================== LAMPS, FLOOD MAST, SIGNALS, POLES =====================
  const sodium: THREE.PointLight[] = [];
  for (const [x, z] of [[-7, -2.6], [7.4, -2.4], [-33, -2.4], [-18.5, 2.8], [16, 2.8], [-2, 7.8], [22, -2.6]] as number[][]) {
    ph("street_lamp_01", [x, 0, z], z > 0 ? Math.PI : 0, { h: 5.4 }); const L = new THREE.PointLight("#ffb860", 26, 16, 1.5); L.position.set(x, 5.0, z + (z > 0 ? -0.8 : 0.8)); root.add(L); sodium.push(L);
    glow(root, [x, 5.15, z + (z > 0 ? -0.8 : 0.8)], "#ffc070", 1.8, 1); }
  // the flood mast behind the hero's switch: 4 floods, one shadowing spot
  { const mx = 13, mz = -6.5; cyl(0.14, 0.2, 14, std("#5a5e64", 0.5, 0.6), [mx, 7, mz], 12); span([mx - 1.1, 13.9, mz - 0.2], [mx + 1.1, 14.05, mz + 0.2], steelM);
    for (let i = 0; i < 4; i++) { const fl = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.32, 0.18, 2, 0.04), darkTrim); fl.position.set(mx - 0.8 + i * 0.53, 13.6, mz + 0.25); fl.rotation.x = 0.6; root.add(fl); glow(root, [mx - 0.8 + i * 0.53, 13.55, mz + 0.38], "#e8eeff", 1.6, 1); }
    const sp = new THREE.SpotLight("#dfe6ff", 900, 60, 0.75, 0.6, 1.6); sp.position.set(mx, 13.6, mz + 0.4); sp.target.position.set(-6, 0, 1.5); sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.bias = -0.0004; root.add(sp); root.add(sp.target); anim.push((t, c, light) => { sp.intensity = light === "railDawn" ? 0 : 900; }); }
  for (const [x, z, r] of [[-40, 2.4, 1], [30, -2.4, 0], [-5, 2.5, 0]] as number[][]) { cyl(0.08, 0.1, 4.4, darkTrim, [x, 2.2, z], 10); const hd = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.9, 0.3, 2, 0.08), darkTrim); hd.position.set(x, 4.4, z); root.add(hd);
    glow(root, [x, 4.6, z + 0.18], r ? "#ff3a2a" : "#3aff7a", 0.55, 1); glow(root, [x, 4.25, z + 0.18], "#3a3a3a", 0.3, 0.2); }
  for (let i = 0; i < 9; i++) { const x = -70 + i * 16; if (x > -30 && x < 2) continue; ph("modular_electricity_poles", [x, 0, -6.2], 0, { h: 9 }); }   // p16: none in front of the office (the plow slides through there)
  // yard clutter: drums, crates, a tool cart, a hand truck, cones
  for (const [x, z, n, h, yaw] of [[8.6, -4.6, "Barrel_01", 0.9, 0.3], [9.4, -4.2, "Barrel_01", 0.9, 1.1], [-9.6, -5.4, "wooden_crate_02", 0.7, 0.2], [-10.2, -4.6, "wooden_crate_01", 0.5, 0.7], [-3.4, -6.4, "tool_cart", 0.9, 0.4], [-21.5, -6.0, "Barrel_01", 0.9, 0.2], [-24, -7.0, "metal_trash_can", 0.9, 0], [10.5, 2.2, "plastic_crate_01", 0.35, 0.5], [-30, 1.8, "wooden_crate_01", 0.5, 0.9]] as [number, number, PhModel, number, number][]) ph(n, [x, 0, z], yaw, { h });
  // parked boxcars on track C + more behind the office
  const BXC: [string, string][] = [["#8a3a2a", "NRX 40721"], ["#3a5a6a", "WCF 18832"], ["#a8782a", "MRT 52066"], ["#6a3a2e", "NRX 40988"], ["#4a5a3a", "LSX 31475"], ["#8a3a2a", "NRX 41302"], ["#3a4a6a", "PRD 77210"], ["#7a5a3a", "MRT 52190"]];
  BXC.forEach(([cc, mk], i) => boxcar(root, [-52 + i * 15.2, 0, RP.TC], 0, cc, mk, i));
  BXC.slice(0, 6).forEach(([cc, mk], i) => boxcar(root, [-48 + i * 15.2, 0, -26], 0, cc, mk.replace(/\d$/, (d) => String((+d + 3) % 10)), i + 9));
  { const B2 = new Batch(); trackRun(B2, M, [[-70, -26], [60, -26]], { seed: 9 }); B2.build(root); }
  // far warehouses (block the horizon behind the office), pines at the edges
  for (const [x, z, w, d, h, c] of [[-40, -38, 30, 10, 9, "#7a6a5e"], [-5, -40, 26, 12, 11, "#6a6e72"], [26, -36, 24, 10, 8, "#8a5a4a"], [50, 26, 30, 10, 10, "#6a6e72"], [-48, 28, 28, 10, 9, "#7a6a5e"]] as [number, number, number, number, number, string][]) {
    span([x - w / 2, 0, z - d / 2], [x + w / 2, h, z + d / 2], phMat("corrugated_iron", 1 / 2.0, 1 / 2.0, { tint: c, rough: 0.7, metal: 0.3, key: "rlWh" + c }));
    span([x - w / 2 - 0.3, h, z - d / 2 - 0.3], [x + w / 2 + 0.3, h + 0.3, z + d / 2 + 0.3], snowRoof);
    for (let i = 0; i < Math.floor(w / 4); i++) { const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshStandardMaterial({ color: "#2a2418", emissive: "#ffcf8a", emissiveIntensity: hsh(i + x) < 0.6 ? 1.0 : 0.0, roughness: 0.3 })); wn.position.set(x - w / 2 + 2 + i * 4, h * 0.7, z + (z < 0 ? d / 2 + 0.02 : -d / 2 - 0.02)); wn.rotation.y = z < 0 ? 0 : Math.PI; root.add(wn); } }
  // the city skyline: painted towers with lit windows on far cards (+z north, -x west, +x east, -z south)
  const skyTex = (key: string, seed: number, dawn: boolean) => canvasTex("sky_" + key + (dawn ? "d" : "n"), 2048, 512, (g) => { g.clearRect(0, 0, 2048, 512);
    let x = 0; while (x < 2048) { const w = 60 + 140 * hsh(x + seed), h = 120 + 330 * hsh(x * 1.3 + seed) * hsh(x * 0.7 + seed + 1); g.fillStyle = dawn ? `rgb(${70 + 30 * hsh(x)},${66 + 24 * hsh(x)},${88 + 30 * hsh(x)})` : `rgb(${18 + 14 * hsh(x)},${22 + 14 * hsh(x)},${40 + 20 * hsh(x)})`;
      g.fillRect(x, 512 - h, w, h); for (let wy = 512 - h + 12; wy < 500; wy += 16) for (let wx = x + 8; wx < x + w - 8; wx += 14) if (hsh(wx * 3.1 + wy * 1.7 + seed) < (dawn ? 0.18 : 0.42)) { g.fillStyle = dawn ? "rgba(255,226,170,0.55)" : "rgba(255,214,140,0.95)"; g.fillRect(wx, wy, 7, 8); }
      if (hsh(x + seed * 2) < 0.2) { g.fillStyle = "#ff3a2a"; g.fillRect(x + w / 2 - 3, 512 - h - 20, 6, 20); } x += w + 6 * hsh(x + seed + 3); } });
  const skyCards: { m: THREE.Mesh; n: THREE.Texture; d: THREE.Texture }[] = [];
  for (const [x, z, yaw, w, seed] of [[0, 150, Math.PI, 420, 1], [-170, 0, Math.PI / 2, 420, 2], [190, 10, -Math.PI / 2, 460, 3], [0, -160, 0, 420, 4]] as number[][]) {
    const n = skyTex("s" + seed, seed, false), d = skyTex("s" + seed, seed, true); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: n, transparent: true, fog: false, depthWrite: false }));
    m.position.set(x, w / 8 - 6, z); m.rotation.y = yaw; m.renderOrder = -2; root.add(m); skyCards.push({ m, n, d }); }
  // the big city junction to the east (the aerial): many tracks, a switch every few metres, each with its own line of fire
  const cityFires: THREE.Mesh[] = [];
  { const B3 = new Batch(); for (let k = 0; k < 9; k++) trackRun(B3, M, [[30, -18 + k * 5], [150, -18 + k * 5]], { seed: 20 + k, snowK: 0.5 }); B3.build(root);
    const fm = new THREE.MeshBasicMaterial({ color: "#ff8a2a", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let k = 0; k < 9; k++) for (let j = 0; j < 7; j++) { const x = 38 + j * 16 + 6 * hsh(k * 7 + j), z = -18 + k * 5 - 1.0; const me = new THREE.Mesh(new THREE.BoxGeometry(9, 0.5, 0.35), fm.clone()); me.position.set(x, 0.4, z); root.add(me); cityFires.push(me); const gl = glow(root, [x, 0.6, z], "#ff9a3a", 7, 0.9); gl.userData.city = true; (me.userData as { gl?: THREE.Sprite }).gl = gl; } }

  // ===================== VEHICLES =====================
  const plowL = loco(root, "plow", "PLOW 9"); plowL.g.visible = false;
  const plowSnow: THREE.Sprite[] = []; for (let i = 0; i < 16; i++) plowSnow.push(mist(root, [0, 1, 0], 2, "#f4f8ff", 0));
  const sparks: THREE.Mesh[] = []; { const sm2 = new THREE.MeshBasicMaterial({ color: "#ffd27a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); for (let i = 0; i < 60; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.22), sm2); s.visible = false; root.add(s); sparks.push(s); } }
  const com = new THREE.Group(); root.add(com); const comLoco = loco(com, "commuter", "COMMUTER 12"); const comCars = [coach(com, "METRO LINE"), coach(com, "METRO LINE")];
  comCars[0].position.x = -18.6; comCars[1].position.x = -37.2; com.visible = false;
  const comB = new THREE.Group(); root.add(comB); const comBLoco = loco(comB, "commuter", "COMMUTER 14"); const comBCar = coach(comB, "METRO LINE"); comBCar.position.x = -18.6; comB.visible = false; comB.position.z = RP.TB;
  // the story props that hands use (pencil, the brass key)
  const pen = pencil(root); pen.visible = false;
  const keyG = new THREE.Group(); root.add(keyG); keyG.visible = false;
  { const bm = std("#d8b04a", 0.22, 0.95, { envMapIntensity: 1.8 }); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 8, 18), bm); keyG.add(bow); const sh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.007, 0.004), bm); sh.position.x = 0.04; keyG.add(sh); const bit = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.004), bm); bit.position.set(0.058, -0.008, 0); keyG.add(bit);
    const str = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.002, 4, 24, Math.PI * 1.2), std("#c8342a", 0.8)); str.position.set(-0.05, 0.02, 0); str.rotation.z = 1.2; keyG.add(str); }
  const lockPuff: THREE.Sprite[] = []; for (let i = 0; i < 4; i++) lockPuff.push(mist(root, st7.LOCK, 0.12, "#f4f6fa", 0));
  // butter on the warm rail beside the hero's points
  const butter = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.035, 0.035, 2, 0.008), new THREE.MeshStandardMaterial({ color: "#f6dc6a", roughness: 0.35, envMapIntensity: 1.2 })); butter.position.set(RP.SW7 + 1.8, RAIL_Y + 0.017, -GAUGE / 2); butter.visible = false; root.add(butter);
  const melt = new THREE.Mesh(new THREE.CircleGeometry(0.08, 20), new THREE.MeshStandardMaterial({ color: "#f2c84a", roughness: 0.15, transparent: true, opacity: 0.85 })); melt.rotation.x = -Math.PI / 2; melt.position.set(RP.SW7 + 1.8, RAIL_Y + 0.002, -GAUGE / 2); melt.visible = false; root.add(melt);

  // ===================== WEATHER =====================
  const fall = snowFx(9000, [[-40, 0, -14], [30, 14, 14]], 7); root.add(fall.mesh);   // p16 kit: denser, bigger flakes (the previz animation row)
  // p16 kit: denser snow where the cameras are (his line, the office front outside the glass, the boss's switch)
  const nearFalls = [snowFx(4000, [[-7, 0, -2.6], [9, 6, 3.5]], 11), snowFx(3500, [[-17, 0, -10.9], [-5, 6, -5]], 13), snowFx(3500, [[-29, 0, -3.5], [-17, 6, 4.5]], 17)];
  nearFalls.forEach((n) => root.add(n.mesh));
  const gustP: THREE.Sprite[] = []; for (let i = 0; i < 14; i++) gustP.push(mist(root, [0, 0.6, RP.PIPE_Z], 1.6, "#eef2fa", 0));
  const groundFog: THREE.Sprite[] = []; for (let i = 0; i < 18; i++) groundFog.push(mist(root, [-40 + 70 * hsh(i + 70), 0.5 + 0.6 * hsh(i + 71), -12 + 24 * hsh(i + 72)], 9 + 5 * hsh(i + 73), "#c8d0e8", 0));
  // moon glow sprite (night)
  const moon = glow(root, [60, 70, 120], "#dfe8ff", 22, 0.6);

  // ===================== POSE =====================
  anim.push((t, c, light) => {
    const night = light !== "railDawn", dawn = light === "railDawn";
    // burners: lit where x <= f7front and not blown out (x > f7gust)
    const fk = c.fireK ?? 1, front = c.f7front ?? 99, gust = c.f7gust ?? -99, west = c.f7west ?? -99, gdir = c.gustDir ?? 1;   // gustDir -1: the gust blows east to west (burners east of f7gust are out)
    let litSum = 0; const lit: number[] = [];
    for (const b2 of burners) { const k = sm(front - b2.x, -0.05, 0.35) * sm(b2.x - west, -0.05, 0.35) * (1 - (gdir < 0 ? sm(b2.x - gust, -0.05, 0.25) : sm(gust - b2.x, -0.05, 0.25))) * fk; lit.push(k); litSum += k;
      const flick = 0.85 + 0.15 * Math.sin(t * 17 + b2.x * 3) * Math.sin(t * 9.3 + b2.x);
      b2.f.set(t * 1.3 + b2.x * 0.37, k * flick, [b2.x + (c.wind ?? 0) * 0.04, RP.PIPE_Y + 0.08, RP.PIPE_Z + 0.06], 0.075, 0.36 + 0.06 * Math.sin(t * 5 + b2.x)); }
    for (const L of fireLs) { let s = 0; burners.forEach((b2, i) => { s += lit[i] * Math.max(0, 1 - Math.abs(b2.x - L.x) / 2.6); }); L.L.intensity = 9 * s / 3 * (0.88 + 0.12 * Math.sin(t * 13 + L.x) * Math.sin(t * 7 + L.x * 2)); }
    for (const G of fireGl) { let s = 0; burners.forEach((b2, i) => { if (Math.abs(b2.x - G.x) < 1.1) s += lit[i]; }); G.s.visible = s > 0.05; (G.s.material as THREE.SpriteMaterial).opacity = Math.min(1, s / 3) * (0.8 + 0.2 * Math.sin(t * 11 + G.x)); }
    fireSmoke.forEach((s, i) => { const a = ((t * 0.25 + i / fireSmoke.length) % 1), x = RP.PIPE_X0 + 1 + (RP.PIPE_X1 - RP.PIPE_X0 - 2) * hsh(i + 4); const on = burners.some((b2, j) => lit[j] > 0.5 && Math.abs(b2.x - x) < 0.6) ? 1 : 0;
      s.position.set(x + a * 0.8 + (c.wind ?? 0) * a * 2, 0.6 + a * 2.4, RP.PIPE_Z - a * 0.4); s.scale.set(0.5 + 1.5 * a, (0.5 + 1.5 * a) * 0.7, 1); (s.material as THREE.SpriteMaterial).opacity = on * 0.16 * (1 - a) * (night ? 1 : 0.7); });
    // coffeepot + steam, hot dogs
    pot.set({ t, rattle: c.potRattle ?? (lit[Math.round((RP.POT[0] - RP.PIPE_X0 - 0.4) / 0.6)] ?? 0) });
    { const potHot = lit[Math.round((RP.POT[0] - RP.PIPE_X0 - 0.4) / 0.6)] ?? 0; potSteam.forEach((s, i) => { const a = ((t * 0.6 + i / 5) % 1); s.position.set(RP.POT[0] + 0.12 + a * 0.15, RP.POT_Y + 0.25 + a * 0.5, RP.POT[2] + 0.05); s.scale.set(0.08 + 0.3 * a, (0.08 + 0.3 * a) * 0.8, 1); (s.material as THREE.SpriteMaterial).opacity = Math.max(potHot, c.potSteam ?? 0) * 0.5 * (1 - a); }); }
    dogs.visible = (c.dogs ?? 1) > 0.5; dogList.forEach((d, i) => { d.rotation.x = (c.dogSwing ?? 0) * (0.9 + 0.2 * hsh(i)) * Math.sin(t * 6 + i * 0.4) * 0.6 + (c.dogSwing ?? 0) * 0.5; d.rotation.z = 0.04 * Math.sin(t * 1.7 + i); });
    hdSign.set(((c.hdSign ?? 0) * 100 | 0) / 100);
    shedSmoke.forEach((s, i) => { const a = ((t * 0.2 + i / shedSmoke.length) % 1); s.position.set(SH[0] + 0.6 + a * 1.2 + (c.wind ?? 0) * a * 3, 3.4 + a * 2.6, SH[2] - 0.5); s.scale.set(0.6 + 1.6 * a, (0.6 + 1.6 * a) * 0.7, 1); (s.material as THREE.SpriteMaterial).opacity = 0.35 * (1 - a); });
    // switches, stands, the lock + key, butter
    pts7.set(c.sw7 ?? 0, 0, 0); pts8.set(c.sw8 ?? 0, c.gap8 ?? 0, c.ice8 ?? 0);
    st7.set({ lever: c.lever7 ?? c.sw7 ?? 0, lock: c.lock7 ?? 0, t }); st8.set({ lever: c.lever8 ?? 0, lock: 0, t }); stB.forEach((s) => s.set({ lever: 0 }));
    keyG.visible = (c.key ?? 0) > 0.5; keyG.position.set(c.kyX ?? st7.LOCK[0], c.kyY ?? st7.LOCK[1], c.kyZ ?? st7.LOCK[2] + 0.04); keyG.rotation.set(c.kyRx ?? 0, c.kyRy ?? Math.PI / 2, c.kyRz ?? 0);
    lockPuff.forEach((s, i) => { const k = c.lockPuff ?? 0, a = cl(k * 1.2 - i * 0.08); s.position.set(st7.LOCK[0] + 0.05 * Math.sin(i * 2), st7.LOCK[1] + 0.05 + a * 0.3, st7.LOCK[2] + 0.05); s.scale.set(0.08 + 0.3 * a, (0.08 + 0.3 * a) * 0.8, 1); (s.material as THREE.SpriteMaterial).opacity = k > 0 && k < 1 ? 0.55 * (1 - a) : 0; });
    butter.visible = (c.butter ?? 0) > 0.5; melt.visible = butter.visible; { const m = cl(c.melt ?? 0); butter.scale.set(1 - 0.3 * m, 1 - 0.5 * m, 1 + 0.2 * m); butter.position.y = RAIL_Y + 0.017 * (1 - 0.5 * m); melt.scale.setScalar(0.3 + 1.1 * m); }
    // the boss's switch: drifts + broom
    { const dk = cl(c.drift8 ?? 0); drifts.forEach((d, i) => { d.scale.y = 0.05 + 0.45 * dk * (0.7 + 0.3 * hsh(i)); d.visible = dk > 0.02; }); broom8.visible = (c.broom8 ?? 0) > 0.5; }
    // thermometer, frost, icicles, clocks
    thermo.set(`${Math.round(c.therm ?? (dawn ? -22 : 12))}|${(c.frost ?? 0).toFixed(1)}`);
    icicles.forEach((ic, i) => { const k = cl((c.icicles ?? 0) * 1.4 - i * 0.07); ic.visible = k > 0.02; ic.scale.set(1, k, 1); ic.position.y = RP.THERMO[1] - 1.32 - 0.2 * k; });
    clockO.set(c.clock ?? 0); clock8.set(c.clock ?? 0);
    // the office: window sash, heaters, lights; pickup + frost
    sash.position.y = (WY0 + WY1) / 2 + cl(c.win ?? 0) * (WY1 - WY0) * 0.85; sash.position.z = OZ1 - 0.06 - 0.05 * cl((c.win ?? 0) * 5);
    heaters.forEach((h) => h.set(c.heat ?? 1, t)); offL.intensity = 8; offL2.intensity = 4;
    pk.set({ t, bob: 0, doorL: cl(c.pkDoor ?? 0) }); pkFrost.visible = (c.frost ?? 0) > 0.3;
    // the payoff: the wall chunks burst inward, papers fly, the mug flies
    { const k = cl(c.crash ?? 0), tt = k * 1.4, hitX = c.crashX ?? -14; chunks.forEach((ch) => { const near = Math.max(0, 1 - Math.abs(ch.p0.x - hitX) / 4.5); if (k <= 0 || near <= 0) { ch.m.position.copy(ch.p0); ch.m.rotation.set(0, 0, 0); ch.m.visible = true; return; }
        const T2 = tt * near; ch.m.position.set(ch.p0.x + ch.v.x * T2 * 0.6, Math.max(OF + 0.1, ch.p0.y + ch.v.y * T2 - 4.9 * T2 * T2), ch.p0.z + ch.v.z * T2 * 0.6); ch.m.rotation.set(ch.w.x * T2, ch.w.y * T2, ch.w.z * T2); ch.m.visible = near > 0.25 || k < 0.05; });
      papers.forEach((p, i) => { if (k <= 0) { p.position.copy(paperP0[i]); p.rotation.set(-Math.PI / 2, 0, 0); return; } const a = k * (0.8 + 0.4 * hsh(i)); p.position.set(paperP0[i].x + (hsh(i + 3) - 0.5) * 4 * a, paperP0[i].y + 2.6 * a - 1.6 * a * a + 0.3 * Math.sin(t * 3 + i) * a, paperP0[i].z - 3 * a * hsh(i + 5)); p.rotation.set(-Math.PI / 2 + 3 * a * hsh(i), 2 * a * hsh(i + 1), 4 * a * hsh(i + 2)); });
      mug.visible = (c.mugDesk ?? 1) > 0.5; }
    // vehicles: the snowplow loco (sparks, snow wall), the commuter trains
    plowL.g.visible = (c.plow ?? 0) > 0.5;
    if (plowL.g.visible) { plowL.g.position.set(c.plX ?? -50, 0, c.plZ ?? 0); plowL.g.rotation.y = c.plYaw ?? 0; plowL.set({ dist: c.plDist ?? 0, t, bob: c.plBob ?? 0.6, frontYaw: c.plFront ?? 0, rearYaw: c.plRear ?? 0 });
      plowSnow.forEach((s, i) => { const a = ((t * 1.4 + i / plowSnow.length) % 1), k = c.plowSnow ?? 0, yw = plowL.g.rotation.y, fx = Math.cos(yw), fz = -Math.sin(yw), sd = i % 2 ? 1 : -1;
        const bx = plowL.g.position.x + fx * (plowL.LEN / 2 + 1), bz = plowL.g.position.z + fz * (plowL.LEN / 2 + 1);
        s.position.set(bx + fx * a * 2 + fz * sd * a * 3.5, 0.6 + 3.2 * a - 2.2 * a * a, bz + fz * a * 2 - fx * sd * a * 3.5); s.scale.set(1 + 3 * a, (1 + 3 * a) * 0.7, 1); (s.material as THREE.SpriteMaterial).opacity = k * 0.8 * (1 - a); }); }
    else plowSnow.forEach((s) => ((s.material as THREE.SpriteMaterial).opacity = 0));
    { const k = c.spark ?? 0, sx = c.spX ?? 0, sz = c.spZ ?? 0; sparks.forEach((s, i) => { const a = ((t * 2.2 + hsh(i)) % 1); s.visible = k > 0.02 && a < 0.9; if (!s.visible) return; const ang = hsh(i + 2) * TAU, sp = 2 + 5 * hsh(i + 4);
        s.position.set(sx + Math.cos(ang) * sp * a * 0.6, RAIL_Y + 0.1 + sp * a * 0.5 - 4 * a * a, sz + Math.sin(ang) * sp * a * 0.6); s.lookAt(sx + Math.cos(ang) * 10, RAIL_Y + 2, sz + Math.sin(ang) * 10); s.scale.set(1, 1, k * (1 - a)); }); }
    com.visible = (c.com ?? 0) > 0.5; if (com.visible) { com.position.set(c.comX ?? -40, 0, 0); com.rotation.y = c.comYaw ?? 0; comLoco.set({ dist: c.comX ?? 0, t, bob: 0.3, frontYaw: c.comFront ?? 0, rearYaw: 0 }); }
    comB.visible = (c.comB ?? 0) > 0.5; if (comB.visible) { comB.position.x = c.comBX ?? -40; comBLoco.set({ dist: c.comBX ?? 0, t, bob: 0.3 }); }
    pen.visible = (c.pen ?? 0) > 0.5; pen.position.set(c.pnX ?? RP.SW8 + 0.5, c.pnY ?? RAIL_Y, c.pnZ ?? GAUGE / 2 - 0.05); pen.rotation.set(c.pnRx ?? 0, c.pnRy ?? 0, c.pnRz ?? Math.PI / 2);
    // weather
    fall.set(t, 2.0 * (c.snow ?? (night ? 1 : 0.3))); fall.mesh.position.x = (c.wind ?? 0) * ((t * 3) % 8);
    nearFalls.forEach((n) => { n.set(t, 1.3 * (c.snow ?? (night ? 1 : 0.3))); n.mesh.position.x = 0.35 * (c.wind ?? 0) * Math.sin(t * 0.4); });
    gustP.forEach((s, i) => { const k = c.gustK ?? 0, a = ((k * 1.2 + i / gustP.length * 0.4) % 1.2); s.position.set((c.gustDir ?? 1) < 0 ? RP.PIPE_X1 + 3 - a * 14 : RP.PIPE_X0 - 3 + a * 14, 0.4 + 0.6 * hsh(i), RP.PIPE_Z + (hsh(i + 2) - 0.5) * 2); s.scale.set(1.2 + 1.5 * hsh(i), 0.7, 1); (s.material as THREE.SpriteMaterial).opacity = k > 0 && k < 1 ? 0.5 * Math.sin(Math.PI * Math.min(1, k)) : 0; });
    groundFog.forEach((s, i) => { (s.material as THREE.SpriteMaterial).opacity = (dawn ? 0.09 : 0.1) * (c.fog ?? 1); s.position.x = -40 + 70 * hsh(i + 70) + 0.5 * Math.sin(t * 0.15 + i); });
    sodium.forEach((L) => (L.intensity = dawn ? 6 : 26)); moon.visible = night;
    skyCards.forEach((s) => { (s.m.material as THREE.MeshBasicMaterial).map = dawn ? s.d : s.n; });
    cityFires.forEach((m, i) => { const k = (c.cityFire ?? 0) * (0.8 + 0.2 * Math.sin(t * 9 + i)); (m.material as THREE.MeshBasicMaterial).opacity = k; const gl = (m.userData as { gl?: THREE.Sprite }).gl; if (gl) { gl.visible = k > 0.02; (gl.material as THREE.SpriteMaterial).opacity = k; } });
  });

  const marks: Record<string, V3> = { sw7: [RP.SW7, 0, 0], sw8: [RP.SW8, 0, 0], stand7: RP.STAND7, shed: RP.SHED, pot: RP.POT, chair: RP.CHAIR, thermo: RP.THERMO, pickup: RP.PICKUP };
  const cams: SetDef["cams"] = {
    hook: { pos: [-3.2, 0.7, 1.6], look: [1.5, 0.5, -1.4], fov: 55 },
    switchWide: { pos: [6.5, 2.4, 5.0], look: [-1.5, 0.8, -2.5], fov: 58 },
    office: { pos: [-11.5, 2.6, -2.0], look: [-13.5, 2.6, -11.0], fov: 52 },
    officeIn: { pos: [-13.0, 2.2, -16.0], look: [-12.5, 1.8, -11.5], fov: 56 },
    boss8: { pos: [-19.5, 1.6, 4.5], look: [-23.0, 0.5, 0.0], fov: 55 },
    aerial: { pos: [-20, 40, 50], look: [20, 0, 0], fov: 50 },
  };
  const pose = (t: number, c: Ctl, light = "railNight") => { for (const a of anim) a(t, c, light); };
  const sunW = { railNight: [0.45, 0.7, 0.55] as V3, railDawn: [0.85, 0.16, 0.5] as V3, railOffice: [0.45, 0.7, 0.55] as V3 };
  const env = { railNight: { hdri: "rogland_moonlit_night", i: 0.45 }, railDawn: { hdri: "winter_evening", i: 0.55 }, railOffice: { hdri: "warm_restaurant", i: 0.35 } };
  return { name: "rail", root, marks, cams, pose, sunW, env } as SetDef;
};
export const RAIL_SOLIDS: [V3, V3][] = [
  [[RP.OX0 - 0.2, 0, RP.OZ0 - 0.2], [RP.OX1 + 0.2, RP.OF + 4.4, RP.OZ1 + 0.05]],   // the yard office (outside shell; the camera may pass the window only)
  [[RP.SHED[0] - 1.15, 0, RP.SHED[2] - 0.95], [RP.SHED[0] + 1.15, 2.6, RP.SHED[2] + 0.95]],
  [[-60, 0, RP.TC - 1.6], [70, 4.9, RP.TC + 1.6]], [[-60, 0, -27.6], [40, 4.9, -24.4]],
];
