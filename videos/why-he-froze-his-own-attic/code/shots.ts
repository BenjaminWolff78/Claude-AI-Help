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

// ================================================= p18: "Why He Froze His Own Attic" (2026-12-06, master prompt v38) =================
// ONE set (frost): the street (home base, seven times of day), the hero's attic, the neighbour's kitchen and attic (inside the two
// houses), the slices (the mechanism world). Hard cuts (2): 1244 (S24 the soup splash), 1846 (S34 the payoff). Dissolves (5-6 f)
// at every new place or time (story.ts XFADE); everything else is one camera move (whips, rides, pushes).
// The story state (snow, roofs, melt, steam, icicles, the dam, the slab, the truck, the fan, the vents, the insulation, the frost,
// the clocks, the drips) is ONE function of the frame (CTL18). The people are functions of the frame too (heroW, nbrW, kidW,
// grannyW, mailW, builderW): every shot that shows someone shows the same person doing the same thing.
// v37/v38 craft: snap() reactions (wind-up, 2-4 f move, 8-18 % overshoot, settle), impact() packages (tier shake + burst cards +
// squash + a sound cue), sym() reaction symbols, punch() camera punches; all registered for the dump (v37reg.json).
import { FZ } from "./sets/frost";
const NEW_SCENE = new Set<number>([]);
const HERO = "fzHero", NBR = "fzNbr", NBRS = "fzNbrS", NBRW = "fzNbrStraw", KIDC = "fzKid", GRAN = "fzGranny", MAIL = "fzMail", BLD = "fzBuilder";
const SC18: Record<string, number> = { fzHero: 1.0, fzNbr: 1.1, fzNbrS: 1.1, fzNbrStraw: 1.1, fzKid: 0.62, fzGranny: 0.86, fzMail: 0.98, fzBuilder: 1.04 };
const T18 = (s: number) => Math.round(s * 30);
const HYC: Record<string, number> = {};
const HY = (who: string) => (HYC[who] ??= headOf(CASTS_T[who] as Look, {}).y);
const HD = (who: string, p: V3, sc = SC18[who] ?? 1): V3 => [p[0], p[1] + HY(who) * sc, p[2]];
const add3v = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const nrm3 = (v: V3): V3 => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
const pw = (f: number, Kk: [number, number][]) => {
  if (f <= Kk[0][0]) return Kk[0][1];
  for (let i = 1; i < Kk.length; i++) if (f <= Kk[i][0]) return lerp(Kk[i - 1][1], Kk[i][1], (f - Kk[i - 1][0]) / (Kk[i][0] - Kk[i - 1][0]));
  return Kk[Kk.length - 1][1];
};
/** eased piecewise keys (smootherstep between keys) */
const pe = (f: number, Kk: [number, number][]) => {
  if (f <= Kk[0][0]) return Kk[0][1];
  for (let i = 1; i < Kk.length; i++) if (f <= Kk[i][0]) return lerp(Kk[i - 1][1], Kk[i][1], glide((f - Kk[i - 1][0]) / (Kk[i][0] - Kk[i - 1][0])));
  return Kk[Kk.length - 1][1];
};
const pe3 = (f: number, Kk: [number, V3][]): V3 => [0, 1, 2].map((i) => pe(f, Kk.map(([g, v]) => [g, v[i]] as [number, number]))) as V3;
const sh = (c: { pos: V3; look: V3; fov: number }): Shot => ({ ...c, roll: 0 });

// ---------------- v37 registries (the dump writes them to v37reg.json) ----------------
export const SNAPS: { who: string; f: number; d: number; os: number }[] = [];
export const IMPACTS: { f: number; tier: number; at: string }[] = [];
export const POPS: { f: number; tag: string }[] = [];
export const SYMS: { f: number; who: string; kind: string }[] = [];
export const PUNCHES: { f: number; kind: string; frames: number }[] = [];
export const KICKS18: { f: number; tier: number; n: number; amp: number }[] = [];
/** a snap curve: 2-frame wind-up (-12 %), the move in d frames to 1 + os, then a 6-frame settle to 1 */
const snapK = (f: number, f0: number, d = 3, os = 0.12) => {
  const u = f - f0;
  if (u < -2) return 0;
  if (u < 0) return -0.12 * Math.sin(((u + 2) / 2) * (Math.PI / 2));
  if (u < d) return lerp(-0.12, 1 + os, glide(u / d));
  if (u < d + 6) return lerp(1 + os, 1, glide((u - d) / 6));
  return 1;
};
const snap = (who: string, f0: number, d = 3, os = 0.12) => { SNAPS.push({ who, f: f0, d, os }); return (f: number) => snapK(f, f0, d, os); };
/** a pose that snaps from A to B on f0 (numbers extrapolate through the overshoot; arms swing on arcs; words switch on f0) */
const snapPose = (A: P, B: P, k: number, f: number, f0: number): P => {
  const o: Record<string, unknown> = { ...B };
  for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const va = (A as Record<string, unknown>)[key], vb = (B as Record<string, unknown>)[key];
    if ((key === "armR" || key === "armL")) { const side = key === "armR" ? 1 : -1, a2 = (va ?? HANG(side)) as number[][], b2 = (vb ?? HANG(side)) as number[][]; o[key] = arcArm(a2, b2, k); continue; }
    if (typeof va === "number" && typeof vb === "number") o[key] = va + (vb - va) * k;
    else if (typeof va === "number" && vb === undefined && NUMS.test(key)) o[key] = va * (1 - k);
    else if (va === undefined && typeof vb === "number" && NUMS.test(key)) o[key] = vb * k;
    else o[key] = f < f0 ? (va ?? vb) : vb;
  }
  if (Math.abs(f - f0) <= 1 && A.expr !== B.expr) o.swapLid = f === f0 ? 1 : 0.5;   // the face swaps inside a blink
  return o as P;
};
/** the impact package: tier shake (0.3 % / 5 f, 0.8 % / 8 f, 1.6 % / 12 f), a burst of cards at pos, squash on `squashWho` */
const IMP: { f: number; tier: number; pos: V3; kind: "snow" | "ice" | "soup" | "crash" }[] = [];
const impact = (f: number, tier: number, at: string, pos: V3, kind: "snow" | "ice" | "soup" | "crash") => {
  IMPACTS.push({ f, tier, at }); IMP.push({ f, tier, pos, kind });
  KICKS18.push({ f, tier, n: [0, 5, 8, 12][tier], amp: [0, 0.003, 0.008, 0.016][tier] });
};
/** the camera shake of every impact: the aim jitters across the frame by amp (fraction of the frame width), alternating sides */
const shake = (c: Shot, f: number): Shot => {
  let ax = 0, ay = 0;
  for (const k of KICKS18) { const n = f - k.f; if (n < 0 || n >= k.n) continue; const d = (1 - n / k.n) ** 1.3, s2 = n % 2 ? -1 : 1; ax += s2 * k.amp * d; ay += -s2 * 0.6 * k.amp * d * (n % 3 === 1 ? 1 : 0.5); }
  if (!ax && !ay) return c;
  const fw = nrm3(sub3(c.look, c.pos)), rt = nrm3([-fw[2], 0, fw[0]]), D = dist3(c.look, c.pos), W = 2 * Math.tan(((c.fov ?? 45) * Math.PI) / 360) * D * 0.5625;
  return { ...c, look: [c.look[0] + rt[0] * ax * W, c.look[1] + ay * W, c.look[2] + rt[2] * ax * W] };
};
/** the burst cards of the impacts live at frame f (keys start with istar / dust / chunk / drop / spk for the v37 check) */
const burstFx = (f: number): FxSpec[] => {
  const out: FxSpec[] = [];
  for (const im of IMP) {
    const age = f - im.f; if (age < 0 || age > 14) continue;
    const S = ({ soup: 0.14, snow: 0.32, ice: 0.6, crash: 1.0 } as Record<string, number>)[im.kind] ?? 0.35;
    // a flat cartoon impact star (2 frames big, then shrinking)
    if (age < 6) { const k = age < 2 ? 1 : 1 - (age - 2) / 4; out.push({ kind: "card", key: "istar" + im.kind + Math.round(k * 4), pos: [im.pos[0], im.pos[1] + 0.05, im.pos[2] + 0.05], w: S * 1.4 * (0.6 + 0.6 * k), h: S * 1.4 * (0.6 + 0.6 * k), cw: 128, ch: 128,
      draw: (p) => { const g = p.g; g.save(); g.translate(64, 64); g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 22 : 60; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
        g.fillStyle = im.kind === "soup" ? "#ffd070" : "#ffffff"; g.strokeStyle = "#241726"; g.lineWidth = 6; g.fill(); g.stroke(); g.restore(); } }); }
    // dust / snow puffs (soft) or chunks, flying out on arcs
    const n = [0, 5, 8, 14][im.tier];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.4, v = S * (0.9 + 0.5 * ((i * 37) % 7) / 7), t = age / 30;
      const pos: V3 = [im.pos[0] + Math.cos(a) * v * t * 3.2, im.pos[1] + Math.max(-0.2, v * t * 3.6 * (0.6 + 0.4 * Math.sin(a + 1)) - 4.9 * t * t * 2.2), im.pos[2] + Math.sin(a) * v * t * 1.6];
      const big = im.kind === "crash" || im.kind === "ice";
      out.push({ kind: "card", key: (big ? "chunk" : im.kind === "soup" ? "drop" : "dust") + im.kind + (i % 3), pos, w: S * (big ? 0.22 : 0.3), h: S * (big ? 0.22 : 0.26), soft: !big, op: big ? 1 : clamp01(1 - age / 14), cw: 64, ch: 64,
        draw: (p) => { const g = p.g; if (big) { g.beginPath(); g.moveTo(10, 30); g.lineTo(32, 6); g.lineTo(56, 24); g.lineTo(44, 56); g.lineTo(16, 52); g.closePath(); g.fillStyle = "#e4f4ff"; g.strokeStyle = "#241726"; g.lineWidth = 4; g.fill(); g.stroke(); }
          else if (im.kind === "soup") { g.fillStyle = "#f0a040"; g.strokeStyle = "#241726"; g.lineWidth = 4; g.beginPath(); g.ellipse(32, 34, 16, 20, 0, 0, 6.3); g.fill(); g.stroke(); }
          else { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } } }); }
  }
  return out;
};
/** reaction symbols (pop in with an overshoot, hold, shrink away), drawn in the characters' plum ink */
const SYMQ: { f: number; who: string; kind: string; dur: number }[] = [];
const sym = (f: number, who: string, kind: string, dur = 22) => { SYMS.push({ f, who, kind }); SYMQ.push({ f, who, kind, dur }); };
const symFx = (f: number, who: string, head: V3, sc: number, camSide: V3): FxSpec[] => {
  const out: FxSpec[] = [];
  for (const q of SYMQ) {
    if (!(q.who === who || (who.startsWith("fzNbr") && q.who === "neighbor") || (who === KIDC && q.who === "kid"))) continue;
    const age = f - q.f; if (age < -1 || age > q.dur) continue;
    const pop = age < 0 ? 0.3 : age < 3 ? lerp(0.3, 1.18, age / 3) : age < 6 ? lerp(1.18, 1, (age - 3) / 3) : age > q.dur - 4 ? lerp(1, 0, (age - (q.dur - 4)) / 4) : 1;
    const bob = 0.02 * Math.sin(age * 0.5), s = 0.34 * sc * pop;
    const p0 = add3v(add3v(head, [0, 0.32 * sc + bob, 0]), camSide, 0.3 * sc);
    const k = q.kind;
    out.push({ kind: "card", key: "sym" + k, pos: p0, w: s, h: s, cw: 128, ch: 128,
      draw: (p) => { const g = p.g; g.lineJoin = "round"; g.strokeStyle = "#241726"; g.lineWidth = 7;
        if (k === "exclaim") { g.fillStyle = "#ffd23a"; g.beginPath(); g.moveTo(50, 8); g.lineTo(80, 8); g.lineTo(72, 84); g.lineTo(58, 84); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(65, 106, 11, 0, 6.3); g.fill(); g.stroke(); }
        else if (k === "question") { g.fillStyle = "#7ad0ff"; g.font = "900 110px Arial Black, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 9; g.strokeText("?", 64, 68); g.fillText("?", 64, 68); }
        else if (k === "sweat") { for (const [x, y, r] of [[40, 40, 16], [86, 62, 12], [56, 92, 10]]) { g.fillStyle = "#9cdcff"; g.beginPath(); g.moveTo(x, y - r * 1.8); g.quadraticCurveTo(x + r * 1.2, y, x, y + r); g.quadraticCurveTo(x - r * 1.2, y, x, y - r * 1.8); g.fill(); g.lineWidth = 5; g.stroke(); } }
        else if (k === "zzz") { g.fillStyle = "#ffffff"; g.font = "900 52px Arial Black, Arial"; g.textAlign = "center"; g.lineWidth = 8; for (const [x, y, sz] of [[38, 100, 40], [70, 70, 50], [100, 38, 60]] as [number, number, number][]) { g.font = `900 ${sz}px Arial Black, Arial`; g.strokeText("Z", x, y); g.fillText("Z", x, y); } }
        else if (k === "laugh") { g.fillStyle = "#ffd23a"; g.font = "900 50px Arial Black, Arial"; g.textAlign = "center"; g.lineWidth = 8; g.save(); g.translate(64, 64); g.rotate(-0.2); g.strokeText("HA", 0, -12); g.fillText("HA", 0, -12); g.strokeText("HA", 10, 34); g.fillText("HA", 10, 34); g.restore(); }
      } });
  }
  return out;
};
const punch = (f: number, kind: "whip" | "snapzoom" | "crash", frames: number) => { PUNCHES.push({ f, kind, frames }); };
/** a crash-in: the camera dollies toward its aim so the subject grows ~1.3x in n frames (and holds) */
const crashIn = (fn: (f: number) => Shot, f0: number, k = 0.24, n = 6) => (f: number): Shot => { const c = fn(f), d = sub3(c.look, c.pos), u = glide((f - f0) / n); return { ...c, pos: add3v(c.pos, d, k * u) }; };
/** a snap zoom: the lens narrows by frac in n frames */
const snapZoom = (fn: (f: number) => Shot, f0: number, frac = 0.22, n = 6) => (f: number): Shot => { const c = fn(f); return { ...c, fov: (c.fov ?? 45) * (1 - frac * glide((f - f0) / n)) }; };
/** a whip: the aim swings from A's to B's over n frames (fast in the middle), the position blends; the world blurs in the swing */
/** p18 final: a trapezoid speed curve (ramp 20%, then constant): a whip spends most of its frames at full speed, like Rick's, instead of peaking for 3 frames */
const trap = (u: number, r = 0.2) => { const v = 1 / (1 - r); return u < r ? (v * u * u) / (2 * r) : u <= 1 - r ? v * (u - r / 2) : 1 - (v * (1 - u) * (1 - u)) / (2 * r); };
const whip = (A: (f: number) => Shot, B: (f: number) => Shot, f0: number, n = 12, flat = false) => (f: number): Shot => {
  if (f <= f0) return A(f); if (f >= f0 + n) return B(f);
  const a = A(f0), b = B(f), u = (f - f0) / n, e = flat ? trap(u) : u * u * (3 - 2 * u), k = glide(u);
  const da = nrm3(sub3(a.look, a.pos)), db = nrm3(sub3(b.look, b.pos)), pos = lerp3(a.pos, b.pos, k);
  const dir = nrm3(lerp3(da, db, e)), D = lerp(dist3(a.look, a.pos), dist3(b.look, b.pos), k);
  return { pos, look: add3v(pos, dir, D), fov: lerp(a.fov ?? 45, b.fov ?? 45, k), roll: 0 };
};
/** v38 action floor: a slow orbit round the aim (deg per frame) so near and far parts of the set slide against each other */
const orb18 = (fn: (f: number) => Shot, f0: number, dpf: number) => (f: number): Shot => {
  const c = fn(f), t = (f - f0) * dpf * Math.PI / 180, dx = c.pos[0] - c.look[0], dz = c.pos[2] - c.look[2];
  return { ...c, pos: [c.look[0] + dx * Math.cos(t) - dz * Math.sin(t), c.pos[1], c.look[2] + dx * Math.sin(t) + dz * Math.cos(t)] };
};
/** a move that blends shot A into shot B over n frames (both may move) */
const blendTo = (A: (f: number) => Shot, B: (f: number) => Shot, f0: number, n: number) => (f: number): Shot => {
  const u = glide((f - f0) / n); if (u <= 0) return A(f); if (u >= 1) return B(f);
  const a = A(f), b = B(f); return { pos: lerp3(a.pos, b.pos, u), look: lerp3(a.look, b.look, u), fov: lerp(a.fov ?? 45, b.fov ?? 45, u), roll: 0 };
};
/** a camera along a path (Catmull-Rom through key positions) with a look path, eased between frames a and b */
const path = (P0: V3[], L0: V3[], a: number, b: number, fov0: number, fov1 = fov0) => (f: number): Shot => {
  const u = glide((f - a) / (b - a)); return { pos: crPt(P0, u), look: crPt(L0, u), fov: lerp(fov0, fov1, u), roll: 0 };
};
/** a slow living drift on any framing: sideways truck + a creep in (keeps a hold alive) */
const drift = (fn: (f: number) => Shot, f0: number, side = 0.004, creep2 = 0.0016) => (f: number): Shot => {
  const c = fn(f), d = sub3(c.look, c.pos), L = Math.hypot(d[0], d[2]) || 1, r: V3 = [-d[2] / L, 0, d[0] / L], x = Math.max(0, f - f0);
  const pos = add3v(add3v(c.pos, r, side * x), d, Math.min(0.18, creep2 * x)), look = add3v(c.look, r, side * x * 0.6);
  return { ...c, pos, look };
};

// ---------------- the story beats (frames) ----------------
const B18 = {
  laugh: T18(7.33), heroTurn: T18(9.4), pop1: T18(15.2), headUp: T18(16.9), thumbs: T18(19.1), stretch: T18(26.85), thump: T18(27.45), mock: T18(28.83),
  swell: T18(32.9), bat: T18(36.8), pitch: T18(36.2), splash: T18(42.55), keyT: T18(43.0), freeze: T18(47.98), puzzled: T18(53.7), therm: T18(55.45),
  creak: T18(60.0), lands: T18(60.98), payoff: T18(62.15),
};
// the impacts (positions in set metres)
impact(B18.thump, 1, "snow", [-2.4, 0.35, -5.6], "snow");
impact(B18.bat, 1, "snowball", [-2.15, 1.55, 1.25], "snow");
impact(B18.splash, 1, "soup", [FZ.SOUP[0], FZ.SOUP[1] + 0.1, FZ.SOUP[2]], "soup");
impact(B18.lands, 2, "pickup", [FZ.TRUCK[0], 2.0, FZ.CAB_Z], "ice");
impact(B18.payoff, 3, "pickup", [FZ.TRUCK[0], 1.6, FZ.CAB_Z], "crash");
// reactions + symbols + punches (the plan's lists)
const SN_LAUGH = snap("neighbor", B18.laugh, 3, 0.14), SN_TURN = snap("hero", B18.heroTurn, 3, 0.1), SN_STRETCH = snap("neighbor", B18.stretch, 3, 0.12), SN_MOCK = snap("neighbor", B18.mock, 2, 0.16);
const SN_KIDL = snap("kid", 737, 3, 0.14), SN_KID = snap("kid", T18(36.82), 3, 0.14), SN_SPLASH = snap("neighbor", T18(42.6), 2, 0.16), SN_PUZZ = snap("neighbor", B18.puzzled, 3, 0.1), SN_BLD = snap("builder", B18.therm, 3, 0.12);
sym(T18(7.40), "neighbor", "laugh"); sym(T18(24.95), "kid", "laugh"); sym(T18(32.0), "neighbor", "sweat", 26); sym(T18(42.62), "neighbor", "exclaim"); sym(T18(53.75), "neighbor", "question"); sym(T18(59.1), "neighbor", "zzz", 26);
punch(T18(1.0), "whip", 14); punch(62, "whip", 14); punch(T18(7.24), "crash", 6); punch(275, "snapzoom", 8); punch(733, "crash", 6); punch(T18(26.32), "whip", 22); punch(1849, "whip", 12); punch(682, "whip", 13); punch(1505, "whip", 14); punch(860, "crash", 8); punch(T18(36.62), "snapzoom", 6);
punch(T18(42.40), "snapzoom", 6);  punch(T18(60.80), "snapzoom", 6); punch(T18(62.05), "crash", 6);

// ---------------- the story state as one function of the frame ----------------
const truckZ = (f: number) => f < 96 ? 8.5 : f < 164 ? lerp(8.5, FZ.TRUCK[2], glide((f - 96) / 68)) : FZ.TRUCK[2];
const CTL18 = (f: number, id = 0): Ctl => {
  const c: Record<string, number> = {};
  const morning = f >= 643;
  // snowfall: flurries at dusk, the storm at night, none in the bright days, a light fall at sunset and 3 a.m.
  c.snow = id === 11 ? 0.7 : f < 343 && id !== 3 ? 0.18 : id >= 28 && id <= 31 ? 0.1 : id >= 33 ? 0.22 : 0;
  c.snowStreak = id === 11 ? 0.12 : 0;
  c.snowIn = id === 3 || id === 35 ? 0.6 : id === 12 || id === 13 ? 0.35 : 0;   // v38 CLEAN: no drifting specks over the calm attic shots
  c.storm = id === 2 || id === 3 ? 1 : 0;
  c.deep = morning ? 1 : 0; c.roofH = morning ? 1 : 0.12; c.roofN = morning ? 1 : 0.12;
  c.meltN = morning ? clamp01((f - 795) / 50) : 0; c.slideN = sm(f, 800, 824); c.steamN = f >= 790 && f < 1760 ? (f < 805 ? sm(f, 790, 805) : 1) : f >= 1760 ? 0.5 : 0;
  c.thaw = f >= 1021 && f < 1760 ? 1 : 0;
  c.iceN = f < 800 ? 0 : f < 1021 ? 0.12 * sm(f, 800, 860) : f < 1119 ? lerp(0.35, 1.0, sm(f, 1021, 1090)) : f < 1600 ? lerp(1.0, 1.1, sm(f, 1119, 1180)) : 1.15;
  c.damN = f < 1021 ? 0 : f < 1600 ? lerp(0.25, 0.7, sm(f, 1021, 1500)) : lerp(0.7, 1.0, sm(f, 1600, 1760));
  c.slabCreep = f >= 1800 ? sm(f, 1800, 1822) : 0; c.slab = f >= 1822 ? clamp01((f - 1822) / (B18.lands - 1822)) : 0;
  c.crush = f < B18.lands ? 0 : f < B18.payoff ? lerp(0, 1, sm(f, B18.lands, B18.lands + 3)) : 1 + sm(f, B18.payoff, B18.payoff + 4);
  c.drop = f < B18.payoff - 13 ? 0 : clamp01((f - (B18.payoff - 13)) / 13);
  c.crushT = f >= B18.payoff ? (f - B18.payoff) / 30 : -1; c.alarm = f >= B18.payoff + 1 ? 1 : 0; c.bowPop = f >= B18.payoff ? clamp01((f - B18.payoff) / 18) : 0;
  c.truckZ = truckZ(f); c.truckOn = f >= 96 ? 1 : 0; c.truckBob = f >= 96 && f < 175 ? 0.7 : 0; c.truckLamps = f >= 96 && f < 175 ? 1 : 0;
  c.cabSnow = morning ? 1 : 0; c.hoodSteam = id >= 28 && id <= 30 ? 1 : 0;
  // the fan at the gable vent (S1-S7), in the hatch (S12-S13)
  const atVent = f < 345 && id !== 3 && id !== 35, inHatch = id === 12 || id === 13;
  c.fanShow = atVent || inHatch ? 1 : 0; c.fanOn = 1; c.plume = atVent ? 1 : inHatch ? 0.9 : id === 3 || id === 35 ? 1 : 0; c.plumeLen = inHatch ? 1.6 : id === 3 ? 3.0 : id === 35 ? 2.4 : 1.0;
  if (atVent) { c.fanX = FANC[0]; c.fanY = id === 6 || id === 7 ? 4.6 : FANC[1]; c.fanZ = id === 6 || id === 7 ? 0.22 : 0.4; c.fanYaw = Math.PI; c.fanPitch = 0; }
  if (id === 3 || id === 35) { c.fanShow = 1; c.fanX = FANC[0]; c.fanY = FANC[1]; c.fanZ = 0.4; c.fanYaw = Math.PI; }
  if (inHatch) { c.fanX = FZ.HATCH[0] - 0.3; c.fanY = FZ.HATCH[1] + 0.12 + 0.18 * sm(f, 492, 505); c.fanZ = FZ.HATCH[2] + 0.05; c.fanYaw = 0; c.fanPitch = -Math.PI / 2; }
  c.ventO = 1; c.soffit = id === 11 ? clamp01((f - 450) / 34) * 12 : f >= 490 ? 12 : 0;
  c.insul = f < 345 ? 0 : f < 388 ? 0.25 : f < 442 ? lerp(0.3, 1, sm(f, 392, 438)) : 1; c.fluff = f >= 400 && f < 442 ? sm(f, 400, 425) : f >= 442 ? 1 : 0; c.rollsUsed = id === 9 || f < 360 ? 0 : clamp01((f - 360) / 80) * 0.7;   // p18 final: the S9 stack stays whole (the top roll vanished near the lens at 12.7 s)
  c.frostA = id === 3 || id === 35 ? lerp(0, 0.25, sm(f, 66, 108)) : f < 538 ? 0.25 : id === 13 ? lerp(0.3, 1, sm(f, 538, 585)) : 1;
  c.flakeT = id === 14 ? f - 589 : -1;
  c.bulb = 4; c.shiver = 1; c.webShake = id === 14 ? 0.6 : 0.3;
  // the kitchen
  c.tstat = id === 5 ? sm(f, 184, 196) : f > 196 ? 1 : 0; c.heat = id === 5 ? lerp(0.15, 1, sm(f, 190, 210)) : 1;
  c.clockH = id === 5 ? 18.3 + (f - 176) / 1800 : id === 17 ? 10.0 + (f - 790) / 108000 : id === 23 || id === 24 ? 18.6 : id === 32 ? 3.0 + (f - 1765) / 108000 : 18;
  c.kLight = id === 32 ? 1.8 : 4.2;
  // drips from the ceiling light: 1230 (S23), 1249, the fat one 1263 -> lands 1276; 3 a.m. one at 1785
  const drops = [1229, 1247, 1263, 1784], fall = 13;
  c.dripT = -1; c.rippleT = -1;
  for (const d0 of drops) { if (f >= d0 - 15 && f < d0) c.dripT = -(d0 - f) / 30; if (f >= d0 && f < d0 + fall) c.dripT = (f - d0) / 30; if (f >= d0 + fall && f < d0 + fall + 24) c.rippleT = (f - d0 - fall) / 30; }
  // the neighbour's attic
  c.ripe = 1; c.swell = sm(f, B18.swell - 4, B18.swell + 4); c.natSteam = 0.7;
  c.chairOn = f >= 643 && f < 1766 ? 1 : 0;
  c.heroSmoke = 1; c.birds = id === 18 || id === 30 || id === 31 ? 1 : 0; c.birdX = id === 18 ? 2 + 0.14 * (f - 860) : -2.5 + 0.11 * (f - 1651); c.birdZ = id === 18 ? -8 : -14;
  c.ladder2 = id === 11 || id === 30 || id === 31 ? 1 : 0;
  c.sledOn = id === 15 || id === 16 || id === 17 || id === 21 ? 1 : 0;
  if (id === 15) { c.sledX = lerp(2.6, SLED16[0], sm(f, 650, 700)); c.sledZ = lerp(2.0, SLED16[2], sm(f, 650, 700)); c.sledYaw = -0.33; }   // the last metres of his run off the drift by the house   // down the drift by the house
  if (id === 16 || id === 17) { c.sledX = SLED16[0]; c.sledZ = SLED16[2]; c.sledYaw = -0.33; }
  if (id === 21) { c.sledX = 1.1; c.sledZ = 5.7; c.sledYaw = 1.2; }
  c.porchH = f >= B18.payoff + 4 ? 1 : 0;
  c.streetL = id === 31 ? sm(f, 1750, 1754) : id >= 33 ? 1 : id === 11 ? 1 : f < 343 ? 0.0 : undefined as unknown as number;
  if (c.streetL === undefined) delete c.streetL;
  // the slices
  c.slSnow = 0.5; c.heatH = 1;
  c.heatS = 1; c.meltS = id === 25 ? lerp(0.15, 0.85, sm(f, 1318, 1366)) : id >= 26 && id <= 27 ? 0.9 : 0.15;
  c.drop1 = id === 26 ? (f < 1437 ? (f - 1384) / (1437 - 1384) : 1 + (f - 1437) / 30) : -1;
  c.damS = id === 25 ? 0.45 : id === 26 ? lerp(0.45, 0.85, sm(f, 1437, 1470)) : 0.85; c.iceS = id >= 26 ? 0.8 : 0.6;
  c.pond = id === 27 ? sm(f, 1480, 1512) : 0; c.leak = id === 27 ? (f - 1500) / 52 : -1;
  c.keyT = id === 25 && f >= B18.keyT ? (f - B18.keyT) / 30 : -1;
  return c as Ctl;
};

// ---------------- the people (one world) ----------------
type CP18 = CastPlace | null;
/** the hero on the ladder at the gable vent (S1-S7, S11) */
const LADDER_P: V3 = [5.55, 3.34, 0.41];
/** S6-S7: two rungs down, the fan wedged in the vent above him */
const LADDER_M: V3 = [5.55, 2.6, 0.65];
const FANC: V3 = [5.12, 4.48, 0.4];
const heroW = (id: number, s: SetDef, f: number): CP18 => {
  const sc = SC18[HERO];
  if (id === 35) return null;   // inside the attic: he is outside on the ladder, behind the wall
  if ((f < 343 && id !== 8) || id === 11) {   // on the ladder, holding the fan up to the vent
    if (id === 11) {             // night: he flips the gable louvers and leans toward the soffit as the vents pop
      const P: V3 = [1.18, 1.6, -1.6], fc = faceAt(id, s, f, P, [1.75, 2.8, -1.2]);
      return C(HERO, P, flow(f, [[442, { expr: "calm", facing: fc, armR: armTo(id, s, f, P, [1.62, 2.72, -1.45], 1, fc, sc, "stand", 10, 84), armL: HANG(-1) }], [458, { expr: "determined", facing: fc, armR: pointAt(id, s, f, P, [1.75, 2.8, -5.0], 1, fc, sc), armL: HANG(-1), headTilt: -4 }, 6]]), { scale: sc, shadow: false });
    }
    if (id === 6 || id === 7) {   // two rungs down, holding the rails; S7 "Heat stays downstairs": he points down at his house
      const P = LADDER_M, fc = faceAt(id, s, f, P, [0.2, 1.4, 1.55]);
      const railR: A2 = armTo(id, s, f, P, [5.75, 3.42, 0.39], 1, fc, sc, "stand", 10, 88), railL: A2 = armTo(id, s, f, P, [5.35, 3.42, 0.39], -1, fc, sc, "stand", 10, 88);
      if (id === 6) return C(HERO, P, { expr: "calm", facing: fc, armR: railR, armL: railL, headTilt: 1.5 * Math.sin(f / 23) } as FigOpts, { scale: sc });
      const k = SN_TURN(f), A: P = { expr: "calm", facing: fc, armR: railR, armL: railL, headTilt: 0 }, Bp: P = { expr: "smile_closed", facing: fc, armR: railR, armL: pointAt(id, s, f, P, [5.6, 0.5, 0.9], -1, fc, sc), headTilt: 4 };
      return C(HERO, P, speak(f, 281, 314, snapPose(A, Bp, k, f, B18.heroTurn)), { scale: sc });
    }
    const amp = 0.05 - 0.035 * sm(f, 40, 70), P: V3 = [LADDER_P[0] + amp * Math.sin(f / 9), LADDER_P[1] + 0.012 * Math.sin(f / 4.5), LADDER_P[2]], fc = faceAt(id, s, f, P, FANC);   // swaying with the fan's thrust (settles once he has it wedged)
    const grip = (k: number): A2 => armTo(id, s, f, P, [FANC[0] + 0.05, FANC[1] - 0.26 + 0.02 * k, FANC[2] + 0.05], 1, fc, sc, "stand", 10, 88);   // arms at full stretch holding the fan up
    const gripL: A2 = armTo(id, s, f, P, [FANC[0] + 0.27, FANC[1] + 0.05, FANC[2] + 0.05], -1, fc, sc, "stand", 10, 88);
    return C(HERO, P, { expr: "calm", facing: fc, armR: grip(Math.sin(f / 3)), armL: gripL, headTilt: 1.5 * Math.sin(f / 23), tilt: -3 } as FigOpts, { scale: sc });
  }
  if (id === 8) {   // the slice: tiny, by the fireplace with a mug of cocoa
    const P: V3 = [301.35, 0.3, -1.2], fc = faceAt(id, s, f, P, [300, 1, -3]);
    return C(HERO, P, { expr: "smile_closed", facing: fc, propR: "teaMug", armR: [[18, 30], [8, 2]], armL: HANG(-1), headTilt: 2 * Math.sin(f / 20) } as FigOpts, { scale: 0.9 });
  }
  if (id === 9 || id === 10) {   // the attic: grabs a roll off the stack, then kneels on the joists stuffing it in
    if (id === 9) { const P: V3 = [5.55, FZ.HW, -6.75], fc = faceAt(id, s, f, P, FZ.STACK);
      return C(HERO, P, flow(f, [[345, { expr: "determined", facing: fc, armR: armTo(id, s, f, P, [6.15, FZ.HW + 1.06, -6.25], 1, fc, sc), armL: HANG(-1) }], [366, { expr: "determined", facing: fc, armR: armTo(id, s, f, P, [5.95, FZ.HW + 1.15, -6.3], 1, fc, sc), armL: armTo(id, s, f, P, [6.0, FZ.HW + 0.95, -6.25], -1, fc, sc) }, 6]]), { scale: sc }); }
    const P: V3 = [3.45, FZ.HW, -3.15], fc = faceAt(id, s, f, P, [3.2, FZ.HW, -3.4]);
    const push = 0.5 + 0.5 * Math.sin((f - 388) / 5);
    return C(HERO, P, { expr: push > 0.5 ? "strain" : "determined", mode: "kneel", kneelK: 1, facing: fc, armR: armTo(id, s, f, P, [3.38, FZ.HW + 0.42 + 0.1 * push, -3.22], 1, fc, sc, "kneel", 10, 92), armL: armTo(id, s, f, P, [3.5, FZ.HW + 0.4 + 0.1 * (1 - push), -3.05], -1, fc, sc, "kneel", 10, 92), tilt: 6 + 4 * push } as FigOpts, { scale: sc });
  }
  if (id === 12 || id === 13 || id === 14) {   // under the hatch: his head pops up beside the fan (body hidden by the floor), the thumbs-up
    const y = FZ.HW - 1.67 + 0.62 * sm(f, B18.headUp - 4, B18.headUp + 2) + 0.08 * (id >= 13 ? 1 : 0), P: V3 = [FZ.HATCH[0] + 0.28, y, FZ.HATCH[2] + 0.12], fc = faceAt(id, s, f, P, [5.0, 4.5, -3.0]);
    const thumbs = id === 13 ? sm(f, B18.thumbs - 6, B18.thumbs) : id === 14 ? 1 : 0;
    return C(HERO, P, { expr: thumbs > 0.5 ? "beam" : "determined", facing: fc, armR: lerpA2(HANG(1), [[22, -40], [30, -92]], thumbs), armL: HANG(-1), headTilt: 3 * Math.sin(f / 9) } as FigOpts, { scale: sc, shadow: false, blob: false });
  }
  if (id >= 15 && id <= 18) {   // shovelling his front walk (a snow wall beside him, the snowman behind him)
    const P: V3 = [1.6, 0, 1.0], fc = faceAt(id, s, f, P, [3.2, 0, 5.0]), ph = (f / 26) % 1, dig = Math.sin(ph * Math.PI * 2);
    return C(HERO, P, { expr: dig > 0.55 ? "strain" : "calm", facing: fc, propR: "shovel", propRAng: -0.5 + 0.35 * dig, armR: [[16, 40 + 8 * dig], [24, 78 + 12 * dig]], armL: [[-10, 34], [8, 70 + 10 * dig]], tilt: 8 + 6 * dig, headTilt: 2 * dig } as FigOpts, { scale: sc });
  }
  if (id === 28 || id === 29) {   // walks to the pickup's hood, lays his glove on it, then points up at the snow still on the cab roof
    const A0: V3 = [-0.45, 0, -3.0], A1: V3 = HERO_TRUCK, w = walkPath(id, s, [A0, A1], f, 1550, 1590), P = w.p;
    const touch = sm(f, 1586, 1594), pat = id === 29 ? sm(f, 1622, 1630) : 0, fc = faceAt(id, s, f, P, [FZ.TRUCK[0], 1.2, -4.4]);
    const hood: V3 = [-1.2, 1.27, -3.84], roof: V3 = [-1.24, 1.98 + 0.04 * Math.sin(f / 3) * pat, -3.3];
    if (w.moving) { const dist = Math.hypot(P[0] - A0[0], P[2] - A0[2]); return C(HERO, P, { expr: "calm", mode: "stride", phase: dist / SM18(HERO), facing: w.facing } as FigOpts, { scale: sc }); }
    return C(HERO, P, { expr: pat > 0.5 ? "smile_closed" : "calm", facing: fc, armR: HANG(1), armL: pat > 0.01 ? lerpA2(armTo(id, s, f, P, hood, -1, fc, sc, "stand", 10, 76), pointAt(id, s, f, P, roof, -1, fc, sc), pat) : lerpA2(HANG(-1), armTo(id, s, f, P, hood, -1, fc, sc, "stand", 10, 76), touch), headTilt: -3 * touch } as FigOpts, { scale: sc });
  }
  if (id === 30) {   // still by the pickup, nodding along to the builder (gone indoors by dusk, S31)
    const P: V3 = HERO_TRUCK, fc = faceAt(id, s, f, P, [1.2, 2.6, -1.6]);
    return C(HERO, P, { expr: "smile_closed", facing: fc, headTilt: 5 * Math.sin(Math.max(0, f - 1685) / 6) * (f > 1685 && f < 1715 ? 1 : 0), armR: HANG(1), armL: HANG(-1) } as FigOpts, { scale: sc });
  }
  return null;
};
/** the neighbour */
const NB_FENCE: V3 = [0.2, 0, 1.55], NB_CHAIR: V3 = [FZ.CHAIR[0] + 0.05, 0, FZ.CHAIR[2]];
const nbrW = (id: number, s: SetDef, f: number): CP18 => {
  const sc = SC18[NBR];
  if (id === 4) {   // at the wheel of the new pickup (driver seat: left of the cab when it faces -z)
    const z = truckZ(f), P: V3 = [FZ.TRUCK[0] - 0.42, 0.74, z - 0.12], fc = faceAt(id, s, f, P, [FZ.TRUCK[0], 1.2, z - 4]);
    return C(NBR, P, { expr: "grin", mode: "sit", sitLeg: SITL(NBR, 0.36, sc * 0.92), facing: fc, armR: [[22, 12], [42, 6]], armL: [[-8, 16], [16, 8]], headTilt: 2 * Math.sin(f / 7) } as FigOpts, { scale: sc * 0.92, shadow: false, blob: false });
  }
  if (id === 5) {   // cranks the thermostat
    const P: V3 = [-4.58, FZ.NFL, -4.72], fc = faceAt(id, s, f, P, FZ.THERMOSTAT), crank = sm(f, 182, 198);   // beside the big round dial, cranking it with his near hand
    return C(NBR, P, { expr: crank > 0.5 ? "grin" : "smug", facing: fc, armL: armTo(id, s, f, P, [FZ.THERMOSTAT[0] - 0.06, FZ.THERMOSTAT[1] + 0.05 * Math.sin(crank * 9), FZ.THERMOSTAT[2] + 0.12], -1, fc, sc, "stand", 10, 88), armR: HANG(1), tilt: 4 * crank, headTilt: -3 + 6 * crank } as FigOpts, { scale: sc });
  }
  if (id === 6 || id === 7) {   // at the fence with his coffee, laughing up at the hero on the ladder
    const P = NB_FENCE, fc = faceAt(id, s, f, P, LADDER_P), k = SN_LAUGH(f);
    const A: P = { expr: "smug", facing: fc, propR: "coffeeCup", armR: [[24, 24], [36, -2]], armL: HANG(-1), headBack: 0, shake: 0 };
    const Bp: P = { expr: "guffaw", facing: fc, propR: "coffeeCup", armR: pointAt(id, s, f, P, HD(HERO, LADDER_P), 1, fc, sc), armL: [[-26, 30], [-10, 56]], headBack: 0.8, shake: 1, phase: f / 26 };
    const o = speak(f, 218, 241, snapPose(A, Bp, k, f, B18.laugh));
    return C(NBR, P, id === 7 ? { ...o, expr: "guffaw", shake: 0.6, phase: f / 26 } as FigOpts : o as FigOpts, { scale: sc });
  }
  if (id >= 15 && id <= 18) {   // on his driveway in shorts by his lawn chair: stretches with his coffee, then drops into the chair and mocks
    if (id >= 15 && id <= 17) { const P: V3 = NB_CHAIR, fc = faceAt(id, s, f, P, [3, 1.5, 3]), k = SN_STRETCH(f);
      return C(NBRS, P, snapPose({ expr: "smug", facing: fc, propR: "coffeeCup", armR: [[24, 24], [36, -2]], armL: HANG(-1) }, { expr: "grin", facing: fc, propR: "coffeeCup", armR: [[20, -40], [28, -88]], armL: [[-20, -40], [-26, -90]], tilt: -6, headBack: 0.3 }, k, f, B18.stretch) as FigOpts, { scale: sc }); }
    const P = NB_CHAIR, fc = faceAt(id, s, f, P, [1.6, 1.5, 1.0]), k = SN_MOCK(f);
    const A: P = { expr: "smug", mode: "sit", sitLeg: SITL(NBRS, 0.43, sc), facing: fc, propR: "coffeeCup", armR: [[24, 10], [38, -10]], armL: [[-20, 20], [-12, 46]] };
    const Bp: P = { expr: "mock", mode: "sit", sitLeg: SITL(NBRS, 0.43, sc), facing: fc, propR: "coffeeCup", armR: pointAt(id, s, f, P, HD(HERO, [1.6, 0, 1.0]), 1, fc, sc, "sit"), armL: [[-20, 20], [-12, 46]], headTilt: 6 };
    return C(NBRS, P, speak(f, 864, 926, snapPose(A, Bp, k, f, B18.mock)) as FigOpts, { scale: sc });
  }
  if (id === 19) {   // the hot attic: straw hat, sweating, watering the tomatoes
    const P: V3 = [-7.35, FZ.NW, -3.85], fc = faceAt(id, s, f, P, FZ.TOMATO), pour = 0.5 + 0.5 * Math.sin(f / 9);
    return C(NBRW, P, flow(f, [[930, { expr: "proud", facing: fc, propR: "wcan", propRAng: -0.2 - 0.25 * pour, armR: armTo(id, s, f, P, [-7.66, FZ.NW + 1.15, -3.92], 1, fc, sc, "stand", 10, 72), armL: HANG(-1), sweat: 1 }], [995, { expr: "beam", facing: fc, propR: "wcan", propRAng: -0.2, armR: armTo(id, s, f, P, [-7.66, FZ.NW + 1.15, -3.92], 1, fc, sc, "stand", 10, 72), armL: [[-24, -20], [-14, -62]], sweat: 1, headTilt: -5 }, 8]]), { scale: sc });
  }
  if (id === 20) { const P: V3 = [-2.15, 0, 1.25], fc = faceAt(id, s, f, P, [-3.05, 2.3, 0.6]);   // admiring his icicles
    return C(NBR, P, { expr: "proud", facing: fc, headBack: 0.35, armR: HANG(1), armL: [[-24, 10], [-30, -4]] } as FigOpts, { scale: sc }); }
  if (id === 21) {   // snaps off an icicle and swings it like a bat at the kid's snowball
    const P: V3 = [-2.15, 0, 1.25], fc = faceAt(id, s, f, P, [-0.6, 1.0, 5.6]), wind = sm(f, 1085, 1100), sw = sm(f, B18.bat - 3, B18.bat + 1);
    const ang = -0.3 - 1.6 * wind + 2.6 * sw;
    return C(NBR, P, { expr: sw > 0.5 ? "guffaw" : wind > 0.3 ? "determined" : "grin", facing: fc, propR: f >= 1072 ? "icicleBat" : undefined, propRAng: ang, armR: [[20 - 30 * wind + 40 * sw, 10 - 20 * wind], [30 - 40 * wind + 60 * sw, -20 - 30 * wind + 20 * sw]], armL: [[-6 + 20 * sw, 20], [14 + 30 * sw, -6]], tilt: -6 * wind + 10 * sw, headTilt: 3 * sw } as FigOpts, { scale: sc });
  }
  if (id === 23 || id === 24 || id === 32) {   // at his table with the soup (asleep at 3 a.m.)
    const P: V3 = id === 32 ? FZ.SEAT_N : NB_SOUP, fc = faceAt(id, s, f, P, id === 32 ? [-4.5, 1.2, -5.9] : FZ.SOUP), sp2 = sm(f, 1240, 1250) - sm(f, 1258, 1268);
    if (id === 32) return C(NBR, P, { expr: "sleep", mode: "sit", sitLeg: SITL(NBR, 0.44, sc), facing: fc, tilt: 14, headTilt: 10 + 3 * Math.sin(f / 14), armR: [[22, 30], [44, 22]], armL: [[-6, 34], [20, 30]] } as FigOpts, { scale: sc });
    const k = SN_SPLASH(f), spoonArm: A2 = armTo(id, s, f, P, [FZ.SOUP[0] - 0.02, FZ.SOUP[1] + 0.12 + 0.28 * sp2, FZ.SOUP[2] - 0.06], 1, fc, sc, "stand", 10, 80);
    const A: P = { expr: "smile_closed", facing: fc, propR: "spoon", armR: spoonArm, armL: [[-6, 34], [20, 30]], headTilt: -4 + 3 * sp2, tilt: 8 };   // leaning in to taste
    const Bp: P = { expr: "yikes", facing: fc, propR: "spoon", armR: [[26, -10], [40, -40]], armL: [[-22, -14], [-36, -46]], headBack: 0.5, wet: 1, squash: 0 };
    let o = snapPose(A, Bp, k, f, T18(42.6)) as FigOpts;
    if (f >= B18.splash && f < B18.splash + 5) o = { ...o, squash: Math.sin(((f - B18.splash) / 5) * Math.PI) * 0.6 };
    if (id === 23) o = { ...o, expr: f > 1222 ? "stare" : o.expr, look: f > 1222 ? 0.5 : 0, headBack: f > 1222 ? 0.25 : 0 };   // he glances up at the bead on the light
    return C(NBR, P, o, { scale: sc });
  }
  if (id >= 25 && id <= 27) {   // the slice: in his hot attic among the tomatoes (straw hat, watering can); in S27 a drip makes him look up
    const P: V3 = [331.0, 3.4, -1.3], fc = faceAt(id, s, f, P, [333.5, 4.2, -0.6]), up = id === 27 ? sm(f, 1526, 1536) : 0;
    return C(NBRW, P, { expr: up > 0.5 ? "shock" : "proud", facing: fc, propR: "wcan", propRAng: -0.25, armR: [[20, 18], [34, 6]], armL: HANG(-1), sweat: 1, headBack: 0.5 * up, look: up } as FigOpts, { scale: SC18[NBRW] * 0.95 });
  }
  if (id === 28 || id === 29) return null;   // indoors: the pickup comparison is the hero's moment
  if (id === -28) {   // (kept for reference) behind his pickup, puzzled at the hero
    const P: V3 = [-3.6, 0, 0.4], fc = faceAt(id, s, f, P, [-0.95, 1.5, -4.15]), k = SN_PUZZ(f);
    return C(NBR, P, snapPose({ expr: "smug", facing: fc, propR: "coffeeCup", armR: [[24, 24], [36, -2]], armL: HANG(-1) }, { expr: "dismay", facing: fc, propR: "coffeeCup", armR: [[24, 24], [36, -2]], armL: [[-24, -10], [-6, -46]], headTilt: -9 }, k, f, B18.puzzled) as FigOpts, { scale: sc });
  }
  return null;
};
/** the kid, granny, the mailman, the builder */
const kidW = (id: number, s: SetDef, f: number): CP18 => {
  const sc = SC18[KIDC];
  if (id === 15) { const c = CTL18(f, 15) as Record<string, number>; const P: V3 = [c.sledX, 0, c.sledZ]; return C(KIDC, P, { expr: "joy", mode: "sit", sitLeg: SITL(KIDC, 0.165, sc), facing: 1, armR: [[24, -10], [32, -46]], armL: [[-24, -10], [-32, -46]] } as FigOpts, { scale: sc, blob: false }); }
  if (id === 16 || id === 17) { const P: V3 = SLED16, fc = faceAt(id, s, f, P, [1.6, 1, 1.0]), sl = SITL(KIDC, 0.165, sc);   // grins, then bursts out laughing and points (snap at 737)
    const A: P = { expr: "joy", mode: "sit", sitLeg: sl, facing: fc, armR: [[24, 10], [30, -20]], armL: [[-20, 20], [-6, 44]] };
    const Bp: P = { expr: "mock", mode: "sit", sitLeg: sl, facing: fc, shake: 0.7, phase: f / 26, armR: pointAt(id, s, f, P, HD(HERO, [1.6, 0, 1.0]), 1, fc, sc, "sit"), armL: [[-20, 20], [-6, 44]], headBack: 0.4 };
    return C(KIDC, P, snapPose(A, Bp, SN_KIDL(f), f, 737) as FigOpts, { scale: sc }); }
  if (id === 21) { const P: V3 = [0.1, 0, 6.6], fc = faceAt(id, s, f, P, [-2.15, 1, 1.25]),   /* pitching from just behind the lens: never a half face at the frame edge */ th = sm(f, B18.pitch - 6, B18.pitch + 2), k = SN_KID(f);
    const base: P = { expr: "determined", facing: fc, propR: th < 0.6 ? "snowball" : undefined, armR: lerpA2([[20, -30], [40, -70]], [[34, 10], [70, -6]], th), armL: [[-20, 20], [-6, 44]] };
    return C(KIDC, P, snapPose(base, { ...base, expr: "joy", armR: [[20, -30], [26, -76]], armL: [[-20, -30], [-26, -76]], lift: 0.5, mode: "hop" }, k, f, T18(36.82)) as FigOpts, { scale: sc }); }
  if (id === 22) { const P: V3 = [-0.35, 0, -5.4], fc = faceAt(id, s, f, P, [-3.0, 1, -7.0]), cl2 = Math.abs(Math.sin(f / 4)); return C(KIDC, P, { expr: "joy", facing: fc, armR: [[14, 20], [-2 + 14 * cl2, 30]], armL: [[-14, 20], [2 - 14 * cl2, 30]] } as FigOpts, { scale: sc }); }
  return null;
};
const grannyW = (id: number, s: SetDef, f: number): CP18 => {
  const sc = SC18[GRAN];
  if (id === 15) { const A: V3 = [6.3, 0, 4.6], u = clamp01((f - 643) / 90), P: V3 = lerp3(A, GRAN16, u), fc = faceAt(id, s, f, P, GRAN16), sc2 = SC18[GRAN] ?? 1;
    if (u < 1) return C(GRAN, P, { expr: "smile_closed", mode: "stride", phase: Math.hypot(P[0] - A[0], P[2] - A[2]) / SM18(GRAN), facing: fc } as FigOpts, { scale: sc2 });
    return C(GRAN, P, { expr: "smile_closed", facing: fc, armR: HANG(1), armL: HANG(-1) } as FigOpts, { scale: sc2 }); }
  if (id === 16 || id === 17) { const P: V3 = GRAN16, fc = faceAt(id, s, f, P, [1.6, 1, 1.0]); return C(GRAN, P, { expr: "laugh", facing: fc, shake: 0.5, phase: f / 26, armR: [[20, 34], [-4, 46]], armL: [[-14, 24], [4, 40]] } as FigOpts, { scale: sc }); }   // hands on her belly, laughing
  if (id === 21) { const P: V3 = [1.3, 0, 6.4], fc = faceAt(id, s, f, P, [-2.15, 1, 1.25]), cl2 = Math.abs(Math.sin(f / 5)); return C(GRAN, P, { expr: "laugh", facing: fc, armR: [[14, 20], [-2 + 14 * cl2, 30]], armL: [[-14, 20], [2 - 14 * cl2, 30]] } as FigOpts, { scale: sc }); }
  if (id === 22) { const P: V3 = [0.25, 0, -6.6], fc = faceAt(id, s, f, P, [-3.0, 1, -7.0]), cl2 = Math.abs(Math.sin(f / 4 + 1)); return C(GRAN, P, { expr: "joy", facing: fc, armR: [[14, 20], [-2 + 14 * cl2, 30]], armL: [[-14, 20], [2 - 14 * cl2, 30]] } as FigOpts, { scale: sc }); }
  return null;
};
const mailW = (id: number, s: SetDef, f: number): CP18 => {
  if (id !== 22) return null;
  const sc = SC18[MAIL], x = mailX(f), P: V3 = [x, 0, -6.9], fc = faceAt(id, s, f, P, [-4.5, 1, -7.05]);
  const lim = sm(f, 1147, 1153) - sm(f, 1175, 1181);   // bends back under the icicles, then pops up
  if (lim < 0.02) return C(MAIL, P, { expr: "neutral", mode: "stride", phase: (-1.55 - x) / SM18(MAIL), facing: fc, propL: "mailbag" } as FigOpts, { scale: sc });
  return C(MAIL, P, { expr: lim > 0.5 ? "strain" : "neutral", mode: "brace", braceK: lim, facing: fc, tilt: -52 * lim, headBack: 0.6 * lim, armR: [[30, 10 * lim], [58, 4]], armL: [[-30, 10 * lim], [-58, 4]], propL: "mailbag" } as FigOpts, { scale: sc });
};
const builderW = (id: number, s: SetDef, f: number): CP18 => {
  if (id !== 30 && id !== 31) return null;
  const sc = SC18[BLD], P: V3 = [1.18, 1.38, -1.6], fc = faceAt(id, s, f, P, [3.0, 1.2, 3.0]), k = SN_BLD(f);
  const A: P = { expr: "neutral", facing: fc, propR: "thermoPair", armR: [[24, 20], [34, 0]], armL: HANG(-1) };
  const Bp: P = { expr: "proud", facing: fc, propR: "thermoPair", armR: [[26, -24], [30, -70]], armL: [[-18, 14], [10, 20]], headTilt: 4 };
  return C(BLD, P, snapPose(A, Bp, k, f, B18.therm) as FigOpts, { scale: sc, shadow: false });
};

// ---------------- small helpers for the acts ----------------
const SMC18: Record<string, number> = {};
/** where the hero stands at the pickup (S28 end to S31): his glove on the hood by the windshield */
const HERO_TRUCK: V3 = [-0.98, 0, -3.72];
/** the neighbour standing at the far side of his kitchen table, over the soup (S23-S24) */
const NB_SOUP: V3 = [-5.75, 0.3, -6.55];
/** where the kid's sled stops in the hero's yard (S15 end, S16-S17) */
const SLED16: V3 = [3.3, 0, 3.75];
/** granny on the hero's lawn between the snowman and the hero (S15-S17) */
const GRAN16: V3 = [4.8, 0, 4.0];
/** sitLeg that puts the card's seat contact on a seat `top` m above its feet */
const SITL = (who: string, top: number, sc: number) => sitLegFor(CASTS_T[who] as Look, top / sc);
const SM18 = (who: string) => (SMC18[who] ??= strideM(CASTS_T[who] as Look, { mode: "stride" } as FigOpts) * (SC18[who] ?? 1));
/** the mailman's x along the side of the house: stride to the curtain, limbo through it (0.3 m in 32 f), stride to the door */
const mailX = (f: number) => f < 1147 ? -1.55 - 0.034 * Math.max(0, f - 1112) : f < 1181 ? -2.74 - 0.0112 * (f - 1147) : -3.12 - 0.034 * (f - 1181);
const s0 = { cams: {}, marks: {} } as unknown as SetDef;
/** a pointing arm toward a far target (screen direction only, a near-straight arm; nothing is held, so no reach log) */
const pointAt = (id: number, s: SetDef, f: number, Pp: V3, T: V3, side: 1 | -1, fs: number, sc: number, mode = "stand"): A2 => {
  const c = camAt(id, s, f), yaw = Math.atan2(c.pos[0] - Pp[0], c.pos[2] - Pp[2]), lat = (T[0] - Pp[0]) * Math.cos(yaw) - (T[2] - Pp[2]) * Math.sin(yaw);
  const X = 300 + lat / (SU * sc), Y = 975 - (T[1] - Pp[1]) / (SU * sc) - (SHOULDER_DY[mode] ?? 0), hx = (X - 300 - 3 * 2.36 * fs - side * 75) / 2.36, hy = (Y - 447) / 2.36, L = Math.hypot(hx, hy) || 1;
  const h: [number, number] = [(hx / L) * 60, (hy / L) * 60]; return [[h[0] * 0.5 + side * 4, h[1] * 0.5 + 4], h];
};
/** the kid's snowball flying from his hand to the icicle bat (S21), a flat card with an ink outline */
const snowballFx = (f: number): FxSpec[] => {
  const a = T18(36.25), b = B18.bat; if (f < a || f > b) return [];
  const u = (f - a) / (b - a), p0: V3 = [-0.62, 1.05, 5.35], p1: V3 = [-2.05, 1.55, 1.3], pos = lerp3(p0, p1, u); pos[1] += 0.5 * Math.sin(Math.PI * u);
  return [{ kind: "card", key: "snowball", pos, w: 0.2, h: 0.2, cw: 64, ch: 64, draw: (p) => { const g = p.g; g.fillStyle = "#f8fbff"; g.strokeStyle = "#241726"; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 24, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = "#dfe8f4"; g.beginPath(); g.arc(38, 38, 9, 0, 6.3); g.fill(); } }];
};
/** the mailman's letters held in his teeth (S22): a small envelope card just in front of his mouth */
const letterFx = (f: number, s: SetDef): FxSpec[] => {
  const m = mailW(22, s, f); if (!m) return [];
  const h = HD(MAIL, m.pos, m.scale ?? 1), side = camSideV(22, s, f), lim = sm(f, 1135, 1148) - sm(f, 1176, 1188);
  const pos = add3v(add3v(h, [0, -0.14 + 0.05 * lim, 0.03]), side, 0.16 + 0.06 * lim);
  return [{ kind: "card", key: "letterBite", pos, w: 0.2, h: 0.13, cw: 96, ch: 64, rot: -0.2 - 0.5 * lim, draw: (p) => { const g = p.g; g.fillStyle = "#f6f2e6"; g.strokeStyle = "#241726"; g.lineWidth = 5; g.fillRect(8, 10, 80, 46); g.strokeRect(8, 10, 80, 46); g.beginPath(); g.moveTo(8, 10); g.lineTo(48, 36); g.lineTo(88, 10); g.stroke(); g.fillStyle = "#d8322a"; g.fillRect(68, 16, 12, 10); } }];
};

// ---------------- acts: who is in the shot, the state, the effect cards ----------------
const PEOPLE = [heroW, nbrW, kidW, grannyW, mailW, builderW];
const camSideV = (id: number, s: SetDef, f: number): V3 => { const c = camAt(id, s, f), d = nrm3(sub3(c.look, c.pos)); return nrm3([-d[2], 0, d[0]]); };
const act18 = (id: number, f: number, s: SetDef, subj: string | null, focus: V3, extraFx: FxSpec[] = [], ctlX: Record<string, number> = {}): Act => {
  const cast = PEOPLE.map((w) => w(id, s, f)).filter((c): c is CastPlace => !!c);
  const side = camSideV(id, s, f), fx: FxSpec[] = [...burstFx(f), ...extraFx];
  for (const c of cast) fx.push(...symFx(f, c.who, HD(c.who, c.pos, c.scale ?? 1), c.scale ?? 1, side));
  const c = camAt(id, s, f);
  return { cast, subj, focus, fx, ctl: { ...CTL18(f, id), ...ctlX, camX: c.pos[0], camY: c.pos[1], camZ: c.pos[2] } } as Act;
};
const DOFS: Record<string, number> = { ECU: 6, CU: 6, MCU: 5, MS: 2.5, FS: 0, WS: 0, EWS: 0 };
const SET = (id: number, a: number, cams: () => Key[], acts: (f: number, s: SetDef) => Act, size: string, focusF?: (f: number) => V3) => {
  SHOT_CAMS[id] = () => cams().map((k) => ({ ...k, s: (f: number) => shake(k.s(f), f) }));
  SHOT_ACTS[id] = acts;
  // cuts and dissolves: the new lens starts exactly on the seam frame. Moves, rides and whips: ease the old blur down to a near-sharp 0.9 over
  // the old shot's last 12 frames (keeping its focus), swap the focus point while nearly everything is sharp, then ease up to the new value
  const v = DOFS[size] ?? 0;
  const WIN: Record<number, number> = {};   // whips: no blur in the swing (motion blur only), eased either side
  if (WIN[id]) { const nd = Math.max(1, Math.ceil(lastC / 0.45)); lens(a - nd, 0, nd, lastFocusF); lens(a + WIN[id], v, Math.max(1, Math.ceil(v / 0.45)), focusF); }
  else if (XF[id] || [1, 16, 18, 24, 34].includes(id)) lens(a, v, 0, focusF);
  else { const from = lastC > 0.9 ? 0.9 : lastC; if (lastC > 0.9) lens(a - 12, 0.9, 11, lastFocusF); lens(a, v, Math.max(1, Math.ceil(Math.abs(v - from) / 0.45)), focusF); }
  lastFocusF = focusF; lastC = v;
};
let lastFocusF: ((f: number) => V3) | undefined, lastC = 0;
const HH = (who: string, p: V3) => HD(who, p);
const heroHead = (id: number, s: SetDef, f: number): V3 => { const c = heroW(id, s, f); return c ? HD(c.who, c.pos, c.scale ?? 1) : [0, 0, 0]; };
const nbrHead = (id: number, s: SetDef, f: number): V3 => { const c = nbrW(id, s, f); return c ? HD(c.who, c.pos, c.scale ?? 1) : [0, 0, 0]; };

// S1 (0-30) "He spent the night before" : already blasting at frame 1, low, rising past the ladder toward the fan
const c1 = path([[7.45, 2.7, 4.15], [7.2, 2.95, 3.65], [6.95, 3.25, 3.2]], [[5.32, 4.42, 0.45], [5.3, 4.46, 0.44], [5.26, 4.5, 0.42]], -8, 34, 44, 42);
SET(1, 0, () => [K(0, c1, 1, true)], (f, s) => act18(1, f, s, HERO, HH(HERO, LADDER_P)), "MS", () => HH(HERO, LADDER_P));
// S2 (30-62) "...blizzard": whip up and over the roof to the storm front rolling over the hills
const c2b = (f: number): Shot => ({ pos: [8.3 + 0.004 * (f - 44), 4.5 + 0.002 * (f - 44), 2.0 + 0.006 * (f - 44)], look: [-150, 18, -60], fov: 48, roll: 0 });   // whip round past him: down the street the black storm wall rolls in over the roofs
SET(2, 30, () => [K(30, whip(c1, c2b, 30, 14), 1, true)], (f, s) => act18(2, f, s, null, [-6, 20, -150]), "EWS");
// S3 (62-110) "...blowing freezing air into his own attic": swing down onto the fan and fly through it and the vent into the attic
// S3 (61-88): the dive stops in front of the fan (never through it or past his head): the plume blasts into the vent slats
const c3dive = path([[6.2, 4.3, 2.75], [5.7, 4.42, 2.05], [5.32, 4.5, 1.55]], [[5.08, 4.6, 0.4], [5.1, 4.52, 0.35], [5.1, 4.48, 0.3]], 66, 88, 50, 56);
const c3 = whip(c2b, c3dive, 62, 14);
SET(3, 61, () => [K(62, c3, 1, true)], (f, s) => act18(3, f, s, null, [5.1, 4.48, 0.35], [], { fanShow: 1, ventO: 1 }), "WS");
// S35 (88-110) dissolve: inside the attic, the plume pours through the slats behind us and rolls down the attic
const c35 = path([[4.3, 3.95, -0.9], [4.27, 3.9, -1.45], [4.24, 3.85, -2.0]], [[4.95, 4.2, -3.6], [4.8, 4.0, -5.3], [4.6, 3.7, -6.6]], 88, 110, 56, 60);   // beside the plume, low: it streams past us down the attic
SET(35, 88, () => [K(88, c35, 1, true)], (f, s) => act18(35, f, s, null, [4.6, 3.8, -5.0], [], { fanShow: 1, ventO: 1 }), "WS");
// S4 (110-176) dissolve: dusk, high by the ladder: the new pickup rolls up the driveway and stops under the gutter
const c4 = (f: number): Shot => { const z = truckZ(Math.min(f, 164)); return { pos: [3.9 - 0.004 * (f - 110), 4.25, 3.4 - 0.008 * (f - 110)], look: [FZ.TRUCK[0] + 0.3, 1.15, 0.45 * z + 0.55 * FZ.TRUCK[2] - 0.6 + 0.6 * sm(f, 150, 170)], fov: 46, roll: 0 }; };
SET(4, 110, () => [K(110, c4, 1, true)], (f, s) => act18(4, f, s, NBR, [FZ.TRUCK[0], 1.2, truckZ(f)]), "MS", (f) => [FZ.TRUCK[0], 1.3, truckZ(f)]);
// S5 (176-214) dissolve: his kitchen: he spins the thermostat past 90, the radiator glows
const c5 = (f: number): Shot => ({ pos: [-5.5 + 0.0055 * (f - 176), 1.85, -6.7 + 0.006 * (f - 176)], look: [-4.45, 1.72, -4.95], fov: 56, roll: 0 });   // v38 holds: a steady push-in
SET(5, 176, () => [K(176, c5, 1, true)], (f, s) => act18(5, f, s, NBR, nbrHead(5, s, f)), "MCU", (f) => lerp3(FZ.THERMOSTAT, nbrHead(5, s0, f), 0.6));
// S6 (214-275) dissolve: over the fence, the neighbour laughs at the hero on the ladder (crash-in on 'Building')
const c6a = (f: number): Shot => ({ pos: [-2.6 + 0.007 * (f - 214), 0.35 + 0.002 * (f - 214), 3.1 - 0.004 * (f - 214)], look: [1.6, 1.55, 1.35], fov: 50, roll: 0 });   // v38 holds: an arc along the fence
const c6 = snapZoom(c6a, T18(7.24), 0.16, 6);
SET(6, 214, () => [K(214, c6, 1, true)], (f, s) => act18(6, f, s, NBR, nbrHead(6, s, f)), "MS", (f) => [0.2, 1.8, 1.55]);
// S7 (275-314) move: swing round the ladder to a low MCU of the hero: "Heat stays downstairs"
const c7 = (f: number): Shot => { const a = c6(274), u = trap(clamp01((f - 275) / 8)), d = sub3([5.5, 3.85, 0.66], a.pos);
  return { pos: add3v(a.pos, d, 0.0012 * Math.max(0, f - 275)), look: lerp3(a.look, [5.5, 3.85, 0.66], u), fov: lerp(a.fov ?? 42, 20, u), roll: 0 }; };
SET(7, 275, () => [K(275, orb18(c7, 275, -0.15), 1, true)], (f, s) => act18(7, f, s, HERO, HH(HERO, LADDER_M)), "MCU", () => HH(HERO, LADDER_M));
// S8 (314-345) dissolve: the hero's house as a dollhouse slice: heat stays downstairs under the thick pink layer
const c8 = path([[300.45, 2.75, 8.2], [300.35, 2.62, 7.3]], [[300.2, 2.55, -1.4], [300.2, 2.5, -1.4]], 314, 345, 46);
SET(8, 314, () => [K(314, orb18(c8, 314, 0.12), 1, true)], (f, s) => act18(8, f, s, null, [300, 2.5, -1.4]), "WS");
// S9 (345-388) dissolve: the roll stack with its 30 ROLLS tag, his glove grabs the top roll
const c9 = path([[4.85, 3.98, -5.3], [4.98, 3.92, -5.72]], [[5.9, 3.82, -6.05], [5.92, 3.84, -6.08]], 345, 388, 46);
SET(9, 346, () => [K(346, orb18(c9, 346, -0.2), 1, true)], (f, s) => act18(9, f, s, null, [5.9, 3.85, -6.05]), "CU", () => [5.85, 3.92, -6.0]);
// S10 (388-442) move: low glide along the joists to him stuffing a roll under his feet
const c10 = path([[4.75, 3.75, -0.4], [4.55, 3.8, -1.0]], [[3.55, 3.95, -3.15], [3.55, 3.95, -3.15]], 388, 442, 52);   // low along the joists, inside the roof
SET(10, 388, () => [K(388, orb18(c10, 388, 0.15), 1, true)], (f, s) => act18(10, f, s, HERO, heroHead(10, s, f)), "MS", (f) => [3.55, 3.9, -3.15]);
// S11 (442-490) dissolve: night, snow starting: low from the driveway: every soffit vent pops open down the eave
const c11 = path([[-0.75, 1.45, 3.4], [-0.6, 1.85, 1.8], [-0.3, 2.2, 0.6]], [[1.35, 2.55, -1.9], [1.45, 2.65, -1.95], [1.5, 2.7, -2.0]], 446, 486, 54, 46);
SET(11, 442, () => [K(442, c11, 1, true)], (f, s) => act18(11, f, s, HERO, HH(HERO, [1.18, 1.6, -1.6])), "MS");
// S12 (490-538) dissolve: high in the attic, looking down at the hatch: the fan is shoved up, his head pops up beside it
const c12 = path([[5.85, 5.5, -4.1], [5.75, 5.38, -4.3]], [[5.05, 2.75, -5.55], [5.06, 2.8, -5.55]], 490, 538, 56);
SET(12, 490, () => [K(490, c12, 1, true)], (f, s) => act18(12, f, s, HERO, heroHead(12, s, f)), "MCU", (f) => heroHead(12, s0, f));
// S13 (538-589) move: pull back along the ridge: the attic frosts over, he gives a thumbs-up from the hatch
const c13 = path([[5.75, 5.38, -4.3], [5.66, 5.47, -3.25], [5.58, 5.55, -2.3]], [[5.06, 2.8, -5.55], [5.04, 3.0, -5.58], [5.02, 3.2, -5.6]], 538, 589, 56, 63);   // pulls back along the ridge: the whole attic frosting over, the hero in the hatch
SET(13, 538, () => [K(538, c13, 1, true)], (f, s) => act18(13, f, s, HERO, heroHead(13, s, f)), "WS");
// S14 (589-643) move: push into the frozen web: two spiders in striped scarves shiver
const c14 = path([[3.62, 4.1, -1.16], [3.5, 4.06, -1.06], [3.42, 4.04, -0.98]], [[2.8, 3.93, -0.38], [2.79, 3.93, -0.37], [2.79, 3.93, -0.37]], 589, 643, 40, 38);
SET(14, 589, () => [K(589, orb18(c14, 589, 0.2), 1, true)], (f, s) => act18(14, f, s, null, FZ.WEB), "ECU", () => FZ.WEB);
// S15 (643-733) dissolve: morning: the snow stake reads 3 FT, then the camera cranes up over three feet of snow on every roof
const c15h = path([[9.0, 1.15, 8.7], [8.8, 1.75, 9.55], [8.2, 2.75, 10.7], [7.95, 3.2, 11.15]], [[6.9, 1.1, 4.1], [6.6, 1.4, 3.5], [4.9, 1.25, 2.6], [4.2, 1.1, 2.4]], 680, 733, 48, 54);
const c15a = (f: number): Shot => ({ pos: [9.0 + 0.002 * (f - 680), 1.15, 8.7 + 0.004 * (f - 680)], look: [6.9, 1.1, 4.1], fov: 48, roll: 0 });
const c15b = (f: number): Shot => ({ pos: [7.95 - 0.004 * (f - 698), 3.2 + 0.003 * (f - 698), 11.15 + 0.004 * (f - 698)], look: [4.2, 1.1, 2.4], fov: 54, roll: 0 });
const c15 = whip(c15a, c15b, 682, 13, true);   // v38 whip: off the 3 FT stake up over every snowed-in roof ("covers every roof")
void c15h;
SET(15, 643, () => [K(643, c15, 1, true)], (f, s) => act18(15, f, s, null, [0, 2, -2]), "EWS");
// S16 (733-790) move: crane down behind the snowman: the kid and granny point and laugh at the hero shovelling
const c16 = path([[7.6, 1.25, 5.6], [7.3, 1.15, 5.35]], [[2.8, 0.6, 3.0], [2.8, 0.55, 3.0]], 733, 790, 52);
SET(16, 733, () => [K(733, crashIn(c16, 733, 0.14, 6), 1, true)], (f, s) => act18(16, f, s, KIDC, HH(KIDC, SLED16)), "FS");
// S17 (790-860) whip across to the neighbour's roof: it steams, the rear sheet slides off with a thump; tilt down to him stretching
const c17b = (f: number): Shot => ({ pos: lerp3([2.7, 2.45, 7.9], [1.9, 2.0, 6.9], sm(f, 802, 858)), look: lerp3([-4.8, 0.45, -2.4], [-2.6, 1.45, 0.9], sm(f, 822, 856)), fov: 52, roll: 0 });
SET(17, 790, () => [K(790, whip(c16, c17b, 790, 22), 1, true)], (f, s) => act18(17, f, s, NBRS, nbrHead(17, s, f)), "FS");
// S18 (860-930) move: low on the driveway: he drops into the lawn chair and mocks the hero over the fence (crash-in on 'Mine')
const c18a = (f: number): Shot => ({ pos: [-2.9 + 0.007 * (f - 860), 1.05 + 0.002 * (f - 860), 5.45 - 0.006 * (f - 860)], look: [-0.45, 1.25, 2.15], fov: 46, roll: 0 });   // v38 holds: an arc round his chair
SET(18, 860, () => [K(860, crashIn(c18a, 860, 0.17, 8), 1, true)], (f, s) => act18(18, f, s, NBRS, nbrHead(18, s, f)), "MS", (f) => nbrHead(18, s0, f));
// S19 (930-1021) dissolve: his hot attic: straw hat, watering a row of fat tomatoes, sweating
const c19 = path([[-6.2, 4.35, -2.0], [-6.4, 4.3, -2.45]], [[-7.7, 4.45, -4.2], [-7.72, 4.45, -4.2]], 930, 1021, 58);
SET(19, 930, () => [K(930, c19, 1, true)], (f, s) => act18(19, f, s, NBRW, nbrHead(19, s, f)), "MS", (f) => nbrHead(19, s0, f));
// S20 (1021-1065) dissolve: noon, low under his gutter: the icicles grow down past the pickup's mirror
const c20 = path([[0.55, 0.6, 4.05], [0.5, 0.62, 3.95]], [[-2.5, 1.6, 0.9], [-2.5, 1.55, 0.9]], 1021, 1065, 44);   // low, looking up at him under his eave of icicles
const c20o = orb18(c20, 1021, -0.12);
SET(20, 1021, () => [K(1021, c20o, 1, true)], (f, s) => act18(20, f, s, null, [-3.0, 2.3, 0.6]), "MS", () => [-3.05, 2.3, 0.6]);
// S21 (1065-1119) move: side-on two-shot: the kid pitches, the neighbour swings the icicle bat: CRACK (snap zoom on the hit)
const c21a = (f: number): Shot => ({ pos: [-0.05 - 0.004 * (f - 1065), 1.9, 7.75 - 0.008 * (f - 1065)], look: [-1.95, 1.0, 1.3], fov: 48, roll: 0 });
SET(21, 1065, () => [K(1065, whip(c20o, snapZoom(c21a, T18(36.62), 0.18, 6), 1065, 28), 1, true)], (f, s) => act18(21, f, s, NBR, nbrHead(21, s, f), snowballFx(f)), "FS");
// S22 (1119-1196) dissolve: two o'clock: the mailman limbos under the curtain of icicles to the side door, mail in his teeth
const c22 = (f: number): Shot => { const x = mailX(f); return { pos: [x + 0.55, 0.95, -10.15], look: [x - 0.25, 1.0, -6.9], fov: 52, roll: 0 }; };
SET(22, 1119, () => [K(1119, c22, 1, true)], (f, s) => act18(22, f, s, MAIL, HH(MAIL, mailW(22, s, f)!.pos), letterFx(f, s)), "FS");
// S23 (1196-1244) dissolve: dinner: tilt from the dripping ceiling light down to him at his soup
const c23 = path([[-7.15, 2.62, -4.15], [-7.2, 2.6, -4.2]], [[-5.85, 1.82, -6.1], [-5.85, 1.75, -6.1]], 1196, 1226, 60);
SET(23, 1196, () => [K(1196, orb18(c23, 1196, 0.15), 1, true)], (f, s) => act18(23, f, s, NBR, nbrHead(23, s, f)), "MS", (f) => nbrHead(23, s0, f));
// S24 (1244-1288) CUT: close: drips plink into the soup, the fat drop splashes his face (snap zoom)
const c24a = (f: number): Shot => ({ pos: [-5.8, 1.18, -4.75 - 0.003 * (f - 1244)], look: [-5.75, 1.42, -6.35], fov: 56, roll: 0 });
SET(24, 1244, () => [K(1244, snapZoom(orb18(c24a, 1244, -0.15), T18(42.40), 0.2, 6), 1, true)], (f, s) => act18(24, f, s, NBR, nbrHead(24, s, f)), "CU", (f) => nbrHead(24, s0, f));
// S25 (1288-1382) dissolve: the neighbour's house as a slice: the key turns ('You see,'), the camera rises to the hot attic and the snow
const c25p = path([[332.3, 3.3, 5.8], [332.0, 3.75, 6.8], [331.6, 4.2, 7.6]], [[331.8, 3.2, -1.3], [331.5, 3.8, -1.3], [331.3, 4.1, -1.3]], 1288, 1326, 46);
const c25 = (f: number): Shot => { if (f < 1326) return c25p(f); const e = c26(1382), u = sm(f, 1326, 1382), a = c25p(1326); return { pos: lerp3(a.pos, e.pos, u), look: lerp3(a.look, e.look, u), fov: lerp(46, e.fov ?? 50, u), roll: 0 }; };
SET(25, 1288, () => [K(1288, c25, 1, true)], (f, s) => act18(25, f, s, null, [331.5, 4.0, -1.3]), "WS");
// S26 (1382-1480) ride: one drop of meltwater runs down the warm roof to the cold edge and freezes; the ice wall grows
const dropAt = (f: number): V3 => { const d1 = (CTL18(f, 26) as Record<string, number>).drop1, u = clamp01(d1), x = 330.8 + (335.0 - 0.45 - 330.8) * u, y = 3.4 + 2.4 * (1 - (x - 330) / 3.9) + 0.1; return [Math.min(x, 334.55), y, -0.15]; };
const c26 = (f: number): Shot => { const d = dropAt(f), e = sm(f, 1440, 1478); return { pos: [d[0] - 0.35 + 0.45 * e, d[1] + 0.15 * e, 2.3 + 0.2 * e], look: [d[0] + 0.45 * (1 - e), d[1] - 0.5, -0.2], fov: 50, roll: 0 }; };
SET(26, 1382, () => [K(1382, c26, 1, true)], (f, s) => act18(26, f, s, null, dropAt(f)), "CU", (f) => dropAt(f));
// S27 (1480-1558) ride: behind the dam the pond rises, sneaks under the shingles, down the rafter into the light and his soup
const c26e = c26(1480);   // S27 rides on from exactly where S26's camera stops
const c27a = (f: number): Shot => ({ ...c26e, pos: [c26e.pos[0], c26e.pos[1], c26e.pos[2] + 0.004 * (f - 1480)] });   // holds on the dam as the pond rises behind it
const c27w = (f: number): Shot => ({ pos: [335.5 + 0.004 * (f - 1517), 4.0, 3.5 + 0.006 * (f - 1517)], look: [332.8, 3.8, -0.7], fov: 62, roll: 0 });
const c27 = whip(c27a, c27w, 1505, 14, true);   // v38 whip-out to the whole slice: the leak runs under the shingles into his light ("shingles")
SET(27, 1480, () => [K(1480, c27, 1, true)], (f, s) => act18(27, f, s, NBRW, [333.4, 3.6, -0.4]), "MS");
// S28 (1558-1612) dissolve: sunset: the hero walks to the pickup and lays his glove on its bare, steaming hood
const c28 = path([[1.25, 4.65, -8.75], [1.1, 4.5, -8.4]], [[-1.55, 1.3, -3.25], [-1.95, 1.25, -3.3]], 1558, 1612, 44);   // high on his side: he walks up to the pickup; the roof hat top, the bare hood below
SET(28, 1558, () => [K(1558, orb18(c28, 1558, 0.1), 1, true)], (f, s) => act18(28, f, s, HERO, heroHead(28, s, f)), "MS", (f) => heroHead(28, s0, f));
// S29 (1612-1651) move: tilt up and arc to the cab roof, still wearing its hat of snow; he points up at it
const c29 = path([[1.1, 4.5, -8.4], [1.0, 4.4, -8.05]], [[-1.95, 1.25, -3.3], [-1.95, 1.18, -3.25]], 1612, 1651, 44, 41);   // pushes in as he pats the snow hat on the roof
SET(29, 1612, () => [K(1612, orb18(c29, 1558, 0.1), 1, true)], (f, s) => act18(29, f, s, HERO, heroHead(29, s, f)), "FS", (f) => heroHead(29, s0, f));
// S30 (1651-1710) whip to the hero's house: the builder up a ladder at its snowy edge holds up two thermometers
const c30b = (f: number): Shot => ({ pos: [0.05 + 0.004 * (f - 1663), 2.25 + 0.003 * (f - 1663), 1.4 - 0.014 * (f - 1663)], look: [1.3, 2.7, -1.6], fov: 48, roll: 0 });
SET(30, 1651, () => [K(1651, c30b, 1, true)], (f, s) => act18(30, f, s, BLD, HH(BLD, [1.18, 1.38, -1.6])), "MS", () => HH(BLD, [1.18, 1.38, -1.6]));
// S31 (1710-1765) dissolve to dusk: wide on the gap between the two houses, a slow pull back; the streetlights flick on
const c31 = path([[2.3, 3.4, 10.6], [2.6, 5.3, 15.4]], [[-1.0, 2.9, -2.2], [-1.0, 3.2, -2.4]], 1710, 1765, 50);   // beside the streetlight, never behind it
SET(31, 1710, () => [K(1710, c31, 1, true)], (f, s) => act18(31, f, s, null, [-1.5, 2.6, -2.5]), "WS");
// S32 (1765-1800) dissolve: 3 a.m.: the wall clock reads 3:00; he is asleep at his soup
const c32 = path([[-4.6, 1.95, -4.95], [-4.68, 1.94, -5.05]], [[-6.63, 1.52, -5.68], [-6.65, 1.5, -5.7]], 1765, 1800, 58);   // the wall clock (3:00) whole above the sleeper
SET(32, 1765, () => [K(1765, orb18(c32, 1765, 0.15), 1, true)], (f, s) => act18(32, f, s, NBR, nbrHead(32, s, f)), "MS", (f) => nbrHead(32, s0, f));
// S33 (1800-1846) dissolve: under the orange streetlight the gutter groans, the slab tears loose and slams onto the cab
const c33a = (f: number): Shot => ({ pos: [0.32 - 0.006 * (f - 1800), 0.95, 1.95 - 0.012 * (f - 1800)], look: lerp3([-2.65, 2.3, -2.5], [-2.35, 1.85, -2.65], sm(f, 1822, 1832)), fov: 50, roll: 0 });
SET(33, 1800, () => [K(1800, snapZoom(orb18(c33a, 1800, -0.12), T18(60.8), 0.16, 6), 1, true)], (f, s) => act18(33, f, s, null, [FZ.TRUCK[0], 1.8, FZ.CAB_Z]), "FS");
// S34 (1846-1881) CUT: low wide: the rest of the ice dam and the gutter crash down on 'pickup' (crash-in)
const c34a = (f: number): Shot => ({ pos: [0.1 - 0.004 * (f - 1846), 1.35, 4.2 - 0.006 * (f - 1846)], look: [-2.2, 1.45, -2.5], fov: 52, roll: 0 });   // on his side of the fence: nothing between us and the crash
const c34u = (f: number): Shot => ({ ...c34a(f), look: [-3.0, 4.5, -2.6] });   // up at the eave as the dam and gutter tip off
SET(34, 1846, () => [K(1846, whip(c34u, crashIn(c34a, T18(62.05), 0.2, 6), 1849, 12), 1, true)], (f, s) => act18(34, f, s, null, [FZ.TRUCK[0], 1.4, FZ.CAB_Z]), "WS");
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
