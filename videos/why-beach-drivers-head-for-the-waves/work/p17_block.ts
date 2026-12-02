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
