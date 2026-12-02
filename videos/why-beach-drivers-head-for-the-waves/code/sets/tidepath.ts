// p17 "Why Beach Drivers Head for the Waves": the tide and every truck's path as functions of the story frame, shared by the
// set (ruts, tracks) and the shot code (cameras, drivers, controls). Set-local metres; the sea is -z, the dunes +z.
import { TG, SLOPE, sm, cl, lerp } from "./tidekit";
export const FPSP = 30;
const T = (s: number) => s * FPSP;
/** the tide level (water height): low at 4:00, rising through 4:30 to the payoff */
const TIDE: [number, number][] = [[0, -0.3], [T(25), 0.0], [T(37.5), 0.25], [T(60), 0.47], [T(66), 0.56]];
export const tideL = (f: number) => {
  if (f <= TIDE[0][0]) return TIDE[0][1];
  for (let i = 0; i < TIDE.length - 1; i++) { const [a, va] = TIDE[i], [b, vb] = TIDE[i + 1]; if (f <= b) return lerp(va, vb, sm(f, a, b) * 0.5 + 0.5 * cl((f - a) / (b - a))); }
  return TIDE[TIDE.length - 1][1];
};
/** the height of the hard strip the hero drives on: just above the swash */
export const strip = (f: number) => tideL(f) + 0.2;

export type PathS = { x: number; z: number; yaw: number; dist: number; v: number };   // yaw: forward = (sin yaw, cos yaw)
type KF = [number, number, number];   // frame, x, z
const pathOf = (K: KF[], smoothTurns = true) => {
  // a Catmull-Rom curve through the keys (time-parametrised), with arc length for the wheels
  const at = (f: number): [number, number] => {
    if (f <= K[0][0]) return [K[0][1], K[0][2]];
    if (f >= K[K.length - 1][0]) return [K[K.length - 1][1], K[K.length - 1][2]];
    let i = 0; while (i + 1 < K.length - 1 && f > K[i + 1][0]) i++;
    const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)], u = (f - p1[0]) / (p2[0] - p1[0]);
    const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return smoothTurns ? [cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])] : [lerp(p1[1], p2[1], u), lerp(p1[2], p2[2], u)];
  };
  const F0 = K[0][0], F1 = K[K.length - 1][0], N = Math.ceil(F1 - F0) + 1;
  const xs: number[] = [], zs: number[] = [], ds: number[] = [];
  let d = 0; for (let k = 0; k < N; k++) { const [x, z] = at(F0 + k); if (k) d += Math.hypot(x - xs[k - 1], z - zs[k - 1]); xs.push(x); zs.push(z); ds.push(d); }
  // headings: a moving sample takes its own direction; a standing one keeps the last heading it moved with (or, before it has
  // moved at all, the heading it will set off on), so a parked truck never spins on spline jitter
  const yaws: number[] = new Array(N).fill(NaN), mv: boolean[] = new Array(N).fill(false);
  // (and a truck never reverses here: a sample heading more than 100 degrees off the last travel heading is spline overshoot)
  let lastMv = NaN;
  for (let k = 0; k < N; k++) {
    const k0 = Math.max(0, k - 2), k1 = Math.min(N - 1, k + 2), dx = xs[k1] - xs[k0], dz = zs[k1] - zs[k0]; mv[k] = Math.hypot(dx, dz) > 0.06;
    if (!mv[k]) continue; const y = Math.atan2(dx, dz); let dy = y - lastMv; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    if (!Number.isNaN(lastMv) && Math.abs(dy) > 1.75) { mv[k] = false; continue; } yaws[k] = y; lastMv = y;
  }
  let last = NaN; for (let k = 0; k < N; k++) { if (mv[k]) last = yaws[k]; else if (!Number.isNaN(last)) yaws[k] = last; }
  let next = NaN; for (let k = N - 1; k >= 0; k--) { if (mv[k]) next = yaws[k]; else if (Number.isNaN(yaws[k])) yaws[k] = Number.isNaN(next) ? 0 : next; }
  return (f: number): PathS => {
    const k = Math.max(0, Math.min(N - 1, Math.round(f - F0))), k0 = Math.max(0, k - 2), k1 = Math.min(N - 1, k + 2);
    const dx = xs[k1] - xs[k0], dz = zs[k1] - zs[k0];
    const ff = f - F0, kk = Math.floor(Math.max(0, Math.min(N - 1.001, ff))), w = Math.max(0, Math.min(1, ff - kk));
    const x = lerp(xs[kk], xs[Math.min(N - 1, kk + 1)], w), z = lerp(zs[kk], zs[Math.min(N - 1, kk + 1)], w);
    let y0 = yaws[kk], y1 = yaws[Math.min(N - 1, kk + 1)]; while (y1 - y0 > Math.PI) y1 -= 2 * Math.PI; while (y0 - y1 > Math.PI) y1 += 2 * Math.PI;
    return { x, z, yaw: lerp(y0, y1, w), dist: lerp(ds[kk], ds[Math.min(N - 1, kk + 1)], w), v: Math.hypot(dx, dz) / 4 * FPSP };
  };
};
// the hero: comes down the beach from the access path straight at the sea, turns east along the hard strip, climbs the exit ramp
const hz = (s: number) => (strip(T(s)) ) / SLOPE;
export const RAMP_X = 66;
export const HERO_K: KF[] = [
  [T(-1.5), -30.5, 16.5], [T(0), -30.2, 13.6], [T(3), -29.6, 8.4], [T(6), -28.6, 3.4], [T(8.5), -27.2, 0.9], [T(10.4), -25.2, hz(10.4) + 0.2],
  [T(12.4), -22.0, hz(12.4)], [T(17), -7.0, hz(17)], [T(21.4), 7.4, hz(21.4)], [T(25.5), 20.8, hz(25.5)], [T(30), 35.5, hz(30)], [T(34), 48.6, hz(34)],
  [T(37.2), 59.0, Math.min(hz(37.2), 4.4)], [T(38.6), 63.4, 4.0], [T(39.6), RAMP_X, 5.2], [T(41.0), RAMP_X, 9.6], [T(42.4), RAMP_X, 14.2], [T(43.8), RAMP_X, 18.6],
  [T(45.0), 64.0, 19.6], [T(46.2), 61.6, 19.4], [T(70), 61.6, 19.4],   // p17 build: parks facing west beside the ranger's sign
];
export const heroAt = pathOf(HERO_K);
// the chrome truck: parked low on the beach, races up to the dunes with the convoy (7.4-10 s), parks; at 27.6 s he guns it
// and only digs in (no more travel; the wheels spin, the body sinks)
export const CHROME_K: KF[] = [[T(-1), -14.0, 3.0], [T(7.4), -14.0, 3.0], [T(7.95), -12.4, 3.3], [T(8.55), -10.6, 5.0], [T(9.05), -9.6, 7.2], [T(9.4), -8.0, 9.4], [T(9.65), -6.7, 10.9], [T(9.8), -6.3, 11.4], [T(9.92), -6.2, 11.62], [T(70), -6.2, 11.62]];   // p17 build: leaves heading east, swings wide of the kid's castle, parks by 9.92 s
export const chromeAt = pathOf(CHROME_K);
export const CONVOY_K: KF[][] = [   // p17 build: all three parked by 9.9 s (their drivers get out on the S5 dissolve)
  [[T(-1), -20.5, 5.4], [T(7.5), -20.5, 5.4], [T(8.2), -19.6, 7.6], [T(8.9), -16.6, 10.6], [T(9.5), -13.9, 12.6], [T(9.85), -13.4, 12.9], [T(70), -13.4, 12.9]],
  [[T(-1), -8.6, 2.0], [T(7.6), -8.6, 2.0], [T(8.3), -7.4, 5.0], [T(9.0), -3.6, 9.4], [T(9.6), -0.6, 12.2], [T(9.9), -0.4, 12.5], [T(70), -0.4, 12.5]],
  [[T(-1), -3.2, 3.2], [T(7.8), -3.2, 3.2], [T(8.4), -1.4, 6.0], [T(9.1), 2.6, 10.2], [T(9.65), 5.0, 12.8], [T(9.95), 5.2, 13.0], [T(70), 5.2, 13.0]],
];
export const convoyAt = CONVOY_K.map((k) => pathOf(k));
export const groundAt = (x: number, z: number) => TG(x, z);
/** the exit ramp's deck height along z at x = RAMP_X (the boardwalk climbs the dune to the road) */
export const RAMP_Z0 = 3.8, RAMP_Z1 = 13.6, ROAD_Y = 3.2, RAMP_Y0 = 0.3;
export const rampY = (z: number) => z <= RAMP_Z0 ? RAMP_Y0 : z >= RAMP_Z1 ? ROAD_Y : lerp(RAMP_Y0, ROAD_Y, (z - RAMP_Z0) / (RAMP_Z1 - RAMP_Z0));
/** the hero truck's ground height and pitch (on the beach, the ramp or the road) */
export const heroGround = (x: number, z: number) => {
  const onRamp = Math.abs(x - RAMP_X) < 2.2 && z > RAMP_Z0 - 0.4;
  if (z > RAMP_Z1 + 1.5 && Math.abs(x - RAMP_X) < 14) return ROAD_Y;   // the road only exists up at the ramp exit
  return onRamp ? Math.max(rampY(z), TG(x, z)) : TG(x, z);
};

/** a truck's resting pose on the ground function g (the set and the shots share it): body height, pitch, roll (Euler YXZ) */
export type TruckPose = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; sc: number };
export const truckPose = (x: number, z: number, yaw: number, sink = 0, sc = 1, g: (x: number, z: number) => number = TG): TruckPose => {
  const s = Math.sin(yaw), c = Math.cos(yaw), L2 = 1.62 * sc, W2 = 0.8 * sc;
  const fy = g(x + s * L2, z + c * L2), ry = g(x - s * L2, z - c * L2), ly = g(x + c * W2, z - s * W2), ryy = g(x - c * W2, z + s * W2);
  return { x, y: (fy + ry) / 2 - sink, z, yaw, pitch: -Math.atan2(fy - ry, 2 * L2), roll: Math.atan2(ly - ryy, 2 * W2) * 0.9, sc };
};
/** a point given in the truck's local frame (forward +z, driver side +x, unscaled pickup metres) -> set-local world */
export const truckPt = (P: TruckPose, l: [number, number, number]): [number, number, number] => {
  let x = l[0] * P.sc, y = l[1] * P.sc, z = l[2] * P.sc;
  { const c = Math.cos(P.roll), s = Math.sin(P.roll); const x2 = x * c - y * s, y2 = x * s + y * c; x = x2; y = y2; }      // Rz
  { const c = Math.cos(P.pitch), s = Math.sin(P.pitch); const y2 = y * c - z * s, z2 = y * s + z * c; y = y2; z = z2; }    // Rx
  { const c = Math.cos(P.yaw), s = Math.sin(P.yaw); const x2 = x * c + z * s, z2 = -x * s + z * c; x = x2; z = z2; }       // Ry
  return [P.x + x, P.y + y, P.z + z];
};
