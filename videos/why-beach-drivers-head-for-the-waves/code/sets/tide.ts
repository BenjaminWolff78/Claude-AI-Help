// "Why Beach Drivers Head for the Waves" (p17, 2026-12-01, master prompt v36). ONE set: a long fishing beach at golden
// late afternoon, set-local metres (y up), the sea toward -z, the dunes toward +z, the beach running along x.
//  THE BEACH (place "beach", home base): the hard wet strip by the water (everything below the height L + band is dark wet
//    sand; the swash film and foam lace follow the waterline), the soft dry upper beach with the parked trucks, umbrellas,
//    coolers, towels, a grill, the lifeguard tower with a live clock (TD.TOWER), the ranger's KING TIDE TODAY board, sand
//    fences and dune grass, the crowd on the dune; a pier far west, a lighthouse far east, sailboats, gulls, a kite.
//  THE RAMP (place "ramp"): the wooden boardwalk exit ramp at x RAMP_X climbing the dune to the road; BEACH EXIT sign,
//    the ranger's sign DRIVE ON HARD SAND / BELOW HIGH TIDE LINE, the ranger's truck.
//  THE CAB (place "cab"): the hero's own pickup (a hollow cab; c.pass 0 hides its passenger side for the inside view).
//  THE SAND (place "sand"): (a) a real cut through the beach at x = TD.XC (c.cut 1: everything x < XC is sliced away, the cut
//    face shows dry loose grains above the wet line and packed wet grains below it, the sea in section); (b) two macro
//    dioramas far east (TD.MACRO): giant dry grains rolling out from under a tread, giant wet grains with water bridges.
// Controls (pose c.*): L (tide level), band (wet band height), swash + surge/surgeX (run-up), bp/bx/bz/bb/bH (the breaker),
//  hx hz hyaw hdist hbob hsteer hy hpitch (hero truck), pass (0 hides the hero cab's passenger side), wsFoam, wipe, weed, crabH,
//  drip, key (key swing), cx cz cyaw cdist cbob csink cspin cdoor capAnt (chrome truck), o{1,2,3}{x,z,yaw,dist,sink} (convoy),
//  spray (rooster tail 0..1), clk (minutes after 4:00), umbBury, castle1 (buried 0..1), cdry (0 tower ... 1 heap),
//  cwet (0 none, 1 tower), pour + px/py/pz (the kid's water pour), cut (cutaway), wind, crabX/crabZ (beach crab), mac (macro roll).
import * as THREE from "three";
import { phModel, boxM, planeM, phMat, type PhModel } from "../ph";
import { pickup, type Pickup } from "./pickup";
import { canvasTex, waterMesh, hsh } from "./harborkit";
import { sailBoat } from "./portkit_common";
import { fitText, LiveSign } from "./screens";
import { mist, glow } from "../setkit";
import { waterNormTex, beachGround, ribbon, foamLaceTex, breaker, sandSpray, duneGrass, sandFence, umbrella, cooler, towel, lifeguardTower, crab, gulls3, duneToe, TG, zAtH, sm, cl, lerp, TAU, RoundedBoxGeometry, NOINK, type Umbrella } from "./tidekit";
import { heroAt, chromeAt, convoyAt, RAMP_X, RAMP_Z0, RAMP_Z1, ROAD_Y, RAMP_Y0, rampY, tideL, truckPose, heroGround } from "./tidepath";
import type { SetDef, V3, Ctl } from "./types";

export const TD = {
  TOWER: [-1.6, 0, 16.2] as V3, BOARD: [-22.6, 0, 12.9] as V3, XC: -6.9, MACRO: [520, 0, 0] as V3,
  CH_SCALE: 1.3, ROAD_Y, RAMP_X, GRILL: [-4.2, 0, 15.2] as V3, CASTLE1: [-6.9, 0, 7.6] as V3, CDRY: [-9.6, 0, 8.2] as V3, CWET: [-8.3, 0, 6.6] as V3,
  KID_UMB: [-8.5, 0, 6.3] as V3, RANGER_SIGN: [63.4, 0, 16.4] as V3, EXIT_SIGN: [63.6, 0, 3.6] as V3, RTRUCK: [70.6, 0, 21.8] as V3,
};
TD.TOWER[1] = TG(TD.TOWER[0], TD.TOWER[2]); TD.BOARD[1] = TG(TD.BOARD[0], TD.BOARD[2]); TD.GRILL[1] = TG(TD.GRILL[0], TD.GRILL[2]);
export const TIDE_SEATS: [number, number, number, number, number][] = [];
const SANS = `"DejaVu Sans", Arial, sans-serif`;

export const tide = (): SetDef => {
  const root = new THREE.Group(); root.name = "tide";
  const add = <T extends THREE.Object3D>(o: T, p: V3, yaw = 0, par: THREE.Object3D = root): T => { o.position.set(...p); o.rotation.y = yaw; par.add(o); return o; };
  const ph = (n: PhModel, p: V3, yaw = 0, o: { h?: number; s?: number; filt?: string } = {}, par: THREE.Object3D = root) => add(phModel(n, { center: true, ...o }), p, yaw, par);
  const onG = (x: number, z: number, dy = 0): V3 => [x, TG(x, z) + dy, z];
  const anim: ((t: number, c: Ctl) => void)[] = [];
  const label = (key: string, w: number, h: number, bg: string, fg: string, lines: [string, number][], p: V3, yaw = 0, par: THREE.Object3D = root, o: { border?: string } = {}) => {
    const PX = 1024, PH = Math.round(PX * h / w);
    const tex = canvasTex("td_" + key, PX, PH, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, PX, PH);
      for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${i % 2 ? "0,0,0" : "255,255,255"},${0.03 + 0.04 * hsh(i)})`; g.fillRect(hsh(i + 0.3) * PX, hsh(i + 0.8) * PH, 3 + 10 * hsh(i + 1.3), 2); }
      if (o.border) { g.strokeStyle = o.border; g.lineWidth = PH * 0.06; g.strokeRect(PH * 0.05, PH * 0.05, PX - PH * 0.1, PH - PH * 0.1); }
      g.fillStyle = fg; const tot = lines.reduce((s, l) => s + l[1], 0); let y = (PH - tot * PH * 1.05) / 2;
      for (const [t, s] of lines) { y += s * PH * 1.05 / 2; fitText(g, t, PX / 2, y, PX * 0.86, s * PH, "900", SANS); y += s * PH * 1.05 / 2; }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
    m.position.set(...p); m.rotation.y = yaw; m.receiveShadow = true; par.add(m); return m;
  };
  const postWood = phMat("weathered_planks", 1 / 1.2, 1 / 1.2, { tint: "#b8a080", rough: 1, env: 0.5, key: "tdPostW" });
  const signBoard = (key: string, w: number, h: number, bg: string, fg: string, lines: [string, number][], p: V3, yaw: number, postH = 1.4, border?: string) => {
    const g = new THREE.Group(); g.position.set(...p); g.rotation.y = yaw; root.add(g);
    for (const s of [-1, 1]) { const po = new THREE.Mesh(boxM(0.11, postH + h, 0.11), postWood); po.position.set(s * (w / 2 - 0.12), (postH + h) / 2, -0.06); po.castShadow = true; g.add(po); }
    const back = new THREE.Mesh(boxM(w + 0.08, h + 0.08, 0.06), postWood); back.position.set(0, postH + h / 2, -0.02); back.castShadow = true; g.add(back);
    label(key, w, h, bg, fg, lines, [0, postH + h / 2, 0.015], 0, g, { border });
    return g;
  };

  // ---------------------------------------------------------------- ground, sea, foam ---------------------------------------
  const GR = beachGround(root, -150, 150, -45, 42, 0.5);
  const W = waterMesh(460, 230); W.mesh.position.set(0, 0, -215); root.add(W.mesh);
  W.U.uDeep.value.set("#11566a"); W.U.uShallow.value.set("#3aa6a8"); W.U.uEnvK.value = 0.7;
  { const nt = waterNormTex(); W.mat.normalMap = nt; W.mat.normalScale.set(0.7, 0.7); W.mat.needsUpdate = true; (W as { normalTex: THREE.Texture }).normalTex = nt; }
  const filmM = new THREE.MeshStandardMaterial({ color: "#5f8f8a", roughness: 0.1, metalness: 0, transparent: true, opacity: 0.38, envMapIntensity: 0.6, depthWrite: false });   // p17 look fix: a thin sheet over dark sand (the mirror film read as ice)
  const laceT = foamLaceTex(); laceT.wrapS = THREE.RepeatWrapping;
  const laceM = new THREE.MeshStandardMaterial({ map: laceT, transparent: true, roughness: 0.6, depthWrite: false, color: "#ffffff" });
  const NR = 170, RX0 = -120, RX1 = 135, RDX = (RX1 - RX0) / (NR - 1);
  const film = ribbon(root, NR, filmM, 2), lace = ribbon(root, NR, laceM, 3), lace2 = ribbon(root, NR, laceM.clone(), 3);
  const clipPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), -TD.XC);   // keeps x > XC (the cutaway)
  // p17: incoming waves: four foam lines that roll in from offshore, swell into a white crest and spread as they reach the shore
  const swellM = Array.from({ length: 4 }, () => { const m = laceM.clone(); m.opacity = 0; return m; });
  const swells = swellM.map((m) => ribbon(root, NR, m, 3));
  const clipMats: THREE.Material[] = [GR.mat, W.mat, filmM, laceM, lace2.mesh.material as THREE.Material, ...swellM];   // + the wheel humps (moundM) below
  const BRK = breaker(root, 26, 56);
  // ruts: the convoy's tracks from the low beach to the dunes (deep, dry) and the hero's tracks (shallow on the wet strip)
  const rutM = new THREE.MeshStandardMaterial({ color: "#8a7458", roughness: 1, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const rutsFor = (path: (f: number) => { x: number; z: number; yaw: number }, f0: number, f1: number, gauge: number, w: number) => {
    const pts: { x: number; z: number; yaw: number }[] = []; for (let f = f0; f <= f1; f += 2) pts.push(path(f));
    const rs = [-1, 1].map(() => ribbon(root, pts.length, rutM, 1));
    rs.forEach((r, k) => { const s = k ? 1 : -1; r.set(pts.map((p) => { const nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw), ox = p.x + nx * s * gauge / 2, oz = p.z + nz * s * gauge / 2; return [[ox - nx * w / 2, TG(ox - nx * w / 2, oz - nz * w / 2) + 0.012, oz - nz * w / 2], [ox + nx * w / 2, TG(ox + nx * w / 2, oz + nz * w / 2) + 0.012, oz + nz * w / 2]] as [V3, V3]; })); });
    return { rs, n: pts.length, f0 };
  };
  const chromeRuts = rutsFor(chromeAt, 222, 320, 2.08, 0.42);
  const convoyRuts = convoyAt.map((p, i) => rutsFor(p, 225 + i * 4, 330, 1.6, 0.32));
  const heroRuts = rutsFor(heroAt, -40, 1130, 1.6, 0.3);
  const showRuts = (r: { rs: { mesh: THREE.Mesh }[]; n: number; f0: number }, f: number) => { const k = Math.max(0, Math.min(r.n - 1, Math.floor((f - r.f0) / 2))); r.rs.forEach((x) => { (x.mesh.geometry as THREE.BufferGeometry).setDrawRange(0, k * 6); x.mesh.visible = k > 1; }); };
  // the high-tide wrack line: dark seaweed strands, shells and driftwood along the last high tide (height ~1.0)
  { const wr = new THREE.MeshStandardMaterial({ color: "#3e4a2a", roughness: 0.9 }), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25, 0.02, 0.1), new THREE.Vector3(0.5, 0, -0.05), new THREE.Vector3(0.8, 0.01, 0.06)]), 8, 0.022, 4);
    const N = 420, I = new THREE.InstancedMesh(g, wr, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
    for (let i = 0; i < N; i++) { const x = -110 + 230 * hsh(i * 1.31), z = zAtH(x, 1.02) + (hsh(i * 2.7) - 0.5) * 0.9; P.set(x, TG(x, z) + 0.02, z); Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hsh(i) * TAU); S.setScalar(0.6 + hsh(i * 5.1)); M.compose(P, Q, S); I.setMatrixAt(i, M); }
    I.receiveShadow = true; root.add(I);
    for (let i = 0; i < 26; i++) { const x = -60 + 130 * hsh(i * 3.3 + 0.2), z = zAtH(x, 0.95 + 0.4 * hsh(i)); ph(i % 3 ? "lambis_shell" : "sand_rocks_small_01", onG(x, z, 0.02), hsh(i) * TAU, { h: i % 3 ? 0.07 : 0.12 }); }
    ph("dead_tree_trunk", onG(14, 12.4, 0.12), 1.2, { h: 0.5 }); ph("dead_tree_trunk", onG(-34, 13.0, 0.1), 2.6, { h: 0.4 });
  }

  // ---------------------------------------------------------------- dunes: grass, fences, access path ------------------------
  { const spots: V3[] = [];
    for (let i = 0; i < 2600; i++) { const x = -140 + 280 * hsh(i * 1.17 + 0.1), zt = duneToe(x), z = zt + 0.6 + 15 * hsh(i * 2.31 + 0.4) ** 0.8;
      if (Math.abs(x - RAMP_X) < 3.2 && z < 22) continue; if (x > 57 && x < 76 && z > 12 && z < 21) continue; if (x > -27.5 && x < -20.5 && z < 22) continue; if (z > 19 && x > 30) continue;
      spots.push([x, TG(x, z) - 0.03, z]); }
    duneGrass(root, spots, 7);
    const fz = (x: number) => duneToe(x) + 0.7;
    const seg = (x0: number, x1: number) => { const pts: [number, number][] = []; for (let x = x0; x <= x1 + 0.01; x += 4) pts.push([x, fz(x) + 0.25 * Math.sin(x * 0.3)]); sandFence(root, pts, TG, Math.round(x0)); };
    seg(-118, -28); seg(-20, 62.6); seg(69.6, 120);
    // the beach access path (planks over the dune) behind the ranger board
    const pw = phMat("weathered_planks", 1 / 1.1, 1 / 1.1, { tint: "#c8b090", rough: 1, key: "tdPath" });
    for (let z = 13.5; z < 26; z += 0.32) { const y = TG(-24.2, z); const pl = new THREE.Mesh(boxM(1.7, 0.05, 0.26), pw); pl.position.set(-24.2, y + 0.03, z); pl.rotation.x = -Math.atan2(TG(-24.2, z + 0.3) - TG(-24.2, z - 0.3), 0.6); pl.receiveShadow = true; root.add(pl); }
  }

  // ---------------------------------------------------------------- the upper beach: umbrellas, coolers, towels, grill --------
  const umbs: Umbrella[] = [];
  const U1: [V3, string, string, number][] = [[[-17.2, 0, 14.2], "#e8402a", "#f6f2e8", 0.1], [[-11.4, 0, 14.8], "#2a6ec8", "#f6f2e8", -0.14], [[-2.2, 0, 13.2], "#f2b630", "#e8642a", 0.12], [[3.4, 0, 14.6], "#2a9a6a", "#f6f2e8", -0.1], [[9.2, 0, 13.6], "#e83a8a", "#f6f2e8", 0.14], [[-22.2, 0, 15.6], "#f2b630", "#2a6ec8", 0.08], [[16.0, 0, 13.0], "#e8402a", "#2a6ec8", -0.1]];
  for (const [p, a, b, tl] of U1) umbs.push(umbrella(root, onG(p[0], p[2], -0.05), a, b, tl, hsh(p[0]) * TAU));
  const kidUmb = umbrella(root, onG(TD.KID_UMB[0], TD.KID_UMB[2], -0.05), "#f2b630", "#f6f2e8", 0.16, 0.4, 0.9); umbs.push(kidUmb);
  const coolers: [V3, string, number][] = [[[-16.4, 0, 13.3], "#c8302a", 0.3], [[-10.2, 0, 13.9], "#2a6ec8", -0.4], [[-1.3, 0, 12.4], "#f2f0ea", 0.2], [[4.2, 0, 13.7], "#2a9a6a", 0.9], [[-11.6, 0, 9.4], "#e86a2a", 0.5]];
  for (const [p, cc, y] of coolers) cooler(root, onG(p[0], p[2]), cc, y);
  const towels: [V3, string, string, number][] = [[[-18.6, 0, 14.0], "#2a6ec8", "#f2f0ea", 0.3], [[-12.6, 0, 15.6], "#e8402a", "#f2b630", -0.2], [[2.0, 0, 13.4], "#e83a8a", "#f6f2e8", 0.6], [[8.0, 0, 12.8], "#2a9a6a", "#f2f0ea", 1.2], [[-12.2, 0, 8.6], "#f2b630", "#2a6ec8", 0.2]];
  for (const [p, a, b, y] of towels) towel(root, onG(p[0], p[2]), a, b, y);
  for (const [x, z, y] of [[-15.6, 13.6, 2.6], [-9.8, 14.5, 3.2], [2.6, 13.9, -2.8], [8.6, 13.0, 2.4]] as [number, number, number][]) ph("plastic_monobloc_chair_01", onG(x, z), y, { h: 0.8 });
  ph("wooden_picnic_table", onG(-6.6, 16.2, 0.0), 0.2, { h: 0.78 });
  ph("lifebuoy", [TD.TOWER[0] + 1.35, TD.TOWER[1] + 3.5, TD.TOWER[2] - 1.48], Math.PI, { h: 0.62 });
  ph("plastic_jerrycan", onG(-12.4, 12.2), 0.6, { h: 0.42 }); ph("metal_trash_can", onG(-20.4, 14.6), 0, { h: 0.95 }); ph("plastic_crate_01", onG(-1.0, 13.6), 0.3, { h: 0.3 });
  // the grill: a kettle grill with smoke
  { const g = new THREE.Group(); add(g, TD.GRILL, 0.4); const blk = new THREE.MeshStandardMaterial({ color: "#1e1e22", roughness: 0.4, metalness: 0.5 });
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), blk); bowl.position.y = 0.72; g.add(bowl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, TAU, 0, Math.PI / 2.4), blk); lid.position.set(0.22, 0.78, 0); lid.rotation.z = -0.9; g.add(lid);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), blk); l.position.set(Math.cos(a) * 0.2, 0.36, Math.sin(a) * 0.2); l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); g.add(l); }
    for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#a8442a", roughness: 0.6 })); h.position.set(-0.12 + i * 0.08, 0.74, 0.02 * i); g.add(h); }
    g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
    const sm1 = [0, 1, 2, 3].map((i) => mist(root, [TD.GRILL[0], TD.GRILL[1] + 1, TD.GRILL[2]], 0.7, "#d8d4d0", 0.4));
    anim.push((t) => sm1.forEach((s, i) => { const u = (t * 0.25 + i / 4) % 1; s.position.set(TD.GRILL[0] + 0.3 * u + 0.1 * Math.sin(t + i), TD.GRILL[1] + 0.9 + 2.2 * u, TD.GRILL[2] - 0.2 * u); (s.material as THREE.SpriteMaterial).opacity = 0.35 * Math.sin(Math.PI * u); const z = 0.5 + 1.4 * u; s.scale.set(z, z * 0.7, 1); }));
  }
  // the ranger's board at the beach access
  signBoard("king", 1.9, 1.15, "#f2ead4", "#2a3e6a", [["KING TIDE TODAY", 0.32], ["HIGH TIDE 4:40", 0.3], ["NO DRIVING AFTER 4:30", 0.16]], TD.BOARD, Math.PI, 1.2, "#c8302a");
  // the lifeguard tower + its clock
  const clock = new LiveSign(1.15, 0.5, (g, v, Wd, Hd) => {
    g.fillStyle = "#0e0f12"; g.fillRect(0, 0, Wd, Hd);
    const m = Math.max(-59, Math.min(59, Math.round(Number(v)))), txt = m < 0 ? `3:${String(60 + m).padStart(2, "0")}` : `4:${String(m).padStart(2, "0")}`;   // clk minutes after 4:00 (negative = 3:xx)
    g.fillStyle = "rgba(255,70,40,0.12)"; fitText(g, "8:88", Wd / 2, Hd * 0.54, Wd * 0.84, Hd * 0.78, "700", `"DejaVu Sans Mono", monospace`);
    g.fillStyle = "#ff5a2a"; g.shadowColor = "#ff5a2a"; g.shadowBlur = Hd * 0.08; fitText(g, txt, Wd / 2, Hd * 0.54, Wd * 0.84, Hd * 0.78, "700", `"DejaVu Sans Mono", monospace`); g.shadowBlur = 0;
  }, { glow: 1.5, frame: "#c8302a", depth: 0.08 });
  const tower = lifeguardTower(root, TD.TOWER, Math.PI, new THREE.MeshBasicMaterial({ color: "#c8302a" }));
  clock.place(tower.g, [0, 5.0, 0.98], 0);
  label("guard", 1.4, 0.3, "#c8302a", "#f6f2e8", [["LIFEGUARD", 0.7]], [0.0, 3.0, 1.0], 0, tower.g);
  anim.push((t, c) => { tower.flag.rotation.y = 0.25 * Math.sin(t * 3.1); (tower.flag.geometry as THREE.PlaneGeometry).attributes.position.needsUpdate = false; clock.set(c.clk ?? 0); });

  // ---------------------------------------------------------------- trucks ----------------------------------------------------
  const tintPaint = (pk: Pickup, metal: number, rough: number, env: number) => { if (pk.paintMat) { pk.paintMat.metalness = metal; pk.paintMat.roughness = rough; pk.paintMat.envMapIntensity = env; } };
  // the hero's old teal pickup (hollow cab): rods in the bed, a cooler, the key on its red string, wipers, foam, seaweed, a crab
  const hero = pickup(root, { paint: "#2f8a84", cab: true }); hero.g.name = "heroTruck"; tintPaint(hero, 0.25, 0.55, 0.8);
  const HB = hero.body;
  { const rodM = new THREE.MeshStandardMaterial({ color: "#2a2a30", roughness: 0.4, metalness: 0.4 });
    for (const [x, a] of [[0.55, 0.32], [0.35, 0.22]] as [number, number][]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 2.6, 6), rodM); r.position.set(x, 1.9, -1.9); r.rotation.x = -a; HB.add(r); const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#c8c8cc", metalness: 0.8, roughness: 0.3 })); reel.position.set(x, 1.0, -1.55); HB.add(reel); }
    cooler(HB, [-0.3, 0.95, -1.9], "#c8302a", 0.2, 0.9);
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 14), new THREE.MeshStandardMaterial({ color: "#3a5a8a", roughness: 0.6 })); tb.position.set(0.45, 1.2, -2.25); HB.add(tb);
  }
  // steering wheel + column + gauges
  const steer = new THREE.Group(); steer.position.set(0.42, 1.3, 0.62); steer.rotation.x = -0.9; HB.add(steer);
  { const blk = new THREE.MeshStandardMaterial({ color: "#1e1e22", roughness: 0.5 });
    steer.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.018, 8, 28), blk));
    for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.018, 0.012), blk); s.rotation.z = (k / 3) * TAU + 0.5; s.position.set(Math.cos((k / 3) * TAU + 0.5) * 0.09, Math.sin((k / 3) * TAU + 0.5) * 0.09, 0); steer.add(s); }
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), blk); col.position.set(0.42, 1.22, 0.78); col.rotation.x = 0.7; HB.add(col);
    for (const [x, c2] of [[0.3, "#f2e8c8"], [0.55, "#f2e8c8"]] as [number, string][]) { const gg = new THREE.Mesh(new THREE.CircleGeometry(0.055, 18), new THREE.MeshStandardMaterial({ color: c2, emissive: "#3a3020", roughness: 0.4 })); gg.position.set(x, 1.32, 0.72); gg.rotation.x = -0.5; gg.rotation.y = Math.PI; HB.add(gg); }
    const hula = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 4, 8), new THREE.MeshStandardMaterial({ color: "#e8642a" })); hula.position.set(-0.2, 1.4, 0.82); HB.add(hula); anim.push((t) => { hula.rotation.z = 0.3 * Math.sin(t * 6); });
  }
  // the brass key on its red string (the loophole key), hanging from the ignition right of the column
  const keyG = new THREE.Group(); keyG.position.set(0.27, 1.33, 0.6); HB.add(keyG);   // p17 build: on the column, within his reach
  { const brass = new THREE.MeshStandardMaterial({ color: "#d8a838", roughness: 0.25, metalness: 0.9 }), red = new THREE.MeshStandardMaterial({ color: "#d42a20", roughness: 0.7 });
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 6, 18), red); loop.position.y = -0.05; keyG.add(loop);
    const k = new THREE.Group(); k.position.y = -0.1; keyG.add(k);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.006, 6, 14), brass); k.add(bow);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.045, 0.004), brass); blade.position.y = -0.035; k.add(blade);
    for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.004), brass); b.position.set(0.008, -0.045 + i * 0.012, 0); k.add(b); } }
  // wipers + windshield foam
  const wipers = [0.42, -0.3].map((x) => { const g = new THREE.Group(); g.position.set(x, 1.33, 0.98); g.rotation.x = -0.42; HB.add(g); const a = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.46, 0.012).translate(0, 0.23, 0), new THREE.MeshStandardMaterial({ color: "#111" })); g.add(a); return g; });
  const wsFoamM = new THREE.MeshStandardMaterial({ map: canvasTex("tdWsFoam", 512, 256, (g) => { g.fillStyle = "rgba(255,255,255,0.0)"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(250,252,252,${0.5 + 0.5 * hsh(i)})`; g.beginPath(); g.arc(hsh(i + 0.2) * 512, hsh(i + 0.7) * 256, 6 + 22 * hsh(i + 0.4), 0, TAU); g.fill(); } }), transparent: true, opacity: 0, depthWrite: false, roughness: 0.5, side: THREE.DoubleSide });
  const wsFoam = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.56), wsFoamM); wsFoam.position.set(0, 1.565, 0.86); wsFoam.rotation.x = -0.42; HB.add(wsFoam);
  // seaweed on the mirror, a crab on the hood, water pouring out of the doors
  const weed = new THREE.Group(); weed.position.set(1.13, 1.5, 0.72); HB.add(weed);
  { const wm = new THREE.MeshStandardMaterial({ color: "#4a6a2a", roughness: 0.6 }); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.004, 0.32 + 0.12 * hsh(i), 5).translate(0, -0.16, 0), wm); s.position.set(-0.04 + 0.02 * i, 0, 0.05 * (i % 3) - 0.05); s.rotation.z = 0.2 * (hsh(i) - 0.5); weed.add(s); } }
  const crabH = crab(HB, 1.2); crabH.g.position.set(-0.3, 1.24, 1.7); crabH.g.rotation.y = 0.5;
  const drips = [0, 1, 2, 3, 4, 5].map((i) => { const s = mist(root, [0, -50, 0], 0.5, "#c8e4e4", 0); return s; });
  // the chrome truck: a big lifted silver pickup (hollow cab), light bar, BEAST on the tailgate, a whip antenna
  const chrome = pickup(root, { paint: "#c9ced8", cab: true }); chrome.g.scale.setScalar(TD.CH_SCALE); chrome.g.name = "chromeTruck"; tintPaint(chrome, 0.85, 0.2, 1.7);
  { const CB = chrome.body, ch = new THREE.MeshStandardMaterial({ color: "#e4e8ee", roughness: 0.12, metalness: 1, envMapIntensity: 1.8 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.12), new THREE.MeshStandardMaterial({ color: "#1e1e22", roughness: 0.4 })); bar.position.set(0, 1.92, 0.55); CB.add(bar);
    for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), new THREE.MeshBasicMaterial({ color: "#fff6dc" })); l.position.set(-0.55 + i * 0.22, 1.92, 0.615); CB.add(l); }
    const bull = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 20, Math.PI), ch); bull.position.set(0, 0.62, 2.62); bull.rotation.x = 0; CB.add(bull);
    label("beast", 1.2, 0.3, "#c9ced8", "#c8302a", [["BEAST", 0.8]], [0, 1.14, -2.73], Math.PI, CB);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 1.6, 6), new THREE.MeshStandardMaterial({ color: "#1a1a1a" })); ant.position.set(0.85, 2.6, 0.3); CB.add(ant);
    // p17 build: a steering wheel in the chrome cab too (S13 he grips it with both hands)
    { const blk = new THREE.MeshStandardMaterial({ color: "#1e1e22", roughness: 0.5 }), sw = new THREE.Group(); sw.position.set(0.42, 1.3, 0.62); sw.rotation.x = -0.9; CB.add(sw);
      sw.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 28), blk)); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.012), blk); b.rotation.z = (k / 3) * TAU + 0.5; b.position.set(Math.cos((k / 3) * TAU + 0.5) * 0.09, Math.sin((k / 3) * TAU + 0.5) * 0.09, 0); sw.add(b); }
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), blk); col.position.set(0.42, 1.22, 0.78); col.rotation.x = 0.7; CB.add(col); }
  }
  // the red cap left on the antenna (payoff); a 3D cap so it reads as the big guy's
  const antCap = new THREE.Group(); chrome.body.add(antCap); antCap.position.set(0.85, 3.38, 0.3);
  { const rc = new THREE.MeshStandardMaterial({ color: "#d42a20", roughness: 0.7 }); const crown = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 8, 0, TAU, 0, Math.PI / 2), rc); antCap.add(crown); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 14, 1, false, 0, Math.PI), rc); brim.position.set(0, 0.0, 0.1); brim.scale.set(1, 1, 1.2); antCap.add(brim); }
  // the convoy (cabs not hollow): red, white, yellow
  const convoy = ["#b8302a", "#ece8e0", "#e0b43a"].map((p) => { const pk = pickup(root, { paint: p }); tintPaint(pk, 0.35, 0.4, 1.0); return pk; });
  // sand mounds that pile around the chrome truck's wheels as it digs
  const moundM = phMat("coast_sand_01", 1 / 2, 1 / 2, { tint: "#ffffff", rough: 1, key: "tdMound" }).clone(); moundM.color.setRGB(1.62, 1.52, 1.36); clipMats.push(moundM, rutM);
  const humpG = new THREE.SphereGeometry(0.5, 14, 8, 0, TAU, 0, Math.PI / 2);
  const mounds: THREE.Mesh[] = [];
  for (const [lx, lz] of [[1.04, 2.1], [-1.04, 2.1], [1.04, -2.1], [-1.04, -2.1]]) for (const dz of [-0.75, 0.75]) { const m = new THREE.Mesh(humpG, moundM); m.castShadow = true; m.receiveShadow = true; root.add(m); m.userData = { lx, lz: lz + dz }; mounds.push(m); }
  const spray = sandSpray(root, 48, 3, "#d8b884"), spray2 = sandSpray(root, 48, 9, "#d8b884");
  const convoySpray = convoy.map((_, i) => sandSpray(root, 16, 20 + i));
  // the ranger's truck at the top of the ramp
  const rtruck = pickup(root, { paint: "#6e7a4a" }); rtruck.g.position.set(TD.RTRUCK[0], ROAD_Y, TD.RTRUCK[2]); rtruck.g.rotation.y = -Math.PI / 2; tintPaint(rtruck, 0.3, 0.5, 0.9);
  label("rdoor", 0.9, 0.22, "#6e7a4a", "#f2ead4", [["BEACH RANGER", 0.7]], [0.952, 1.0, 0.3], Math.PI / 2, rtruck.body);
  { const bar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: "#d42a20", emissive: "#801010", roughness: 0.4 })); bar.position.set(0, 1.92, 0.2); rtruck.body.add(bar); }

  // ---------------------------------------------------------------- the castles, the kid's pour ---------------------------------
  const castleGeo = () => { const g = new THREE.CylinderGeometry(0.12, 0.15, 0.24, 18); g.translate(0, 0.12, 0); return g; };
  const dryC = new THREE.MeshStandardMaterial({ color: "#e6d0a4", roughness: 1 }), wetC = new THREE.MeshStandardMaterial({ color: "#a48a62", roughness: 0.7 });
  const mkCastle = (p: V3, m: THREE.Material) => { const g = new THREE.Group(); g.position.set(p[0], TG(p[0], p[2]), p[2]); root.add(g); const tw = new THREE.Mesh(castleGeo(), m); tw.castShadow = true; g.add(tw); for (let i = 0; i < 6; i++) { const cr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), m); const a = (i / 6) * TAU; cr.position.set(Math.cos(a) * 0.1, 0.265, Math.sin(a) * 0.1); tw.add(cr); } const heap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.12, 18), m); heap.position.y = 0.06; heap.castShadow = true; g.add(heap); return { g, tw, heap }; };
  const castle1 = mkCastle(TD.CASTLE1, dryC), cdry = mkCastle(TD.CDRY, dryC), cwet = mkCastle(TD.CWET, wetC);
  const pourI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshStandardMaterial({ color: "#bfe4ea", roughness: 0.05, transparent: true, opacity: 0.8 }), 30); pourI.frustumCulled = false; root.add(pourI);
  const beachCrab = crab(root, 1.4);

  // ---------------------------------------------------------------- the exit ramp, road, signs --------------------------------
  { const deck = phMat("weathered_planks", 1 / 1.2, 1 / 1.2, { tint: "#c8b090", rough: 1, key: "tdRamp" }), rail = postWood;
    const L = RAMP_Z1 - RAMP_Z0 + 6, n = Math.round(L / 0.3);
    for (let i = 0; i < n; i++) { const z = RAMP_Z0 - 0.6 + i * 0.3, y = rampY(z); const pl = new THREE.Mesh(boxM(3.8, 0.07, 0.27), deck); pl.position.set(RAMP_X, y - 0.035, z); pl.rotation.x = -Math.atan2(rampY(z + 0.15) - rampY(z - 0.15), 0.3); pl.receiveShadow = true; pl.castShadow = true; root.add(pl); }
    for (let z = RAMP_Z0; z <= RAMP_Z1 + 4.5; z += 1.5) for (const s of [-1, 1]) { const y = rampY(z), g0 = TG(RAMP_X + s * 2, z); const po = new THREE.Mesh(boxM(0.14, y - g0 + 1.1, 0.14), rail); po.position.set(RAMP_X + s * 2.0, (y + 1.0 + g0) / 2, z); po.castShadow = true; root.add(po); }
    for (const s of [-1, 1]) for (const hy of [0.55, 1.0]) { const pts: THREE.Vector3[] = []; for (let z = RAMP_Z0; z <= RAMP_Z1 + 4.5; z += 0.5) pts.push(new THREE.Vector3(RAMP_X + s * 2.0, rampY(z) + hy, z)); const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.04, 6), rail); tb.castShadow = true; root.add(tb); }
    const asph = phMat("asphalt_02", 1 / 3, 1 / 3, { tint: "#8a8884", rough: 0.95, key: "tdRoad" });
    const road = new THREE.Mesh(planeM(160, 8), asph); road.rotation.x = -Math.PI / 2; road.position.set(60, ROAD_Y + 0.02, 22.4); road.receiveShadow = true; root.add(road);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(160, 0.12), new THREE.MeshStandardMaterial({ color: "#f2d24a", roughness: 0.8 })); line.rotation.x = -Math.PI / 2; line.position.set(60, ROAD_Y + 0.03, 22.4); root.add(line);
    const pad = new THREE.Mesh(boxM(10, 0.6, 6), phMat("coast_sand_01", 1 / 3, 1 / 3, { tint: "#e2cca0", key: "tdPad" })); pad.position.set(RAMP_X, ROAD_Y - 0.29, 18.0); pad.receiveShadow = true; root.add(pad);
    ph("street_lamp_02", [74.0, ROAD_Y, 19.0], Math.PI, { h: 5.5 });
    signBoard("exit", 1.5, 0.6, "#2a6a3a", "#f6f2e8", [["BEACH EXIT", 0.6]], [TD.EXIT_SIGN[0], TG(TD.EXIT_SIGN[0], TD.EXIT_SIGN[2]), TD.EXIT_SIGN[2]], -Math.PI / 2 - 0.35, 1.3, "#f6f2e8");
    signBoard("rule", 1.9, 1.2, "#f2ead4", "#2a3e6a", [["DRIVE ON", 0.2], ["HARD SAND", 0.26], ["BELOW HIGH", 0.2], ["TIDE LINE", 0.22]], [TD.RANGER_SIGN[0], rampY(TD.RANGER_SIGN[2]) + 0.0, TD.RANGER_SIGN[2]], -Math.PI / 2 - 0.5, 0.9, "#2a6a3a");
  }

  // ---------------------------------------------------------------- far away: pier, lighthouse, boats, buoys, gulls, kite -----
  { const pier = ph("modular_wooden_pier", [-150, -1.0, -26], Math.PI / 2, { s: 2.2 });
    const lhG = new THREE.Group(); add(lhG, [215, 0, -48]);
    { const rockM = new THREE.MeshStandardMaterial({ color: "#5a5248", roughness: 0.95, flatShading: true });   // p17: a low rocky islet (the scanned rock read as a floating slab)
      for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), rockM); r.scale.set(9 - i * 1.2, 3.4 - i * 0.35, 7 - i); r.position.set(215 + (hsh(i + 0.4) - 0.5) * 10, 0.4 + i * 0.5, -48 + (hsh(i + 0.9) - 0.5) * 8); r.rotation.y = hsh(i) * 3; r.castShadow = true; root.add(r); } }
    const lhM = new THREE.MeshStandardMaterial({ color: "#f2f0ea", roughness: 0.6 }), lhR = new THREE.MeshStandardMaterial({ color: "#c8302a", roughness: 0.6 });
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(2.2 - i * 0.28, 2.4 - i * 0.28, 4, 18), i % 2 ? lhR : lhM); s.position.y = 6 + i * 4; s.castShadow = true; lhG.add(s); }
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 12), new THREE.MeshStandardMaterial({ color: "#2a3a4a", roughness: 0.1, metalness: 0.5 })); cab.position.y = 27; lhG.add(cab);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.4, 12), lhR); cap.position.y = 28.8; lhG.add(cap);
    glow(lhG, [0, 27, 0], "#fff2c8", 7, 0.8);
    sailBoat(root, [-40, -0.1, -95], 0.4, 1.4); sailBoat(root, [55, -0.1, -150], -0.8, 1.8, "#2a4a6a", "#f6f2e8", "#2a6ec8");
    for (const [x, z] of [[-20, -38], [40, -46], [95, -40]] as [number, number][]) ph("ocean_buoy", [x, -0.3, z], 0, { h: 1.6 });
    void pier;
  }
  const gulls = gulls3(root, 7, [-5, 9, -6], 16);
  const NEARC: V3 = [0, -60, 0], nearGulls = gulls3(root, 4, NEARC, 2.0);
  // p17: blowing sand and spray: the king-tide wind carries fine grains low over the beach (tan) and spray off the water (white),
  // in a 14 m box that travels with the camera (each speck wraps round it); off in the macro dioramas
  const DRIFT_N = 4200, DS = 12, driftG = new THREE.IcosahedronGeometry(1, 0);
  const driftM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.75, depthWrite: false });
  const drift = new THREE.InstancedMesh(driftG, driftM, DRIFT_N); drift.frustumCulled = false; drift.castShadow = false; drift.layers.set(NOINK); root.add(drift);
  const driftC = new THREE.Color(), dM = new THREE.Matrix4(), dQ = new THREE.Quaternion(), dS = new THREE.Vector3(), dP = new THREE.Vector3();
  for (let i = 0; i < DRIFT_N; i++) drift.setColorAt(i, driftC.set(hsh(i + 0.77) < 0.3 ? "#f2f4f2" : hsh(i + 0.31) < 0.5 ? "#e6dcc4" : "#d8c8a4"));   // pale sand and spray (saturated tan read as flying leaves)   // p17: a few gulls wheeling close to the lens in some held shots (c.gOn, c.gx/gy/gz)
  // a kite on a string from the dune
  const kite = new THREE.Group(); root.add(kite);
  { const km = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.7, 0), new THREE.Vector3(0.45, 0, 0), new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(-0.45, 0, 0)]), new THREE.MeshStandardMaterial({ color: "#e83a8a", side: THREE.DoubleSide, roughness: 0.7 }));
    (km.geometry as THREE.BufferGeometry).setIndex([0, 1, 2, 0, 2, 3]); km.geometry.computeVertexNormals(); kite.add(km);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.6, 4), new THREE.MeshStandardMaterial({ color: "#f2b630" })); tail.position.y = -1.4; kite.add(tail); }
  const kiteLine = ribbon(root, 2, new THREE.MeshBasicMaterial({ color: "#f6f2e8", side: THREE.DoubleSide }), 1);

  // ---------------------------------------------------------------- the cutaway face (x = XC) ---------------------------------
  const grainTex = (key: string, wet: boolean) => { const t = canvasTex(key, 1024, 1024, (g) => {
    g.fillStyle = wet ? "#5e4c36" : "#b89e74"; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < (wet ? 2400 : 1500); i++) { const x = hsh(i * 1.3) * 1024, y = hsh(i * 2.9 + 0.3) * 1024, r = (wet ? 14 : 16) + 9 * hsh(i + 0.5);
      const c = wet ? `hsl(${32 + 8 * hsh(i)},${30 + 10 * hsh(i + 1)}%,${28 + 10 * hsh(i + 2)}%)` : `hsl(${36 + 8 * hsh(i)},${36 + 12 * hsh(i + 1)}%,${62 + 14 * hsh(i + 2)}%)`;
      g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = wet ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.35)"; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU); g.fill(); }
    if (wet) for (let i = 0; i < 900; i++) { const x = hsh(i * 3.7) * 1024, y = hsh(i * 5.3 + 0.2) * 1024; g.fillStyle = "rgba(200,240,255,0.75)"; g.beginPath(); g.ellipse(x, y, 7, 3, hsh(i) * 3, 0, TAU); g.fill(); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const dryT = grainTex("tdGrainDry", false), wetT = grainTex("tdGrainWet", true);
  const faceU = { uL: GR.U.uL, uBand: GR.U.uBand, uDry: { value: dryT }, uWet: { value: wetT } };
  const faceM = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95 });
  faceM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, faceU);
    sh.vertexShader = "varying vec3 vWP;\n" + sh.vertexShader.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "uniform float uL; uniform float uBand; uniform sampler2D uDry; uniform sampler2D uWet; varying vec3 vWP;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      vec2 fuv = vec2(vWP.z, vWP.y) * 0.55; vec3 dC = texture2D(uDry, fuv).rgb, wC = texture2D(uWet, fuv).rgb;
      float wk = smoothstep(uL + uBand + 0.04, uL + uBand - 0.04, vWP.y);
      diffuseColor.rgb = mix(dC, wC, wk) * mix(1.0, 0.72, smoothstep(-0.2, -2.0, vWP.y));`); };
  faceM.customProgramCacheKey = () => "tideFace";
  const faceG = new THREE.Group(); root.add(faceG);
  const face = new THREE.Mesh(new THREE.BufferGeometry(), faceM); face.receiveShadow = true; faceG.add(face);
  const wfaceM = new THREE.MeshStandardMaterial({ color: "#2a8a98", roughness: 0.05, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide });
  const wface = new THREE.Mesh(new THREE.BufferGeometry(), wfaceM); faceG.add(wface);
  const faceEdge = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: "#d8c49a", roughness: 1 })); faceG.add(faceEdge);
  const buildFace = (L: number) => {
    const z0 = -40, z1 = 40, n = 220, pos: number[] = [], idx: number[] = [], wpos: number[] = [], widx: number[] = [], BOT = -14;
    for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), y = TG(TD.XC, z); pos.push(TD.XC, BOT, z, TD.XC, y, z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const gf = new THREE.BufferGeometry(); gf.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gf.setIndex(idx); gf.computeVertexNormals();
    for (let i = 0; i < gf.attributes.normal.count; i++) gf.attributes.normal.setXYZ(i, -1, 0, 0);
    face.geometry.dispose(); face.geometry = gf;
    const zw = zAtH(TD.XC, L); let k = 0;
    for (let i = 0; i <= n; i++) { const z = lerp(z0, Math.min(zw, z1), i / n), y = TG(TD.XC, z); wpos.push(TD.XC - 0.01, Math.min(y, L), z, TD.XC - 0.01, L, z); if (i) { const a = (i - 1) * 2; widx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } k++; }
    const gw = new THREE.BufferGeometry(); gw.setAttribute("position", new THREE.Float32BufferAttribute(wpos, 3)); gw.setIndex(widx); gw.computeVertexNormals(); wface.geometry.dispose(); wface.geometry = gw;
    const ep: THREE.Vector3[] = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); ep.push(new THREE.Vector3(TD.XC - 0.01, TG(TD.XC, z) + 0.005, z)); }
    faceEdge.geometry.dispose(); faceEdge.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ep), 128, 0.025, 4);
  };
  let faceL = -99, clipOn = false;

  // ---------------------------------------------------------------- the macro dioramas (far east) ----------------------------
  const MAC = new THREE.Group(); add(MAC, TD.MACRO);
  const grainM = phMat("coast_sand_01", 4, 4, { tint: "#e8d0a0", rough: 0.85, env: 0.6, key: "tdGrain" });
  const wetGrainM = new THREE.MeshStandardMaterial({ color: "#8a7254", roughness: 0.35, envMapIntensity: 1.0 });
  const bridgeM = new THREE.MeshPhysicalMaterial({ color: "#d8f4ff", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.6, envMapIntensity: 2.2, clearcoat: 1 });
  // (a) dry: loose grains under a giant tread; they roll away as it turns (mac 0..1)
  const DRY = new THREE.Group(); DRY.position.set(0, 0, 0); MAC.add(DRY);
  const dryN = 320, dryI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 2), grainM, dryN); dryI.castShadow = dryI.receiveShadow = true; DRY.add(dryI);
  const dryBase: V3[] = Array.from({ length: dryN }, (_, i) => [(hsh(i * 1.1) - 0.5) * 2.6, 0.05 + 0.1 * hsh(i * 2.3), (hsh(i * 3.7) - 0.5) * 1.8]);
  const floorD = new THREE.Mesh(planeM(8, 8), phMat("coast_sand_01", 1 / 0.6, 1 / 0.6, { tint: "#d8c090", key: "tdMacFloor" })); floorD.rotation.x = -Math.PI / 2; floorD.receiveShadow = true; DRY.add(floorD);
  const tread = new THREE.Group(); tread.position.set(0, 1.25, 0); DRY.add(tread);
  { const rub = new THREE.MeshStandardMaterial({ color: "#2a2a2e", roughness: 0.85 }); const tire = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.4, 48).rotateX(Math.PI / 2), rub); tread.add(tire);
    for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU, lug = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 1.36), rub); lug.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0); lug.rotation.z = a; tread.add(lug); } tread.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); tread.rotation.y = Math.PI / 2; }
  // (b) wet: packed grains with water bridges, a pebble pressing down (x + 8 m)
  const WET = new THREE.Group(); WET.position.set(8, 0, 0); MAC.add(WET);
  const floorW = new THREE.Mesh(planeM(8, 8), phMat("damp_beach_sand", 1 / 0.6, 1 / 0.6, { tint: "#a08868", key: "tdMacFloorW" })); floorW.rotation.x = -Math.PI / 2; floorW.receiveShadow = true; WET.add(floorW);
  const wetP: V3[] = []; for (let iz = 0; iz < 9; iz++) for (let ix = 0; ix < 14; ix++) for (let iy = 0; iy < 2; iy++) wetP.push([(ix - 6.5) * 0.15 + (iz % 2) * 0.075 + (hsh(ix * 3 + iz) - 0.5) * 0.02, 0.07 + iy * 0.12, (iz - 4) * 0.13 + (hsh(iz * 5 + ix) - 0.5) * 0.02]);
  const wetI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.068, 2), wetGrainM, wetP.length); wetI.castShadow = wetI.receiveShadow = true; WET.add(wetI);
  { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(); wetP.forEach((p, i) => { S.set(1 + 0.15 * hsh(i), 0.9 + 0.2 * hsh(i * 2), 1 + 0.1 * hsh(i * 3)); Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hsh(i) * TAU); M.compose(new THREE.Vector3(...p), Q, S); wetI.setMatrixAt(i, M); }); }
  const bridges: [V3, V3][] = []; for (let i = 0; i < wetP.length; i++) for (let j = i + 1; j < wetP.length; j++) { const a = wetP[i], b = wetP[j], d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < 0.155 && d > 0.05) bridges.push([a, b]); }
  const brI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 10, 1, true), bridgeM, bridges.length); WET.add(brI);
  { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); bridges.forEach(([a, b], i) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); Q.setFromUnitVectors(up, d.clone().normalize()); S.set(1, d.length() - 0.1, 1); M.compose(A.add(B).multiplyScalar(0.5), Q, S); brI.setMatrixAt(i, M); }); }
  const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), new THREE.MeshStandardMaterial({ color: "#7a7a80", roughness: 0.6 })); pebble.scale.set(1.2, 0.8, 1); pebble.castShadow = true; WET.add(pebble);
  const glints = [0, 1, 2, 3, 4, 5].map((i) => glow(WET, [(hsh(i) - 0.5) * 1.6, 0.25, (hsh(i + 0.5) - 0.5) * 0.9], "#ffffff", 0.12, 0.0));

  // ---------------------------------------------------------------- pose -----------------------------------------------------------
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = new THREE.Vector3(), P4 = new THREE.Vector3();
  const placeTruck = (pk: Pickup, x: number, z: number, yaw: number, sink: number, sc = 1, g: (x: number, z: number) => number = TG) => {
    const P = truckPose(x, z, yaw, sink, sc, g); pk.g.position.set(x, P.y, z); pk.g.rotation.order = "YXZ"; pk.g.rotation.set(P.pitch, yaw, P.roll);
  };
  const pose = (t: number, c: Ctl) => {
    const L = c.L ?? -0.3, band = c.band ?? 0.45;
    GR.U.uL.value = L; GR.U.uBand.value = band; GR.U.uSwash.value = c.swash ?? 0.18;
    W.mesh.position.y = L - 0.02; W.U.uTime.value = t; W.U.uAmp.value = 0.13 + 0.06 * (c.rough ?? 0); W.normalTex.offset.set((t * 0.055) % 1, (t * 0.037) % 1);   // p17: a choppy, wind-blown king-tide sea (the slow drift read as a still pond)
    // the swash: run-up height above L along the beach, with the surges
    const surge = c.surge ?? 0, sx = c.surgeX ?? 0;
    const rowsF: [V3, V3][] = [], rowsL: [V3, V3][] = [], rowsL2: [V3, V3][] = [];
    for (let i = 0; i < NR; i++) {
      const x = RX0 + i * RDX, run = 0.1 + 0.11 * (0.5 + 0.5 * Math.sin(TAU * t / 6.4 + 0.05 * x)) + 0.06 * Math.sin(TAU * t / 3.1 + 0.11 * x + 1) + surge * Math.exp(-(((x - sx) / 14) ** 2));
      const zw = zAtH(x, L), zs = zAtH(x, L + Math.max(0.02, run));
      rowsF.push([[x, L + 0.004, zw - 1.0], [x, TG(x, zs) + 0.008, zs]]);
      rowsL.push([[x, Math.max(L, TG(x, zs - 0.9)) + 0.012, zs - 0.9], [x, TG(x, zs + 0.18) + 0.014, zs + 0.18]]);
      const z2 = zw - 0.3 + 0.6 * Math.sin(t * 0.9 + x * 0.2); rowsL2.push([[x, L + 0.01, z2 - 0.9], [x, L + 0.012, z2 + 0.25]]);
    }
    film.set(rowsF); lace.set(rowsL); lace2.set(rowsL2); laceT.offset.x = (t * 0.03) % 1;
    swells.forEach((sw, k) => {
      const u = (t / 4.6 + k / 4) % 1, out = 2 + 16 * (1 - u) ** 1.4, w = 0.25 + 0.9 * u * u, rows: [V3, V3][] = [];
      for (let i = 0; i < NR; i++) { const x = RX0 + i * RDX, zb = zAtH(x, L) - out + 0.7 * Math.sin(0.11 * x + 1.7 * k) + 0.4 * Math.sin(0.37 * x + t * 0.4 + k);
        rows.push([[x, L + 0.015, zb - w], [x, L + 0.02 + 0.03 * u, zb + 0.12]]); }
      sw.set(rows); swellM[k].opacity = 0.85 * Math.sin(Math.PI * u) ** 0.8 * sm(u, 0.0, 0.25);
    });
    // the breaker
    BRK.set(c.bp ?? 0, c.bx ?? 0, c.bz ?? 0, c.bb ?? L, c.bH ?? 2.5, t);
    // the cutaway
    const cut = (c.cut ?? 0) > 0;
    if (cut !== clipOn) { for (const m of clipMats) { m.clippingPlanes = cut ? [clipPlane] : []; m.needsUpdate = true; } clipOn = cut; }
    faceG.visible = cut; if (cut && Math.abs(faceL - L) > 0.005) { buildFace(L); faceL = L; }
    // the hero truck
    placeTruck(hero, c.hx ?? -30, c.hz ?? 14, c.hyaw ?? Math.PI, 0, 1, heroGround);
    hero.set({ dist: c.hdist ?? 0, t, bob: c.hbob ?? 0.6, steer: c.hsteer ?? 0 });
    if (hero.passSide) hero.passSide.visible = (c.pass ?? 1) > 0.5;
    steer.rotation.z = -(c.hsteer ?? 0) * 1.6;
    keyG.rotation.z = (c.key ?? 1) * (0.25 * Math.sin(t * 5.3) + 0.12 * Math.sin(t * 9.1)); keyG.rotation.x = (c.key ?? 1) * 0.15 * Math.sin(t * 4.1);
    const wf = c.wsFoam ?? 0; wsFoamM.opacity = wf; wsFoam.visible = wf > 0.01;
    wipers.forEach((w, i) => { w.rotation.z = (i ? 0.2 : -0.2) + (c.wipe ?? 0) * (0.5 + 0.5 * Math.sin((c.wipeT ?? t) * 7)) * (i ? 1.4 : -1.4) * 0.7; });
    weed.visible = (c.weed ?? 0) > 0.5; weed.rotation.x = 0.25 * Math.sin(t * 4) * (c.hbob ?? 0.5);
    crabH.g.visible = (c.crabH ?? 0) > 0.5; crabH.set(t, 0.3);
    { const dr = c.drip ?? 0; const hp = hero.g.position, yw = c.hyaw ?? 0;
      drips.forEach((s, i) => { const side = i % 2 ? 1 : -1, u = (t * 1.6 + i * 0.37) % 1, lx = side * 0.98, lz = 0.2 + 0.3 * (i % 3); s.position.set(hp.x + Math.cos(yw) * lx + Math.sin(yw) * lz, hp.y + 0.7 - 0.6 * u, hp.z - Math.sin(yw) * lx + Math.cos(yw) * lz); s.scale.set(0.3 + 0.4 * u, 0.5, 1); (s.material as THREE.SpriteMaterial).opacity = dr * 0.7 * (1 - u); }); }
    // the chrome truck
    const cs = c.csink ?? 0, cyaw = c.cyaw ?? 0;
    placeTruck(chrome, c.cx ?? -14, c.cz ?? 3, cyaw, cs, TD.CH_SCALE);
    chrome.set({ dist: c.cdist ?? 0, t, bob: c.cbob ?? 0.3, doorL: c.cdoor ?? 0 });
    antCap.visible = (c.capAnt ?? 0) > 0.5;
    mounds.forEach((m, i) => { const lx = (m.userData.lx as number) * TD.CH_SCALE, lz = (m.userData.lz as number) * TD.CH_SCALE, x = (c.cx ?? 0) + Math.cos(cyaw) * lx + Math.sin(cyaw) * lz, z = (c.cz ?? 0) - Math.sin(cyaw) * lx + Math.cos(cyaw) * lz;
      const k = cl(cs / 0.9); m.visible = k > 0.02; m.position.set(x, TG(x, z) - 0.05, z); m.scale.set(0.8 + 0.6 * k, 0.12 + 0.3 * k, 0.55 + 0.35 * k); m.rotation.y = cyaw + 0.5 * (i % 3) + 0.2 * i; });
    { const sp = c.spray ?? 0, bx = Math.sin(cyaw), bz = Math.cos(cyaw);
      for (const [s, side] of [[spray, 1], [spray2, -1]] as const) { const lx = side * 1.04 * TD.CH_SCALE, lz = -2.1; const wx = (c.cx ?? 0) + Math.cos(cyaw) * lx / TD.CH_SCALE * TD.CH_SCALE + bx * lz, wz = (c.cz ?? 0) - Math.sin(cyaw) * lx + bz * lz;
        s.set(sp, [wx, TG(wx, wz) + 0.1, wz], [-bx * 1.6, 2.2, -bz * 1.6], t * 1.0 + (side > 0 ? 0 : 0.37), 1.0 + 0.4 * sp); } }
    // the convoy
    convoy.forEach((pk, i) => { const k = `o${i + 1}`; placeTruck(pk, c[k + "x"] ?? 0, c[k + "z"] ?? 0, c[k + "yaw"] ?? 0, c[k + "sink"] ?? 0); pk.set({ dist: c[k + "dist"] ?? 0, t, bob: 0.5 });
      const v = c[k + "v"] ?? 0, yaw = c[k + "yaw"] ?? 0, x = (c[k + "x"] ?? 0) - Math.sin(yaw) * 2.2, z = (c[k + "z"] ?? 0) - Math.cos(yaw) * 2.2;
      convoySpray[i].set(cl(v / 3), [x, TG(x, z) + 0.05, z], [-Math.sin(yaw) * 1.2, 1.4, -Math.cos(yaw) * 1.2], t + i * 0.3, 0.7); });
    // ruts
    const f = c.f ?? 0; showRuts(chromeRuts, f); convoyRuts.forEach((r) => showRuts(r, f)); showRuts(heroRuts, f);
    // castles, pour, umbrellas
    const b1 = c.castle1 ?? 0; castle1.tw.visible = b1 < 0.6; castle1.tw.scale.set(1, 1 - 0.7 * b1, 1); castle1.heap.visible = b1 > 0.3; castle1.heap.scale.set(1 + b1, 0.6 + 1.6 * b1, 1 + b1);
    castle1.g.visible = (c.castle1On ?? 1) > 0.5 && !cut;
    const cd = c.cdry ?? -1; cdry.g.visible = cd >= 0 && !cut; cdry.tw.visible = cd < 0.5; cdry.tw.scale.set(1 + 0.5 * cd, 1 - 1.2 * cd, 1 + 0.5 * cd); cdry.heap.visible = cd >= 0.3; cdry.heap.scale.set(1, sm(cd, 0.3, 1), 1);
    const cw = c.cwet ?? 0; cwet.g.visible = cw > 0.02 && !cut; cwet.tw.visible = true; cwet.heap.visible = false; cwet.tw.scale.set(1, cw, 1);
    { const on = c.pour ?? 0, px = c.px ?? 0, py = c.py ?? 0, pz = c.pz ?? 0;
      for (let i = 0; i < 30; i++) { const u = ((t * 2.2 + i / 30) % 1); P4.set(px + 0.25 * u, py - 1.2 * u * u - 0.1 * u, pz + 0.05 * Math.sin(i)); S4.setScalar(on > 0.01 ? 0.8 + 0.6 * hsh(i) : 0.0001); Q4.identity(); M4.compose(P4, Q4, S4); pourI.setMatrixAt(i, M4); }
      pourI.instanceMatrix.needsUpdate = true; }
    const wind = c.wind ?? 0.6; umbs.forEach((u) => u.set(t, wind));
    kidUmb.g.visible = (c.umbBury ?? 0) < 0.99; kidUmb.g.rotation.z = 1.1 * sm(c.umbBury ?? 0, 0, 0.8); kidUmb.g.position.y = TG(TD.KID_UMB[0], TD.KID_UMB[2]) - 0.05 - 0.6 * (c.umbBury ?? 0);
    // the beach crab (S6: it scuttles out of the hero's way)
    beachCrab.g.visible = (c.crabOn ?? 0) > 0.5; if (beachCrab.g.visible) { const x = c.crabX ?? 0, z = c.crabZ ?? 0; beachCrab.g.position.set(x, TG(x, z) + 0.01, z); beachCrab.g.rotation.y = c.crabYaw ?? 0; beachCrab.set(t, 1); }
    // gulls, kite, sails
    { const on = c.camX !== undefined && (c.camX ?? 0) < 400 && (c.cut ?? 0) < 0.5; drift.visible = on;
      if (on) { const cx = c.camX ?? 0, cz = c.camZ ?? 0, wx = 1.1, wz = 2.6;   // wind: from the sea (-z) up the beach, slightly east
        for (let i = 0; i < DRIFT_N; i++) {
          const sp = 0.6 + 0.9 * hsh(i + 0.13), ox = hsh(i + 0.21) * DS + wx * sp * t, oz = hsh(i + 0.43) * DS + wz * sp * t;
          const x = cx + (((ox - cx) % DS) + DS) % DS - DS / 2, z = cz + (((oz - cz) % DS) + DS) % DS - DS / 2;
          const g = Math.max(TG(x, z), c.L ?? 0), h = 0.03 + 2.2 * hsh(i + 0.59) ** 2.6 + 0.12 * Math.sin(t * (2 + 3 * hsh(i)) + i);
          const dc = Math.hypot(x - cx, g + h - (c.camY ?? 0), z - cz), near = sm(dc, 1.2, 2.0);   // never on the lens: specks fade in from 1.4 m
          dP.set(x, g + h, z); dQ.setFromAxisAngle(new THREE.Vector3(0.3, 1, 0.2).normalize(), t * 4 + i); dS.setScalar((0.005 + 0.009 * hsh(i + 0.88)) * near + 1e-5); dS.x *= 2.6;
          dM.compose(dP, dQ, dS); drift.setMatrixAt(i, dM); }
        drift.instanceMatrix.needsUpdate = true; } }
    gulls(t); if ((c.gOn ?? 0) > 0) { NEARC[0] = c.gx ?? 0; NEARC[1] = c.gy ?? 0; NEARC[2] = c.gz ?? 0; } else { NEARC[1] = -60; } nearGulls(t);
    { const kx = -9 + 1.6 * Math.sin(t * 0.4), ky = 16 + 1.2 * Math.sin(t * 0.7), kz = 6 + 1.5 * Math.sin(t * 0.33); kite.position.set(kx, ky, kz); kite.rotation.set(0.3 * Math.sin(t * 1.3), Math.PI, 0.2 * Math.sin(t * 1.7)); kiteLine.set([[[kx - 0.01, ky - 0.6, kz], [kx + 0.01, ky - 0.6, kz]], [[-12.01, TG(-12, 17.6) + 1.3, 17.6], [-11.99, TG(-12, 17.6) + 1.3, 17.6]]]); }
    // the macro dioramas
    { const m = c.mac ?? 0; tread.rotation.x = -m * 1.4 - 0.6 * t; tread.position.y = 1.25 - 0.06 * m;
      dryBase.forEach((p, i) => { const under = Math.abs(p[0]) < 0.9 ? 1 : 0.3, side = p[0] >= 0 ? 1 : -1; const push = m * under * (0.7 + 0.6 * hsh(i));
        const jit = 0.035 * Math.sin(t * 7 + i * 2.1) * (0.4 + under);   // p17: the grains never sit still under the tread
        P4.set(p[0] + side * push * 1.1 + jit, p[1] + 0.05 * Math.sin(push * 3) + 0.4 * Math.abs(jit), p[2] + (hsh(i * 9) - 0.5) * push * 0.6 + 0.6 * jit); Q4.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -side * push * 6 + t * (1 + hsh(i)) * side); S4.setScalar(0.8 + 0.5 * hsh(i * 4)); M4.compose(P4, Q4, S4); dryI.setMatrixAt(i, M4); });
      dryI.instanceMatrix.needsUpdate = true;
      pebble.position.set(0, 0.55 - 0.18 * cl(m), 0); glints.forEach((g, i) => { (g.material as THREE.SpriteMaterial).opacity = 0.9 * Math.max(0, Math.sin(t * (3.1 + i * 0.6) + i)) ** 2; g.scale.setScalar(0.12 + 0.1 * hsh(i)); });
      // p17: the water bridges breathe (stretch and thin as the grains settle under the pebble)
      { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
        bridges.forEach(([a, b], i) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), w = 1 + 0.35 * Math.sin(t * 4 + i * 1.7) - 0.25 * cl(m);
          Q.setFromUnitVectors(up, d.clone().normalize()); S.set(w, d.length() - 0.1, w); M.compose(A.add(B).multiplyScalar(0.5), Q, S); brI.setMatrixAt(i, M); }); brI.instanceMatrix.needsUpdate = true; } }
    for (const a of anim) a(t, c);
    // p17: no spray or dust puff sits on the lens (a puff within reach of the camera fills the frame white)
    if (c.camX !== undefined) { const cx = c.camX, cy = c.camY ?? 0, cz = c.camZ ?? 0;
      root.traverse((o) => { if (!(o as THREE.Sprite).isSprite) return; const sp = o as THREE.Sprite, wp = sp.getWorldPosition(new THREE.Vector3());
        const d = Math.hypot(wp.x - cx, wp.y - cy, wp.z - cz), r = 0.5 * Math.max(sp.scale.x, sp.scale.y);
        sp.visible = d > r + 1.2; }); }
  };
  pose(0, {});

  const marks: Record<string, V3> = { tower: TD.TOWER, board: TD.BOARD, grill: TD.GRILL, rangerSign: TD.RANGER_SIGN, rtruck: TD.RTRUCK };
  const cams: SetDef["cams"] = {
    beachWide: { pos: [-34, 3.2, -6], look: [-14, 1.2, 8], fov: 60 },
    dunes: { pos: [-9, 1.7, 4.5], look: [-6, 1.3, 12], fov: 55 },
    ramp: { pos: [58, 2.0, 1.0], look: [66, 1.8, 10], fov: 58 },
    cut: { pos: [-11.5, 0.6, 9.0], look: [-6.9, 0.0, 10.0], fov: 50 },
    macroDry: { pos: [520 - 1.6, 0.45, 2.6], look: [520, 0.2, 0], fov: 45 },
    macroWet: { pos: [528 - 0.8, 0.5, 1.3], look: [528, 0.15, 0], fov: 45 },
  };
  return { name: "tide", root, marks, cams, pose: (t, c) => pose(t, c),
    env: { tideAft: { hdri: "fish_hoek_beach", i: 0.55 } }, sunW: { tideAft: [-0.35, 0.42, -1.0] } };
};
