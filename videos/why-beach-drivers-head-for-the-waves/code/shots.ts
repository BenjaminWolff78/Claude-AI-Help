// Per-scene cameras (SHOT_CAMS) and acting (SHOT_ACTS) for "He Set the Ice Cream on Fire and It Didn't Melt" (2026-11-27),
// set-local coordinates, absolute frames. Master prompt v13: 10 scene ids in two places (the groves, the cellar);
// smooth acting (flow beats with 6-frame face transitions), lip-sync only on the three quoted lines (talk.json),
// a life layer on every character (97_life.ts), 3 hard cuts, calm stretches of 3-5 s.
import type { SetDef, Ctl } from "./sets/types";
import type { Act, CastPlace, FxSpec } from "./cams";
import type { FigOpts, Face } from "./fig";
import { Key, Shot, V3, clamp01, smooth, easeOut, run, DOF, KICKS, SUN_REF, STORY_SHOTS as SHOT_LIST, XFADE as XF, TEST_SCENE, CAR_TEST } from "./story";
import { CABIN, cabinGrips } from "./sets/cabincar";
import { CT, ctTrafficZ } from "./sets/cartest";
import POSES from "./poses.json";
import MOUTHF from "./mouths.json";
import { getInputProps } from "remotion";
/** thumbnail mode (inputProps.thumb): scene 1 is staged as the cover still */
const THUMB = !!(getInputProps() as { thumb?: boolean }).thumb;
import type { MouthK } from "./toon";
import { BS } from "./sets/bistro";
import { CP } from "./sets/camp";
import { RP } from "./sets/rail";
import { RAIL_Y } from "./sets/railkit";
import { TD } from "./sets/tide";
import { heroAt, chromeAt, convoyAt, tideL, truckPose, truckPt, heroGround, ROAD_Y, type TruckPose } from "./sets/tidepath";
import { TG } from "./sets/tidekit";

// ---------------- helpers ----------------
type P = Partial<FigOpts>;
type CamT = { pos: V3; look: V3; fov: number; roll: number };
type A2 = [[number, number], [number, number]];
const PZ = POSES as unknown as Record<string, P>;
const pose = (name: string | null, o: P = {}): FigOpts => ({ ...(name ? PZ[name] : {}), ...o }) as FigOpts;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sm = (f: number, a: number, b: number) => smooth((f - a) / (b - a));
const lin = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const creep = (f: number, f0: number, rate: number, punches: [number, number, number][] = []) => {
  let s = rate * Math.max(0, f - f0);
  for (const [pf, pr, n] of punches) { const x = f - pf; if (x <= 0) continue; for (let i = 0; i < Math.min(x, n); i++) s += (pr - rate) * Math.max(0, Math.min(1, (i + 0.5) / 6, (n - i - 0.5) / 6)); }
  return Math.exp(-s);
};
/** a framing that keeps creeping in (0.15-0.35 %/f) so a hold never freezes */
const hold = (pos: V3, look: V3, fov: number, f0: number, rate = 0.0022, punches: [number, number, number][] = [], roll = 0) => (f: number): Shot => {
  const k = creep(f, f0, rate, punches);
  return { pos: lerp3(look, pos, k), look, fov, roll };
};
/** a camera that travels along a path (pos/look functions of frame) and still creeps */
const track = (posF: (f: number) => V3, lookF: (f: number) => V3, fov: number, f0: number, rate = 0.0015) => (f: number): Shot => {
  const k = creep(f, f0, rate), look = lookF(f);
  return { pos: lerp3(look, posF(f), k), look, fov };
};
const K = (f: number, s: (f: number) => Shot, dur = 24, cut = false): Key => ({ f, s, dur, cut });
const ph = (f: number, n = 18) => ((f / n) % 1 + 1) % 1;
/** extras animate "on threes" (their card repaints every 3 frames) */
const st = (f: number, n = 3) => Math.floor(f / n) * n;
const MOUTHS: MouthK[] = ["O", "smile", "o", "dash", "O", "wave", "o", "smileWide"];
/** v10.8: a speaker's mouth changes on every frame of the line, matched to the voice track (leads it by 1 frame) */
const MF = MOUTHF as unknown as MouthK[];
const talk = (f: number, a: number, b: number) => (f >= a && f < b ? (MF[f] ?? "dash") : undefined);
const SU = 0.00216;
export const cardPt = (pos: V3, cam: V3, X: number, Y: number, sc = 1): V3 => {
  const yaw = Math.atan2(cam[0] - pos[0], cam[2] - pos[2]);
  return [pos[0] + Math.cos(yaw) * (X - 300) * SU * sc, pos[1] + (975 - Y) * SU * sc, pos[2] - Math.sin(yaw) * (X - 300) * SU * sc];
};
const handXY = (side: 1 | -1, off: [number, number], fs = 0): [number, number] => [300 + 3 * 2.36 * fs + side * 75 + off[0] * 2.36, 447 + off[1] * 2.36];
// v34.1 (Nov 27): armTo aims from the rig's REAL shoulder. armTo itself does not know who the arm belongs to, so it tags its
// result with the target (card canvas px) and C() re-aims every tagged arm from shoulderOf(the character, its final pose)
// and rewrites the reach log, so previz_guard G10 measures the hand the renderer really draws. (armTo's old fixed guess put
// standing hands 5-19 cm below their targets and seated hands at sitLeg 0.7 19-24 cm above them.)
type Aim = { X: number; Yt: number; side: 1 | -1; bend: number; sc: number; key: string; dep: number; maxL: number };
const aimOf = (a: unknown) => (a ? (a as { __aim?: Aim }).__aim : undefined);
const lerpOf = (a: unknown) => (a ? (a as { __lerp?: [A2, A2, number] }).__lerp : undefined);
export const AIM_STATS = { made: 0, fixed: 0 };
const lerpRaw = (a: A2, b: A2, k: number): A2 => [[a[0][0] + (b[0][0] - a[0][0]) * k, a[0][1] + (b[0][1] - a[0][1]) * k], [a[1][0] + (b[1][0] - a[1][0]) * k, a[1][1] + (b[1][1] - a[1][1]) * k]];
const fixArm = (A: unknown, look: Look, o: FigOpts, gaps: Map<string, { gap: number; depth: number }>): A2 | undefined => {
  if (!A) return A as undefined;
  const L = lerpOf(A); if (L) return lerpRaw(fixArm(L[0], look, o, gaps)!, fixArm(L[1], look, o, gaps)!, L[2]);
  const m = aimOf(A); if (!m) return A as A2;
  AIM_STATS.fixed++;
  const S = shoulderOf(look, o), sh = m.side > 0 ? S.R : S.L;
  const hx = (m.X - sh[0]) / S.u, hy = (m.Yt - sh[1]) / S.u, Ln = Math.hypot(hx, hy), k = Ln > m.maxL ? m.maxL / Ln : 1;
  const gap = Math.max(0, Ln - m.maxL) * S.u * SU * m.sc, prev = gaps.get(m.key);
  gaps.set(m.key, { gap: Math.max(gap, prev ? prev.gap : 0), depth: prev && Math.abs(prev.depth) > Math.abs(m.dep) ? prev.depth : m.dep });
  const h: [number, number] = [hx * k, hy * k];
  return [[h[0] * 0.5 + m.side * m.bend, h[1] * 0.5 + m.bend], h];
};
const C = (who: string, pos: V3, o: FigOpts = {}, extra: Partial<CastPlace> = {}): CastPlace => {
  const look = CASTS_T[who] as Look | undefined;
  if (look && !(look as { species?: string }).species && (aimOf(o.armR) || lerpOf(o.armR) || aimOf(o.armL) || lerpOf(o.armL))) {
    const gaps = new Map<string, { gap: number; depth: number }>();
    o = { ...o, armR: fixArm(o.armR, look, o, gaps), armL: fixArm(o.armL, look, o, gaps) };
    for (const [key, g] of gaps) REACH_LOG.set(key, g);   // replaces the entry armTo wrote from the old guess
  }
  return { who, pos, o, ...extra };
};
const dof: { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 }[] = [];
const lens = (f: number, cInf: number, dur = 10, focus?: (f: number) => V3) => dof.push({ f, cInf, dur, focus });


// ---------------- framing by fit: angle in, distance + aim out (every subject inside the frame by construction) ----------------
/** a box to keep in frame: base point, y range above it, half width */
type Box = [V3, number, number, number];
const body = (p: V3, y0 = 0, y1 = 2.05, w = 0.32): Box => [p, y0, y1, w];
/** az: compass of the camera around the subjects (0 = from +z, 90 = from +x), el: degrees above (looking down),
 *  pad: fraction of the half-frame the boxes may use, side: lateral shift of the aim (m, + = subjects move left),
 *  lift: vertical shift of the aim (m, + = subjects move down) */
const fit = (boxes: Box[], az: number, el: number, fov = 44, pad = 0.78, side = 0, lift = 0): { pos: V3; look: V3; fov: number } => {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  const fw = [-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)];
  const rl = Math.hypot(fw[0], fw[2]) || 1, rt = [-fw[2] / rl, 0, fw[0] / rl];
  const up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
  const pts: number[][] = [];
  for (const [b, y0, y1, w] of boxes) for (const y of [y0, y1]) for (const s2 of [-1, 1]) pts.push([b[0] + rt[0] * w * s2, b[1] + y, b[2] + rt[2] * w * s2]);
  const O = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length, m[2] + p[2] / pts.length], [0, 0, 0]);
  const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const rel = pts.map((p) => [p[0] - O[0], p[1] - O[1], p[2] - O[2]]);
  const xs = rel.map((r) => dot(r, rt)), ys = rel.map((r) => dot(r, up));
  const xc = (Math.min(...xs) + Math.max(...xs)) / 2, yc = (Math.min(...ys) + Math.max(...ys)) / 2;
  const c = [O[0] + rt[0] * xc + up[0] * yc, O[1] + rt[1] * xc + up[1] * yc, O[2] + rt[2] * xc + up[2] * yc];
  const tv = Math.tan((fov * Math.PI) / 360), th = tv * (1080 / 1920);
  let D = 0.5;
  for (const p of pts) { const r = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; D = Math.max(D, Math.abs(dot(r, rt)) / (pad * th) - dot(r, fw), Math.abs(dot(r, up)) / (pad * tv) - dot(r, fw)); }
  const look: V3 = [c[0] + rt[0] * side + up[0] * lift, c[1] + rt[1] * side + up[1] * lift, c[2] + rt[2] * side + up[2] * lift];
  return { pos: [c[0] - fw[0] * D + rt[0] * side + up[0] * lift, c[1] - fw[1] * D + rt[1] * side + up[1] * lift, c[2] - fw[2] * D + rt[2] * side + up[2] * lift], look, fov };
};
/** a framing (static or moving: every argument may depend on the frame) that keeps creeping in */
/** v14 r7 (kit: camera too static, 18% of frames clearly moving vs Rick's 54-72%): every held framing also arcs slowly
 *  round its aim point (0.11 deg/frame, the side alternating shot to shot) and creeps in 1.5x faster, capped at 0.3 %/f;
 *  key-word punches (KEY_PUNCH) give it a 6-frame push on the beat. */
const ORBIT = 0.0008, KEY_PUNCH: number[] = [], KEY_NUDGE: number[] = [];
/** creep multiplier: 1.7 since the skull previz (too static); pig video kit (BI2): camera moving on 83% of frames (Rick 54-72%) -> 1.0 */
const CREEP_K = 1.5;   // library video: filled by the shot files
const F = (g: (f: number) => { pos: V3; look: V3; fov: number }, f0: number, rate = 0.0018, punches: [number, number, number][] = [], roll = 0) => (f: number): Shot => {
  const c = g(f), r2 = Math.min(0.0035, rate * CREEP_K);   // Rick study 2026-11-16 (x2.6); skull previz kit 2026-11-20: 90% of frames "clearly moving" (Rick 54-72%) -> x1.7
  const auto: [number, number, number][] = KEY_PUNCH.filter((p) => p >= f0 && p <= f + 8 && !punches.some((q) => Math.abs(q[0] - p) < 6)).map((p) => [p - 4, 0.007, 7]);
  const k = creep(f, f0, r2, [...punches, ...auto]);
  const p0 = lerp3(c.look, c.pos, k), side = (Math.floor(f0 / 7) % 2 ? 1 : -1), a = side * 0.2 * Math.tanh(ORBIT * Math.max(0, f - f0) / 0.2);   // saturates at ~4 deg: long holds keep their framing
  const dx = p0[0] - c.look[0], dz = p0[2] - c.look[2], ca = Math.cos(a), sa = Math.sin(a);
  // r17 (kit: too few moves, too many push-ins, long still holds): small sideways trucks on key words, alternating sides
  let tr = 0; KEY_NUDGE.forEach((n, i) => { if (n >= f0 && n <= f + 12) tr += (i % 2 ? 1 : -1) * 0.075 * smooth((f - (n - 4)) / 10); });
  const fl = Math.hypot(dx, dz) || 1, rx = -dz / fl, rz = dx / fl;
  return { pos: [c.look[0] + dx * ca - dz * sa + rx * tr, p0[1], c.look[2] + dx * sa + dz * ca + rz * tr], look: [c.look[0] + rx * tr, c.look[1], c.look[2] + rz * tr], fov: c.fov, roll };
};
/** F plus a slow sideways truck (m/frame, + = screen right): camera and aim slide together for parallax on holds */
const FS = (g: (f: number) => { pos: V3; look: V3; fov: number }, f0: number, rate: number, slide: number, punches: [number, number, number][] = [], c0 = f0) => (f: number): Shot => {
  const s = F(g, f0, rate, punches)(f), dx = s.look[0] - s.pos[0], dz = s.look[2] - s.pos[2], L = Math.hypot(dx, dz) || 1, o = slide * (f - c0);
  const r: V3 = [(-dz / L) * o, 0, (dx / L) * o];
  return { ...s, pos: [s.pos[0] + r[0], s.pos[1], s.pos[2] + r[2]], look: [s.look[0] + r[0], s.look[1], s.look[2] + r[2]] };
};

export const SHOT_CAMS: Record<number, (s: SetDef) => Key[]> = {};
export const SHOT_ACTS: Record<number, (f: number, s: SetDef) => Act> = {};
// 11-26 v2: camAt includes the continuity glide out of the previous shot (as cams.ts camFor does); without it, arms aimed with
// armTo during a shot's opening move were solved for the shot's own framing, not the camera actually rendering
const camAt = (id: number, s: SetDef, f: number) => {
  let keys = SHOT_CAMS[id](s);
  const me = SHOT_LIST.find((q) => q.id === id), prev = SHOT_LIST.find((q) => q.id === id - 1);
  if (me && prev && prev.set === me.set && !XF[id] && SHOT_CAMS[prev.id] && !keys[0].cut) {
    const end = run(SHOT_CAMS[prev.id](s), prev.b - 1);
    keys = [{ f: me.a, s: () => end }, { ...keys[0], f: me.a, dur: keys[0].dur ?? 24, cut: false }, ...keys.slice(1)];
  }
  return run(keys, f);
};
/** screen-right sign of a world xz direction for the shot's camera at frame f */
const screenSide = (id: number, s: SetDef, f: number, dx: number, dz: number) => {
  const c = camAt(id, s, f), d = [c.look[0] - c.pos[0], c.look[2] - c.pos[2]];
  const cr = -d[1] * dx + d[0] * dz, dt = d[0] * dx + d[1] * dz, n = Math.hypot(d[0], d[1]) * Math.hypot(dx, dz) || 1;
  const sg = Math.sign(cr) || 1, lat = Math.abs(cr) / n;
  // v10.16 A1 (board AO): looking across the frame = a full 3/4 turn toward that side; looking at the camera = front-on;
  // looking into the scene = a half turn (cards never show the back of the head)
  return sg * (lat > 0.7 ? 1 : lat > 0.35 ? 0.5 : dt < 0 ? 0 : 0.5);   // ~half the faces end up in full 3/4
};

// ---------------- extras: already working when the camera arrives (v10.4 fix 6) ----------------
const ARM = {
  carryR: [[24, 30], [8, 46]] as A2, carryL: [[-24, 30], [-8, 46]] as A2,
  hang: undefined,
};
/** walks A <-> B carrying a prop (crate / sack / basket / iceblock), facing the way it walks on screen */
const walker = (id: number, s: SetDef, who: string, A: V3, B: V3, f: number, i: number, prop = "crate", speed = 1.0, expr: Face = "neutral"): CastPlace => {
  const L = Math.hypot(B[0] - A[0], B[2] - A[2]), per = Math.max(30, (L / speed) * 30 * 2), g = st(f) + i * 41;
  const u = (((g % per) + per) % per) / per, fwd = u < 0.5, k = fwd ? u * 2 : 2 - u * 2;
  const dx = (B[0] - A[0]) * (fwd ? 1 : -1), dz = (B[2] - A[2]) * (fwd ? 1 : -1);
  const facing = Math.sign(screenSide(id, s, f, dx, dz)) || 1;
  return C(who, lerp3(A, B, k), pose(null, { expr, mode: "walk", phase: ph(g, 16), facing, armR: ARM.carryR, armRFront: true, propR: prop }), { idx: 50 + i });
};
const sweeper = (who: string, pos: V3, f: number, i: number, facing = 1, prop = "broom"): CastPlace => {
  const u = Math.sin(st(f) * 0.32 + i);
  return C(who, pos, pose(null, { expr: "neutral", facing, tilt: 5 * u, armR: [[18, 30], [8 + 10 * u, 52]], armL: [[-4, 30], [12 + 8 * u, 40]], armRFront: true, armLFront: true, propR: prop, propRAng: 0.35 * u }), { idx: 60 + i });
};
const shoveler = (who: string, pos: V3, f: number, i: number, facing = 1, expr: Face = "neutral"): CastPlace => {
  const u = Math.sin(st(f) * 0.24 + i * 1.7);
  return C(who, pos, pose(null, { expr, facing, tilt: 7 * u, armR: [[28, 20 + 10 * u], [52, 30 - 26 * u]], armL: [[-6, 30], [30, 44 - 10 * u]], armLFront: true, armRFront: true, propR: "shovel", propRAng: -0.5 + 0.7 * u, propK: 1 }), { idx: 70 + i });
};
/** two people chatting: alternating talker, hand gesture, head bob */
const chatter = (who: string, pos: V3, f: number, i: number, facing: number, expr: Face = "smile"): CastPlace => {
  const g = st(f), mine = Math.floor((g + i * 45) / 45) % 2 === 0, u = Math.sin(g * 0.4 + i);
  return C(who, pos, pose(null, { expr: mine ? "grin" : expr, facing, mouth: mine ? MOUTHS[Math.floor(g / 6) % MOUTHS.length] : undefined, headTilt: mine ? 3 * u : 0,
    ...(mine ? { armR: [[26 * facing, 10], [(40 + 8 * u) * facing, -6]] as A2, armRFront: true } : {}) }), { idx: 80 + i });
};
const hauler = (who: string, pos: V3, f: number, i: number, facing = 1): CastPlace => {
  const u = Math.sin(st(f) * 0.3 + i);
  return C(who, pos, pose(null, { expr: "strain", facing, mode: "brace", tilt: -8 * facing + 3 * u, armR: [[30 * facing, 14], [(56 + 8 * u) * facing, 10]], armL: [[18 * facing, 20], [(44 + 8 * u) * facing, 14]], armRFront: true }), { idx: 90 + i });
};
const fanner = (who: string, pos: V3, f: number, i: number, facing = 1, expr: Face = "dismay"): CastPlace =>
  C(who, pos, pose(null, { expr, facing, sweat: 1, armR: [[28, 10], [26 + 8 * Math.sin(st(f, 2) * 0.9 + i), -18]], armRFront: true }), { idx: 100 + i });


// ---------------- Eiffel helpers ----------------
/** position along a polyline walked at v m/frame starting at frame f0 (before f0: at the start; after: at the end) */
const along = (pts: V3[], v: number, f0: number, f: number): { p: V3; d: [number, number]; moving: boolean } => {
  let s = Math.max(0, (f - f0) * v);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (s <= L || i === pts.length - 1) { const k = Math.min(1, s / (L || 1)); return { p: lerp3(a, b, k), d: [b[0] - a[0], b[2] - a[2]], moving: f >= f0 && s < L }; }
    s -= L;
  }
  return { p: pts[0], d: [0, 1], moving: false };
};
/** someone walking a polyline (faces the way they walk on screen), then standing with `rest` options */
const stroll = (id: number, s: SetDef, who: string, pts: V3[], v: number, f0: number, f: number, o: P = {}, rest: P = {}, extra: Partial<CastPlace> = {}): CastPlace => {
  const w = along(pts, v, f0, f);
  const facing = (w.moving ? Math.sign(screenSide(id, s, f, w.d[0], w.d[1])) : screenSide(id, s, f, w.d[0], w.d[1])) || 1;
  return C(who, w.p, w.moving ? pose(null, { expr: "neutral", mode: "walk", phase: ph(f + who.length * 7, 14), facing, ...o }) : pose(null, { facing, ...rest }), extra);
};
/** screen facing from a to b */
const faceTo = (id: number, s: SetDef, f: number, a: V3, b: V3) => screenSide(id, s, f, b[0] - a[0], b[2] - a[2]);
const ARMS = {
  wideL: [[-34, -6], [-62, -30]] as A2, wideR: [[34, -6], [62, -30]] as A2,
  shushR: [[16, -2], [2, -34]] as A2, cupR: [[22, -4], [12, -34]] as A2,
  pinchR: [[26, 6], [40, -14]] as A2, upR: [[22, -30], [30, -64]] as A2, upL: [[-22, -30], [-30, -64]] as A2,
  palmL: [[-30, 14], [-46, 4]] as A2, palmR: [[30, 14], [46, 4]] as A2,
  holdR: [[24, 30], [34, 44]] as A2, reachR: [[32, 10], [58, 16]] as A2, knockR: [[26, -6], [48, -22]] as A2,
};
/** a waiter carrying a tray between two points */
const waiterTray = (id: number, s: SetDef, who: string, A: V3, B: V3, f: number, i: number) => walker(id, s, who, A, B, f, i, "tray", 0.9, "smile");
/** a painter brushing (brush arm swings up and down on threes) */
const painter = (who: string, pos: V3, f: number, i: number, facing = 1): CastPlace => {
  const u = Math.sin(st(f) * 0.45 + i * 2);
  return C(who, pos, pose(null, { expr: "neutral", facing, tilt: 3 * u, armR: [[28 * facing, -4], [(44 + 6 * u) * facing, -24 - 16 * u]], armRFront: true, propR: "brush", propRAng: 0.2 * u, mouth: Math.floor(st(f) / 30 + i) % 3 === 0 ? "wave" : undefined }), { idx: 110 + i });
};
/** a citizen / tourist idling (looks around, small weight shifts) */
const idler = (who: string, pos: V3, f: number, i: number, facing = 1, o: P = {}): CastPlace => {
  const u = Math.sin(st(f) * 0.12 + i * 1.3);
  return C(who, pos, pose(null, { expr: "smile", facing, headTilt: 3 * u, tilt: 1.5 * u, ...o }), { idx: 120 + i });
};
const lerp2 = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
// ---------------- v14 r5 framing helpers (subject first: head width % of the frame, screen x %, eyes ~40% down) ----------------
const HEAD_M = 0.52;
/** a camera on one head: yaw (deg, 0 = camera on +z looking -z, 90 = camera on +x looking -x), head width hw (0..1 of the
 *  frame width), head centre at screen x% xp, lens dy metres above the head (looking slightly down), eyes at ~40% height */
const frameOn = (head: V3, yaw: number, hw: number, xp = 50, fov = 52, dy = 0.2, eyeY = 0.4): CamT => {
  const th = Math.tan((fov * Math.PI) / 360), d = HEAD_M / (hw * 2 * 0.5625 * th), a = (yaw * Math.PI) / 180;
  const bx = Math.sin(a), bz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a);          // back vector and screen-right vector
  const pos: V3 = [head[0] + bx * d, head[1] + dy, head[2] + bz * d];
  const off = ((xp - 50) / 50) * th * 0.5625 * d, vy = (0.5 - eyeY) * 2 * th * d;        // lateral shift of the look, vertical
  return { pos, look: [head[0] - rx * off, head[1] - vy + dy * 0.0, head[2] - rz * off], fov, roll: 0 };
};
/** a camera on two heads A (screen x% xa) and B (screen x% xb), from yaw; the lens height dy above the mean head */
const frameTwo = (A: V3, B: V3, yaw: number, xa: number, xb: number, fov = 52, dy = 0.25, eyeY = 0.42): CamT => {
  const a = (yaw * Math.PI) / 180, rx = Math.cos(a), rz = -Math.sin(a), bx = Math.sin(a), bz = Math.cos(a), th = Math.tan((fov * Math.PI) / 360) * 0.5625;
  // lateral separation of the heads along screen-right, and their depth difference along the view axis
  const sep = (B[0] - A[0]) * rx + (B[2] - A[2]) * rz, ddep = -((B[0] - A[0]) * bx + (B[2] - A[2]) * bz);
  // solve for the depth dA of A so that the screen positions land: xA = 50 + 50*(lA/(th*dA)), xB with dB = dA + ddep
  let lo = 0.6, hi = 30; for (let i = 0; i < 50; i++) { const dA = (lo + hi) / 2, dB = dA + ddep, lA = -((50 - xa) / 50) * th * dA, xbN = 50 + 50 * ((lA + sep) / (th * Math.max(0.2, dB)));
    if ((xbN - xa) / (xb - xa) > 1) lo = dA; else hi = dA; }
  const dA = (lo + hi) / 2, lA = -((50 - xa) / 50) * th * dA;
  const cx = A[0] - rx * lA + bx * dA, cz = A[2] - rz * lA + bz * dA, my = (A[1] + B[1]) / 2;
  const D = Math.max(0.8, dA + ddep / 2), vy = (0.5 - eyeY) * 2 * Math.tan((fov * Math.PI) / 360) * D;
  return { pos: [cx, my + dy, cz], look: [cx - bx * D, my - vy, cz - bz * D], fov, roll: 0 };
};

// ---------------- 2D cartoon effect cards (flat sprites in the 3D scene, plum ink like the characters) ----------------
const INKC = "#241726";
const rnd1 = (i: number, s = 12.9898) => { const x = Math.sin(i * s) * 43758.5453; return x - Math.floor(x); };
/** soft painted dust cloud (ochre, lit top, violet underside), a = opacity 0..1, seed picks the shape */
const dustCard = (key: string, pos: V3, w: number, a: number, seed = 1, rot = 0): FxSpec => ({
  kind: "card", key: "dust" + (seed % 5), pos, w, h: w * 0.72, rot, soft: true, cw: 192, ch: 140, op: Math.max(0, Math.min(1, a)),
  draw: (p) => {
    const g = p.g; g.globalAlpha = 1;
    const blobs: [number, number, number][] = [];
    for (let i = 0; i < 7; i++) blobs.push([36 + 120 * rnd1(i + seed * 7), 52 + 46 * rnd1(i + seed * 3, 78.233), 26 + 22 * rnd1(i + seed, 39.4)]);
    for (const [x, y, r] of blobs) { g.fillStyle = "#b9a48a"; g.beginPath(); g.arc(x, y + 6, r, 0, 6.3); g.fill(); }
    for (const [x, y, r] of blobs) { g.fillStyle = "#e3cfa6"; g.beginPath(); g.arc(x, y, r * 0.92, 0, 6.3); g.fill(); }
    for (const [x, y, r] of blobs) { g.fillStyle = "#f6e8c8"; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.5, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
  },
});
/** v14 5.13 time-jump steam: a soft white cloud card (the yard side of the tea-steam dissolve opens inside it and it clears) */
const steamCard = (key: string, pos: V3, w: number, a: number, seed = 1): FxSpec => ({
  kind: "card", key: "steam" + (seed % 5), pos, w, h: w * 0.8, rot: 0, soft: true, cw: 192, ch: 154, op: Math.max(0, Math.min(1, a)),
  draw: (p) => {
    const g = p.g; g.globalAlpha = 1;
    const blobs: [number, number, number][] = [];
    for (let i = 0; i < 14; i++) blobs.push([20 + 152 * rnd1(i + seed * 7), 22 + 110 * rnd1(i + seed * 3, 78.233), 34 + 26 * rnd1(i + seed, 39.4)]);
    for (const [x, y, r] of blobs) { g.fillStyle = "#cfd6dc"; g.beginPath(); g.arc(x, y + 5, r, 0, 6.3); g.fill(); }
    for (const [x, y, r] of blobs) { g.fillStyle = "#eef2f4"; g.beginPath(); g.arc(x, y, r * 0.9, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
  },
});
/** a trail of dust clouds behind a point moving along dir (dx,dz), growing with age */
const dustTrail = (key: string, base: V3, dir: [number, number], f: number, n = 7, amt = 1, spread = 1): FxSpec[] => {
  const out: FxSpec[] = []; const L = Math.hypot(dir[0], dir[1]) || 1, ux = dir[0] / L, uz = dir[1] / L;
  for (let i = 0; i < n; i++) {
    const age = ((f * 0.9 + i * 9) % (n * 9)) / (n * 9);
    const back = 0.4 + age * 6 * spread, side = (rnd1(i + 3) - 0.5) * 1.6 * age * spread;
    out.push(dustCard(key + i, [base[0] - ux * back - uz * side, 0.35 + age * 1.3, base[2] - uz * back + ux * side], (0.9 + age * 2.6) * spread, amt * (1 - age) ** 0.7 * 0.95, i, age * 0.6));
  }
  return out;
};
/** "Z z z" floating up from a sleeper */
const zzz = (pos: V3, f: number): FxSpec[] => [0, 1, 2].map((i) => {
  const t = ((f + i * 14) % 42) / 42;
  return { kind: "card", key: "zzz" + i + "_" + Math.round(Math.sin(t * Math.PI) * 8), pos: [pos[0] + 0.15 * i + 0.1 * Math.sin(t * 6), pos[1] + 0.2 + t * 0.7, pos[2]], w: 0.18 + 0.1 * i, h: 0.18 + 0.1 * i, cw: 96, ch: 96,
    draw: (p) => { const g = p.g; g.globalAlpha = Math.sin(t * Math.PI); g.font = "900 78px Georgia"; g.lineWidth = 9; g.strokeStyle = INKC; g.fillStyle = "#ffffff"; g.strokeText("Z", 20, 78); g.fillText("Z", 20, 78); g.globalAlpha = 1; } } as FxSpec;
});
/** little stars / birds circling a dizzy head */
const dizzy = (head: V3, f: number, r = 0.32): FxSpec[] => [0, 1, 2, 3].map((i) => {
  const a = f * 0.18 + (i * Math.PI) / 2;
  return { kind: "card", key: "dstar" + (i % 2), pos: [head[0] + Math.cos(a) * r, head[1] + 0.06 * Math.sin(a * 2), head[2] + Math.sin(a) * r * 0.6], w: 0.16, h: 0.16, cw: 64, ch: 64,
    draw: (p) => { const g = p.g; g.fillStyle = i % 2 ? "#ffd84a" : "#ffffff"; g.strokeStyle = INKC; g.lineWidth = 5; g.beginPath();
      for (let k = 0; k < 10; k++) { const rr = k % 2 ? 12 : 28, aa = (k * Math.PI) / 5 - Math.PI / 2; g.lineTo(32 + Math.cos(aa) * rr, 32 + Math.sin(aa) * rr); } g.closePath(); g.fill(); g.stroke(); } } as FxSpec;
});
/** speed lines streaming behind a runner (screen-facing cards) */
const speedLines = (pos: V3, f: number, n = 5, len = 1.1, back: [number, number] = [-1, 0]): FxSpec[] => {
  const out: FxSpec[] = [];
  for (let i = 0; i < n; i++) {
    const y = 0.5 + 1.2 * rnd1(i + 11), off = ((f * 0.35 + i * 0.37) % 1);
    out.push({ kind: "card", key: "spd" + (i % 3), pos: [pos[0] + back[0] * (0.5 + off * len), pos[1] + y, pos[2] + back[1] * (0.5 + off * len)], w: 0.7, h: 0.07, cw: 160, ch: 16,
      draw: (p) => { const g = p.g; const gr = g.createLinearGradient(0, 0, 160, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,0.95)"); g.fillStyle = gr; g.beginPath(); g.roundRect(0, 4, 160, 8, 4); g.fill(); } });
  }
  return out;
};
/** a 4-point sparkle that pops and fades (age in frames) */
const sparkle = (key: string, pos: V3, age: number, size = 0.3, col = "#fff6c8"): FxSpec | null => {
  if (age < 0 || age > 14) return null;
  const k = Math.sin((age / 14) * Math.PI);
  return { kind: "card", key: "spk" + key, pos, w: size * k, h: size * k, rot: age * 0.08, soft: true, cw: 96, ch: 96,
    draw: (p) => { const g = p.g; g.fillStyle = col; g.beginPath(); g.moveTo(48, 0); g.quadraticCurveTo(54, 42, 96, 48); g.quadraticCurveTo(54, 54, 48, 96); g.quadraticCurveTo(42, 54, 0, 48); g.quadraticCurveTo(42, 42, 48, 0); g.fill(); } };
};
/** wavy "growl" / "steam" lines (3 short squiggles) */
const squiggles = (key: string, pos: V3, f: number, col = "#ffffff", s = 0.28): FxSpec => ({
  kind: "card", key: "sq" + key + (Math.floor(f / 3) % 3), pos, w: s, h: s, cw: 96, ch: 96,
  draw: (p) => { const g = p.g; g.strokeStyle = INKC; g.lineCap = "round";
    for (let i = 0; i < 3; i++) { const ph0 = (Math.floor(f / 3) % 3) * 0.8 + i; g.lineWidth = 11; g.beginPath(); for (let y = 10; y <= 86; y += 4) g.lineTo(22 + i * 26 + 7 * Math.sin(y * 0.12 + ph0), y); g.stroke();
      g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); for (let y = 10; y <= 86; y += 4) g.lineTo(22 + i * 26 + 7 * Math.sin(y * 0.12 + ph0), y); g.stroke(); g.strokeStyle = INKC; } },
});
/** "seeing things": candy-coloured swirls, stars and a smiling sun floating round the head */
const visions = (head: V3, f: number): FxSpec[] => {
  const out: FxSpec[] = [];
  const kinds = ["swirl", "sun", "swirl", "star", "fish"];
  kinds.forEach((kd, i) => {
    const a = f * 0.07 + (i * 2 * Math.PI) / kinds.length, r = 0.55 + 0.08 * Math.sin(f * 0.1 + i);
    const pos: V3 = [head[0] + Math.cos(a) * r, head[1] + 0.25 + 0.2 * Math.sin(a * 1.5), head[2] + Math.sin(a) * r * 0.5];
    out.push({ kind: "card", key: "vis" + kd + i, pos, w: 0.26, h: 0.26, rot: kd === "swirl" ? f * 0.15 : 0.15 * Math.sin(f * 0.2 + i), cw: 96, ch: 96,
      draw: (p) => {
        const g = p.g; g.strokeStyle = INKC; g.lineWidth = 6;
        const cols = ["#ff7ab6", "#7ad8ff", "#ffd84a", "#9cff7a", "#c69cff"];
        if (kd === "swirl") { g.lineWidth = 9; g.beginPath(); for (let t = 0; t < 14; t += 0.2) g.lineTo(48 + Math.cos(t) * t * 2.8, 48 + Math.sin(t) * t * 2.8); g.stroke(); g.strokeStyle = cols[i]; g.lineWidth = 5; g.beginPath(); for (let t = 0; t < 14; t += 0.2) g.lineTo(48 + Math.cos(t) * t * 2.8, 48 + Math.sin(t) * t * 2.8); g.stroke(); }
        else if (kd === "sun") { g.fillStyle = "#ffd84a"; for (let k = 0; k < 8; k++) { const aa = (k * Math.PI) / 4; g.beginPath(); g.moveTo(48 + Math.cos(aa) * 28, 48 + Math.sin(aa) * 28); g.lineTo(48 + Math.cos(aa + 0.2) * 44, 48 + Math.sin(aa + 0.2) * 44); g.lineTo(48 + Math.cos(aa - 0.2) * 44, 48 + Math.sin(aa - 0.2) * 44); g.closePath(); g.fill(); g.stroke(); }
          g.beginPath(); g.arc(48, 48, 26, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = INKC; g.beginPath(); g.arc(40, 44, 3, 0, 6.3); g.arc(56, 44, 3, 0, 6.3); g.fill(); g.beginPath(); g.arc(48, 52, 10, 0.2, 2.9); g.stroke(); }
        else if (kd === "star") { g.fillStyle = cols[i]; g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 16 : 40, aa = (k * Math.PI) / 5 - Math.PI / 2; g.lineTo(48 + Math.cos(aa) * rr, 48 + Math.sin(aa) * rr); } g.closePath(); g.fill(); g.stroke(); }
        else { g.fillStyle = "#ff9d4a"; g.beginPath(); g.ellipse(42, 48, 28, 18, 0, 0, 6.3); g.fill(); g.stroke(); g.beginPath(); g.moveTo(68, 48); g.lineTo(90, 32); g.lineTo(90, 64); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INKC; g.beginPath(); g.arc(30, 44, 4, 0, 6.3); g.fill(); }
      } } as FxSpec);
  });
  return out;
};
/** a soft round glow burst (payoff light, lamp flare), k = 0..1 */
const glowBurst = (key: string, pos: V3, size: number, k: number, col = "255,226,140"): FxSpec => ({
  kind: "card", key: "glow" + key + "_" + Math.round(Math.max(0, Math.min(1, k)) * 20), pos, w: size, h: size, soft: true, cw: 128, ch: 128,
  draw: (p) => { const g = p.g; const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, `rgba(${col},${0.9 * k})`); gr.addColorStop(0.5, `rgba(${col},${0.35 * k})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); },
});
/** an "!" pop over a head */
const bang = (pos: V3, age: number): FxSpec | null => {
  if (age < 0 || age > 24) return null;
  const k = Math.min(1, age / 4) * (age > 18 ? (24 - age) / 6 : 1);
  return { kind: "card", key: "bang", pos: [pos[0], pos[1] + 0.05 * Math.min(1, age / 4), pos[2]], w: 0.24 * k, h: 0.36 * k, cw: 64, ch: 96,
    draw: (p) => { const g = p.g; g.font = "900 92px Georgia"; g.lineWidth = 12; g.strokeStyle = INKC; g.fillStyle = "#ff5a36"; g.strokeText("!", 16, 86); g.fillText("!", 16, 86); } };
};
/** r20: a cartoon stream of ale from a jug (top) into a mug (bottom): amber band, plum ink, a wobble */
const aleStream = (key: string, top: V3, bot: V3, f: number): FxSpec => ({
  kind: "card", key: "ale" + key + (f % 3), pos: [(top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2, (top[2] + bot[2]) / 2], w: 0.07, h: Math.abs(top[1] - bot[1]), cw: 48, ch: 160,
  draw: (p) => { const g = p.g, ph = (f % 3) * 2.1; const path = () => { g.beginPath(); for (let y = 0; y <= 160; y += 8) g.lineTo(24 + (6 + y * 0.02) * Math.sin(y * 0.06 + ph) * 0.5, y); };
    g.lineCap = "round"; g.strokeStyle = INKC; g.lineWidth = 17; path(); g.stroke(); g.strokeStyle = "#e0a238"; g.lineWidth = 11; path(); g.stroke(); g.strokeStyle = "#ffe08a"; g.lineWidth = 3; g.beginPath(); for (let y = 8; y <= 150; y += 8) g.lineTo(21 + 3 * Math.sin(y * 0.06 + ph), y); g.stroke(); },
});
const fxs = (...xs: (FxSpec | (FxSpec | null)[] | null | undefined | false)[]): FxSpec[] => xs.flatMap((x) => (!x ? [] : Array.isArray(x) ? x : [x])).filter((x): x is FxSpec => !!x);

// ---------------- smooth acting (user rule after "Potatoes Stolen", supersedes v10.8 B2 "instant swaps") ----------------
// FACES never jump: every expression change is a 6-frame transition that LANDS on the beat (put the beat 0-3 f before
// its word): brows glide, the eyes swap inside a blink (half / shut / half), the mouth passes through an in-between
// shape, and the head gives a small take. Opposite moods (sad <-> happy, angry <-> smug) route through a 4-frame
// "realising" face (open eyes, raised brows, small mouth) over 10 frames, so a sad face never sits next to a happy one.
// BODIES move like people: smootherstep easing (no overshoot, no squash), the head leads (2 f early), the torso follows,
// the arms trail (1 f late, 3 f longer) and swing on arcs around the shoulder and elbow instead of sliding in straight
// lines. Discrete fields (mode, props) switch when the arm blend is half-way.
import { ACT } from "./acting";
import { faceOf, strideM, sitLegFor, shoulderOf, headOf, seatHeight } from "./fig";
import type { Look } from "./fig";
import { CAST as CASTS_T } from "./casts";
import WORDS from "./words.json";
const HANG = (side: number): [[number, number], [number, number]] => [[side * 30, 45], [side * 33, 96]];
/** reference ease: symmetric smootherstep (eases in and out, no overshoot) */
const glide = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const gl = (f: number, a: number, d: number) => glide((f - a) / Math.max(1, d));
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
/** mood of each face: +1 pleased, -1 upset, 0 neutral */
const VAL: Record<string, number> = {
  grin: 1, laugh: 1, relief: 1, relief_open: 1, smile: 1, smile_closed: 1, lick: 1, smug: 1, eureka: 1, sly: 1, joy: 1, guffaw: 1, beam: 1, proud: 1, pitch: 1,
  stern: -1, nervous: -1, shock: -1, dazed: -1, pained: -1, dismay: -1, sheepish: -1, strain: -1, angry: -1, cold: -1, gulp: -1, wired: -1, dead: -1,
  yikes: -1, aghast: -1, green: -1, dizzy: -1,
};
const OPEN: Record<string, number> = { dash: 0, smirk: 0.05, frown: 0.05, wave: 0.1, smile: 0.2, lick: 0.2, o: 0.4, smileWide: 0.4, content: 0.15, flat: 0,
  grin: 0.55, teeth: 0.5, beam: 0.6, O: 0.9, laugh: 0.9, guffaw: 1, teethWide: 0.6, queasy: 0.1, puff: 0, tongue: 0.4 };
/** an in-between mouth: half-way open, in the mood of the face it is heading to */
const midMouth = (ma: string, mb: string, vb: number) => {
  const o = ((OPEN[ma] ?? 0.2) + (OPEN[mb] ?? 0.2)) / 2;
  return vb > 0 ? (o < 0.25 ? "smile" : o < 0.6 ? "smileWide" : "grin") : vb < 0 ? (o < 0.25 ? "wave" : "o") : o < 0.3 ? "dash" : "o";
};
const BRIDGE_BROW: [number, number] = [-5, -4];
const lerpB = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
type FaceState = { expr?: Face; brow?: [number, number]; swapLid?: number; mouthX?: string; headTake?: number };
/** the face at frame f for a swap from A to B landing on frame s */
const faceSwap = (f: number, A: Face, B: Face, s: number, room = 99): FaceState | null => {
  if (A === B) return null;
  // opposite moods need about 12 f since the last face change for the "realising" in-between; closer beats use a blink swap
  const FA = faceOf(A), FB = faceOf(B), va = VAL[A] ?? 0, vb = VAL[B] ?? 0, flip = va * vb < 0 && room >= 12;
  const lid = (c: number) => (f === c - 1 || f === c + 1 ? 0.5 : f === c ? 1 : 0); // a 3-frame blink centred on c
  // brows never move more than ~2.4 units a frame: big differences (shock -> angry) glide longer
  const bd = (a: [number, number], b: [number, number]) => Math.max(6, Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) * 0.82));
  if (!flip) {
    const d = bd(FA.brow, FB.brow);
    if (f < s - 4 || f > Math.max(s + 2, s - 4 + d)) return null;
    const st: FaceState = { expr: f < s - 1 ? A : B, brow: lerpB(FA.brow, FB.brow, gl(f, s - 4, d)), swapLid: lid(s - 1), headTake: 2.5 * bump((f - (s - 4)) / 7) };
    if (f === s - 2 || f === s - 1) st.mouthX = va * vb < 0 ? "dash" : midMouth(FA.mouth, FB.mouth, vb);
    return st;
  }
  // opposite moods: A -> blink -> "realising" face (open eyes, raised brows, small mouth) -> half-lid -> B
  const d1 = bd(FA.brow, BRIDGE_BROW), d2 = bd(BRIDGE_BROW, FB.brow), a0 = s - 7 - d1;
  if (f < Math.min(s - 10, a0) || f > Math.max(s + 2, s - 3 + d2)) return null;
  const st: FaceState = { swapLid: Math.max(lid(s - 7), f === s - 1 ? 0.5 : 0), headTake: 4 * bump((f - (s - 10)) / 13) };
  if (f < s - 7) { st.expr = A; st.brow = lerpB(FA.brow, BRIDGE_BROW, gl(f, a0, d1)); }
  else if (f < s) { st.expr = "neutral"; st.brow = f < s - 3 ? BRIDGE_BROW : lerpB(BRIDGE_BROW, FB.brow, gl(f, s - 3, d2)); st.mouthX = vb > 0 ? "o" : "dash"; }
  else { st.expr = B; st.brow = lerpB(BRIDGE_BROW, FB.brow, gl(f, s - 3, d2)); }
  return st;
};
/** polar blend of an arm (elbow around the shoulder, hand around the elbow): limbs swing on arcs */
const arcArm = (A: number[][], B: number[][], k: number): [[number, number], [number, number]] => {
  const pol = (x: number, y: number) => [Math.hypot(x, y), Math.atan2(y, x)];
  const ang = (a: number, b: number) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  const [ra, ta] = pol(A[0][0], A[0][1]), [rb, tb] = pol(B[0][0], B[0][1]);
  const [ha, hta] = pol(A[1][0] - A[0][0], A[1][1] - A[0][1]), [hb, htb] = pol(B[1][0] - B[0][0], B[1][1] - B[0][1]);
  const r = lerp(ra, rb, k), t = ang(ta, tb), e: [number, number] = [r * Math.cos(t), r * Math.sin(t)];
  const hr = lerp(ha, hb, k), ht = ang(hta, htb);
  return [e, [e[0] + hr * Math.cos(ht), e[1] + hr * Math.sin(ht)]];
};
const NUMS = /^(shake|feetUp|squash|sweat|tilt|headTilt|headBack|lift|monoclePop|wet|look|propK|propRAng|propLAng|hatLift)$/;
const HEAD = /^(look|headTilt|headBack|hatLift)$/, LIMB = /^(armR|armL|propK|propRAng|propLAng)$/;
/** per-part blend: head leads by 2 f, torso on the beat, arms 1 f late and 3 f longer (overlapping action) */
/** v20/v21 (boards BA, BC3): deliberate moves overshoot a little and settle (no pose snaps): smootherstep plus a late
 *  bump that peaks ~3-5 % past the target near the end of the blend and returns to exactly 1 at its end */
const osE = (u: number, amp: number) => { const x = clamp01(u), w = clamp01((x - 0.6) / 0.4); return glide(x) + (x < 1 ? amp * Math.sin(Math.PI * w) ** 2 : 0); };
const OS_ARM = 0.12, OS_BODY = 0.07;
const mixO = (a: P, b: P, f: number, s = 0, bl = 1): P => {
  const uH = (f - (s - 2)) / Math.max(1, bl), uT = (f - s) / Math.max(1, bl), uA = (f - (s + 1)) / Math.max(1, bl + 3);
  const kH = gl(f, s - 2, bl), kT = gl(f, s, bl), kA = gl(f, s + 1, bl + 3);
  const big = bl >= 6;   // only real moves overshoot (snaps and face-only beats stay clean)
  const kAo = big ? osE(uA, OS_ARM) : kA, kTo = big ? osE(uT, OS_BODY) : kT, kHo = big ? osE(uH, OS_BODY) : kH;
  if (uA >= 1 && uH >= 1) return { ...b };
  const o: Record<string, unknown> = { ...b };
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    const va = (a as Record<string, unknown>)[key], vb = (b as Record<string, unknown>)[key];
    const arm = key === "armR" || key === "armL";
    const osk = /^(tilt|headTilt|headBack|lean)$/.test(key);
    const k = arm ? kAo : osk ? (HEAD.test(key) ? kHo : kTo) : HEAD.test(key) ? kH : LIMB.test(key) ? kA : kT;
    const side = key === "armR" ? 1 : -1;
    const A = arm ? (va ?? HANG(side)) : va, B = arm ? (vb ?? HANG(side)) : vb;
    if (arm && Array.isArray(A) && Array.isArray(B)) o[key] = uA >= 1 ? B : k <= 0 ? A : arcArm(A as number[][], B as number[][], k);
    else if (typeof va === "number" && typeof vb === "number" && key !== "facing") o[key] = lerp(va, vb, k);
    else if (typeof va === "number" && vb === undefined && NUMS.test(key)) o[key] = lerp(va, 0, k);
    else if (va === undefined && typeof vb === "number" && NUMS.test(key)) o[key] = lerp(0, vb, k);
    else if (key === "expr" || key === "mouth") o[key] = vb;
    else if (key === "facing") o[key] = typeof va === "number" && typeof vb === "number" ? lerp(va, vb, kH) : kH < 0.5 ? va : vb; // v20: the turn is animated on the rig (no flip)
    else o[key] = kA < 0.5 ? va : vb;
  }
  return o as P;
};
/** a pose timeline: beats [frame, pose(, blend)]; bodies blend per part, faces swap through a short transition */
type Beat = [number, P] | [number, P, number];
const flow = (f: number, beats: Beat[], blend = 8): FigOpts => {
  let i = 0;
  for (let j = 0; j < beats.length; j++) if (f >= beats[j][0]) i = j;
  if (f < beats[0][0]) i = 0;
  const cur = beats[i][1];
  // each beat blends from wherever the previous blend had got to (no jump when beats overlap)
  const stateAt = (j: number, g: number): P => (j === 0 ? { ...beats[0][1] } : mixO(stateAt(j - 1, beats[j][0]), beats[j][1], g, beats[j][0], beats[j][2] ?? blend));
  let m: P = stateAt(i, f);
  const nx = beats[i + 1]; // the head leads into the coming beat
  if (nx && f >= nx[0] - 2) m = mixO(m, nx[1], f, nx[0], nx[2] ?? blend);
  // faces: the transition into the next beat starts before it, the one from the last beat ends after it
  const exprAt = (j: number): Face => { for (let q = j; q >= 0; q--) if (beats[q][1].expr) return beats[q][1].expr as Face; return "neutral"; };
  let fs: FaceState | null = null;
  for (const j of [i + 1, i]) if (j > 0 && j < beats.length && !fs) fs = faceSwap(f, exprAt(j - 1), exprAt(j), beats[j][0], beats[j][0] - beats[j - 1][0]);
  const out: P = { ...m, expr: exprAt(i), mouth: cur.mouth };
  if (fs) {
    if (fs.expr) out.expr = fs.expr;
    if (fs.brow) out.brow = fs.brow;
    if (fs.swapLid) out.swapLid = fs.swapLid;
    if (fs.mouthX && !cur.mouth) out.mouthX = fs.mouthX;
    if (fs.headTake) out.headTilt = ((out.headTilt as number) ?? 0) + fs.headTake * ((((out.facing as number) ?? 1) >= 0) ? 1 : -1);
  }
  return pose(null, out);
};
/** speech accents: a small head nod (2-3 deg, 7 f) on each word onset inside [a, b) - add it to headTilt of the speaker */
const WF = (WORDS as { w: string; s: number }[]).map((w) => Math.round(w.s * 30));
const talkNod = (f: number, a: number, b: number, amp = 2.5) => {
  let n = 0;
  WF.forEach((o, i) => { if (o >= a && o < b && /[A-Z!?,.]/.test((WORDS as { w: string }[])[i].w)) n += (i % 2 ? 1 : -1) * amp * bump((f - o + 2) / 8); });
  return n;
};
/** walking speed helper: stride card moves ~0.52 m per phase unit for the boss */
const walkPh = (dist: number, k = 0.52) => ((dist / k) % 1 + 1) % 1;
/** position along a polyline by fraction u (0..1) */
const polyAt = (pts: V3[], u: number): { p: V3; d: [number, number] } => {
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const s = clamp01(u) * L[L.length - 1];
  for (let i = 1; i < pts.length; i++) if (s <= L[i] || i === pts.length - 1) { const k = clamp01((s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1])); return { p: lerp3(pts[i - 1], pts[i], k), d: [pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]] }; }
  return { p: pts[0], d: [0, 1] };
};
const polyLen = (pts: V3[]) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); return L; };
/** a walk along a polyline between frames a and b (eased start/stop), returning position, screen facing, walk phase */
const walkPath = (id: number, s: SetDef, pts: V3[], f: number, a: number, b: number) => {
  const u = sm(f, a, b), w = polyAt(pts, u), dist = u * polyLen(pts), moving = f > a && f < b;
  return { p: w.p, facing: Math.sign(screenSide(id, s, f, w.d[0], w.d[1])) || 1, phase: walkPh(dist), moving };   // walkers stay in profile-3/4
};
void ACT; void talkNod;

// =====================================================================================================================
// shared staging helpers (marks, laughs, arm presets, glides, focus).
const MK = (s: SetDef, k: string): V3 => (s.marks[k] ?? [0, 0, 0]) as V3;
const add3 = (a: V3, dx: number, dy: number, dz: number): V3 => [a[0] + dx, a[1] + dy, a[2] + dz];
const CAGE = "#f2c230";
/** a laugh that shakes the body (phase advances ~2.5 shakes a second), head back */
const laughP = (f: number, a: number, i: number): P => ({ expr: i % 2 ? "guffaw" : "mock", shake: 1, phase: (f - a) / 12 + i * 0.3, headBack: 0.5, tilt: -4 + 2 * Math.sin((f - a) * 0.7 + i) });
/** arm presets (shoulder-relative elbow, hand) */
const AR = {
  liftR: [[22, -2], [30, -26]] as A2, liftHiR: [[22, -10], [34, -38]] as A2, pointR: [[28, -6], [56, -12]] as A2, crankR: [[24, -8], [46, -30]] as A2,
  carryR: [[24, 26], [12, 40]] as A2, holdR: [[20, 14], [30, 2]] as A2, shrugR: [[30, 4], [40, -10]] as A2, shrugL: [[-30, 4], [-40, -10]] as A2,
  downR: [[18, 26], [30, 40]] as A2, slapR: [[26, 6], [44, 10]] as A2, hipR: [[26, 14], [10, 26]] as A2, hipL: [[-26, 14], [-10, 26]] as A2,
  tipHatR: [[22, -18], [8, -54]] as A2, waveR: [[26, -16], [40, -46]] as A2, stampUp: [[22, -16], [26, -46]] as A2, stampDown: [[24, 6], [30, 20]] as A2,
};
/** an illustration card (mini animation) that pops in with a 6 f ease and fades out; draw() gets the 2D context */
const popCard = (key: string, pos: V3, w: number, h: number, f: number, a: number, b: number, draw: (g: CanvasRenderingContext2D, k: number) => void, cw = 512, ch = 512): FxSpec | null => {
  if (f < a || f > b) return null;
  const kin = sm(f, a, a + 6), kout = 1 - sm(f, b - 6, b), k = Math.min(kin, kout), q = Math.round(k * 10) / 10;
  return { kind: "card", key: key + "_" + q + "_" + Math.floor((f - a) / 3), pos, w: w * (0.7 + 0.3 * kin), h: h * (0.7 + 0.3 * kin), flat: false, cw, ch,
    draw: (p) => { const g = p.g; g.globalAlpha = k; draw(g, (f - a) / Math.max(1, b - a)); g.globalAlpha = 1; } };
};
const inkRound = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, lw = 10) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INKC; g.stroke();
};
/** v10.9 glide (one move, 18-40 f): from the previous framing frozen at f0 to `to` (whose own creep starts at f1), eased over
 *  [f0, f1]. `lift` (m) arcs the path up and `bulge` (world m) sideways, both peaking mid-move; `yLead` 0..1 makes the
 *  height arrive early (to clear a fence or rail right next to the start). Used as K(f0, glideTo(...), 1). */
const glideTo = (from: (f: number) => Shot, f0: number, to: (f: number) => Shot, f1: number, lift = 0, bulge: V3 = [0, 0, 0], yLead = 0, lookLead = 0) => (f: number): Shot => {
  const a = from(f0), b = to(f), k = sm(f, f0, f1), ky = yLead ? sm(f, f0, f0 + (f1 - f0) * (1 - yLead)) : k, kl = lookLead ? sm(f, f0, f0 + (f1 - f0) * (1 - lookLead)) : k, s = Math.sin(Math.PI * k);
  return { pos: [lerp(a.pos[0], b.pos[0], k) + bulge[0] * s, lerp(a.pos[1], b.pos[1], ky) + (lift + bulge[1]) * s, lerp(a.pos[2], b.pos[2], k) + bulge[2] * s],
    look: lerp3(a.look, b.look, kl), fov: lerp(a.fov ?? 40, b.fov ?? 40, k), roll: 0 };
};
/** a world point `dist` m in front of the shot's camera, shifted dx right / dy up (m) in screen space (cards that must stay in frame) */
const camPt = (id: number, s: SetDef, f: number, dist: number, dx = 0, dy = 0): V3 => {
  const c = camAt(id, s, f), d = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
  const fw = [d[0] / L, d[1] / L, d[2] / L], rl = Math.hypot(fw[0], fw[2]) || 1, rt = [-fw[2] / rl, 0, fw[0] / rl];
  return [c.pos[0] + fw[0] * dist + rt[0] * dx, c.pos[1] + fw[1] * dist + dy, c.pos[2] + fw[2] * dist + rt[2] * dx];
};
/** FOCUS (remake 2026-11-06, references: depth report on 539 frames of 20 reference Shorts, boards G, T, V, W, X, Y).
 *  The references never pull focus inside a held shot. Focus sits on the subject's eyes, or on the story object in an insert,
 *  and it only moves while the camera moves (a glide or a push) or at a cut. So `follow` lists [frame the focus ARRIVES,
 *  target, frames it takes] and each change is timed to ride an existing camera move. Targets may be functions of the
 *  frame (a walking subject). */
type FT = V3 | ((f: number) => V3);
const follow = (f: number, pulls: ([number, FT] | [number, FT, number])[]): V3 => {
  const at = (x: FT) => (typeof x === "function" ? x(f) : x);
  let i = 0; for (let j = 1; j < pulls.length; j++) if (f >= pulls[j][0] - (pulls[j][2] ?? 1)) i = j;
  if (i === 0) return at(pulls[0][1]);
  const d = pulls[i][2] ?? 1;
  return lerp3(at(pulls[i - 1][1]), at(pulls[i][1]), glide((f - (pulls[i][0] - d)) / d));
};
/** reference blur levels (radius at infinity, px at 1080x1920): inserts / CU / MS 12-14, full shots 8, wides 5 */
// 2026-11-20 (user: "the video itself should be visible and not really blurry"): Rick's frames are sharp front to back except a light
// softness behind close-ups and inserts; blur radii cut to about half (inserts 7, CU 5, MS 2.5, full 1.5, wide 0 = off)
const DOF_INSERT = 7, DOF_CU = 5, DOF_MS = 2.5, DOF_FS = 1.5, DOF_WS = 0;
/** an illustration card placed just in front of the focus plane (0.9 x the subject's distance), scaled so it keeps the
 *  size it had at `dist0` m: with the reference DOF levels the card stays sharp instead of blurring as a near object */
const cardNearFocus = (id: number, s: SetDef, f: number, subj: V3, dist0: number, dx: number, dy: number) => {
  const c = camAt(id, s, f), d = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
  const D = 0.9 * Math.max(1, ((subj[0] - c.pos[0]) * d[0] + (subj[1] - c.pos[1]) * d[1] + (subj[2] - c.pos[2]) * d[2]) / L), k = D / dist0;
  return { pos: camPt(id, s, f, D, dx * k, dy * k), k };
};
// Shared shot helpers (from the crumple-zone video): talk mouths for quoted lines, lens keys, splash / clang cards, inRoom.
import TALKJ from "./talk.json";
import type { Pen } from "./toon";
const TJ = TALKJ as unknown as { talk: Record<string, string>; stress: number[] };
const mx = (a: A2, d: number): A2 => [[a[0][0] * d, a[0][1]], [a[1][0] * d, a[1][1]]];
const lip = (f: number) => TJ.talk[String(Math.round(f))] as MouthK | undefined;
const stressK = (f: number) => { let k = 0; for (const s of TJ.stress) k = Math.max(k, bump((f - s + 1) / 9)); return k; };
/** a speaking pose on a quoted line: talk mouth, 1-3 deg head bob, brows up on the stressed syllables */
const speak = (f: number, a: number, b: number, o: P): P => {
  if (f < a || f >= b) return o;
  const k = stressK(f), F0 = faceOf((o.expr as Face) ?? "neutral");
  const sign = (TJ.stress.findIndex((s) => s > f) % 2) ? 1 : -1;
  const m0 = lip(f) ?? "tClosed", happy = ["mock", "guffaw", "laugh", "joy", "beam", "grin", "scheme", "smug", "tacheUp", "smile", "smile_closed", "proud"].includes(o.expr as string);
  return { ...o, mouth: happy && m0 === "tClosed" ? "tSmile" : m0, headTilt: ((o.headTilt as number) ?? 0) + 2.6 * k * sign, brow: [F0.brow[0] - 3.5 * k, F0.brow[1] - 3.5 * k] as [number, number] };
};
const lens3 = (pts: [number, number, number?][]) => { for (const [f, c, d] of pts) lens(f, c, d ?? 1); };
/** water splash: a crown of droplets + a sheet, age in frames (0..16) */
const splash = (key: string, pos: V3, age: number, s = 1): FxSpec[] => {
  if (age < 0 || age > 18) return [];
  const out: FxSpec[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3, sp = 0.05 + 0.045 * age, up = 0.09 * age - 0.006 * age * age;
    out.push({ kind: "card", key: "drop" + (i % 3), pos: [pos[0] + Math.cos(a) * sp * s, pos[1] + up * s * (0.6 + 0.4 * Math.sin(a + 1)), pos[2] + Math.sin(a) * sp * s * 0.5], w: 0.1 * s, h: 0.13 * s, cw: 48, ch: 64,
      draw: (p) => { const g = p.g; g.fillStyle = "#bfe8ff"; g.strokeStyle = INKC; g.lineWidth = 5; g.beginPath(); g.moveTo(24, 4); g.quadraticCurveTo(44, 38, 24, 58); g.quadraticCurveTo(4, 38, 24, 4); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(18, 36, 5, 0, 6.3); g.fill(); } });
  }
  if (age < 9) out.push({ kind: "card", key: "sheet" + Math.min(4, Math.floor(age / 2)), pos: [pos[0], pos[1] + 0.05, pos[2] + 0.05], w: (0.3 + 0.06 * age) * s, h: (0.24 + 0.04 * age) * s, soft: true, cw: 128, ch: 96,
    draw: (p) => { const g = p.g; g.globalAlpha = 1 - age / 9; g.fillStyle = "rgba(190,232,255,0.85)"; g.beginPath(); g.ellipse(64, 54, 58, 38, 0, 0, 6.3); g.fill(); g.globalAlpha = 1; } });
  return out;
};
/** a CLANG burst on metal: a white star + 4 spark lines, age 0..10 */
const clang = (key: string, pos: V3, age: number, s = 0.5): FxSpec | null => {
  if (age < 0 || age > 10) return null;
  const k = Math.sin((age / 10) * Math.PI);
  return { kind: "card", key: "clang" + key + Math.round(k * 5), pos, w: s * (0.6 + 0.6 * k), h: s * (0.6 + 0.6 * k), cw: 128, ch: 128,
    draw: (p) => { const g = p.g; const star = (n: number, ri: number, ro: number, rot: number) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + rot, r = i % 2 ? ri : ro; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); };
      /* r25: two-tone burst (orange rim, pale core) with a soft glow: it read as a flat white cut-out */
      const gl = g.createRadialGradient(64, 64, 8, 64, 64, 62); gl.addColorStop(0, "rgba(255,236,170,0.55)"); gl.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gl; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = INKC; g.lineWidth = 6; g.fillStyle = "#ffa83a"; star(8, 24, 60, 0); g.fill(); g.stroke(); g.fillStyle = "#fff4c0"; star(8, 12, 34, 0.2); g.fill(); } };
};

/** keep a fitted camera inside the room: slide it toward its aim point until it is inside [x0,x1]x[z0,z1] (and below
 *  y1), widening the lens so the framing keeps its size (max 72 deg). `no` boxes [x0,x1,z0,z1] are solid blocks to keep out of. */
type Room = { x0: number; x1: number; z0: number; z1: number; y1?: number; no?: [number, number, number, number][] };
const inRoom = (c: { pos: V3; look: V3; fov: number }, r: Room): { pos: V3; look: V3; fov: number } => {
  const ok = (p: V3) => p[0] > r.x0 && p[0] < r.x1 && p[2] > r.z0 && p[2] < r.z1 && p[1] < (r.y1 ?? 99) && !(r.no ?? []).some(([a, b, c2, d]) => p[0] > a && p[0] < b && p[2] > c2 && p[2] < d);
  if (ok(c.pos)) return c;
  const D0 = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);
  let k = 1; for (let i = 0; i < 60 && !ok(lerp3(c.look, c.pos, k)); i++) k *= 0.96;
  const fov = Math.min(72, (360 / Math.PI) * Math.atan(Math.tan((c.fov * Math.PI) / 360) / Math.max(0.05, k)));
  return { pos: lerp3(c.look, c.pos, k), look: c.look, fov };
};
// =====================================================================================================================
// "He Set the Ice Cream on Fire and It Didn't Melt" (2026-11-27), master prompt v33. One connected set (bistro): the
// restaurant (kitchen + dining room), the snowy street out front and the cutaway inside the dessert.
// Hard cuts: 60 (the flash-forward), 139 (back to the story, outside), 960 (kitchen -> the critic's table), 1517 (the
// comparison outside). Everything else is one camera move: through the window (268), the swing door (365), into the
// meringue (1271, a matched white switch), back in through the window (1615).
// The story state (dessert, peel, bucket, door, smoke, flames, chalk) is ONE function of the frame (CTL), so nothing
// jumps at a shot change (11r). Staging: the oven mouth faces +z; the kid works the peel from its east side; the chef
// watches from the west (CH_W); the dishwasher parks by the bench (DISH_SPOT). In the dining room the critic sits on the
// west side of T1 facing east, the kid serves from the east side (KID_T), the framed TOO WET review hangs behind them.
type Cam = { pos: V3; look: V3; fov: number; roll: number };
const cam3 = (pos: V3, look: V3, fov: number): Cam => ({ pos, look, fov, roll: 0 });
const KID = "bsKid", CHEF = "bsChefS", CRIT = "bsCritic", WAIT = "bsWaiter", DISH = "bsDish", COOK1 = "bsCook1", COOK2 = "bsCook2";
const PASS1 = "bsDiner3", DIN1 = "bsDiner1", DIN2 = "bsDiner2", DIN4 = "bsDiner4";
const glideF = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const eIn = (x: number) => clamp01(x) ** 2, eOut = (x: number) => 1 - (1 - clamp01(x)) ** 2;
const crPt = (pts: V3[], u: number): V3 => {
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]) || 1e-6), T = L.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, u)) * T, i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; }
  const t = Math.min(1, d / L[i]), p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
  return [0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t)) as V3;
};
/** a walk through waypoints (Catmull-Rom, chord-timed), eased with smootherstep between frames a and b */
const pathAt = (pts: V3[], f: number, a: number, b: number) => crPt(pts, glideF((f - a) / (b - a)));
/** the walking direction (unit, xz) along such a path */
const pathDir = (pts: V3[], f: number, a: number, b: number): V3 => {
  const g = Math.min(b - 0.5, Math.max(a + 0.5, f)), p = pathAt(pts, g + 0.5, a, b), q = pathAt(pts, g - 0.5, a, b);
  let dx = p[0] - q[0], dz = p[2] - q[2], n = Math.hypot(dx, dz);
  if (n < 1e-5) { const m = pts.length; dx = pts[m - 1][0] - pts[m - 2][0]; dz = pts[m - 1][2] - pts[m - 2][2]; n = Math.hypot(dx, dz) || 1; }
  return [dx / n, 0, dz / n];
};
const crMoveG = (from: (f: number) => Shot, a: number, to: (f: number) => Shot, b: number, W: V3[], Lk: V3[]) => (f: number): Shot => {
  const s0 = from(a), e = to(f), u = glideF((f - a) / (b - a));
  return { pos: crPt([s0.pos, ...W, e.pos], u), look: crPt([s0.look, ...Lk, e.look], u), fov: lerp(s0.fov ?? 40, e.fov ?? 40, u), roll: 0 };
};
/** straight moves that carry on through glass or a doorway at full speed: eased in to the crossing, eased out after it */
const moveIn = (from: (f: number) => Shot, a: number, to: Shot, b: number) => (f: number): Shot => {
  const s0 = from(a), u = eIn((f - a) / (b - a));
  return { pos: lerp3(s0.pos, to.pos, u), look: lerp3(s0.look, to.look, u), fov: lerp(s0.fov ?? 40, to.fov ?? 40, u), roll: 0 };
};
const moveOut = (from: Shot, a: number, to: (f: number) => Shot, b: number) => (f: number): Shot => {
  const e = to(f), u = eOut((f - a) / (b - a));
  return { pos: lerp3(from.pos, e.pos, u), look: lerp3(from.look, e.look, u), fov: lerp(from.fov ?? 40, e.fov ?? 40, u), roll: 0 };
};
const still = (s: Shot) => () => s;
const lerpA2 = (a: A2, b: A2, k: number): A2 => {
  const r: A2 = [[lerp(a[0][0], b[0][0], k), lerp(a[0][1], b[0][1], k)], [lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k)]];
  if (aimOf(a) || aimOf(b) || lerpOf(a) || lerpOf(b)) (r as unknown as { __lerp: [A2, A2, number] }).__lerp = [a, b, k];   // C() re-aims the armTo end
  return r;
};
const SHOULDER_DY: Record<string, number> = { sit: 205, kneel: 150 };
/** v34 HOLD CHECK: every armTo call that cannot reach its target (the arm is 62 rig units long) or whose target sits far in
 *  front of or behind the card's plane (the hand only touches it from one exact viewpoint) is logged here per frame and card
 *  position; the scene dump writes it per cast member as pose.reach and previz_guard G10 fails it while on screen
 *  (a held prop floating beside the hand, a hand stopping short of a door handle) */
export const REACH_LOG = new Map<string, { gap: number; depth: number }>();
const armTo = (id: number, s: SetDef, f: number, P: V3, T: V3, side: 1 | -1, fs = 0, sc = 1, mode = "stand", bend = 10, maxL = 62): A2 => {   // maxL (u): 62 = a comfortable reach; up to ~80 for a hand RESTING on a seat edge, armrest or knee (the arm is 88 u long)
  const c = camAt(id, s, f), yaw = Math.atan2(c.pos[0] - P[0], c.pos[2] - P[2]);
  const lat = (T[0] - P[0]) * Math.cos(yaw) - (T[2] - P[2]) * Math.sin(yaw);
  const dep = (T[0] - P[0]) * Math.sin(yaw) + (T[2] - P[2]) * Math.cos(yaw);   // + toward the camera
  const X = 300 + lat / (SU * sc), Y = 975 - (T[1] - P[1]) / (SU * sc) - (SHOULDER_DY[mode] ?? 0);
  const hx = (X - 300 - 3 * 2.36 * fs - side * 75) / 2.36, hy = (Y - 447) / 2.36;
  const L = Math.hypot(hx, hy), k = L > maxL ? maxL / L : 1;
  { const key = f + "|" + P.map((v) => v.toFixed(2)).join(","), gap = Math.max(0, L - maxL) * 2.36 * SU * sc, prev = REACH_LOG.get(key);
    const pd = prev ? prev.depth : 0;
    REACH_LOG.set(key, { gap: Math.max(gap, prev ? prev.gap : 0), depth: Math.abs(dep) >= Math.abs(pd) ? dep : pd });
    if (REACH_LOG.size > 20000) REACH_LOG.clear(); }
  const h: [number, number] = [hx * k, hy * k];
  const out: A2 = [[h[0] * 0.5 + side * bend, h[1] * 0.5 + bend], h];
  AIM_STATS.made++;
  (out as unknown as { __aim: Aim }).__aim = { X, Yt: Y + (SHOULDER_DY[mode] ?? 0), side, bend, sc, key: f + "|" + P.map((v) => v.toFixed(2)).join(","), dep, maxL };
  return out;
};
/** the facing toward a world point (cards turn 3/4 toward what they deal with) */
const faceAt = (id: number, s: SetDef, f: number, P: V3, T: V3) => screenSide(id, s, f, T[0] - P[0], T[2] - P[2]);
const plus3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sc3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

// ================================================= p15 BLOCK START
// ================================================= p17: "Why Beach Drivers Head for the Waves" (2026-12-01, master prompt v36) =================
// ONE set (tide), four places: the beach (home base), the hero's cab, the exit ramp, the sand (the cutaway at x = TD.XC and the
// two macro dioramas). Hard cuts (4): 132 (S3 the big guy yelling), 624 (S10 the wave curls over him), 660 (S11 inside: foam on
// the glass), 828 (S14 the spinning tire). Dissolves (6 f) at every new time or place (story.ts XFADE); everything else is one camera move.
// The story state (tide, the three breakers, every truck's path and sink, the clocks, the castles, the pour, the cutaway, the
// macro roll) is ONE function of the frame (CTL17). The people are one world: each character is a function of the frame
// (heroW, chromeW, kidW, bud1W, bud2W, crowdW, rangerW), so every shot that shows someone shows the same person in the same
// place doing the same thing; the shot only decides which way the card turns (its camera).
const NEW_SCENE = new Set([3, 10, 11, 14]);
const HERO = "bhero", CHR = "bchrome", CHRN = "bchromeNS", KIDC = "bkid", BUD1 = "bbud1", BUD2 = "bbud2", RNG = "branger", GRD = "bguard", SUNW = "bsun", GRL = "bgrill", FSH = "bfish";
const HSC = 0.92, CSC = 1.15, KSC = 0.62, CH_SC = TD.CH_SCALE;
const T17 = (s: number) => Math.round(s * 30);
const G17 = (x: number, z: number): V3 => [x, TG(x, z), z];
const HYC: Record<string, number> = {};
const HY = (who: string) => (HYC[who] ??= headOf(CASTS_T[who] as Look, {}).y);
const HD = (who: string, p: V3, sc = 1): V3 => [p[0], p[1] + HY(who) * sc, p[2]];
const HDm = (who: string, p: V3, sc = 1, o: P = {}): V3 => [p[0], p[1] + headOf(CASTS_T[who] as Look, o as FigOpts).y * sc, p[2]];
const SMC: Record<string, number> = {};
const SM = (who: string) => (SMC[who] ??= strideM(CASTS_T[who] as Look, { mode: "stride" } as FigOpts));
const byScreen = (id: number, s: SetDef, f: number, P: V3, a: V3, b: V3): [V3, V3] => {
  const c = camAt(id, s, f), yaw = Math.atan2(c.pos[0] - P[0], c.pos[2] - P[2]), lat = (T: V3) => (T[0] - P[0]) * Math.cos(yaw) - (T[2] - P[2]) * Math.sin(yaw);
  return lat(a) >= lat(b) ? [a, b] : [b, a];
};
/** a quick pan on a key word: yaw `deg` (+ = pan right) over n frames */
const PAN = (g: (f: number) => Shot, pans: [number, number, number][]) => (f: number): Shot => {
  const c = g(f); let a = 0; for (const [pf, deg, n] of pans) a += deg * sm(f, pf, pf + n);
  if (!a) return c;
  const r = (a * Math.PI) / 180, dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2];
  return { ...c, look: [c.pos[0] + dx * Math.cos(r) - dz * Math.sin(r), c.look[1], c.pos[2] + dx * Math.sin(r) + dz * Math.cos(r)] };
};
const stillC = (c: Cam) => (_f: number): Shot => ({ pos: c.pos, look: c.look, fov: c.fov, roll: 0 });
/** piecewise-linear keys [frame, value] */
const pw = (f: number, K: [number, number][]) => {
  if (f <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (f <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (f - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
  return K[K.length - 1][1];
};
const wrapA = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nrm2 = (v: V3): V3 => { const L = Math.hypot(v[0], v[2]) || 1; return [v[0] / L, 0, v[2] / L]; };
const onG = (p: V3): V3 => [p[0], TG(p[0], p[2]), p[2]];

// ---------------- the trucks (the same poses the set draws: tidepath.truckPose) ----------------
/** the chrome truck sits parked facing east (driver side to the sea) until it races off at 7.4 s */
const chromeYaw = (f: number) => { const p = chromeAt(f); return f < 240 ? lerp(Math.PI / 2, p.yaw, sm(f, 222, 240)) : p.yaw; };
/** it digs itself in: 0.15 m during the spin (S14), then to the rims at 4:00, the axles at 4:10, the belly at 4:30 */
const cSink = (f: number) => (f < 833 ? 0 : f < 909 ? 0.15 * sm(f, 840, 905) : f < 969 ? 0.33 : f < 1023 ? 0.58 : 0.86);
const convSink = (f: number) => (f < 909 ? 0 : f < 969 ? 0.12 : f < 1023 ? 0.22 : 0.32);
const heroP = (f: number) => { const p = heroAt(f); return truckPose(p.x, p.z, p.yaw, 0, 1, heroGround); };
const chromeP = (f: number) => { const p = chromeAt(f); return truckPose(p.x, p.z, chromeYaw(f), cSink(f), CH_SC); };
const convP = (i: number, f: number) => { const p = convoyAt[i](f); return truckPose(p.x, p.z, p.yaw, convSink(f), 1); };
/** a truck's driver-side and forward unit vectors (world, flat) */
const sideOf = (P: TruckPose): V3 => [Math.cos(P.yaw), 0, -Math.sin(P.yaw)];
const fwdOf = (P: TruckPose): V3 => [Math.sin(P.yaw), 0, Math.cos(P.yaw)];
const cbobK = (f: number) => (f >= 833 && f < 909 ? 1.0 : f >= 765 && f < 833 ? 0.9 + 1.3 * sm(f, 800, 820) : f >= 222 && f < 340 ? 0.8 : 0.3);   // the chrome truck's engine shake (S13: revving)
const hbobK = (f: number) => (f < 300 ? 0.7 : f < 372 ? 1.8 : f < 1160 ? 0.35 : f < 1410 ? 0.5 : 0.05);   // S5: bouncing along the foam edge
const bobY = (f: number, k: number) => k * (0.012 * Math.sin((f / 30) * 7.3) + 0.007 * Math.sin((f / 30) * 13.1 + 1));

// ---------------- the story state as one function of the frame ----------------
const CUT_F = (f: number) => (f >= 1263 && f < 1326) || (f >= 1392 && f < 1458);
const HERO_HIT = heroAt(650);
// the slice and the macro states belong to their shots (id), not to frame windows: in a dissolve each layer keeps its own state
const CTL17 = (f: number, id = 0): Ctl => {
  const c: Record<string, number> = {};
  c.f = f;
  const cut = id ? id === 20 || id === 22 : CUT_F(f);
  c.L = cut ? 0.0 : tideL(f); c.band = 0.45; c.swash = 0.18; c.rough = 0.25 + 0.5 * sm(f, 1700, 1820); c.cut = cut ? 1 : 0;   // the slice uses a lower water so the tire sits in dry grains
  c.mac = id ? (id === 21 ? sm(f, 1336, 1384) : id === 23 ? sm(f, 1472, 1492) : 0) : f >= 1326 && f < 1392 ? sm(f, 1336, 1384) : f >= 1458 && f < 1515 ? sm(f, 1472, 1492) : 0;
  // the run-up surges: the swash floods the strip round him after the S10 crash, laps behind his rear tires on the ramp (S19),
  // slides up toward the beached chrome truck (S17) and swirls round it at high tide (S27-S29)
  // stepped story state (surges, the sink, the door, the tower clock) keeps each shot's own value through a dissolve: clamp f to the shot
  const shf = id ? SHOT_LIST.find((q) => q.id === id) : undefined, fs = shf ? Math.min(Math.max(f, shf.a), shf.b - 1) : f;
  c.surge = 0; c.surgeX = 0;
  if (fs >= 640 && fs < 780) { c.surge = 0.34 * bump((f - 644) / 130); c.surgeX = HERO_HIT.x + 2; }
  else if (fs >= 1023 && fs < 1125) { c.surge = 0.42 * sm(f, 1070, 1110); c.surgeX = -6.5; }
  else if (fs >= 1197 && fs < 1263) { c.surge = 0.3 * bump((f - 1206) / 50); c.surgeX = 64; }
  else if (fs >= 1755) { c.surge = 0.5 * sm(f, 1755, 1800); c.surgeX = -6.5; }
  // the breakers: E1 (the hook) rears up ahead of him; E2 swallows his truck (crash ~650); E3 rolls over the chrome roof
  c.bp = 0; c.bx = 0; c.bz = 0; c.bb = c.L; c.bH = 3.2;
  if (f < 260) { c.bp = pw(f, [[-30, 0.02], [90, 0.5], [130, 0.62], [160, 0.74], [230, 0.999]]); c.bx = -27; c.bz = -9; c.bH = 3.2; }
  else if (f >= 560 && f < 760) { c.bp = pw(f, [[560, 0.02], [597, 0.26], [624, 0.46], [642, 0.6], [652, 0.66], [672, 0.8], [740, 0.999]]); c.bx = HERO_HIT.x + 1; c.bz = HERO_HIT.z - 1.6; c.bH = 3.0; }
  else if (f >= 1790) { c.bp = pw(f, [[1790, 0.02], [1821, 0.22], [1884, 0.6], [1910, 0.72], [1932, 0.8], [1968, 0.9]]); c.bx = -6.4; c.bz = 11.4; c.bH = 3.4; }
  // the hero's truck
  const hp = heroAt(f); c.hx = hp.x; c.hz = hp.z; c.hyaw = hp.yaw; c.hdist = hp.dist; c.hbob = hbobK(f);
  c.hsteer = Math.max(-1, Math.min(1, (wrapA(heroAt(f + 3).yaw - heroAt(f - 3).yaw) / 6) * 50));
  c.pass = 1;
  c.key = 1;
  c.wsFoam = f < 650 ? 0 : f < 693 ? (f < 678 ? 1 : 1 - 0.55 * sm(f, 678, 690)) : 0.45 * (1 - sm(f, 693, 716));
  c.wipe = f >= 668 && f < 810 ? 1 : 0; c.wipeT = (f - 668) / 30;
  c.weed = f >= 652 ? 1 : 0; c.crabH = f >= 652 && f < 1700 ? 1 : 0;
  c.drip = f >= 690 && f < 860 ? 1 - sm(f, 800, 860) : 0;
  // the chrome truck
  const cp = chromeAt(f); c.cx = cp.x; c.cz = cp.z; c.cyaw = chromeYaw(f); c.csink = cSink(fs);
  c.cdist = cp.dist + 0.28 * Math.max(0, Math.min(f, 1018) - 833);   // S14-S16: the wheels spin in place
  c.cbob = cbobK(f);
  c.cdoor = fs < 909 ? 0 : 0.9;
  c.capAnt = f >= 1840 ? 1 : 0;
  c.spray = f >= 833 && f < 909 ? sm(f, 836, 846) * (1 - sm(f, 896, 908)) : 0;
  // the convoy
  for (let i = 0; i < 3; i++) { const p = convoyAt[i](f), k = "o" + (i + 1); c[k + "x"] = p.x; c[k + "z"] = p.z; c[k + "yaw"] = p.yaw; c[k + "dist"] = p.dist; c[k + "v"] = p.v; c[k + "sink"] = convSink(f); }
  // the lifeguard tower clock: 3:46 at the hook ... 4:00 / 4:10 / 4:30 at the three time jumps ... 4:40 (high tide) at the payoff
  c.clk = fs < 909 ? Math.round(lerp(-14, -1, fs / 909)) : fs < 969 ? 0 : fs < 1023 ? 10 : fs < 1125 ? 30 : Math.round(30 + (10 * (fs - 1125)) / 843);
  // the kid's castles, the buried umbrella, the pour
  c.castle1 = sm(f, 862, 898); c.castle1On = 1; c.umbBury = sm(f, 858, 900);
  c.cdry = f < 1548 ? -1 : sm(f, 1550, 1574);
  c.cwet = f >= 1640 ? 1 : 0;
  c.pour = f >= 1046 && f < 1094 ? 1 : 0;
  { const H = kidPourPt(f); c.px = H[0]; c.py = H[1]; c.pz = H[2]; }
  c.wind = f >= 528 && f < 624 ? 1.5 : f > 1700 ? 1.1 : 0.7;
  // S6: a crab scuttles out of the hero's lane
  c.crabOn = f >= 376 && f < 446 ? 1 : 0; c.crabX = -15.2 + 0.1 * Math.sin(f * 0.6); c.crabZ = lerp(0.75, -1.1, sm(f, 394, 420)); c.crabYaw = 0;
  return c as Ctl;
};

// ---------------- seated drivers (cabin seat tops measured: hollow cab seat 1.10, floor 0.74; solid cab seat 1.00) ----------------
const fitSeat17 = (who: string, seat: number, room: number, scMax: number) => {
  const L = CASTS_T[who] as Look, h0 = headOf(L, { mode: "sit", sitLeg: 0, facing: 0.8 } as FigOpts), c0 = seatHeight(L, { mode: "sit", sitLeg: 0 } as FigOpts);
  const sc = Math.min(scMax, room / (h0.y - c0 + 0.47 * h0.w));
  return { sc, sitLeg: sitLegFor(L, seat / sc) };
};
const hFit = fitSeat17(HERO, 0.36, 0.6, HSC), cFit = fitSeat17(CHR, 0.36 * CH_SC, 0.64 * CH_SC - 0.04, CSC);
const oFit = [fitSeat17(BUD1, 0.36, 0.66, 1.0), fitSeat17(GRL, 0.36, 0.66, 1.0), fitSeat17(FSH, 0.36, 0.66, 1.0)];
const FLOOR_H: V3 = [0.42, 0.74, 0.31], FLOOR_O: V3 = [0.42, 0.64, 0.32];   // at the front of the cushion, within reach of the wheel
/** a grip on the steering wheel (local): side +1 = the wheel's +x half, th = the wheel's turn (rad) */
const gripL = (side: 1 | -1, th = 0): V3 => { const a = side * 0.61 + th, x0 = 0.19 * Math.sin(a), y0 = 0.19 * Math.cos(a); return [0.42 + x0, 1.3 + 0.6216 * y0, 0.62 - 0.7833 * y0]; };
/** the card mark over a seat: the floor point under it, shifted toward the camera so the cushion's near half never cuts the card */
const seatMark = (id: number, s: SetDef, f: number, P: TruckPose, floor: V3, shift: number, dy = 0): V3 => {
  const fl = truckPt(P, floor), c = camAt(id, s, f), wx = c.pos[0] - fl[0], wz = c.pos[2] - fl[2], cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
  const lx = cy * wx - sy * wz, lz = sy * wx + cy * wz, L = Math.hypot(lx, lz) || 1, k = shift / P.sc;   // the shift is applied along the (pitched) floor
  const p = truckPt(P, [floor[0] + (lx / L) * k, floor[1], floor[2] + (lz / L) * k]);
  return [p[0], p[1] + dy, p[2]];
};
const heroHeadW = (f: number): V3 => truckPt(heroP(f), [0.42, 1.1 + 0.53, 0.12]);
const chromeHeadW = (f: number): V3 => truckPt(chromeP(f), [0.42, 1.1 + 0.5, 0.12]);

// ================================================= THE PEOPLE (one world) =================================================
// Reach rule (G10): a card's arm is ~0.32 m long at scale 1 (0.45 m at full stretch), so every held or touched point sits within
// that of the shoulder: drivers sit at the front of the cushion, diggers dig with a prop just in front of their knees, the kid
// pats his castle from right beside it. Pointing and waving arms are drawn toward a direction (pointAt) and hold nothing.
const add3v = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const STAND_F = 1689;   // the hero parks at the road and gets out (off screen, during the sand explainer)
const HSTAND: V3 = (() => { const P = heroP(1410), sd = sideOf(P), fw = fwdOf(P); return [P.x - sd[0] * 1.32 + fw[0] * 0.3, ROAD_Y, P.z - sd[2] * 1.32 + fw[2] * 0.3]; })();
const SIGN_C: V3 = [TD.RANGER_SIGN[0], ROAD_Y, TD.RANGER_SIGN[2]];
const RNGP: V3 = [SIGN_C[0] - 0.42, ROAD_Y, SIGN_C[2] + 0.3];   // the ranger stands right beside his sign
const SIGN_PT: V3 = add3v(SIGN_C, nrm2(sub3(RNGP, SIGN_C)), 0.12).map((v, i) => (i === 1 ? ROAD_Y + 1.35 : v)) as V3;
const steerK = (f: number) => Math.max(-1, Math.min(1, (wrapA(heroAt(f + 3).yaw - heroAt(f - 3).yaw) / 6) * 50));
/** a point dist m in front of P toward T, h m above P's ground (dig, pat and pour targets within reach) */
const nearPt = (P: V3, T: V3, dist: number, h: number): V3 => { const d = nrm2(sub3(T, P)); return [P[0] + d[0] * dist, P[1] + h, P[2] + d[2] * dist]; };
const heroFlow = (f: number) => flow(f, [
  [-60, { expr: "determined", tilt: 4 }], [48, { expr: "determined", tilt: 10, headTilt: -3 }, 10], [110, { expr: "calm", tilt: 3 }, 12],
  [300, { expr: "calm", tilt: 1 }], [330, { expr: "smug", tilt: 1 }, 8], [372, { expr: "calm", tilt: 3 }, 10],
  [652, { expr: "stare", tilt: -4 }, 4], [672, { expr: "calm", tilt: 1 }, 8], [742, { expr: "smug", tilt: 3 }, 10],
  [1190, { expr: "smile_closed", tilt: 2 }, 10], [1240, { expr: "smug", tilt: 1 }, 8],
  [1400, { expr: "calm", tilt: -5 }], [1716, { expr: "smile_closed", tilt: -5 }, 8], [1748, { expr: "smug", tilt: -5 }, 8],
]);
/** the hero: driving (seated, hands on the wheel, turning with it) until he parks at the road, then leaning on his truck */
const heroW = (id: number, s: SetDef, f: number): CastPlace => {
  const o0 = heroFlow(f);
  if (f >= STAND_F) {
    const fc = faceAt(id, s, f, HSTAND, f < 1755 ? [RNGP[0], RNGP[1] + 1.4, RNGP[2]] : [0, 0, 8]);
    const sip = sm(f, 1716, 1726) * (1 - sm(f, 1742, 1752)), nod = 6 * bump((f - 1730) / 14) + 5 * bump((f - 1744) / 12);
    return C(HERO, HSTAND, { ...o0, facing: fc, propR: "thermos", armRFront: true, armR: lerpA2([[20, 10], [18, -14]] as A2, [[14, -10], [4, -42]] as A2, sip), armL: AR.hipL, headTilt: (o0.headTilt ?? 0) + nod } as FigOpts, { scale: HSC });
  }
  const P = heroP(f), inside = false;
  const pos = seatMark(id, s, f, P, FLOOR_H, inside ? 0.06 : 0.08, bobY(f, hbobK(f)));
  const tipK = sm(f, 1204, 1212) * (1 - sm(f, 1222, 1230));
  const fc = faceAt(id, s, f, pos, tipK > 0.3 ? [RNGP[0], RNGP[1] + 1.5, RNGP[2]] : truckPt(P, [0.42, 1.5, 4]));
  const top = seatMark(id, s, f, P, [FLOOR_H[0], 1.1, FLOOR_H[2]], inside ? 0.06 : 0.08), sitLeg = sitLegFor(CASTS_T[HERO] as Look, (top[1] - (pos[1] - bobY(f, hbobK(f)))) / hFit.sc);
  let o: P = { ...o0, mode: "sit", facing: fc, sitLeg, armRFront: true, armLFront: true, hatLift: 0.4 * tipK };
  if (camD(id, s, f, pos) > 9) { o.armR = WHEEL_R; o.armL = WHEEL_L; }
  else {
    const by: V3 = [0, bobY(f, hbobK(f)), 0], th = steerK(f) * 1.6, A = add3v(truckPt(P, gripL(1, th)), by), B = add3v(truckPt(P, gripL(-1, th)), by);   // the wheel and the key ride the body's bounce
    const [gR, gL] = byScreen(id, s, f, pos, A, B), bIsR = gR === B;
    let armR = armTo(id, s, f, pos, gR, 1, fc, hFit.sc, "sit", 10, 88), armL = armTo(id, s, f, pos, gL, -1, fc, hFit.sc, "sit", 10, 88);
    // the -x hand (nearest the key and the wiper stalk on the column) pats the key, flicks the wipers on, tips his hat
    const reachB = (T: V3, k: number) => { if (k <= 0.001) return; if (bIsR) armR = lerpA2(armR, armTo(id, s, f, pos, T, 1, fc, hFit.sc, "sit", 10, 94), k); else armL = lerpA2(armL, armTo(id, s, f, pos, T, -1, fc, hFit.sc, "sit", 10, 94), k); };
    reachB(add3v(truckPt(P, [0.27, 1.25 + 0.02 * Math.sin(f * 0.9), 0.58]), by), sm(f, 306, 316) * (1 - sm(f, 330, 340)) + sm(f, 1240, 1248) * (1 - sm(f, 1256, 1263)));
    reachB(truckPt(P, [0.28, 1.3, 0.56]), sm(f, 662, 667) * (1 - sm(f, 672, 678)));
    reachB(add3v(pos, [0, 0.95, 0]), tipK);   // the hat brim, in the card's own plane (seat mark + head height)
    o.armR = armR; o.armL = armL;
  }
  o = speak(f, 342, 367, o);
  return C(HERO, pos, o as FigOpts, { scale: hFit.sc });
};

// ---------------- the big guy (chrome) ----------------
const CATCH: V3 = G17(-3.6, 13.2);
const chromeFlow = (f: number) => flow(f, [
  [-60, { expr: "smug" }], [128, { expr: "mock", tilt: 6 }, 6], [170, { expr: "guffaw", tilt: 4 }, 6], [208, { expr: "grin", tilt: 0 }, 8],
  [222, { expr: "laugh" }, 6], [300, { expr: "smug" }, 8], [333, { expr: "smug" }], [456, { expr: "laugh" }, 8], [508, { expr: "smug" }, 8],
  [528, { expr: "mock", tilt: 3 }, 6], [592, { expr: "guffaw", tilt: 5 }, 6], [644, { expr: "laugh" }, 8],
  [700, { expr: "laugh" }], [784, { expr: "aghast", tilt: -3 }, 5], [806, { expr: "determined" }, 8], [818, { expr: "strain", tilt: -8 }, 6], [840, { expr: "fury", tilt: -6 }, 6],
  [909, { expr: "dismay", tilt: 6 }], [922, { expr: "pained", tilt: 8 }, 5], [946, { expr: "yikes", tilt: 6 }, 5],
  [969, { expr: "strain", tilt: 10 }], [1023, { expr: "breakdown", tilt: 6 }], [1263, { expr: "strain", tilt: 8 }],
  [1515, { expr: "smug" }], [1555, { expr: "smug" }, 8], [1646, { expr: "aghast" }, 6],
  [1755, { expr: "yikes" }], [1822, { expr: "aghast" }, 6], [1834, { expr: "shock" }, 4], [1856, { expr: "relief_open" }, 8], [1900, { expr: "aghast" }, 8],
]);
const chromeWho = (f: number) => (f < 945 ? CHR : CHRN);
/** the window sill he sits on in S3 (0.57 m above the cab floor, x1.3) */
const SILL_LEG = sitLegFor(CASTS_T[CHR] as Look, (0.57 * CH_SC) / cFit.sc);
const hoodSeat = (P: TruckPose): V3 => truckPt(P, [1.02, 1.25, 1.5]);
const shakeP = (f: number, a: number, b: number, k: number): P => (f >= a && f < b ? { shake: k, phase: (f - a) / 10 } : {});
/** the big guy: in his seat, out by his door, on the running board, back in, by the front tire, at the bumper, sitting on the
 *  hood, kneeling at the cut, watching the kid, on the roof, the leap, held up by his buddies */
const chromeW = (id: number, s: SetDef, f: number): CastPlace => {
  const who = chromeWho(f), P = chromeP(f), o0 = chromeFlow(f), sd = sideOf(P);
  if (f < 300 || (f >= 660 && f < 909)) {
    const shc = SHOT_LIST.find((q) => q.id === id), lean = (shc ? Math.min(f, shc.b - 1) : f) < 222 ? 1 : 0;   // up on his window sill from the start; back in his seat from S4 (each dissolve layer keeps its own)
    let pos = seatMark(id, s, f, P, FLOOR_H, 0.08, bobY(f, cbobK(f)));
    pos = [pos[0] + sd[0] * 0.6 * lean, pos[1], pos[2] + sd[2] * 0.6 * lean];   // S3: sitting up on his window sill, half out of the cab
    const fc = faceAt(id, s, f, pos, lean > 0.3 ? heroHeadW(f) : truckPt(P, [0.42, 1.5, 4]));
    let o: P = { ...o0, mode: "sit", facing: fc, sitLeg: lerp(cFit.sitLeg, SILL_LEG, lean), armRFront: true, armLFront: true, ...shakeP(f, 222, 300, 0.6), ...shakeP(f, 842, 905, 0.5) };
    if (camD(id, s, f, pos) > 9) { o.armR = WHEEL_R; o.armL = WHEEL_L; }
    else {
      const A = truckPt(P, gripL(1)), B = truckPt(P, gripL(-1)), [gR, gL] = byScreen(id, s, f, pos, A, B);
      let armR = lean > 0.5 ? WHEEL_R : armTo(id, s, f, pos, gR, 1, fc, cFit.sc, "sit", 10, 74), armL = lean > 0.5 ? WHEEL_L : armTo(id, s, f, pos, gL, -1, fc, cFit.sc, "sit", 10, 74);
      if (lean > 0.01) {   // S3: one arm points down the beach at the old truck, the other slaps his door (6.0 s)
        const hh = heroHeadW(f), kp = sm(f, 130, 140) * (1 - sm(f, 200, 210)), kd = sm(f, 168, 174) * (1 - sm(f, 196, 204)), slap = bump((f - 176) / 9) + bump((f - 188) / 9);
        armR = lerpA2(armR, pointAt(id, s, f, pos, [hh[0], hh[1] + 1.2, hh[2]], 1, fc, cFit.sc, "sit"), kp);
        if (kd > 0.001) armL = lerpA2(armL, pointAt(id, s, f, pos, add3v(truckPt(P, [0.95, 1.0, 0.1]), [0, 0.15 * slap, 0]), -1, fc, cFit.sc, "sit"), kd);
      }
      o.armR = armR; o.armL = armL;
    }
    o = speak(f, 135, 167, o);
    return C(who, pos, o as FigOpts, { scale: cFit.sc });
  }
  if (f < 528) {   // out by his cab, hands on his hips, laughing at the old man with the crowd
    const pos = onG(truckPt(P, [1.75, 0, 0.0])), fc = faceAt(id, s, f, pos, [-13, 2, 16.5]);
    return C(who, pos, { ...o0, facing: fc, armR: AR.hipR, armL: AR.hipL, ...shakeP(f, 456, 506, 0.7) } as FigOpts, { scale: CSC });
  }
  if (f < 660) {   // S9: on his running board, hands cupped at his mouth, then pointing down at the old truck and laughing
    const pos = truckPt(P, [1.22, 0.55, 0.0]), tgt = heroHeadW(f), fc = faceAt(id, s, f, pos, tgt);
    const head = HDm(who, pos, CSC), dir = nrm2(sub3(tgt, pos)), mouth: V3 = [head[0] + dir[0] * 0.12, head[1] - 0.14, head[2] + dir[2] * 0.12];
    const cup = sm(f, 528, 536) * (1 - sm(f, 588, 596)), pnt = sm(f, 594, 602) * (1 - sm(f, 664, 680));
    const c = camAt(id, s, f), r = nrm2([c.pos[2] - pos[2], 0, -(c.pos[0] - pos[0])]);
    let armR = aimK(AR.hipR, cup, () => armTo(id, s, f, pos, add3v(mouth, r, 0.07), 1, fc, CSC)), armL = aimK(AR.hipL, cup, () => armTo(id, s, f, pos, add3v(mouth, r, -0.07), -1, fc, CSC));
    if (pnt > 0.001) armR = lerpA2(armR, pointAt(id, s, f, pos, [pos[0] + dir[0] * 3, pos[1] + 0.6, pos[2] + dir[2] * 3], 1, fc, CSC), pnt);
    let o: P = { ...o0, facing: fc, armR, armL, armRFront: true, armLFront: true, ...shakeP(f, 600, 660, 0.8) };
    o = speak(f, 537, 587, o);
    return C(who, pos, o as FigOpts, { scale: CSC });
  }
  if (f < 969) {   // S15 (4:00): crouched by his front tire, he slaps the fender; his sunglasses slide off into the sand
    const pos = onG(truckPt(P, [1.55, 0, 2.05])), fender = truckPt(P, [0.98, 0.93, 1.75]), fc = faceAt(id, s, f, pos, fender);
    const up = 0.12 * bump((f - 912) / 16) + 0.1 * bump((f - 930) / 12), T = add3v(nearPt(pos, fender, 0.2, 0.0), [0, fender[1] - pos[1] + up, 0]);
    return C(who, pos, { ...o0, mode: "kneel", kneelK: 0.8, facing: fc, armR: armTo(id, s, f, pos, T, 1, fc, CSC, "kneel", 10, 74), armL: AR.hipL, armRFront: true } as FigOpts, { scale: CSC });
  }
  if (f < 1023) {   // S16 (4:10): shoving the rear bumper, rocking with each shove
    const pos = onG(truckPt(P, [-0.5, 0, -2.95])), bump0 = truckPt(P, [-0.5, 0.6, -2.5]), fc = faceAt(id, s, f, pos, bump0), rock = Math.sin(f * 0.5);
    const T = nearPt(pos, bump0, 0.3, 0.95), c = camAt(id, s, f), r = nrm2([c.pos[2] - pos[2], 0, -(c.pos[0] - pos[0])]);
    return C(who, pos, { ...o0, mode: "brace", facing: fc, tilt: 10 + 4 * rock, armR: armTo(id, s, f, pos, add3v(T, r, 0.12), 1, fc, CSC, "stand", 10, 74), armL: armTo(id, s, f, pos, add3v(T, r, -0.12), -1, fc, CSC, "stand", 10, 74), armRFront: true, armLFront: true, ...shakeP(f, 975, 1020, 0.35) } as FigOpts, { scale: CSC });
  }
  if (f < 1263) {   // S17 (4:30): sitting on his hood, head in his hands
    const seat = hoodSeat(P), pos = onG([seat[0] + sd[0] * 0.22, 0, seat[2] + sd[2] * 0.22]), sl = sitLegFor(CASTS_T[who] as Look, (seat[1] - pos[1]) / CSC);
    const fc = faceAt(id, s, f, pos, [-6, 1, 0]), head = HDm(who, pos, CSC, { mode: "sit", sitLeg: sl } as P), c = camAt(id, s, f), r = nrm2([c.pos[2] - pos[2], 0, -(c.pos[0] - pos[0])]);
    const sob = 0.02 * Math.sin(f * 0.35);
    return C(who, pos, { ...o0, mode: "sit", sitLeg: sl, facing: fc, headTilt: 8, armR: armTo(id, s, f, pos, add3v(head, r, 0.11 + sob), 1, fc, CSC, "sit"), armL: armTo(id, s, f, pos, add3v(head, r, -0.11 - sob), -1, fc, CSC, "sit"), armRFront: true, armLFront: true } as FigOpts, { scale: CSC });
  }
  if (f < 1515) {   // S20-S22: kneeling just behind the cut line, digging at his rear tire
    const pos = G17(-6.4, 8.75), tire = G17(-5.85, 9.3), dig = Math.max(0, Math.sin(f * 0.42)), T = nearPt(pos, tire, 0.2, 0.5 + 0.08 * dig), fc = faceAt(id, s, f, pos, tire);
    return C(who, pos, { ...o0, mode: "kneel", kneelK: 0.9, facing: fc, armR: armTo(id, s, f, pos, T, 1, fc, CSC, "kneel", 10, 80), armL: AR.hipL, armRFront: true, tilt: 10 } as FigOpts, { scale: CSC });
  }
  if (f < 1755) {   // S24-S25: standing by his truck, watching the kid's two castles
    const pos = G17(-7.05, 8.3), fc = faceAt(id, s, f, pos, f < 1640 ? kidPosW(f) : TD.CWET);
    return C(who, pos, { ...o0, facing: fc, armR: f < 1640 ? AR.hipR : [[16, 4], [6, -20]] as A2, armL: AR.hipL, armRFront: true, headTilt: f >= 1646 ? 6 : 0 } as FigOpts, { scale: CSC });
  }
  const roof = truckPt(P, [0.0, 1.87, 0.35]);
  if (f < 1836) {   // S27-S28: up on his roof as the foam swirls round the truck
    const fc = faceAt(id, s, f, roof, [-6.4, 2, 2]), crouch = sm(f, 1826, 1836);
    return C(who, roof, { ...o0, facing: fc, armR: lerpA2(ARMS.wideR, AR.liftHiR, crouch), armL: ARMS.wideL, tilt: 8 * crouch, ...shakeP(f, 1758, 1820, 0.4) } as FigOpts, { scale: CSC });
  }
  const B2: V3 = add3v(CATCH, [0, 0.5, 0]);
  if (f < 1854) {   // the leap off the roof into his buddies' arms; his red cap stays hooked on the antenna
    const u = (f - 1836) / 18, pos: V3 = [lerp(roof[0], B2[0], u), lerp(roof[1], B2[1], u) + 1.3 * Math.sin(Math.PI * u), lerp(roof[2], B2[2], u)];
    const fc = faceAt(id, s, f, pos, B2);
    return C(who, pos, { ...o0, mode: "air", facing: fc, armR: ARMS.upR, armL: ARMS.upL, noHat: f >= 1840 } as FigOpts, { scale: CSC, air: true });
  }
  const fc = faceAt(id, s, f, B2, [-6.2, 2, 11.6]);
  return C(who, B2, { ...o0, mode: "carried", facing: fc, phase: (f - 1854) / 30, armR: ARMS.wideR, armL: ARMS.wideL, noHat: true } as FigOpts, { scale: CSC });
};

// ---------------- the kid ----------------
const C1G: V3 = G17(TD.CASTLE1[0], TD.CASTLE1[2]), CDG: V3 = G17(TD.CDRY[0], TD.CDRY[2]), CWG: V3 = G17(TD.CWET[0], TD.CWET[2]);
const KID_C1: V3 = onG(add3v(C1G, nrm2([-0.6, 0, -0.5]), 0.36)), KID_SAND: V3 = G17(-7.6, 7.6), KID_HOOD: V3 = G17(-4.3, 14.75), KID_SLICE: V3 = G17(-6.4, 2.6);
const KID_DRY: V3 = onG(add3v(CDG, nrm2([-0.6, 0, -0.4]), 0.32)), KID_FOAM: V3 = G17(-8.45, 5.95), KID_WET: V3 = onG(add3v(CWG, nrm2([-0.7, 0, -0.3]), 0.3)), KID_DUNE: V3 = G17(-8.9, 16.8);
/** the kid's mark (S25 runs to the foam edge and back; S27 up the dune) */
const kidPosW = (f: number): V3 => {
  if (f < 1584) return f < 909 ? KID_C1 : f < 1023 ? KID_SAND : f < 1263 ? KID_HOOD : f < 1515 ? KID_SLICE : KID_DRY;
  if (f < 1610) return onG(lerp3(KID_DRY, KID_FOAM, sm(f, 1586, 1608)));
  if (f < 1640) return onG(lerp3(KID_FOAM, KID_WET, sm(f, 1622, 1632)));
  if (f < 1755) return KID_WET;
  return onG(lerp3(KID_WET, KID_DUNE, sm(f, 1758, 1846)));
};
const kidFlow = (f: number) => flow(f, [
  [-60, { expr: "smile" }], [224, { expr: "stare" }, 6], [300, { expr: "smile" }, 8], [858, { expr: "yikes" }, 4], [909, { expr: "dismay" }],
  [1023, { expr: "joy" }], [1263, { expr: "stare" }], [1515, { expr: "smile" }], [1556, { expr: "dismay" }, 6],
  [1584, { expr: "determined" }], [1642, { expr: "beam" }, 6], [1664, { expr: "joy" }, 6], [1755, { expr: "joy" }],
]);
/** the pail in the kid's hand at the pour (S17): CTL17's pour stream starts there */
const kidPourPt = (f: number): V3 => { const hood = truckPt(chromeP(f), [0.2, 1.25, 1.75]); return nearPt(KID_HOOD, hood, 0.2, 0.72); };
const kidW = (id: number, s: SetDef, f: number): CastPlace => {
  const pos = kidPosW(f), o0 = kidFlow(f);
  const K = (o: P, at: V3 = pos) => C(KIDC, at, { ...o0, ...o } as FigOpts, { scale: KSC });
  if (f < 862) {   // building his castle with his pail, patting it; he looks up as the convoy roars past
    const fc = faceAt(id, s, f, pos, f >= 224 && f < 300 ? [-10, 1.5, 6] : C1G), pat = Math.max(0, Math.sin(f * 0.3));
    return K({ mode: "kneel", kneelK: 0.85, facing: fc, armR: armTo(id, s, f, pos, nearPt(pos, C1G, 0.15, 0.22 + 0.04 * pat), 1, fc, KSC, "kneel", 10, 74), armRFront: true, armL: AR.hipL, propL: "pail" });
  }
  if (f < 909) {   // S14: the rooster tail buries his castle; he ducks, arms over his head
    const fc = faceAt(id, s, f, pos, [-6.6, 1, 10]), d = sm(f, 860, 870);
    return K({ mode: "kneel", kneelK: 0.85 + 0.15 * d, facing: fc, armR: lerpA2(AR.downR, [[14, -40], [-10, -66]] as A2, d), armL: lerpA2(AR.hipL, [[-14, -40], [10, -66]] as A2, d), armRFront: true, armLFront: true, tilt: 14 * d, propL: d > 0.5 ? "pailUp" : "pail" });
  }
  if (f < 1023) return K({ facing: faceAt(id, s, f, pos, [-6.6, 1, 10.6]), armR: [[14, 30], [10, 60]] as A2, armL: [[-14, 30], [-10, 60]] as A2, propR: "pail" });   // S15-S16: standing sandy, watching the dig
  if (f < 1263) {   // S17: pours a pail of sea water over the beached truck's hood (like rescuing a whale)
    const hood = truckPt(chromeP(f), [0.2, 1.25, 1.75]), fc = faceAt(id, s, f, pos, hood), pour = sm(f, 1040, 1048) * (1 - sm(f, 1092, 1100));
    const T0 = nearPt(pos, hood, 0.1, 0.5), T = lerp3(T0, kidPourPt(f), pour);
    return K({ facing: fc, armR: armTo(id, s, f, pos, T, 1, fc, KSC, "stand", 10, 78), armRFront: true, armL: armTo(id, s, f, pos, add3v(T, [0, -0.06, 0]), -1, fc, KSC, "stand", 10, 78), armLFront: true, propR: "pail", propRAng: -1.6 * pour });
  }
  if (f < 1515) {   // S22: crouched at the edge of the slice on the wet strip, poking the packed sand
    const T = nearPt(pos, [TD.XC, 0, pos[2]], 0.18, 0.2 + 0.03 * Math.max(0, Math.sin(f * 0.4))), fc = faceAt(id, s, f, pos, [TD.XC, 0, pos[2]]);
    return K({ mode: "kneel", kneelK: 0.9, facing: fc, armR: armTo(id, s, f, pos, T, 1, fc, KSC, "kneel", 10, 74), armRFront: true, armL: AR.hipL });
  }
  if (f < 1584) {   // S24: the pail of dry sand flipped on the beach; he lifts it and the tower slumps into a heap
    const pat = f < 1544 ? 0.05 * Math.abs(Math.sin((f - 1515) * 0.5)) : 0, lift = sm(f, 1548, 1558), T = add3v(nearPt(pos, CDG, 0.22, 0.24), [0, 0.12 * lift + pat, 0]), fc = faceAt(id, s, f, pos, CDG);
    return K({ mode: "kneel", kneelK: 0.8, facing: fc, armR: armTo(id, s, f, pos, T, 1, fc, KSC, "kneel", 10, 74), armRFront: true, armL: f < 1560 ? armTo(id, s, f, pos, add3v(T, [0, -0.03, 0]), -1, fc, KSC, "kneel", 10, 74) : AR.hipL, armLFront: true, propR: lift > 0.1 ? "pail" : "pailUp" });
  }
  if (f < 1689) {   // S25: runs to the foam edge, scoops wet sand, packs it, flips it at his spot, lifts: a tower; knock knock
    if (f < 1610) { const w = walkS(id, s, KIDC, [KID_DRY, KID_FOAM], f, 1586, 1608, KSC); return K({ facing: w.facing, ...w.o, propR: "pail", armR: AR.carryR }, w.p); }
    if (f < 1622) { const T = nearPt(pos, [pos[0], 0, pos[2] - 1], 0.2, 0.16 + 0.04 * Math.abs(Math.sin(f * 0.6))), fc = faceAt(id, s, f, pos, [pos[0], 0, pos[2] - 1]);
      return K({ mode: "kneel", kneelK: 0.9, facing: fc, armR: armTo(id, s, f, pos, T, 1, fc, KSC, "kneel", 10, 86), armRFront: true, armL: AR.hipL, propL: "pail" }); }
    if (f < 1634) { const w = walkS(id, s, KIDC, [KID_FOAM, KID_WET], f, 1622, 1632, KSC); return K({ facing: w.facing, ...w.o, propR: "pail", armR: AR.carryR }, onG(w.p)); }
    const lift = sm(f, 1640, 1648), knock = bump((f - 1662) / 6) + bump((f - 1671) / 6), fc = faceAt(id, s, f, pos, CWG);
    const T = add3v(nearPt(pos, CWG, 0.2, 0.22), [0, 0.14 * lift * (1 - sm(f, 1652, 1660)), 0]), kT = add3v(nearPt(pos, CWG, 0.18 + 0.04 * knock, 0.34), [0, 0, 0]);
    return K({ mode: f < 1652 ? "kneel" : "stand", kneelK: 0.8, facing: fc, armR: armTo(id, s, f, pos, f < 1656 ? T : kT, 1, fc, KSC, f < 1652 ? "kneel" : "stand", 10, 84), armRFront: true, armL: AR.hipL,
      propR: f < 1640 ? "pailUp" : f < 1656 ? "pail" : undefined, propL: f >= 1656 ? "pail" : undefined });
  }
  if (f < 1755) return K({ facing: faceAt(id, s, f, pos, CWG), armR: AR.hipR, armL: AR.hipL, propL: "pail" });
  if (f < 1846) { const w = walkS(id, s, KIDC, [KID_WET, KID_DUNE], f, 1758, 1846, KSC); return K({ facing: w.facing, ...w.o }, w.p); }
  const fc = faceAt(id, s, f, pos, [-6.2, 2.5, 11.6]), pt = sm(f, 1900, 1908);
  return K({ facing: fc, armR: lerpA2(AR.hipR, pointAt(id, s, f, pos, [-6.2, 3, 11.6], 1, fc, KSC), pt), armL: AR.hipL, armRFront: true, ...(f >= 1910 ? laughP(f, 1910, 1) : {}) });
};
const walkS = (id: number, s: SetDef, who: string, pts: V3[], f: number, a: number, b: number, sc = 1) => {
  const u = sm(f, a, b), w = polyAt(pts, u), dist = u * polyLen(pts), moving = f > a && f <= b;
  const fc = Math.sign(screenSide(id, s, f, w.d[0], w.d[1])) || 1;
  return { p: onG(w.p), d: w.d, facing: fc, moving, o: (moving ? { mode: "stride", phase: dist / (SM(who) * sc) } : {}) as P };
};

// ---------------- the buddies, the crowd, the convoy drivers, the ranger ----------------
const BUD1_DUNE: V3 = G17(-13.9, 16.3), BUD2_DUNE: V3 = G17(-12.4, 16.0), BUD1_DIG: V3 = G17(-8.9, 10.35), BUD2_DIG: V3 = G17(-4.95, 9.25);
const BUD1_C: V3 = G17(-4.1, 13.45), BUD2_C: V3 = G17(-3.1, 12.95);   // where they catch him (either side of CATCH)
const SUN_P: V3 = G17(-13.9, 17.6), GRD_P: V3 = G17(-12.7, 17.5), GRL_P: V3 = G17(-4.9, 15.75), FSH_P: V3 = G17(6.6, 13.6);
const SUN_T: V3 = G17(-7.6, 17.4), GRD_T: V3 = G17(-5.9, 17.9), FSH_T: V3 = G17(-2.4, 17.6);   // high tide: everyone up on the dune behind the truck
const REAR_L = (f: number) => onG(truckPt(chromeP(f), [0.8, 0, -1.62])), REAR_R = (f: number) => onG(truckPt(chromeP(f), [-0.8, 0, -1.62]));
/** a convoy driver in his (solid) cab; the card stands over the seat, laughing out of his window (S4) */
const convDriver = (id: number, s: SetDef, f: number, i: number, who: string, o0: P): CastPlace => {
  const P = convP(i, f), sd = sideOf(P), lean = sm(f, 236, 246) * (1 - sm(f, 300, 312));
  let pos = seatMark(id, s, f, P, FLOOR_O, 0.08, bobY(f, 0.5));
  pos = [pos[0] + sd[0] * 0.26 * lean, pos[1], pos[2] + sd[2] * 0.26 * lean];
  const fc = faceAt(id, s, f, pos, lean > 0.3 ? heroHeadW(f) : truckPt(P, [0.42, 1.4, 4]));
  let armR = WHEEL_R, armL = WHEEL_L;
  if (camD(id, s, f, pos) <= 9) { const A = truckPt(P, [0.53, 1.3, 0.55]), B = truckPt(P, [0.31, 1.3, 0.55]), [gR, gL] = byScreen(id, s, f, pos, A, B); armR = armTo(id, s, f, pos, gR, 1, fc, oFit[i].sc, "sit", 10, 74); armL = armTo(id, s, f, pos, gL, -1, fc, oFit[i].sc, "sit", 10, 74); }
  return C(who, pos, { ...o0, mode: "sit", facing: fc, sitLeg: oFit[i].sitLeg, armR, armL, armRFront: true, armLFront: true, ...(lean > 0.3 ? laughP(f, 236, i) : {}) } as FigOpts, { scale: oFit[i].sc });
};
const crowdLaugh = (f: number, i: number): P => ((f >= 440 && f < 530) || f >= 1900 ? laughP(f, 440, i) : {});
/** a digger kneeling by a rear wheel, scooping with a prop just in front of his knees */
const digger = (id: number, s: SetDef, f: number, who: string, pos: V3, wheel: V3, prop: string, ph0: number, expr: Face): CastPlace => {
  const dig = Math.max(0, Math.sin(f * 0.5 + ph0)), T = nearPt(pos, wheel, 0.18, 0.46 + 0.08 * dig), fc = faceAt(id, s, f, pos, wheel);
  return C(who, pos, { expr, mode: "kneel", kneelK: 0.9, facing: fc, armR: armTo(id, s, f, pos, T, 1, fc, 1, "kneel", 10, 86), armRFront: true, armL: AR.hipL, propR: prop, tilt: 10 } as FigOpts);
};
const bud1W = (id: number, s: SetDef, f: number): CastPlace => {
  if (f < 300) return convDriver(id, s, f, 0, BUD1, { expr: "laugh" });
  if (f < 400) { const door = onG(truckPt(convP(0, 300), [1.6, 0, 0.1])), w = walkS(id, s, BUD1, [door, BUD1_DUNE], f, 302, 380); return C(BUD1, w.p, { expr: "grin", facing: w.facing, ...w.o } as FigOpts); }
  if (f < 909) {   // on the dune: laughing; S7 the periscope hands at his eyes
    const pos = BUD1_DUNE, fc = faceAt(id, s, f, pos, heroHeadW(f)), peri = sm(f, 446, 454) * (1 - sm(f, 500, 510));
    const head = HDm(BUD1, pos), c = camAt(id, s, f), r = nrm2([c.pos[2] - pos[2], 0, -(c.pos[0] - pos[0])]), tc = nrm2(sub3(c.pos, pos));
    const armR = aimK(AR.hipR, peri, () => armTo(id, s, f, pos, add3v(add3v(head, r, 0.05), [tc[0] * 0.12, 0.1, tc[2] * 0.12]), 1, fc, 1, "stand", 10, 76));
    const armL = aimK(AR.hipL, peri, () => armTo(id, s, f, pos, add3v(add3v(head, r, -0.03), [tc[0] * 0.12, -0.06, tc[2] * 0.12]), -1, fc, 1, "stand", 10, 76));
    return C(BUD1, pos, { expr: peri > 0.5 ? "grin" : "laugh", facing: fc, armR, armL, armRFront: true, armLFront: true, ...(peri < 0.5 ? crowdLaugh(f, 1) : {}) } as FigOpts);
  }
  if (f < 1755) return digger(id, s, f, BUD1, BUD1_DIG, REAR_R(f), "frisbee", 1, f < 1023 ? "strain" : "worry");
  if (f < 1812) { const w = walkS(id, s, BUD1, [BUD1_DIG, BUD1_C], f, 1760, 1810); return C(BUD1, w.p, { expr: "yikes", facing: w.facing, ...w.o } as FigOpts); }
  const fc = faceAt(id, s, f, BUD1_C, CATCH), up = sm(f, 1838, 1848);
  return C(BUD1, BUD1_C, { expr: f < 1856 ? "yikes" : "laugh", facing: fc, armR: lerpA2(AR.hipR, ARMS.upR, up), armL: lerpA2(AR.hipL, ARMS.upL, up), armRFront: true, armLFront: true, tilt: -4 * up } as FigOpts);
};
const bud2W = (id: number, s: SetDef, f: number): CastPlace => {
  if (f < 909) {   // on the dune with the cooler lid; S8 he holds it up: SUBMARINE
    const pos = BUD2_DUNE, fc = faceAt(id, s, f, pos, heroHeadW(f)), up = sm(f, 478, 488);
    return C(BUD2, pos, { expr: up > 0.5 ? "mock" : "grin", facing: fc, propR: "subLid", armR: lerpA2([[26, 20], [34, 30]] as A2, [[24, -30], [36, -66]] as A2, up), armRFront: true, armL: AR.hipL, ...(up < 0.5 || f > 500 ? crowdLaugh(f, 2) : {}), ...(f >= 500 && f < 528 ? { headTilt: 6 * Math.sin(f * 0.5) } : {}) } as FigOpts);
  }
  if (f < 1755) return digger(id, s, f, BUD2, BUD2_DIG, REAR_L(f), "subLid", 0, f < 1023 ? "strain" : "worry");
  if (f < 1812) { const w = walkS(id, s, BUD2, [BUD2_DIG, BUD2_C], f, 1760, 1810); return C(BUD2, w.p, { expr: "yikes", facing: w.facing, ...w.o } as FigOpts); }
  const fc = faceAt(id, s, f, BUD2_C, CATCH), up = sm(f, 1838, 1848);
  return C(BUD2, BUD2_C, { expr: f < 1856 ? "yikes" : "guffaw", facing: fc, armR: lerpA2(AR.hipR, ARMS.upR, up), armL: lerpA2(AR.hipL, ARMS.upL, up), armRFront: true, armLFront: true, tilt: 4 * up } as FigOpts);
};
const crowdW = (id: number, s: SetDef, f: number): CastPlace[] => {
  const look = f < 909 ? heroHeadW(f) : [-6.2, 2, 11.6] as V3, out: CastPlace[] = [];
  const cheer = sm(f, 498, 506) * (1 - sm(f, 524, 534)), pt = sm(f, 1898, 1906);
  for (const [who, pos0, pos1, i] of [[SUNW, SUN_P, SUN_T, 3], [GRD, GRD_P, GRD_T, 4]] as [string, V3, V3, number][]) {
    if (f >= 1760 && f < 1830) { const w = walkS(id, s, who, [pos0, pos1], f, 1762, 1828); out.push(C(who, w.p, { expr: "yikes", facing: w.facing, ...w.o } as FigOpts, { scale: who === SUNW ? 0.96 : 1.02 })); continue; }
    const pos = f >= 1760 ? pos1 : pos0, fc = faceAt(id, s, f, pos, look);
    const armR = pt > 0.001 ? lerpA2(AR.hipR, pointAt(id, s, f, pos, [-6.2, 3, 11.6], 1, fc, 1), pt) : lerpA2(AR.hipR, ARMS.upR, cheer);
    out.push(C(who, pos, { expr: cheer > 0.5 ? "joy" : "smile", facing: fc, armR, armL: lerpA2(AR.hipL, ARMS.upL, cheer), armRFront: true, armLFront: true, ...crowdLaugh(f, i) } as FigOpts, { scale: who === SUNW ? 0.96 : 1.02 }));
  }
  // the grill guy drives the white truck up, then walks to his grill; the fisherman drives the yellow one and stays by it
  if (f < 300) out.push(convDriver(id, s, f, 1, GRL, { expr: "laugh" }));
  else if (f < 420) { const door = onG(truckPt(convP(1, 300), [1.6, 0, 0.1])), w = walkS(id, s, GRL, [door, GRL_P], f, 302, 400); out.push(C(GRL, w.p, { expr: "grin", facing: w.facing, ...w.o } as FigOpts)); }
  else { const fc = faceAt(id, s, f, GRL_P, look), flip = Math.max(0, Math.sin(f * 0.25)); out.push(C(GRL, GRL_P, { expr: "smile", facing: fc, propR: "tongs", armR: [[24, 6], [40, -4 - 10 * flip]] as A2, armRFront: true, armL: AR.hipL, ...crowdLaugh(f, 5) } as FigOpts)); }
  if (f < 300) out.push(convDriver(id, s, f, 2, FSH, { expr: "grin" }));
  else if (f < 1760) { const door = onG(truckPt(convP(2, 300), [1.6, 0, 0.1])), w = walkS(id, s, FSH, [door, FSH_P], f, 302, 344), fc = w.moving ? w.facing : faceAt(id, s, f, FSH_P, look); out.push(C(FSH, w.p, { expr: "smile", facing: fc, ...w.o, ...crowdLaugh(f, 6) } as FigOpts)); }
  else { const w = walkS(id, s, FSH, [FSH_P, FSH_T], f, 1762, 1840), fc = w.moving ? w.facing : faceAt(id, s, f, FSH_T, look); out.push(C(FSH, w.p, { expr: f < 1840 ? "yikes" : "guffaw", facing: fc, ...w.o, ...(f >= 1900 ? laughP(f, 1900, 6) : {}) } as FigOpts)); }
  return out;
};
const rangerW = (id: number, s: SetDef, f: number): CastPlace => {
  const tap = f >= 1689 && f < 1730 ? sm(f, 1692, 1700) * (1 - sm(f, 1720, 1728)) : 0, knock = 0.04 * (bump((f - 1700) / 6) + bump((f - 1708) / 6));
  const salute = sm(f, 1214, 1220) * (1 - sm(f, 1232, 1240));
  const fc = faceAt(id, s, f, RNGP, tap > 0.3 ? SIGN_PT : f < 1400 ? heroHeadW(f) : HSTAND);
  const head = HDm(RNG, RNGP);
  let armR = aimK(AR.hipR, tap, () => armTo(id, s, f, RNGP, add3v(nearPt(RNGP, SIGN_C, 0.18, 1.34), nrm2(sub3(SIGN_C, RNGP)), knock), 1, fc, 1, "stand", 10, 88));
  armR = aimK(armR, salute, () => armTo(id, s, f, RNGP, add3v(head, [0, 0.05, 0]), 1, fc, 1, "stand", 10, 74));
  return C(RNG, RNGP, { expr: tap > 0.3 ? "stern" : "proud", facing: fc, armR, armRFront: true, propR: "megaphone", armL: AR.hipL, hatTilt: 0.2 * salute } as FigOpts);
};

// ---------------- who is in each place ----------------
const beachCast = (id: number, s: SetDef, f: number, cutaway = false): CastPlace[] => {
  const all = [heroW(id, s, f), chromeW(id, s, f), kidW(id, s, f), bud1W(id, s, f), bud2W(id, s, f), ...crowdW(id, s, f)];
  return cutaway ? all.filter((c) => c.pos[0] > TD.XC + 0.15) : all;   // the slice: everyone on the cut-away side of the plane is gone with it   // the slice: everyone on the cut-away side of the plane is gone with it
};
const rampCast = (id: number, s: SetDef, f: number): CastPlace[] => [heroW(id, s, f), rangerW(id, s, f)];
const SEAT_Q = (f: number) => {
  const q: { name: string; top: number; min: [number, number]; max: [number, number] }[] = [];
  const box = (name: string, c: V3, h: number) => q.push({ name, top: c[1], min: [c[0] - h, c[2] - h], max: [c[0] + h, c[2] + h] });
  if (f < STAND_F) box("driver seat", truckPt(heroP(f), [0.42, 1.1, 0.3]), 0.3);
  if (f < 300 || (f >= 660 && f < 909)) box("chrome driver seat", truckPt(chromeP(f), [0.42, 1.1, 0.3]), 0.4);
  if (f < 222) box("chrome window sill", truckPt(chromeP(f), [0.92, 1.31, 0.12]), 0.45);
  if (f >= 1023 && f < 1263) box("hood", hoodSeat(chromeP(f)), 0.45);
  if (f < 300) for (let i = 0; i < 3; i++) box("convoy seat " + (i + 1), truckPt(convP(i, f), [0.42, 1.0, 0.32]), 0.3);
  return q;
};

/** the frame a riding camera uses: the truck's position, its heading averaged over +-n frames, no body pitch or roll */
const camPose = (pf: (f: number) => TruckPose, f: number, n = 12): TruckPose => {
  const P = pf(f); let sx = 0, sz = 0; for (let d = -n; d <= n; d += 2) { const q = pf(f + d); sx += Math.sin(q.yaw); sz += Math.cos(q.yaw); }
  return { ...P, yaw: Math.atan2(sx, sz), pitch: 0, roll: 0 };
};
/** an aimed arm blended in only while it is used (an armTo call at k = 0 would still log its reach) */
const aimK = (base: A2, k: number, fn: () => A2): A2 => (k > 0.001 ? lerpA2(base, fn(), k) : base);
/** a pointing arm toward a far target (screen direction only, a near-straight arm; nothing is held, so no reach log) */
const pointAt = (id: number, s: SetDef, f: number, P: V3, T: V3, side: 1 | -1, fs: number, sc: number, mode = "stand"): A2 => {
  const c = camAt(id, s, f), yaw = Math.atan2(c.pos[0] - P[0], c.pos[2] - P[2]), lat = (T[0] - P[0]) * Math.cos(yaw) - (T[2] - P[2]) * Math.sin(yaw);
  const X = 300 + lat / (SU * sc), Y = 975 - (T[1] - P[1]) / (SU * sc) - (SHOULDER_DY[mode] ?? 0), hx = (X - 300 - 3 * 2.36 * fs - side * 75) / 2.36, hy = (Y - 447) / 2.36, L = Math.hypot(hx, hy) || 1;
  const h: [number, number] = [(hx / L) * 60, (hy / L) * 60]; return [[h[0] * 0.5 + side * 4, h[1] * 0.5 + 4], h];
};
/** the camera's distance to a point (drivers far from the lens keep a plain hands-on-the-wheel pose: nothing to check there) */
const camD = (id: number, s: SetDef, f: number, P: V3) => { const c = camAt(id, s, f); return Math.hypot(c.pos[0] - P[0], c.pos[1] - P[1], c.pos[2] - P[2]); };
const WHEEL_R: A2 = [[26, 10], [44, 4]], WHEEL_L: A2 = [[-10, 14], [18, 8]];
/** a far look point on the same ray (tracking shots: the guard measures speed against the look distance, and the background,
 *  not the tracked subject, is what slides) */
const farLook = (s0: Shot, D = 14): Shot => { const d = sub3(s0.look, s0.pos), L = Math.hypot(d[0], d[1], d[2]) || 1; return L >= D ? s0 : { ...s0, look: add3v(s0.pos, d, D / L) }; };
const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const nrm3 = (v: V3): V3 => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
/** a whip that lands by diving in: the view swings onto the new subject in the first nw frames while the camera's distance to the
 *  landing aim shrinks by a constant ratio per frame (constant image speed), arriving on the landing framing at f1; `via` bends
 *  the path (a lift over a truck) */
const diveTo = (from: (f: number) => Shot, f0: number, to: (f: number) => Shot, f1: number, nw = 10, lift = 0) => (f: number): Shot => {
  const a = from(f0), b = to(f), T = b.look, u = clamp01((f - f0) / (f1 - f0)), e = u < 0.12 ? (u / 0.12) ** 2 * 0.06 : u > 0.88 ? 1 - ((1 - u) / 0.12) ** 2 * 0.06 : 0.06 + (u - 0.12) * (0.88 / 0.76);
  const dA = Math.max(0.5, dist3(a.pos, T)), dB = Math.max(0.5, dist3(b.pos, T)), d = dA * Math.pow(dB / dA, clamp01(e));
  const ua = sub3(a.pos, T), ub = sub3(b.pos, T), w = glide(u), dir = add3v(sc3(ua, (1 - w) / dA), ub, w / dB), dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const pos: V3 = [T[0] + (dir[0] / dl) * d, T[1] + (dir[1] / dl) * d + lift * Math.sin(Math.PI * u), T[2] + (dir[2] / dl) * d];
  const k = glide((f - f0) / nw), la = a.look, aimA = add3v(pos, sub3(la, a.pos), 1);
  return { pos, look: lerp3(aimA, T, k), fov: lerp(a.fov ?? 50, b.fov ?? 50, glide(u)), roll: 0 };
};

// ================================================= THE SHOTS =================================================
/** quick punch-ins on key words (a dolly of m metres toward the aim over dur frames): a new framing inside a held shot */
const punchOn = (fn: (f: number) => Shot, hits: [number, number, number][]) => (f: number): Shot => {
  const c = fn(f), d = nrm3(sub3(c.look, c.pos)); let m = 0; for (const [p, mm, dur] of hits) m += mm * glide((f - p) / dur);
  return { ...c, pos: add3v(c.pos, d, m) };
};
/** a quick zoom punch-in (the lens narrows by frac over dur frames): a new framing that reads even over a far background */
const zoomOn = (fn: (f: number) => Shot, hits: [number, number, number][]) => (f: number): Shot => {
  const c = fn(f); let k = 0; for (const [p, fr, dur] of hits) k += fr * glide((f - p) / dur);
  return { ...c, fov: (c.fov ?? 50) * (1 - k) };
};
const act = (id: number, f: number, s: SetDef, cast: CastPlace[], subj: string | null, focus: V3, extra: Partial<Act> & { qa?: unknown } = {}): Act =>
  ({ cast, subj, focus, ctl: { ...CTL17(f, id), ...camCtl(id, s, f), ...(FLOCK[id] ? { gOn: 1, gx: FLOCK[id][0], gy: FLOCK[id][1], gz: FLOCK[id][2] } : {}) }, qa: { seats: SEAT_Q(f) }, ...extra } as Act);
/** gulls wheeling near the lens in some held shots (their circle's centre) */
const FLOCK: Record<number, V3> = { 18: [60.0, 6.1, 14.4], 24: [-6.0, 5.2, 12.5], 26: [66.5, 9.0, 23.5] };
/** the shot's camera position, for the set (it keeps spray puffs off the lens) */
const camCtl = (id: number, s: SetDef, f: number) => { const c = camAt(id, s, f); return { camX: c.pos[0], camY: c.pos[1], camZ: c.pos[2] }; };
const truckFocus = (f: number): V3 => { const P = heroP(f); return truckPt(P, [0, 1.0, 0.5]); };

// ================================================= S1 (0-66) "With the biggest tide of the year rolling in,": already rolling: through the
// open driver window the old man hauls the wheel toward the sea, the truck bouncing down the slope, the brass key swinging; through
// the windshield a big wave rears up ahead; 1.8 s he leans over the wheel. The camera rides beside the window and arcs back along it.
const c1f = (f: number): Shot => {
  const P = camPose(heroP, f, 10), h = heroHeadW(f), sd = sideOf(P), fw = fwdOf(P), arc = lerp(0.35, -0.95, sm(f, -24, 96)), D = 1.85 + 0.2 * sm(f, 0, 66);
  return farLook({ pos: [h[0] + sd[0] * D + fw[0] * arc, h[1] + 0.08, h[2] + sd[2] * D + fw[2] * arc], look: [h[0] + fw[0] * 0.25, h[1] - 0.12, h[2] + fw[2] * 0.25], fov: 50, roll: 0 });
};
SHOT_CAMS[1] = () => [K(0, c1f, 1, true)];
SHOT_ACTS[1] = (f, s) => act(1, f, s, beachCast(1, s, f), HERO, heroHeadW(f));
lens(-2, 13, 1, (f) => heroHeadW(f)); lens(66, 0, 16);

// ================================================= S2 (66-132) move "...he drove his truck straight at the ocean.": the camera cranes up and
// back off the cab: the little teal truck bounces down the beach straight at the surf, a wave as tall as a house rearing ahead.
/** a camera that hands over from shot A to shot B: positions blend, the aim turns from A's direction to B's (both keep their subject) */
const blendShot = (A: Shot, B: Shot, u: number): Shot => {
  const da = nrm3(sub3(A.look, A.pos)), db = nrm3(sub3(B.look, B.pos)), pos = lerp3(A.pos, B.pos, u), dir = nrm3(lerp3(da, db, u));
  return { pos, look: add3v(pos, dir, lerp(dist3(A.look, A.pos), dist3(B.look, B.pos), u)), fov: lerp(A.fov ?? 50, B.fov ?? 50, u), roll: 0 };
};
const c2crane = (f: number): Shot => { const p = heroAt(f), q = heroAt(132); return farLook({ pos: [p.x - 3.3, TG(p.x - 3.3, p.z + 5.0) + 4.0, p.z + 5.0], look: lerp3(heroHeadW(f), [q.x + 9.0, 0.8, q.z - 4.0], sm(f, 80, 134)), fov: 56, roll: 0 }, 18); };
const c2f = (f: number): Shot => blendShot(c1f(f), c2crane(f), glide((f - 66) / 54));
SHOT_CAMS[2] = () => [K(66, c2f, 1)];
SHOT_ACTS[2] = (f, s) => act(2, f, s, beachCast(2, s, f), null, truckFocus(f));

// ================================================= S3 (132-222) CUT ""Wrong way, grandpa!" yells the big guy in the chrome pickup,": parked
// high on the beach facing east, the big guy leans out of his sea-side window and points down the beach at the old truck (small,
// far left); he laughs and slaps his door, then ducks back in and grabs the wheel.
const H3 = (() => { const P = chromeP(170), sd = sideOf(P), h = chromeHeadW(170); return add3v(add3v(h, sd, 0.6), [0, 0.3, 0]); })();
/** over his shoulder from the beach: 28 deg off the line from the old truck through him, so he yells half-turned away (Rick's
 *  mock two-shot) and the old truck sits down the beach beside his head; it drifts as the old truck rolls */
const c3f = (f: number): Shot => {
  // the hero is a fixed reference (he drives out of frame right as the line turns to the convoy); weighted toward the big guy so his
  // head sits on the left third with the convoy's lead truck and the dunes behind him
  const h = heroHeadW(Math.min(f, 165)), d = nrm2(sub3(H3, heroHeadW(140))), az = Math.atan2(d[0], d[2]) + (16 * Math.PI) / 180, R3 = lerp(3.2, 2.9, sm(f, 132, 200));
  const pos: V3 = [H3[0] + Math.sin(az) * R3, H3[1] + 0.45, H3[2] + Math.cos(az) * R3], a1 = nrm3(sub3([H3[0], H3[1] - 0.1, H3[2]], pos)), a2 = nrm3(sub3([h[0], h[1] + 0.5, h[2]], pos));
  return { pos, look: add3v(pos, nrm3(add3v([a1[0] * 1.45, a1[1] * 1.45, a1[2] * 1.45], [a2[0] * 0.55, a2[1] * 0.55, a2[2] * 0.55])), 12), fov: 44, roll: 0 };
};
SHOT_CAMS[3] = () => [K(132, PAN(c3f, [[203, -8, 9]]), 1, true)];   // a quick pan onto him on 'chrome'
SHOT_ACTS[3] = (f, s) => act(3, f, s, beachCast(3, s, f), CHR, H3);

// ================================================= S4 (222-300) move "as every other truck races for the dunes.": alongside the chrome truck
// as it roars up the soft sand with the convoy, sand fountaining off the wheels, the drivers laughing out of their windows; rising
// to frame the dunes and the crowd under the umbrellas on 'dunes'.
const c4f = (f: number): Shot => {
  // a hand-held move on the sand: close on the big guy laughing at his wheel as he guns it past (the convoy pulling out behind him),
  // then the camera rises and swings round after him as he roars up the beach toward the dunes and the crowd
  const u = glide((f - 222) / 77), pos = crPt([[-11.0, 3.0, -0.4], [-10.0, 3.3, 0.7], [-9.2, 3.8, 2.0], [-8.6, 4.4, 3.3]], u);
  const raw = (g: number): V3 => { const h = chromeHeadW(g), o1 = convP(0, g), h0 = lerp3([h[0], h[1] - 0.15, h[2]], [o1.x, 1.6, o1.z], 0.12); return lerp3(h0, [-6.4, 2.2, 13.5], sm(g, 230, 299)); };
  let tgt: V3 = [0, 0, 0]; for (let k = -10; k <= 10; k += 2) tgt = add3v(tgt, raw(Math.max(222, f + k)), 1 / 11);   // an operator's smoothed pan
  return farLook({ pos, look: tgt, fov: 68, roll: 0 }, 30);
};
SHOT_CAMS[4] = () => [K(222, c4f, 1, true)];   // a 6-frame dissolve on 'as every other truck races' (planned hard cuts stay at 4)
SHOT_ACTS[4] = (f, s) => act(4, f, s, beachCast(4, s, f), null, truckPt(chromeP(f), [0, 1.2, 0]));

// ================================================= S5 (300-372) dissolve "The old man just says, "Ocean's the road,"": in his cab through his
// passenger window from the land side, 3/4, the sea bright beyond him: he pats the brass key; deadpan 'Ocean's the road' (lip-sync); he turns the wheel.
const c5f = (f: number): Shot => { const P = camPose(heroP, f, 10), k = sm(f, 300, 372); return farLook({ pos: truckPt(P, [lerp(-1.75, -1.62, k), 1.72, lerp(0.34, 0.3, k)]), look: truckPt(P, [0.42, 1.58, 0.26]), fov: 50, roll: 0 }, 10); };   // beside the passenger door, behind the wing mirror
SHOT_CAMS[5] = () => [K(300, c5f, 1, true)];
SHOT_ACTS[5] = (f, s) => act(5, f, s, beachCast(5, s, f), HERO, heroHeadW(f), { qa: { seats: SEAT_Q(f), tags: [{ name: "key", pos: truckPt(heroP(f), [0.27, 1.25, 0.58]), size: 0.08 }] } });
lens(299, 13, 1, (f) => heroHeadW(f));

// ================================================= S6 (372-426) through "and rolls along the edge of the foam.": straight back from his passenger
// window and up, landward: it rolls along the edge of the foam, tires on the dark wet sand, the foam line dead straight;
// a crab scuttles out of the way.
const c6f = (f: number): Shot => {
  const P = camPose(heroP, f, 10), u = glide((f - 372) / 50);
  const pos = truckPt(P, crPt([[-1.62, 1.72, 0.3], [-2.8, 1.95, 0.38], [-4.2, 2.25, 0.7], [-5.4, 2.5, 1.1]], u)), lk = truckPt(P, lerp3([0.42, 1.58, 0.26], [0.6, 0.8, 0.4], u));
  return farLook({ pos, look: lk, fov: lerp(50, 56, u), roll: 0 }, lerp(10, 16, u));
};
SHOT_CAMS[6] = () => [K(372, c6f, 2)];
SHOT_ACTS[6] = (f, s) => act(6, f, s, beachCast(6, s, f), null, truckFocus(f));
lens(372, 0, 14);

// ================================================= S7 (426-477) dissolve "By the next wave, the whole beach": from the dune top behind them, the
// buddies and the crowd point down at the old truck rolling along the foam and laugh; one buddy makes periscope hands at his eyes; the camera drifts right along them.
const c7: Cam = cam3([-13.3, TG(-13.3, 21.8) + 1.0, 21.8], [-13.0, 0.9, 1.0], 54);
SHOT_CAMS[7] = () => [K(426, FS(() => c7, 426, 0.0001, -0.006), 1, true)];
SHOT_ACTS[7] = (f, s) => act(7, f, s, beachCast(7, s, f), BUD1, HD(BUD1, BUD1_DUNE));

// ================================================= S8 (477-528) move "calls him the Submarine.": on to the second buddy holding up his cooler
// lid with SUBMARINE scrawled on it; the crowd cheers as he waves it, landing on 'Submarine'.
const c8 = frameOn(HD(BUD2, BUD2_DUNE), 192, 0.2, 50, 50, 0.35, 0.45);   // downhill of him, looking up at the lid (behind him the camera sat in the dune top)
SHOT_CAMS[8] = () => [K(477, F(() => c8, 477, 0.0015, [[500, 0.006, 12]]), 1, true)];   // a 6-frame dissolve from the dune-top wide
SHOT_ACTS[8] = (f, s) => act(8, f, s, beachCast(8, s, f), BUD2, HD(BUD2, BUD2_DUNE));

// ================================================= S9 (528-624) dissolve ""Say hi to the fish, Submarine!" shouts the chrome guy,": he stands on
// his running board, hands cupped, and shouts (lip-sync), the umbrellas flapping; then the camera cranes up over his cab so the old
// truck far below and the huge wave rising behind it sit past his shoulder; he points and laughs.
const CRB = (f: number) => truckPt(chromeP(f), [1.22, 0.55, 0.0]);
const H9 = HDm(CHR, CRB(560), CSC);
/** over his shoulder from above his hood: he stands on the running board (door shut), the old truck far below on the strip; the
 *  camera sits 32 deg off the line from the old truck through him, so it drifts as the truck rolls east and the wave rises */
const c9f = (f: number): Shot => {
  const C9 = HDm(CHR, CRB(f), CSC), hp = heroHeadW(Math.max(540, f)), d = nrm2(sub3(C9, hp)), az = Math.atan2(d[0], d[2]) + (32 * Math.PI) / 180, R9 = lerp(3.3, 2.9, sm(f, 528, 590));
  const pos: V3 = [C9[0] + Math.sin(az) * R9, C9[1] + 0.48, C9[2] + Math.cos(az) * R9];
  const a1 = nrm3(sub3([C9[0], C9[1] - 0.12, C9[2]], pos)), a2 = nrm3(sub3([hp[0], hp[1] + 0.4, hp[2]], pos));
  return { pos, look: add3v(pos, nrm3(add3v(a1, a2)), 12), fov: 64, roll: 0 };
};
SHOT_CAMS[9] = () => [K(528, c9f, 1, true)];
SHOT_ACTS[9] = (f, s) => act(9, f, s, beachCast(9, s, f), CHR, H9);
lens(527, 0, 1);

// ================================================= S10 (624-660) CUT "as a wave swallows the old man's truck.": low on the strip ahead of the
// truck: a wave twice its height curls over it and crashes, burying it in foam; spray flies up; a short shake on the crash.
const X10 = heroAt(624).x + 10.6;
const c10: Cam = cam3([X10, TG(X10, 4.6) + 0.75, 4.6], [X10 - 7.6, 1.5, 1.6], 62);
SHOT_CAMS[10] = () => [K(624, F(() => c10, 624, 0.003), 1, true)];
SHOT_ACTS[10] = (f, s) => act(10, f, s, beachCast(10, s, f), null, truckFocus(f));
KICKS.push([652 / 30, 1.4], [656 / 30, 0.8]);
lens(623, 0, 1);

// ================================================= S11 (660-693) CUT "But when the foam": at his window, the windshield beside him solid foam; the old man
// calmly flicks the wipers on; they sweep while he keeps both hands on the wheel.
// (from the land side, through his passenger window: the foam-covered windshield beside him, the sea pouring past his own window)
const c11f = (f: number): Shot => { const P = camPose(heroP, f, 10), k = sm(f, 660, 693); return farLook({ pos: truckPt(P, [-0.5, 1.62, lerp(-0.32, -0.28, k)]), look: truckPt(P, [0.4, 1.42, 0.45]), fov: 58, roll: 0 }, 8); };   // inside, from the passenger seat: him, the wheel, the foam-covered windshield
SHOT_CAMS[11] = () => [K(660, c11f, 1, true)];
SHOT_ACTS[11] = (f, s) => act(11, f, s, beachCast(11, s, f), HERO, heroHeadW(f));
lens(659, 13, 1, (f) => heroHeadW(f));

// ================================================= S12 (693-765) through "slides back, he's still rolling.": back out from his window and ahead:
// the teal truck still rolling as the foam slides off the beach, water pouring out of its doors, wipers flapping, seaweed on the
// mirror like a wig, a crab riding the hood.
const c12f = (f: number): Shot => {
  const P = camPose(heroP, f, 10), u = glide((f - 693) / 70);
  return farLook({ pos: truckPt(P, crPt([[-1.9, 1.55, 2.4], [-2.4, 1.45, 3.2], [-2.9, 1.35, 4.0], [-3.3, 1.3, 4.6]], u)), look: truckPt(P, lerp3([0.2, 1.3, 0.2], [0.1, 1.1, 0.0], u)), fov: 54, roll: 0 }, 18);
};
SHOT_CAMS[12] = () => [K(693, PAN(c12f, [[741, 7.8, 8]]), 1, true)];   // dissolve outside: the foam slides off his windshield; a quick pan on 'still rolling'
SHOT_ACTS[12] = (f, s) => act(12, f, s, beachCast(12, s, f), f < 716 ? HERO : null, f < 716 ? heroHeadW(f) : truckFocus(f));
lens(693, 0, 14);

// ================================================= S13 (765-828) whip "Up by the dunes, the chrome truck guns it,": in his cab the big guy's
// jaw drops; he sets his jaw, grips the wheel with both hands and leans back to floor it; the camera pushes in at his window.
const c13f = (f: number): Shot => {
  const P = chromeP(f), h = chromeHeadW(772), sd = sideOf(P), fw = fwdOf(P), D = lerp(3.6, 3.2, sm(f, 770, 828));   // the frame holds; he moves in it
  return { pos: [h[0] + sd[0] * D + fw[0] * 0.85, h[1] + 0.05, h[2] + sd[2] * D + fw[2] * 0.85], look: [h[0] + fw[0] * 0.2, h[1] - 0.1, h[2] + fw[2] * 0.2], fov: 50, roll: 0 };
};
SHOT_CAMS[13] = () => [K(765, PAN(c13f, [[795, -5, 8]]), 1, true)];   // dissolve to the big guy in his cab; a quick pan on 'dunes'
SHOT_ACTS[13] = (f, s) => act(13, f, s, beachCast(13, s, f), CHR, chromeHeadW(f));

// ================================================= S14 (828-909) CUT "and its giant tires spin.": low beside his giant rear tire as it spins;
// a rooster tail of dry sand flies higher than the truck and buries a beach umbrella and the kid's sandcastle; the kid ducks.
const c14f = (f: number): Shot => { const k = sm(f, 828, 909), x = lerp(-4.9, -5.1, k), z = lerp(4.0, 3.7, k); return farLook({ pos: [x, TG(x, z) + lerp(0.8, 0.9, k), z], look: [-7.0, TG(-7.0, 9.8) + 1.0, 9.8], fov: 64, roll: 0 }, 10); };   // low, seaward of the kid's castle: him in the foreground, the spinning wheel and the rooster tail arcing over him
SHOT_CAMS[14] = () => [K(828, c14f, 1, true)];
SHOT_ACTS[14] = (f, s) => act(14, f, s, beachCast(14, s, f), null, truckPt(chromeP(f), [-0.8, 0.5, -1.62]));
KICKS.push([838 / 30, 1.0], [846 / 30, 0.6]);

// ================================================= S15 (909-969) dissolve "At four, they sink to the rims.": the giant front tire sunk to its
// rim; the big guy's hand slaps the fender, his gold watch reads 4:00; his sunglasses slide off into the sand beside the tire.
const P15 = chromeP(940), W15 = truckPt(P15, [0.8, 0.38, 1.62]), sd15 = sideOf(P15), fw15 = fwdOf(P15);
const c15: Cam = cam3([W15[0] + sd15[0] * 1.55 - fw15[0] * 0.6, W15[1] + 0.34, W15[2] + sd15[2] * 1.55 - fw15[2] * 0.6], [W15[0] + fw15[0] * 0.1, W15[1] + 0.16, W15[2] + fw15[2] * 0.1], 44);
/** a gold wristwatch dial reading 4:00 (story text on the watch), at his wrist */
const watchCard = (pos: V3, a: number): FxSpec => ({ kind: "card", key: "watch400", pos, w: 0.12, h: 0.12, cw: 128, ch: 128, op: a,
  draw: (p) => { const g = p.g; g.fillStyle = "#d8a838"; g.strokeStyle = INKC; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 56, 0, 6.3); g.fill(); g.stroke();
    g.fillStyle = "#1a1a1e"; g.beginPath(); g.arc(64, 64, 42, 0, 6.3); g.fill(); g.fillStyle = "#ffe08a"; g.font = "700 34px DejaVu Sans Mono, monospace"; g.textAlign = "center"; g.fillText("4:00", 64, 76); } });
const shadesCard = (pos: V3, rot: number): FxSpec => ({ kind: "card", key: "shades", pos, w: 0.2, h: 0.08, rot, cw: 128, ch: 52,
  draw: (p) => { const g = p.g; g.fillStyle = "#1d2433"; g.strokeStyle = INKC; g.lineWidth = 5; for (const x of [8, 70]) { g.beginPath(); g.roundRect(x, 10, 50, 32, 10); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(58, 20); g.lineTo(70, 20); g.stroke(); } });
SHOT_CAMS[15] = () => [K(909, punchOn(F(() => c15, 909, 0.0022), [[949, 0.3, 10]]), 1, true)];   // punch on 'rims'
SHOT_ACTS[15] = (f, s) => {
  const cast = beachCast(15, s, f), ch = cast.find((c) => c.who === CHR || c.who === CHRN)!;
  const fender = truckPt(P15, [0.98, 0.93, 1.62]), wr: V3 = [lerp(ch.pos[0], fender[0], 0.75), fender[1] + 0.16, lerp(ch.pos[2], fender[2], 0.75)];
  const fall = sm(f, 946, 960), sh: V3 = [lerp(W15[0] + sd15[0] * 0.75, W15[0] + sd15[0] * 0.55, fall), lerp(W15[1] + 1.3, TG(W15[0], W15[2]) + 0.03, fall * fall), lerp(W15[2] + sd15[2] * 0.75 + fw15[2] * 0.3, W15[2] + sd15[2] * 0.55 + fw15[2] * 0.35, fall)];
  return act(15, f, s, cast, null, W15, { fx: fxs(f >= 914 && f < 966 ? watchCard(wr, sm(f, 914, 920) * (1 - sm(f, 956, 965))) : null, f >= 944 ? shadesCard(sh, 0.4 + 2.2 * fall) : null),
    qa: { seats: SEAT_Q(f), tags: [{ name: "rims", pos: W15, size: 0.6 }, { name: "watch", pos: wr, size: 0.12 }, ...(f >= 944 ? [{ name: "sunglasses", pos: sh, size: 0.2 }] : [])] } });
};
lens(908, 14, 1, () => W15);

// ================================================= S16 (969-1023) dissolve "By ten past, the axles.": buried to the axles; the buddies dig with a
// frisbee and the cooler lid, sand flying; the big guy shoves at the bumper; 4:10 on the lifeguard tower's clock behind.
const c16: Cam = cam3([-13.4, TG(-13.4, 5.4) + 1.8, 5.4], [-7.0, 1.5, 10.0], 62);
SHOT_CAMS[16] = () => [K(969, FS(() => c16, 969, 0.001, -0.012), 1, true)];
SHOT_ACTS[16] = (f, s) => act(16, f, s, beachCast(16, s, f), CHRN, [-6.6, 1.2, 9.6], { fx: fxs(...[0, 1].map((i) => dustCard("dig" + i, [i ? -5.4 : -8.0, TG(-6.5, 9.3) + 0.35, 9.3], 0.55, 0.7 * Math.max(0, Math.sin(f * 0.45 + i * 1.7)), i + 2))) });
lens(968, 0, 1);

// ================================================= S17 (1023-1125) dissolve "By half past, it's lying on its belly like a beached whale.": high:
// the chrome truck flat on its belly in the sand; the kid pours a pail of water over its hood like rescuing a whale; the first foam
// slides up the beach toward it; the big guy sits on the hood with his head in his hands; 4:30 on the tower clock. Slow crane down.
const c17a: Cam = cam3([-10.4, 6.0, 4.4], [-5.4, 2.0, 13.4], 58), c17b: Cam = cam3([-8.3, 2.9, 9.0], [-4.7, 1.8, 13.4], 58);
SHOT_CAMS[17] = () => [K(1023, PAN(glideTo(stillC(c17a), 1023, stillC(c17b), 1125), [[1094, -7, 8]]), 1, true)];   // a quick pan on 'beached whale'
SHOT_ACTS[17] = (f, s) => act(17, f, s, beachCast(17, s, f), CHRN, HDm(CHRN, hoodSeat(chromeP(1060)), CSC));

// ================================================= S18 (1125-1197) dissolve "The old man rolls up the exit ramp": at the far end of the beach the
// teal truck rolls along a narrowing strip of dark sand between the foam and the dune and swings onto the wooden exit ramp.
const TOP: V3 = [58.5, ROAD_Y + 4.3, 21.8];   // high above the ranger and his sign, so they sit below the climbing truck in the frame
const c18f = (f: number): Shot => { const p = heroAt(f); return farLook({ pos: TOP, look: [p.x, heroGround(p.x, p.z) + 1.0, p.z], fov: 50, roll: 0 }, 18); };
SHOT_CAMS[18] = () => [K(1125, PAN(c18f, [[1152, 7, 9]]), 1, true)];   // a quick pan off him as he reaches the ramp (shot-change margin)
SHOT_ACTS[18] = (f, s) => act(18, f, s, [heroW(18, s, f)], null, truckFocus(f));   // the ranger stays off screen until S26 (in S18/S19 he only ever showed as half a face on the right edge)

// ================================================= S19 (1197-1263) move "as the last strip of hard sand disappears.": from the top, past the
// ranger's shoulder: the truck climbs the ramp toward us, the old man tips his bucket hat to the ranger; behind its rear tires a wave
// washes over the last strip of sand; he pats the brass key. The camera rises with the truck.
const c19f = (f: number): Shot => {   // MS from ahead of the climbing truck, locked to it (it rises with the truck), the beach and the wave behind it
  const h = heroHeadW(f), k = sm(f, 1197, 1263);   // world-axis offsets (the ramp runs along +z): the camera rises and climbs with him but never yaws with the truck's last turn
  const off: V3 = [lerp(2.1, 1.9, k), lerp(0.62, 0.66, k), lerp(2.2, 1.9, k)], rl = Math.hypot(off[0], off[2]), rx = off[2] / rl, rz = -off[0] / rl;   // (rx, rz): screen right
  return farLook({ pos: add3v(h, off), look: [h[0] - 0.3 * off[0] + 0.12 * rx, h[1] - 0.3 * off[1] - 0.1, h[2] - 0.3 * off[2] + 0.12 * rz], fov: 50, roll: 0 }, 18);   // him on the left third, the wave behind   // front three-quarter, through his open window
};
SHOT_CAMS[19] = () => [K(1197, PAN(c19f, [[1221, -7, 9]]), 1, true)];   // quick pan on 'washes over the last strip': the wave behind the rear tires
SHOT_ACTS[19] = (f, s) => act(19, f, s, [heroW(19, s, f)], HERO, heroHeadW(f), { qa: { seats: SEAT_Q(f), tags: [{ name: "key", pos: truckPt(heroP(f), [0.27, 1.25, 0.58]), size: 0.08 }] } });

// ================================================= S20 (1263-1326) dissolve "You see, dry sand is": a slice cut straight down through the beach
// under the chrome truck: loose dry grains to its belly, the big guy kneeling just behind the cut line, digging; slow push in.
const c20: Cam = cam3([-12.6, 0.38, 8.4], [-6.9, 0.15, 9.6], 58);
SHOT_CAMS[20] = () => [K(1263, F(() => c20, 1263, 0.0028), 1, true)];
SHOT_ACTS[20] = (f, s) => act(20, f, s, beachCast(20, s, f, true), CHRN, HDm(CHRN, G17(-6.4, 8.75), CSC, { mode: "kneel", kneelK: 0.9 } as P), { qa: { seats: SEAT_Q(f), tags: [{ name: "dry sand", pos: [-6.9, 0.1, 10.0], size: 3 }] } });
lens(1262, 0, 1);

// ================================================= S21 (1326-1392) dissolve "tiny loose balls that roll out from under a tire.": macro: grains big
// as marbles roll out from under the tread like ball bearings as the tire turns; it sinks a little more.
const c21: Cam = cam3([TD.MACRO[0] - 1.6, 0.45, 2.6], [TD.MACRO[0], 0.2, 0], 45);
SHOT_CAMS[21] = () => [K(1326, F(() => c21, 1326, 0.004), 1, true)];
SHOT_ACTS[21] = (f) => ({ cast: [], subj: null, focus: [TD.MACRO[0], 0.25, 0.3], ctl: CTL17(f, 21), qa: { tags: [{ name: "dry sand", pos: [TD.MACRO[0], 0.15, 0.4], size: 2 }, { name: "tires", pos: [TD.MACRO[0], 1.0, 0], size: 2.4 }] } } as Act);
lens(1325, 14, 1, () => [TD.MACRO[0], 0.25, 0.3]);

// ================================================= S22 (1392-1458) dissolve "But wet sand is glued grain to grain": the camera glides along the
// slice down the beach to the wet strip: the old truck's track barely a dent on top, the dark grains packed below; the kid crouches
// at the edge poking the packed sand.
const c22f = (f: number): Shot => { const k = glide((f - 1392) / 66), z = lerp(7.6, 2.6, k); return farLook({ pos: [lerp(-10.2, -9.6, k), lerp(0.55, 0.42, k), z - 0.7], look: [-6.9, lerp(-0.2, -0.02, k), z + 0.1], fov: 52, roll: 0 }, 6); };
SHOT_CAMS[22] = () => [K(1392, c22f, 1, true)];
SHOT_ACTS[22] = (f, s) => act(22, f, s, beachCast(22, s, f, true), f > 1430 ? KIDC : null, [-6.9, 0, lerp(7.7, 2.7, glide((f - 1392) / 66))], { qa: { seats: SEAT_Q(f), tags: [{ name: "wet sand", pos: [-6.9, -0.1, 2.4], size: 2 }, { name: "old truck", pos: [-6.8, TG(-6.8, 1.3) + 0.02, 1.3], size: 1.2 }] } });
lens(1391, 0, 1);

// ================================================= S23 (1458-1515) dissolve "by tiny bridges of water.": macro: tiny bridges of water stretch
// between the grains like threads of glass; a pebble presses down and the bridges hold.
const c23: Cam = cam3([TD.MACRO[0] + 8 - 0.8, 0.5, 1.3], [TD.MACRO[0] + 8, 0.15, 0], 45);
SHOT_CAMS[23] = () => [K(1458, F(() => c23, 1458, 0.004), 1, true)];
SHOT_ACTS[23] = (f) => ({ cast: [], subj: null, focus: [TD.MACRO[0] + 8, 0.15, 0.1], ctl: CTL17(f, 23), qa: { tags: [{ name: "wet sand", pos: [TD.MACRO[0] + 8, 0.1, 0], size: 1.5 }, { name: "water bridges", pos: [TD.MACRO[0] + 8, 0.14, 0.1], size: 0.8 }] } } as Act);
lens(1457, 14, 1, () => [TD.MACRO[0] + 8, 0.15, 0.1]);

// ================================================= S24 (1515-1584) dissolve "Ever built a sandcastle with dry sand?": by the stuck truck the kid
// lifts his flipped pail of dry sand and the tower slumps into a heap; his face falls.
const c24: Cam = cam3([-12.3, TG(-12.3, 6.0) + 0.95, 6.0], [-9.7, TG(-9.7, 8.1) + 0.5, 8.1], 50);
SHOT_CAMS[24] = () => [K(1515, PAN(F(() => c24, 1515, 0.0025), [[1400, 2.5, 1], [1534, 4, 8]]), 1, true)];   // framed 2.5 deg left of c24 so no one is cut by an edge; a quick pan on 'sandcastle'   // a quick pan on 'sandcastle'
SHOT_ACTS[24] = (f, s) => act(24, f, s, beachCast(24, s, f), KIDC, HDm(KIDC, KID_DRY, KSC, { mode: "kneel", kneelK: 0.8 } as P));
lens(1514, 0, 1);

// ================================================= S25 (1584-1689) move "It pours away, but damp sand stands up like a brick.": he runs to the
// foam edge, scoops dark wet sand and packs his pail, flips it at his spot and lifts: a tall tower stands; he knocks on it and it
// clonks like a brick; the big guy stares at it. The camera drifts with him to the foam and back and pushes in on the tower.
const kidLookS = (f: number): V3 => { let x = 0, z = 0, n = 0; for (let d = -8; d <= 8; d += 2) { const p = kidPosW(f + d); x += p[0]; z += p[2]; n++; } return [x / n, 0, z / n]; };
/** wide enough to keep the slumped dry heap in frame while he runs to the foam and back; then it pushes in on the wet tower */
const S25C: V3 = [-9.0, 0, 7.1];
const c25f = (f: number): Shot => {
  const kp = kidLookS(f), k2 = sm(f, 1640, 1680), cx = lerp(kp[0], TD.CWET[0], k2), cz = lerp(kp[2], TD.CWET[2], k2);   // on the kid, then his tower
  const look: V3 = [cx, TG(cx, cz) + lerp(0.55, 0.35, k2), cz], D = lerp(5.6, 2.8, k2), px = cx - 0.97 * D, pz = cz - 0.26 * D;
  return farLook({ pos: [px, TG(px, pz) + lerp(1.0, 0.75, k2), pz], look, fov: 58, roll: 0 }, 16);
};
SHOT_CAMS[25] = () => [K(1584, PAN(c25f, [[1660, 7, 9]]), 62)];   // a quick pan up to the big guy staring down at the brick (he was sliced by the right edge)
SHOT_ACTS[25] = (f, s) => act(25, f, s, beachCast(25, s, f), KIDC, f < 1640 ? HDm(KIDC, kidPosW(f), KSC) : G17(TD.CWET[0], TD.CWET[2]));
lens(1584, 13, 16, (f) => f < 1640 ? HDm(KIDC, kidPosW(f), KSC) : add3v(G17(TD.CWET[0], TD.CWET[2]), [0, 0.3, 0])); lens(1656, 13, 16, () => add3v(G17(TD.CWET[0], TD.CWET[2]), [0, 0.3, 0]));

// ================================================= S26 (1689-1755) dissolve "Rangers really tell beach drivers to stay on the hard sand below the
// high tide line.": at the top of the ramp the ranger taps his sign with his megaphone; the old man, leaning on his truck, sips
// coffee from his thermos cap and nods.
const c26: Cam = (() => { const m = lerp3(RNGP, HSTAND, 0.5), d = nrm2(sub3(HSTAND, RNGP)), pp: V3 = d[0] > 0 ? [d[2], 0, -d[0]] : [-d[2], 0, d[0]]; const mm = lerp3(m, SIGN_C, 0.12); return cam3([m[0] + pp[0] * 9.0, ROAD_Y + 1.6, m[2] + pp[2] * 9.0], [mm[0], ROAD_Y + 1.25, mm[2]], 56); })();   // wider: the whole sign readable and the old man inside the frame after the punch
SHOT_CAMS[26] = () => [K(1689, zoomOn(F(() => c26, 1689, 0.0022), [[1704, 0.16, 9]]), 1, true)];   // punch on the tap
SHOT_ACTS[26] = (f, s) => act(26, f, s, rampCast(26, s, f), RNG, HD(RNG, RNGP), { qa: { seats: SEAT_Q(f), tags: [{ name: "sign", pos: SIGN_PT, size: 1.4 }] } });
lens(1688, 0, 1);

// ================================================= S27 (1755-1821) dissolve: the camera cranes up over the sign to the high wide of the whole beach:
// the water up to the dunes, foam swirling round the stuck chrome truck and the three bogged trucks, people scrambling up the dune.
const c27a: Cam = cam3([64.0, ROAD_Y + 3.0, 19.0], [30, 1.0, 9.5], 52), c27b: Cam = cam3([67.0, 22, 22.0], [14, 0.5, 9.0], 50);
SHOT_CAMS[27] = () => [K(1755, glideTo(stillC(c27a), 1755, stillC(c27b), 1821, 1.5), 1, true)];
SHOT_ACTS[27] = (f, s) => act(27, f, s, [...rampCast(27, s, f), ...beachCast(27, s, f).slice(1)], null, [20, 0, 9]);

// ================================================= S28 (1821-1884) dissolve "And as a wave rolls over the chrome roof,": low by the dune: a big
// wave rears up behind the chrome truck; the big guy leaps off his roof into his buddies' arms; his red cap stays on the antenna.
const c28: Cam = cam3([-3.4, TG(-3.4, 20.2) + 1.2, 20.2], [-4.6, 2.0, 12.8], 62);   // roof, leap and catch all inside the frame, the tower off to the right
SHOT_CAMS[28] = () => [K(1821, zoomOn(F(() => c28, 1821, 0.003), [[1829, 0.15, 9]]), 1, true)];   // punch on 'wave'
SHOT_ACTS[28] = (f, s) => act(28, f, s, beachCast(28, s, f), CHRN, f < 1836 ? HDm(CHRN, truckPt(chromeP(f), [0, 1.87, 0.35]), CSC) : add3v(CATCH, [0, 1.6, 0]));

// ================================================= S29 (1884-1968) move "the beach finally gets its submarine.": the camera cranes up and back
// over the crowd on the dune: the wave rolls right over the chrome roof; only the antenna with the red cap sticks up out of the foam
// like a periscope; on 'submarine' the spray bursts; the whole crowd laughs and points.
const c29: Cam = cam3([-3.0, TG(-3.0, 21.5) + 3.2, 21.5], [-5.8, 1.6, 11.2], 60);
SHOT_CAMS[29] = () => [K(1884, zoomOn(glideTo(zoomOn(F(() => c28, 1821, 0.003), [[1829, 0.15, 9]]), 1884, F(() => c29, 1966, 0.001), 1966, 1.0), [[1926, 0.18, 9]]), 1)];   // punch on 'submarine' (the final hit)
SHOT_ACTS[29] = (f, s) => act(29, f, s, beachCast(29, s, f), null, [-6.2, 2.0, 11.6]);
lens(1820, 0, 1);
// ================================================= p15 BLOCK END

// ---------------- carry-over (11r): when a shot starts with a camera move out of the previous one, everyone the previous shot had
// on screen stays in the world for that move (by name), at the previous shot's acting on its last frame.
const ORIG_ACTS: Record<number, (f: number, s: SetDef) => Act> = { ...SHOT_ACTS };
for (const sh of SHOT_LIST) {
  const prev = SHOT_LIST.find((q) => q.id === sh.id - 1), act = ORIG_ACTS[sh.id];
  if (!prev || !act || XF[sh.id] || prev.light !== sh.light) continue;
  const keys0 = SHOT_CAMS[sh.id]?.(null as unknown as SetDef); if (!keys0 || keys0[0].cut) continue;
  const prevAct = ORIG_ACTS[prev.id], win = Math.max(26, (keys0[0].dur ?? 24) + 4);
  if (!prevAct) continue;
  let held: CastPlace[] | null = null;
  SHOT_ACTS[sh.id] = (f, s) => {
    const a = act(f, s); if (f < sh.a || f >= sh.a + win) return a;
    if (!held) held = prevAct(prev.b - 1, s).cast;
    const have = new Set(a.cast.map((c) => c.who));
    return { ...a, cast: [...a.cast, ...held.filter((c) => !have.has(c.who)).map((c) => ({ ...c, idx: (c.idx ?? 0) + 200 }))] };
  };
}

// =====================================================================================================================
// ================================================= v34 KIT TEST SCENE (inputProps.testScene; story.ts TEST_SCENE) =================
// Written the v34 way: ONE act per scene (101+102 share sceneT1), the walk with planted feet (strideWalk, kit/templates/walk.ts),
// the dessert carried in two hands at reachable grips, the critic and the chef sitting ON their seats (sitLegFor + seatCard).
{
  const clampT = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => { const u = clampT(x); return u * u * (3 - 2 * u); };
  const strideWalk = (f: number, f0: number, from: V3, to: V3, perPhase: number, framesPerStep = 10) => {
    const dx = to[0] - from[0], dz = to[2] - from[2], dist = Math.hypot(dx, dz), steps = Math.max(1, Math.round((dist / perPhase) * 2)), P = steps / 2;
    const dur = steps * framesPerStep * 1.25, u = clampT((f - f0) / dur), ph = P * ease(u), k = ph / P;
    return { pos: [from[0] + dx * k, from[1], from[2] + dz * k] as V3, end: f0 + dur, moving: f >= f0 && u < 1, ph, stride: dist / P / 2 / 0.00216 };
  };
  const seatCard = (c: V3, half: number, cam: V3): V3 => { const dx = cam[0] - c[0], dz = cam[2] - c[2], L = Math.hypot(dx, dz) || 1; return [c[0] + (dx / L) * (half + 0.03), c[1], c[2] + (dz / L) * (half + 0.03)]; };
  const camA = cam3([-1.25, 1.55, 3.3], [-2.35, 1.05, 6.05], 50), camB = cam3([-2.1, 1.45, 2.7], [-3.68, 1.0, 5.35], 50), camC = cam3([-2.6, 1.35, 3.4], [-3.95, 0.95, 5.3], 50);   // found by a projection search: the critic and the dessert he stares at both in frame (9:16 is narrow: two people 1 m apart at 2 m do not fit)
  const camD = cam3([2.4, 1.25, 10.9], [-1.0, 0.8, 10.5], 46);   // 3.4 m away: at 1.6 m the seated chef's head filled 60-70% of the frame and its top was cut (G6)
  SHOT_CAMS[101] = () => [K(0, glideTo(still(camA), 8, still(camB), 104), 1, true), K(104, F(() => camB, 104, 0.0012), 1)];
  SHOT_CAMS[102] = () => [K(150, glideTo(F(() => camB, 104, 0.0012), 150, still(camC), 172), 1), K(172, F(() => camC, 172, 0.0012), 1)];   // starts from 101's camera INCLUDING its creep (from still(camB) it jumped 132 px: previz_guard G1)
  SHOT_CAMS[103] = () => [K(240, F(() => camD, 240, 0.0015), 1, true)];
  if (TEST_SCENE) { dof.length = 0; KICKS.length = 0; lens(0, DOF_WS, 0); lens(150, DOF_WS, 0); lens(240, DOF_MS, 0); }   // the main story's lens and kick keys are by frame: drop them in the test
  const P0: V3 = [-2.15, 0, 6.35], P1: V3 = [-3.12, 0, 5.32], SET: V3 = [-3.42, 0.765, 5.25];
  const CHAIR: V3 = [-4.18, 0, 5.2], CRIT_P = seatCard(CHAIR, 0.24, [-2.4, 1.4, 3.4]), CRIT_LEG = sitLegFor(CASTS_T.bsCritic, 0.454);
  const STOOL: V3 = [-1.0, 0, 10.5], CHEF_P = seatCard(STOOL, 0.24, camD.pos), CHEF_LEG = sitLegFor(CASTS_T.bsChefS, 0.44);
  const perW = strideM(CASTS_T.bsWaiter);
  const sceneT1 = (f: number, s: SetDef): Act => {
    const w0 = strideWalk(f, 12, P0, P1, perW, 10), t0 = w0.end + 6, kD = ease((f - t0) / 30);
    // setting it down he shifts his weight 14 cm toward the table (move the person, not the arm: the table point was 7 cm
    // beyond the arm's reach, previz_guard G10); 0.005 m per frame is a lean, not a skate (G3d limit 0.012)
    const toSet = Math.hypot(SET[0] - P1[0], SET[2] - P1[2]), lean = 0.2 * ease((f - t0) / 28);
    const PL: V3 = [P1[0] + (SET[0] - P1[0]) / toSet * lean, 0, P1[2] + (SET[2] - P1[2]) / toSet * lean];
    // then he walks back to the kitchen door (planted stride), out of the critic's shot (a half face at the frame edge: G6b)
    const fx = t0 + 44, wx = strideWalk(f, fx, [P1[0] + (SET[0] - P1[0]) / toSet * 0.2, 0, P1[2] + (SET[2] - P1[2]) / toSet * 0.2], [-2.3, 0, 6.7], perW, 10);
    const w = f < t0 ? w0 : f < fx ? { ...w0, pos: PL, moving: false } : { ...wx, pos: wx.pos }, Pw = w.pos;
    const id = f < 150 ? 101 : 102;
    // the dessert: carried in front of the waiter at chest height, then set down on the table over 30 frames, then left there
    // carried at waist height (at chest height the 0.45 m dome covered his face: previz_guard G5)
    const carry: V3 = [w0.pos[0], 0.88, w0.pos[2] - 0.1];
    const D: V3 = f < t0 ? carry : [carry[0] + (SET[0] - carry[0]) * kD, carry[1] + (SET[1] - carry[1]) * kD, carry[2] + (SET[2] - carry[2]) * kD];
    const holding = f < t0 + 34, fw = faceAt(id, s, f, Pw, f < w0.end ? [P1[0] - 1, 1, P1[2] - 0.6] : f < fx ? SET : [-2.3, 1, 6.7]);
    // the two grips sit on the dessert's sides ALONG THE CAMERA'S RIGHT AXIS (the card's plane), not along world x: off-axis
    // grips came out 7 cm short on a diagonal camera (previz_guard G10)
    const cw = camAt(id, s, f), yw = Math.atan2(cw.pos[0] - Pw[0], cw.pos[2] - Pw[2]), Rx = Math.cos(yw), Rz = -Math.sin(yw);
    const gR: V3 = [D[0] + 0.13 * Rx, D[1] + 0.02, D[2] + 0.13 * Rz], gL: V3 = [D[0] - 0.13 * Rx, D[1] + 0.02, D[2] - 0.13 * Rz];
    const armsW = holding ? { armR: armTo(id, s, f, Pw, gR, 1, fw), armL: armTo(id, s, f, Pw, gL, -1, fw), armRFront: true, armLFront: true }
      : { armR: lerpA2(AR.carryR, AR.hipR, ease((f - t0 - 34) / 10)), armL: AR.hipL };
    const fc = faceAt(id, s, f, CRIT_P, f < 120 ? [-2.6, 1.2, 6.4] : D);
    // (the subject changes as the glide reaches the critic at 160, not on the shot change at 150: G6)
    return { cast: [
      C("bsWaiter", Pw, { expr: f < t0 + 30 ? "nervous" : "smile_closed", facing: fw, ...(w.moving ? { mode: "stride", phase: w.ph, stride: w.stride } : {}), ...armsW }),
      C("bsCritic", CRIT_P, { ...flow(f, [[0, { expr: "bored", mode: "sit", facing: fc }], [128, { expr: "stare", mode: "sit", facing: fc }, 6], [200, { expr: "smug", mode: "sit", facing: fc }, 8]]), sitLeg: CRIT_LEG,
        armR: armTo(id, s, f, CRIT_P, [CRIT_P[0] + 0.28, 0.86, CRIT_P[2] - 0.05], 1, fc, 1, "sit"), armRFront: true, propR: "spoon" }),
    ], ctl: { alFon: 1, alFx: D[0], alFy: D[1], alFz: D[2], alFbake: 0.9, alFry: 0.6 } as Ctl, subj: f < fx ? "bsWaiter" : "bsCritic", focus: f < 150 ? [Pw[0], 1.4, Pw[2]] : [CRIT_P[0], 0.95, CRIT_P[2]] };
  };
  SHOT_ACTS[101] = sceneT1; SHOT_ACTS[102] = sceneT1;
  SHOT_ACTS[103] = (f, s) => {
    const fc = faceAt(103, s, f, CHEF_P, [0.6, 1, 10.5]);
    return { cast: [C("bsChefS", CHEF_P, { ...flow(f, [[240, { expr: "calm", mode: "sit", facing: fc }], [290, { expr: "smile_closed", mode: "sit", facing: fc }, 8]]), sitLeg: CHEF_LEG,
      armR: [[22, 10], [40, -20]] as A2, armRFront: true, propR: "mug" })], ctl: {} as Ctl, subj: "bsChefS", focus: [CHEF_P[0], 0.95, CHEF_P[2]] };
  };
}
// ================================================= v34.1 SIT / HOLD TEST (inputProps.carTest; story.ts CAR_TEST) ==================
// Rick's three ways to show a driver (board CB1) in a car with a real cabin (sets/cabincar.ts), a passing car with its driver,
// and people sitting on a bench, a plastic chair and a picnic table. Every seat height comes from the measured seat top
// (sitLegFor), every hand from armTo (re-aimed from the real shoulder in C()), the driver's size from the cabin's headroom.
if (CAR_TEST) {
  dof.length = 0; KICKS.length = 0; lens(0, DOF_WS, 0);
  const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const rotY = (p: V3, yaw: number): V3 => [p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), p[1], -p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw)];
  /** the card scale that keeps the head 4 cm under the roof, and the sitLeg that puts the bottom on the seat at that scale */
  const fitSeat = (L: Look, seatAboveFeet: number, headroom: number) => {
    const h0 = headOf(L, { mode: "sit", sitLeg: 0, facing: 0.8 } as FigOpts), c0 = seatHeight(L, { mode: "sit", sitLeg: 0 } as FigOpts);
    const sc = Math.min(1, headroom / (h0.y - c0 + 0.47 * h0.w));
    return { sc, sitLeg: sitLegFor(L, seatAboveFeet / sc) };
  };
  /** the grip further to screen right goes to the right hand (arm offsets are screen space) */
  const byScreen = (id: number, s: SetDef, f: number, P: V3, a: V3, b: V3): [V3, V3] => {
    const c = camAt(id, s, f), yaw = Math.atan2(c.pos[0] - P[0], c.pos[2] - P[2]), lat = (T: V3) => (T[0] - P[0]) * Math.cos(yaw) - (T[2] - P[2]) * Math.sin(yaw);
    return lat(a) >= lat(b) ? [a, b] : [b, a];
  };
  const seatBox = (name: string, c: V3, hx: number, hz: number) => ({ name, top: c[1], min: [c[0] - hx, c[2] - hz], max: [c[0] + hx, c[2] + hz] });
  const camC1 = cam3([3.9, 1.3, -0.05], [1.7, 1.12, -0.1], 40), camC2 = cam3([1.76, 1.35, 3.0], [1.72, 1.08, -0.15], 34), camC3 = cam3([-0.25, 1.15, -0.25], [1.7, 0.85, -0.25], 60)   // r3 CUTAWAY: the passenger door and seat are hidden (ctl.cut) and the camera stands where they were: a profile of the driver on his seat, hands on the wheel, foot on the pedal (inside a 1.7 m cabin a big-headed card is always too close: G4/G6)   // inside the cabin: our heads are ~0.46 m wide, so a 78 deg lens at 1.1 m (64 deg sliced the head: G6);
  const camC4 = cam3([3.0, 1.4, 3.0], [-2.0, 1.0, 20.0], 50), camC5 = cam3([2.4, 1.15, 3.4], [5.0, 0.95, 3.4], 46), camC6 = cam3([4.9, 1.15, 10.0], [5.0, 0.85, 7.2], 46), camC7 = cam3([3.6, 1.35, 11.4], [6.3, 0.95, 11.4], 46);
  ([[201, camC1, 0], [202, camC2, 60], [203, camC3, 120], [204, camC4, 180], [205, camC5, 240], [206, camC6, 300], [207, camC7, 330]] as [number, Cam, number][])
    .forEach(([id, cm, a]) => { SHOT_CAMS[id] = () => [K(a, F(() => cm, a, id === 203 ? 0.0002 : 0.0005), 1, true)]; });   // 203: a wide lens close to a big head; the creep grew it past the edge (G6)
  // ---- the driver (one position for the three views: over the seat, a little toward the door and the wheel) ----
  const DRV = CASTS_T.bsWaiter, CAR = CT.CAR, fitD = fitSeat(DRV, CABIN.SEAT[1] - CABIN.FLOOR, CABIN.ROOF_IN - 0.04 - CABIN.SEAT[1]);
  // the card goes over the seat on the CAMERA'S side (seatCard): from beside or in front, a card through the seat's middle
  // is cut by the cushion's near half (r2 inside view: he looked like he stood behind his seat). The mark changes only at
  // a cut; through the windshield the dash hides the seat, so a small shift keeps the wheel in front of the chest.
  const seatW = add3(CAR, CABIN.SEAT), shiftFor: Record<number, number> = { 201: 0.05, 202: 0.12, 203: 0.27 };   // through the side window the door hides the seat: no shift needed
  const markFor = (id: number, cm: Cam): V3 => { const dx = cm.pos[0] - seatW[0], dz = cm.pos[2] - seatW[2], L = Math.hypot(dx, dz) || 1, k = shiftFor[id]; return [seatW[0] + dx / L * k, CAR[1] + CABIN.FLOOR, seatW[2] + dz / L * k]; };
  const driverAct = (f: number, s: SetDef): Act => {
    const id = f < 60 ? 201 : f < 120 ? 202 : 203, PD = markFor(id, id === 201 ? camC1 : id === 202 ? camC2 : camC3), fd = faceAt(id, s, f, PD, [PD[0], 1.0, PD[2] + 3]);
    const [g0, g1] = cabinGrips(0).map((g) => add3(CAR, g)) as [V3, V3], [gR, gL] = byScreen(id, s, f, PD, g0, g1);
    const o = { expr: f % 60 < 34 ? "neutral" : "smug", mode: "sit", facing: fd, sitLeg: fitD.sitLeg, armRFront: true, armLFront: true,
      armR: armTo(id, s, f, PD, gR, 1, fd, fitD.sc, "sit"), armL: armTo(id, s, f, PD, gL, -1, fd, fitD.sc, "sit"),
      sitFoot: [(CAR[2] + CABIN.PEDAL[2] - PD[2]) / fitD.sc, (CABIN.PEDAL[1] - CABIN.FLOOR) / fitD.sc] } as FigOpts;
    return { cast: [C("bsWaiter", PD, o, { scale: fitD.sc })], ctl: { idle: 0.15, cut: id === 203 ? 1 : 0 } as Ctl, subj: "bsWaiter", focus: [PD[0], 1.2, PD[2]],
      qa: { tags: [{ name: "blue car", pos: [CAR[0], 0.8, CAR[2]], size: 4.1, vehicle: true }], seats: [seatBox("driver seat", seatW, 0.25, 0.25)] } } as Act;
  };
  SHOT_ACTS[201] = driverAct; SHOT_ACTS[202] = driverAct; SHOT_ACTS[203] = driverAct;
  // ---- a car drives past with its driver (the card rides the car: one function of the frame for both) ----
  const L2 = CASTS_T.bsCritic, fit2 = fitSeat(L2, CABIN.SEAT[1] - CABIN.FLOOR, CABIN.ROOF_IN - 0.04 - CABIN.SEAT[1]);
  SHOT_ACTS[204] = (f, s) => {
    const c = { traffic: Math.max(0, f - 180) * 0.14 } as Ctl, carP: V3 = [CT.CAR2_X, 0, ctTrafficZ(c)], yaw = Math.PI;
    const seat2 = add3(carP, rotY(CABIN.SEAT, yaw)), cw = camAt(204, s, f), rl = Math.hypot(cw.pos[0] - seat2[0], cw.pos[2] - seat2[2]) || 1;
    const P: V3 = [seat2[0] + (cw.pos[0] - seat2[0]) / rl * 0.1, CABIN.FLOOR, seat2[2] + (cw.pos[2] - seat2[2]) / rl * 0.1], fd = faceAt(204, s, f, P, [P[0], 1, P[2] - 3]);   // 0.1 m toward the camera: the grips sat 0.30 m off the card's plane (G10)
    const [g0, g1] = cabinGrips(0).map((g) => add3(carP, rotY(g, yaw))) as [V3, V3], [gR, gL] = byScreen(204, s, f, P, g0, g1);
    return { cast: [C("bsCritic", P, { expr: "bored", mode: "sit", facing: fd, sitLeg: fit2.sitLeg, armRFront: true, armLFront: true,
      armR: armTo(204, s, f, P, gR, 1, fd, fit2.sc, "sit"), armL: armTo(204, s, f, P, gL, -1, fd, fit2.sc, "sit") } as FigOpts, { scale: fit2.sc })],
      ctl: c, subj: null, focus: [P[0], 1.1, P[2]],   // the subject is the car going past (a place shot): the driver drives in from the edge
      qa: { tags: [{ name: "red car", pos: [carP[0], 0.8, carP[2]], size: 4.1, vehicle: true }], seats: [seatBox("red car seat", seat2, 0.25, 0.25)] } } as Act;
  };
  // ---- the bench, front view: bottom on the seat, hands resting on its front edge (a resting hand may reach 80 u) ----
  SHOT_ACTS[205] = (f, s) => {
    const L = CASTS_T.bsChefS, top: V3 = [CT.BENCH[0], CT.BENCH[1] + CT.BENCH_TOP, CT.BENCH[2]], P: V3 = [CT.BENCH[0] - 0.2, CT.BENCH[1], CT.BENCH[2]];
    const fc = faceAt(205, s, f, P, [P[0] - 3, 1, P[2]]), edgeX = CT.BENCH[0] - 0.22;
    const [gR, gL] = byScreen(205, s, f, P, [edgeX, top[1] + 0.01, P[2] + 0.26], [edgeX, top[1] + 0.01, P[2] - 0.26]);
    return { cast: [C("bsChefS", P, { expr: "calm", mode: "sit", facing: fc, sitLeg: sitLegFor(L, CT.BENCH_TOP), armRFront: true, armLFront: true,
      armR: armTo(205, s, f, P, gR, 1, fc, 1, "sit", 10, 80), armL: armTo(205, s, f, P, gL, -1, fc, 1, "sit", 10, 80) } as FigOpts)],
      ctl: {} as Ctl, subj: "bsChefS", focus: [P[0], 1.2, P[2]], qa: { seats: [seatBox("bench", top, 0.25, 0.58)] } } as Act;
  };
  // ---- the plastic chair in profile: on its camera side, an arm on the near armrest, the other hand on the knee ----
  SHOT_ACTS[206] = (f, s) => {
    const L = CASTS_T.bsKid, top: V3 = [CT.CHAIR[0], CT.CHAIR[1] + CT.CHAIR_TOP, CT.CHAIR[2]], P: V3 = [CT.CHAIR[0], CT.CHAIR[1], CT.CHAIR[2] + 0.23];
    const fc = faceAt(206, s, f, P, [P[0] - 3, 1, P[2]]);
    return { cast: [C("bsKid", P, { expr: "smile_closed", mode: "sit", facing: fc, sitLeg: sitLegFor(L, CT.CHAIR_TOP), armRFront: true, armLFront: true,
      armL: armTo(206, s, f, P, [CT.CHAIR[0] - 0.08, CT.CHAIR[1] + 0.63, CT.CHAIR[2] + 0.3], -1, fc, 1, "sit", 10, 80),
      armR: armTo(206, s, f, P, [CT.CHAIR[0] - 0.18, top[1] + 0.14, P[2]], 1, fc, 1, "sit", 10, 80) } as FigOpts)],   // the hand on the thigh, not the knee: a kid's arm is short
      ctl: {} as Ctl, subj: "bsKid", focus: [P[0], 1.0, P[2]], qa: { seats: [seatBox("plastic chair", top, 0.25, 0.25)] } } as Act;
  };
  // ---- the picnic table: on the far bench facing us, both hands on the table top ----
  SHOT_ACTS[207] = (f, s) => {
    const L = CASTS_T.bsCritic, bx = CT.TABLE[0] + CT.TABLE_BENCH_X, top: V3 = [bx, CT.TABLE[1] + CT.TABLE_BENCH, CT.TABLE[2]], P: V3 = [CT.TABLE[0] + 0.55, CT.TABLE[1], CT.TABLE[2]];   // r2: the card plane just inside the table's edge, so the hands land ON the top and the top hides the legs (0.2 m behind the edge the hands hid behind it)
    const fc = faceAt(207, s, f, P, [P[0] - 3, 1, P[2]]), ty = CT.TABLE[1] + CT.TABLE_TOP + 0.03, tx = CT.TABLE[0] + 0.48;
    const [gR, gL] = byScreen(207, s, f, P, [tx, ty, P[2] + 0.18], [tx, ty, P[2] - 0.18]);
    return { cast: [C("bsCritic", P, { expr: "smug", mode: "sit", facing: fc, sitLeg: sitLegFor(L, CT.TABLE_BENCH), armRFront: true, armLFront: true,
      armR: armTo(207, s, f, P, gR, 1, fc, 1, "sit"), armL: armTo(207, s, f, P, gL, -1, fc, 1, "sit") } as FigOpts)],
      ctl: {} as Ctl, subj: "bsCritic", focus: [P[0], 1.0, P[2]], qa: { seats: [seatBox("picnic bench", top, 0.17, 1.45)] } } as Act;
  };
}
// LIFE LAYER (user rule 2026-11-06, "make sure all of the objects/characters are in motion"; boards X and AD). On top of
// the scripted acting, every character on screen does a small purposeful move at irregular 0.7-1.3 s intervals: a glance
// (eyes + a 2 deg head turn), a 3-5 deg head tilt, a 1.5-2.5 deg weight shift, or a settle back to neutral. Each move is
// eased over 10 frames (smootherstep) and then held: no loops, no bobbing, no sway. A micro-move is skipped when the
// character is busy with a scripted change around it (gesture, expression, facing, prop, walk), so scripted acting reads
// clean. Seeded per character (who#idx): two people never twitch in sync, and every render is identical.
const LIFE_SKIP = /^(dog|pigeon|cat|rousse|neige|hen)/;   // animals keep their own loops
const lifeHash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const lifeRng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type LifeOff = { look: number; headTilt: number; tilt: number };
const LIFE0: LifeOff = { look: 0, headTilt: 0, tilt: 0 };
/** the micro-move schedule of one character: beat times (frames) and their target offsets */
const lifeSched = new Map<string, { t: number[]; o: LifeOff[] }>();
const schedFor = (key: string) => {
  let sc = lifeSched.get(key);
  if (sc) return sc;
  const r = lifeRng(lifeHash(key)), t: number[] = [], o: LifeOff[] = [];
  let x = Math.floor(r() * 24), last = 0;
  for (let n = 0; x < 2100; n++) {
    t.push(x);
    // a "settle" every other move keeps the character near the scripted pose; the moves in between vary
    const kind = n % 2 === 1 ? 3 : Math.floor(r() * 3) === last ? (last + 1) % 3 : Math.floor(r() * 3);
    last = kind;
    const sg = r() < 0.5 ? -1 : 1;
    o.push(kind === 0 ? { look: 0.65 * sg, headTilt: 3.5 * sg, tilt: 0.8 * sg }          // glance (r7: bigger, the kit read the cast as too still)
      : kind === 1 ? { look: 0, headTilt: (5 + 3 * r()) * sg, tilt: 0.8 * sg }           // head tilt
      : kind === 2 ? { look: 0.15 * sg, headTilt: 1.5 * sg, tilt: (2.6 + 1.4 * r()) * sg }    // weight shift
      : { look: 0, headTilt: 0, tilt: 0 });                                      // settle
    x += 16 + Math.floor(r() * 14);                                              // r7: 0.5-1.0 s apart
  }
  sc = { t, o }; lifeSched.set(key, sc); return sc;
};
// ---------------- v34 CONTINUITY ARCHITECTURE (retrofit, 2026-11-27): SCENES OWN THE PEOPLE, SHOTS OWN THE CAMERA ----------------
// A scene = consecutive shots in one place and light. Every shot of a scene reads ONE act: the scene's, at the global frame
// (the shot whose range holds f supplies the raw acting), with STABLE keys (who#0, or #1.. only for real duplicates in one
// cast) and ONE life-layer schedule seeded by scene + who. Before this, each shot had its own idx (the kid #2 -> #1 at 815:
// the guard saw him vanish and pop) and the life layer judged "busy" with the shot's own act, so micro-moves re-seeded at
// every shot change (the critic's eyes snapped 0.65 at 1040; his body 4.8 deg at 1170). The schedule itself is seeded by who
// only, so micro-moves also continue through a move / ride / through change between scenes (same people, same time).
type SceneDef = { id: string; shots: number[]; a: number; b: number };
const SCENES: SceneDef[] = [];
for (const sh of SHOT_LIST) {
  const last = SCENES[SCENES.length - 1], prev = last && SHOT_LIST.find((x) => x.id === last.shots[last.shots.length - 1]);
  if (last && prev && prev.set === sh.set && prev.light === sh.light && prev.b === sh.a && !XF[sh.id] && !NEW_SCENE.has(sh.id)) { last.shots.push(sh.id); last.b = sh.b; }   // p14: a dissolve is a new time = a new scene (the seam ease slid the grocery queue across the S11 -> S12 dissolve)
  else SCENES.push({ id: "sc" + sh.id, shots: [sh.id], a: sh.a, b: sh.b });
}
const SCENE_OF: Record<number, SceneDef> = {};
for (const sc of SCENES) for (const id of sc.shots) SCENE_OF[id] = sc;
/** the shot of a scene that supplies the raw acting at global frame f (clamped to the scene's first/last shot) */
const shotAtScene = (sc: SceneDef, f: number) => {
  for (const id of sc.shots) { const d = SHOT_LIST.find((x) => x.id === id)!; if (f < d.b) return id; }
  return sc.shots[sc.shots.length - 1];
};
/** stable keys: one per who, numbered only when the same who appears more than once in a cast */
const stableKeys = (a: Act): Act => {
  const n: Record<string, number> = {};
  return { ...a, cast: a.cast.map((c) => { const i = n[c.who] ?? 0; n[c.who] = i + 1; return { ...c, idx: i }; }) };
};
/** SEAM EASE (safety net): inside a scene, the first SEAM_EASE frames of a shot blend every NUMBER of each person's acting
 *  (position, tilt, head tilt, look, arm angles) from the previous shot's code to this shot's, so two shots' hand-written
 *  values never snap (Alaska 700 / 815 / 1040 / 1170: body tilt jumped 2-3 deg at the shot change). Words (expr, mode, props)
 *  switch at once; faces already glide inside the rig. A NEW scene starts clean (cut / dissolve). */
const SEAM_EASE = 8;
const mixNum = (a: unknown, b: unknown, k: number): unknown => {
  if (typeof a === "number" && typeof b === "number") return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return b.map((v, i) => mixNum(a[i], v, k));
  return b;
};
const blendAct = (A: Act, B: Act, k: number): Act => ({ ...B, cast: B.cast.map((c) => {
  const p = A.cast.find((q) => q.who === c.who && (q.idx ?? 0) === (c.idx ?? 0)); if (!p) return c;
  const po = (p.o ?? {}) as Record<string, unknown>, co = (c.o ?? {}) as Record<string, unknown>, o: Record<string, unknown> = { ...co };
  for (const key of Object.keys(co)) if (key in po) o[key] = mixNum(po[key], co[key], k);
  for (const key of ["tilt", "headTilt", "look"]) if (key in po || key in co) o[key] = mixNum(po[key] ?? 0, co[key] ?? 0, k);   // unset = 0
  return { ...c, pos: mixNum(p.pos, c.pos, k) as V3, o: o as FigOpts };
}) });
const ACT_MEMO = new Map<string, Act>();
const LIFE_RAW: Record<number, (f: number, s: SetDef) => Act> = {};
for (const id of Object.keys(SHOT_ACTS).map(Number)) LIFE_RAW[id] = SHOT_ACTS[id];
/** the scene's raw act (no life layer) at global frame f */
const rawScene = (sc: SceneDef, f: number, s: SetDef): Act => {
  const k = sc.id + ":" + f; let a = ACT_MEMO.get(k);
  if (!a) {
    const id = shotAtScene(sc, f), i = sc.shots.indexOf(id), d = SHOT_LIST.find((x) => x.id === id)!;
    a = stableKeys(LIFE_RAW[id](f, s));
    if (i > 0 && f >= d.a && f < d.a + SEAM_EASE) a = blendAct(stableKeys(LIFE_RAW[sc.shots[i - 1]](f, s)), a, smooth(clamp01((f - d.a) / SEAM_EASE)));
    ACT_MEMO.set(k, a); if (ACT_MEMO.size > 4000) ACT_MEMO.clear();
  }
  return a;
};
const castKey = (c: CastPlace) => c.who + "#" + (c.idx ?? 0);
/** is this character in the middle of a scripted change (or walking / absent) around frame t? (judged on the SCENE's act) */
/** the act ON SCREEN at global frame t (the scene of the shot that holds t): life beats are judged on it, so a person's
 *  micro-moves are a function of (who, frame) only and continue through every move / ride / through change */
const rawShown = (t: number, s: SetDef) => {
  const d = SHOT_LIST.find((x) => t < x.b) ?? SHOT_LIST[SHOT_LIST.length - 1];
  return rawScene(SCENE_OF[d.id] ?? { id: "sc" + d.id, shots: [d.id], a: d.a, b: d.b }, Math.max(0, t), s);
};
const lifeBusy = (_sc: SceneDef, s: SetDef, key: string, t: number) => {
  const A = rawShown(t - 6, s).cast.find((c) => castKey(c) === key), B = rawShown(t + 12, s).cast.find((c) => castKey(c) === key);
  if (!A || !B) return true;
  const a = (A.o ?? {}) as FigOpts & Record<string, unknown>, b = (B.o ?? {}) as FigOpts & Record<string, unknown>;
  if (a.mode === "walk" || b.mode === "walk" || a.mode === "run" || b.mode === "run") return true;
  if (a.expr !== b.expr || (a.facing ?? 1) !== (b.facing ?? 1) || a.propR !== b.propR || a.mode !== b.mode) return true;
  if (JSON.stringify(a.armR ?? null) !== JSON.stringify(b.armR ?? null) || JSON.stringify(a.armL ?? null) !== JSON.stringify(b.armL ?? null)) return true;
  if (Math.abs((a.tilt ?? 0) - (b.tilt ?? 0)) > 1.2 || Math.abs((a.headTilt ?? 0) - (b.headTilt ?? 0)) > 1.5 || Math.abs((a.look ?? 0) - (b.look ?? 0)) > 0.15) return true;
  if (Math.hypot(A.pos[0] - B.pos[0], A.pos[2] - B.pos[2]) > 0.05) return true;
  return false;
};
const lifeAt = (sc: SceneDef, s: SetDef, key: string, f: number): LifeOff => {
  const sched = schedFor(key);   // seeded by WHO only (global time): a scene-seeded schedule snapped everyone at the street -> dining "move" (268)
  let n = -1; for (let i = 0; i < sched.t.length && sched.t[i] <= f; i++) n = i;
  // the last two micro-moves that were not skipped
  const eff: number[] = [];
  for (let i = n; i >= 0 && eff.length < 2 && f - sched.t[i] < 600; i--) if (!lifeBusy(sc, s, key, sched.t[i])) eff.push(i);
  if (!eff.length) return LIFE0;
  const cur = sched.o[eff[0]], prev = eff.length > 1 ? sched.o[eff[1]] : LIFE0, k = glide((f - sched.t[eff[0]]) / 10);
  // AGE FADE: a character busy for a long stretch (no free beat) glides back to neutral after ~7 s instead of snapping
  // to 0 when the last beat leaves a hard 240-frame window (the kid's head snapped 7 deg at 57.7 s)
  const ageK = 1 - smooth(clamp01((f - sched.t[eff[0]] - 200) / 40));
  return { look: lerp(prev.look, cur.look, k) * ageK, headTilt: lerp(prev.headTilt, cur.headTilt, k) * ageK, tilt: lerp(prev.tilt, cur.tilt, k) * ageK };
};
for (const id of Object.keys(SHOT_ACTS).map(Number)) {
  const sc = SCENE_OF[id] ?? { id: "sc" + id, shots: [id], a: 0, b: 1e9 };
  SHOT_ACTS[id] = (f: number, s: SetDef): Act => {
    const a = rawScene(sc, f, s);
    return { ...a, cast: a.cast.map((c) => {
      const o0 = (c.o ?? {}) as FigOpts;
      if (LIFE_SKIP.test(c.who) || c.air) return c;
      // SNAP FILTER: body tilt, head tilt and eye look pass a 5-frame triangle filter of the raw acting, so a value that
      // jumps in one frame (the waiter's 14.6 deg lean at 340, a head snapping back to 0) becomes a 4-frame move
      const key = castKey(c), win = [-2, -1, 0, 1, 2], wt = [1, 2, 3, 2, 1];
      const nb = win.map((d) => (d === 0 ? c : rawScene(sc, f + d, s).cast.find((q) => castKey(q) === key)));
      const filt = (k: "tilt" | "headTilt" | "look") => { let sum = 0, n = 0; nb.forEach((q, i) => { if (q) { sum += wt[i] * (((q.o ?? {}) as FigOpts)[k] ?? 0); n += wt[i]; } }); return n ? sum / n : (o0[k] ?? 0); };
      const o = { ...o0, tilt: filt("tilt"), headTilt: filt("headTilt"), look: filt("look") } as FigOpts;
      // WALK FADE: the life offsets and breathing fade out over the frames around a walk instead of vanishing in one frame
      // (they used to drop to 0 on the walk's first frame and jump back on its last: Diner3 at 188, the waiter at 312)
      let wk = 0; for (let d = -6; d <= 6; d++) { const q = d === 0 ? c : rawScene(sc, f + d, s).cast.find((x) => castKey(x) === key); const m = ((q?.o ?? {}) as FigOpts).mode; if (m === "walk" || m === "run") wk++; }
      const lifeK = 1 - smooth(wk / 13);
      if (lifeK <= 0.001) return { ...c, o };
      const L0 = lifeAt(sc, s, key, f), L = { look: L0.look * lifeK, headTilt: L0.headTilt * lifeK, tilt: L0.tilt * lifeK };
      // v20 (board BA: nobody is ever frozen): breathing (a slow 0.8 deg sway + head bob) and a small arm drift on every
      // frame, seeded per character so no two breathe in sync (global frame: continuous across shots)
      const sd = (lifeHash(castKey(c)) % 1000) / 159.2, br = Math.sin((2 * Math.PI * f) / 62 + sd), br2 = Math.sin((2 * Math.PI * f) / 83 + sd * 1.7);
      const drift = (a: unknown, side: number): A2 => { const A = (Array.isArray(a) ? a : side > 0 ? [[30, 40], [31, 86]] : [[-26, 42], [-15, 82]]) as number[][];   /* shoes video (CP3 review): relaxed, asymmetric hanging arms */ return [[A[0][0] + 2.4 * side * br2, A[0][1] + 2.0 * br], [A[1][0] + 4.0 * side * br2, A[1][1] + 3.6 * br]]; };
      const busyArms = o.mode === "sit" && false;
      if (o.mode === "walk" || o.mode === "run") return { ...c, o: { ...o, look: Math.max(-1, Math.min(1, (o.look ?? 0) + L.look)), headTilt: (o.headTilt ?? 0) + L.headTilt + 2.2 * br2 * lifeK, tilt: (o.tilt ?? 0) + L.tilt + 1.5 * br * lifeK } };
      return { ...c, o: { ...o, look: Math.max(-1, Math.min(1, (o.look ?? 0) + L.look)), headTilt: (o.headTilt ?? 0) + L.headTilt + 2.2 * br2 * lifeK, tilt: (o.tilt ?? 0) + L.tilt + 1.5 * br * lifeK,
        ...(busyArms ? {} : { armR: drift(o.armR, 1), armL: drift(o.armL, -1) }) } };
    }) };
  };
}
// (the old 5 -> 6 chef patch is gone: the kitchen scene's single act already carries him across the change)
DOF.splice(0, DOF.length, { f: 0, cInf: 0 }, ...dof.sort((a, b) => a.f - b.f));
