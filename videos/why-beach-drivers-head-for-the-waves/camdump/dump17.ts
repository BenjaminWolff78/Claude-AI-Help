// p17 dump (beach video), from dump16.ts — render-free scene dump for previz_guard / rule_audit / v36_checks / cap_place (every frame).
// It uses THE SAME functions the renderer uses (camFor, the scene acts, dofAt) and the set's own truck poses (tidepath).
import { camFor } from "../app/src/videos/ice/cams";
import { strideM, seatHeight, headOf } from "../app/src/videos/ice/fig";
import { CAST } from "../app/src/videos/ice/casts";
import { SHOT_ACTS, REACH_LOG, AIM_STATS } from "../app/src/videos/ice/shots";
import { STORY_SHOTS, dofAt, TOTAL } from "../app/src/videos/ice/story";
import { truckPose, truckPt, heroGround, RAMP_X, RAMP_Z0, RAMP_Z1, rampY } from "../app/src/videos/ice/sets/tidepath";
import { TG, zAtH } from "../app/src/videos/ice/sets/tidekit";
import { TD } from "../app/src/videos/ice/sets/tide";

const S = { cams: {}, marks: {} } as never;
const step = Number(process.argv[2] ?? 1);
const DOF_MAX = 14;                                              // the strongest lens value (insert 14) -> blur 1.0
const planId = (id: number) => "S" + id;
const NM: Record<string, string> = { bhero: "hero", bchrome: "chrome", bchromeNS: "chrome", bkid: "kid", bbud1: "bud1", bbud2: "bud2", branger: "ranger", bsun: "crowd", bguard: "crowd#2", bgrill: "crowd#3", bfish: "crowd#4" };
const nm = (w: string) => NM[w] ?? w;
const PROP: Record<string, string> = { pail: "bucket", pailUp: "bucket", subLid: "cooler lid", frisbee: "frisbee", thermos: "thermos", megaphone: "megaphone", tongs: "tongs" };
const END = Math.min(TOTAL, STORY_SHOTS[STORY_SHOTS.length - 1].b);
const PICK: Record<number, number> = {}, WPICK: Record<number, number> = {};
const NEWSC = new Set([1, 3, 5, 7, 9, 10, 11, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 26, 27, 28]);   // shots that open a scene (cut or dissolve): the picks may change only there
const scOf = (id: number) => { let i = id; while (i > 1 && !NEWSC.has(i)) i--; return i; };   // the convoy truck called "trucks" in each shot
for (let f = 0; f < END; f += step) {
  const sh = STORY_SHOTS.find((s) => s.a <= f && f < s.b)!;
  const c = camFor(sh.id, f, S);
  const a = SHOT_ACTS[sh.id](f, S);
  const k = (a.ctl ?? {}) as Record<string, number>;
  const d = dofAt(f);
  const focusPt = d.focus ? d.focus(f) : null;
  const focus = focusPt ? Math.hypot(focusPt[0] - c.pos[0], focusPt[1] - c.pos[1], focusPt[2] - c.pos[2]) : null;
  const tags: { name: string; pos: number[]; size: number; fx?: boolean; vehicle?: boolean }[] = [];
  const solids: { name: string; min: number[]; max: number[] }[] = [];
  // p17: the trucks' wing mirrors (a black box out from each door at the A-pillar): they hid the old man in S5 at 0.7 m from the lens
  const mirrorBox = (P: ReturnType<typeof truckPose>, s: number, nmx: string) => { const c0 = truckPt(P, [s * 1.12, 1.5, 0.72]), e = 0.075 * (P.sc ?? 1);
    solids.push({ name: nmx, min: [c0[0] - e, c0[1] - 0.11 * (P.sc ?? 1), c0[2] - e], max: [c0[0] + e, c0[1] + 0.11 * (P.sc ?? 1), c0[2] + e] }); };
  const GROUND = new Set(["ocean", "foam", "strip", "dunes", "beach", "exit ramp", "dry sand", "wet sand", "old truck", "chrome truck", "trucks", "truck 2", "truck 3", "wipers", "antenna"]);   // (+ thin blades and rods: they cannot hide a face)   // ground and vehicles: never counted as covering a face (G5); real occlusion is checked on the renders
  const T = (name: string, pos: number[], size: number, fx = false, vehicle = false) => tags.push({ name, pos, size, ...(fx ? { fx } : {}), ...(vehicle ? { vehicle } : {}), ...(GROUND.has(name) ? { ground: true } : {}) } as never);
  for (const q of a.cast) { const o = (q.o ?? {}) as { propR?: string; propL?: string }; for (const pr of [o.propR, o.propL]) if (pr && PROP[pr]) T(PROP[pr], [q.pos[0], q.pos[1] + 0.9 * ((q as { scale?: number }).scale ?? 1), q.pos[2]], pr === "subLid" ? 0.5 : 0.25); }
  // screen helpers: long things are tagged at the point of their length nearest the camera's aim
  const fw = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], fl = Math.hypot(fw[0], fw[1], fw[2]) || 1; for (let i = 0; i < 3; i++) fw[i] /= fl;
  const rt = [-fw[2], 0, fw[0]], rl = Math.hypot(rt[0], rt[2]) || 1; rt[0] /= rl; rt[2] /= rl;
  const upv = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
  const th = Math.tan((c.fov * Math.PI) / 360), tw = th * 9 / 16;
  const scr = (q: number[]) => { const dd = [q[0] - c.pos[0], q[1] - c.pos[1], q[2] - c.pos[2]], z = dd[0] * fw[0] + dd[1] * fw[1] + dd[2] * fw[2]; if (z < 0.3) return 1e9;
    const x = (dd[0] * rt[0] + dd[2] * rt[2]) / (z * tw), y = (dd[0] * upv[0] + dd[1] * upv[1] + dd[2] * upv[2]) / (z * th); return x * x + y * y; };
  const pts = (name: string, P: number[][], size: number, fx = false, vehicle = false) => { let b: number[] | null = null, bd = 1e9; for (const q of P) { const v = scr(q); if (v < bd) { bd = v; b = q; } } if (b) T(name, b, size, fx, vehicle); };
  const along = (name: string, p0: number[], p1: number[], size: number, fx = false) => { const L = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), n = Math.max(2, Math.ceil(L / 0.25)), P: number[][] = [];
    for (let i = 0; i <= n; i++) { const t = i / n; P.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t]); } const n0 = tags.length; pts(name, P, size, fx); if (tags.length > n0) (tags[tags.length - 1] as unknown as { line: boolean }).line = true; };   // a line (shore, foam edge, dunes): its point slides along it
  const L = k.L ?? 0, cx = Math.max(-60, Math.min(80, c.look[0]));
  // the trucks
  const HP = truckPose(k.hx ?? 0, k.hz ?? 0, k.hyaw ?? 0, 0, 1, heroGround), CPs = truckPose(k.cx ?? 0, k.cz ?? 0, k.cyaw ?? 0, k.csink ?? 0, TD.CH_SCALE);
  // vehicles: one tag at the cab (the guard looks for the driver's head within 0.3 size of it)
  T("old truck", truckPt(HP, [0, 1.2, 0.2]), 4.2, false, true);
  mirrorBox(HP, 1, "old truck mirror"); mirrorBox(HP, -1, "old truck mirror"); mirrorBox(CPs, 1, "chrome truck mirror"); mirrorBox(CPs, -1, "chrome truck mirror");
  T("chrome truck", truckPt(CPs, [0, 1.2, 0.2]), 5.4, false, true);
  { const CV = [0, 1, 2].map((i) => truckPt(truckPose(k[`o${i + 1}x`] ?? 0, k[`o${i + 1}z`] ?? 0, k[`o${i + 1}yaw`] ?? 0, k[`o${i + 1}sink`] ?? 0, 1), [0, 1.2, 0.2]));
    CV.forEach((q) => { T("trucks", q, 4.2, false, true); (tags[tags.length - 1] as unknown as { group: boolean }).group = true; }); }   // the convoy: a plural subject, seen when any of its trucks is
  { const W = [[0.8, 0.38, 1.62], [-0.8, 0.38, 1.62], [0.8, 0.38, -1.62], [-0.8, 0.38, -1.62]].map((l) => truckPt(CPs, l as [number, number, number])), sc = scOf(sh.id);
    if (WPICK[sc] === undefined) { let bi = 0, bd = 1e9; W.forEach((q, i) => { const v = scr(q); if (v < bd) { bd = v; bi = i; } }); WPICK[sc] = bi; }
    T("tires", W[WPICK[sc]], 1.0); T("axles", truckPt(CPs, [0, 0.38, WPICK[sc] < 2 ? 1.62 : -1.62]), 1.6); }
  T("antenna", truckPt(CPs, [0.85, 3.2, 0.3]), 0.5);
  T("key", truckPt(HP, [0.27, 1.25, 0.58]), 0.08); T("wipers", truckPt(HP, [0.1, 1.42, 0.95]), 0.6);
  // the sea, the foam, the strip, the dunes, the beach
  along("ocean", [cx - 25, L, zAtH(cx - 25, L) - 5], [cx + 25, L, zAtH(cx + 25, L) - 5], 8);
  along("foam", [cx - 25, L + 0.05, zAtH(cx - 25, L + 0.12)], [cx + 25, L + 0.05, zAtH(cx + 25, L + 0.12)], 2.0);
  along("strip", [cx - 25, L + 0.15, zAtH(cx - 25, L + 0.3)], [cx + 25, L + 0.15, zAtH(cx + 25, L + 0.3)], 2.0);
  along("dunes", [cx - 25, TG(cx - 25, 17) + 0.8, 17], [cx + 25, TG(cx + 25, 17) + 0.8, 17], 6);
  along("beach", [cx - 25, TG(cx - 25, 8), 8], [cx + 25, TG(cx + 25, 8), 8], 6);
  // the breakers (long: the nearest point first, then points along it for the payoff width)
  if ((k.bp ?? 0) > 0.03 && (k.bp ?? 0) < 0.995) {
    const P: number[][] = []; for (let x = -12; x <= 12; x += 2) P.push([(k.bx ?? 0) + x, (k.bb ?? L) + (k.bH ?? 3) * 0.45, (k.bz ?? 0)]);
    pts("wave", P, 3.5, true); for (const q of P) T("wave", q, 3.5, true); pts("wave", P, 3.5, true);   // the point nearest the aim first (say-see reads the first) and last (the per-name dicts keep the last)
  }
  // the beach furniture and story props
  T("clock", [TD.TOWER[0], TG(TD.TOWER[0], TD.TOWER[2]) + 5.0, TD.TOWER[2] - 0.98], 1.15); T("umbrella", [TD.KID_UMB[0], TG(TD.KID_UMB[0], TD.KID_UMB[2]) + 1.2 - 0.6 * (k.umbBury ?? 0), TD.KID_UMB[2]], 1.6);
  // sandcastles (a plural subject, in a fixed order): the first one is buried by the rooster tail (it ends by nature); the dry and the wet
  // towers are revealed from under the lifted pail (they start by nature)
  const castle = (p: number[], size: number, fx: boolean) => { T("sandcastle", p, size, fx); (tags[tags.length - 1] as unknown as { group: boolean }).group = true; };
  if ((k.castle1 ?? 0) < 0.95) castle([TD.CASTLE1[0], TG(TD.CASTLE1[0], TD.CASTLE1[2]) + 0.25, TD.CASTLE1[2]], 0.6, (k.castle1 ?? 0) > 0.5);
  if ((k.cdry ?? -1) >= 0) { castle([TD.CDRY[0], TG(TD.CDRY[0], TD.CDRY[2]) + 0.15, TD.CDRY[2]], 0.5, f < 1560); T("dry sand", [TD.CDRY[0], TG(TD.CDRY[0], TD.CDRY[2]) + 0.1, TD.CDRY[2]], 0.5, f < 1560); }
  if ((k.cwet ?? 0) > 0.5) { castle([TD.CWET[0], TG(TD.CWET[0], TD.CWET[2]) + 0.25, TD.CWET[2]], 0.5, f < 1652); if (sh.id !== 25) T("wet sand", [TD.CWET[0], TG(TD.CWET[0], TD.CWET[2]) + 0.2, TD.CWET[2]], 0.5, f < 1652); }
  if (sh.id === 25) T("wet sand", [-8.45, TG(-8.45, 5.7) + 0.05, 5.7], 0.6);   // S25: the wet strip he scoops from
  T("exit ramp", [RAMP_X, rampY(Math.max(RAMP_Z0, Math.min(RAMP_Z1, c.look[2]))) + 0.2, Math.max(RAMP_Z0, Math.min(RAMP_Z1, c.look[2]))], 2.4);
  T("sign", [TD.RANGER_SIGN[0], 3.2 + 1.35, TD.RANGER_SIGN[2]], 1.4);
  // moving solids: none (people never pass through the trucks by construction: drivers sit inside them)
  const cast = a.cast.map((q) => {
    const o = (q.o ?? {}) as { mode?: string; tilt?: number; headTilt?: number; look?: number; expr?: string; phase?: number; facing?: number; mouth?: string };
    const sc = (q as { scale?: number }).scale ?? 1;
    return { who: nm(q.who) + (q.idx && q.idx % 200 ? "#" + (q.idx % 200) : ""), head: [q.pos[0], q.pos[1] + headOf(CAST[q.who], o as never).y * sc, q.pos[2]], feet: q.pos, headW: headOf(CAST[q.who], o as never).w * sc,
      pose: { tilt: +(o.tilt ?? 0).toFixed(2), headTilt: +(o.headTilt ?? 0).toFixed(2), look: +(o.look ?? 0).toFixed(3), expr: o.expr ?? "",
        seatH: o.mode === "sit" && CAST[q.who] ? +(q.pos[1] + seatHeight(CAST[q.who], o as never) * sc).toFixed(3) : null,
        reach: REACH_LOG.get(f + "|" + q.pos.map((v: number) => v.toFixed(2)).join(",")) ?? null,
        mode: o.mode ?? "stand", mouth: o.mouth ?? "", phase: +(o.phase ?? 0).toFixed(3), facing: +(o.facing ?? 0).toFixed(2), strideM: CAST[q.who] ? +(strideM(CAST[q.who], o as never) * sc).toFixed(4) : null } };
  });
  const qa = (a as { qa?: { tags?: typeof tags; solids?: typeof solids; seats?: unknown[] } }).qa;
  if (qa?.tags) tags.push(...qa.tags); if (qa?.solids) solids.push(...qa.solids);
  console.log(JSON.stringify({ f, shot: planId(sh.id), subj: a.subj ? nm(a.subj) : undefined, cam: { pos: c.pos, look: c.look, fov: c.fov, focus, blur: Math.min(1, (d.cInf ?? 0) / DOF_MAX) }, cast, tags, solids, ...(qa?.seats ? { seats: qa.seats } : {}) }));
}
console.error("AIM_STATS", JSON.stringify(AIM_STATS));
