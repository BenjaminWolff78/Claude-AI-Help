// ================================================= p16: "Why He Kept His Tracks on Fire All Night" (2026-11-28, master prompt v35) =================
// One set (rail), four places: the hero's switch (home base), the yard / office outside, the office inside, the boss's switch.
// Hard cuts (4): 1029 (S18 the match), 1500 (S26 the door spins him), 1734 (S30 the boss in his window), 1770 (S31 the wheels
// split). Dissolves (5-6 f) at every new place or time (story.ts XFADE); everything else is a camera move.
// The story state (flame fronts, the gust, the coffeepot, the hot dogs, the sign, the thermometer and clocks, the drifts and ice
// at the boss's switch, the lock, the switch points, the trains, the plow's run and crash) is ONE function of the frame (CTL16).
const NEW_SCENE = new Set([18, 26, 30, 31]);
const HERO = "rhero", BOSS = "rboss", W1 = "rcrew1", W2 = "rcrew2", W3 = "rcrew3", W4 = "rcrew4", DRV = "rdriver";
const HSC = 0.88, BSC = 1.12;   // v35 7.12 silhouettes: the small old switchman, the big boss
const HYC: Record<string, number> = {};
const HY = (who: string) => (HYC[who] ??= headOf(CASTS_T[who] as Look, {}).y);
const HD = (who: string, p: V3, sc = 1): V3 => [p[0], p[1] + HY(who) * sc, p[2]];
const SMC: Record<string, number> = {};
const SM = (who: string) => (SMC[who] ??= strideM(CASTS_T[who] as Look, { mode: "stride" } as FigOpts));
const walkS = (id: number, s: SetDef, who: string, pts: V3[], f: number, a: number, b: number, sc = 1) => {
  const u = sm(f, a, b), w = polyAt(pts, u), dist = u * polyLen(pts), moving = f > a && f <= b;
  const fc = Math.sign(screenSide(id, s, f, w.d[0], w.d[1])) || 1;
  return { p: w.p, d: w.d, facing: fc, moving, o: (moving ? { mode: "stride", phase: dist / (SM(who) * sc) } : {}) as P };
};
const byScreen = (id: number, s: SetDef, f: number, P: V3, a: V3, b: V3): [V3, V3] => {
  const c = camAt(id, s, f), yaw = Math.atan2(c.pos[0] - P[0], c.pos[2] - P[2]), lat = (T: V3) => (T[0] - P[0]) * Math.cos(yaw) - (T[2] - P[2]) * Math.sin(yaw);
  return lat(a) >= lat(b) ? [a, b] : [b, a];
};
const toCam = (id: number, s: SetDef, f: number, p: V3, k: number): V3 => { const c = camAt(id, s, f), dx = c.pos[0] - p[0], dz = c.pos[2] - p[2], L = Math.hypot(dx, dz) || 1; return [p[0] + dx / L * k, p[1], p[2] + dz / L * k]; };
/** head centre of a pose (kneel / sit heads are lower) */
const HDm = (who: string, p: V3, sc = 1, o: P = {}): V3 => [p[0], p[1] + headOf(CASTS_T[who] as Look, o as FigOpts).y * sc, p[2]];
/** a quick pan on a key word (Rick's fast reframes; the kit counts them as shot changes): yaw `deg` (+ = pan right) over n frames */
const PAN = (g: (f: number) => Shot, pans: [number, number, number][]) => (f: number): Shot => {
  const c = g(f); let a = 0; for (const [pf, deg, n] of pans) a += deg * sm(f, pf, pf + n);
  if (!a) return c;
  const r = (a * Math.PI) / 180, dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2];
  return { ...c, look: [c.pos[0] + dx * Math.cos(r) - dz * Math.sin(r), c.look[1], c.pos[2] + dx * Math.sin(r) + dz * Math.cos(r)] };
};
const stillC = (c: Cam) => (_f: number): Shot => ({ pos: c.pos, look: c.look, fov: c.fov, roll: 0 });
const PIPE_Z = RP.PIPE_Z, PIPE_Y = RP.PIPE_Y, LINE_Z = -1.5;   // the hero walks the line outside the pipe
const BURN_X0 = RP.PIPE_X0 + 0.4, BURN_X1 = RP.PIPE_X1 - 0.1;
const pipePt = (x: number): V3 => [x, PIPE_Y + 0.06, PIPE_Z + 0.02];
const steam = (key: string, p: V3, f: number, every = 36, k = 0.5, off = 0): FxSpec[] => [0, 1].map((i) => { const a = ((f + off + i * every / 2) % every) / every; return steamCard(key + i, [p[0] + 0.05 * a, p[1] + 0.3 * a, p[2]], 0.12 + 0.24 * a, k * (1 - a), i + 2); });

// ---------------- the plow's run (S28-S32): along track A from the west, the front truck takes the diverging route at the
// frozen switch (x -24), the rear truck the straight one; the body jackknifes, skids sideways and hits the office front ----------------
type PlowS = { x: number; z: number; yaw: number; dist: number; front: number; rear: number };
const PLOW_K: [number, number, number, number, number, number][] = [   // f, x, z, yaw, frontYaw (rel), rearYaw (rel)
  [1644, -55.8, 0, 0, 0, 0], [1780, -28.6, 0, 0, 0, 0], [1812, -24.4, -0.35, 0.13, 0.2, 0], [1851, -20.6, -1.3, 0.34, 0.24, -0.22],
  [1880, -16.6, -3.4, 0.75, 0.18, -0.2], [1905, -13.8, -5.95, 0.9, 0.1, -0.1], [1947, -13.7, -6.1, 0.92, 0.06, -0.06]];   // the nose ends inside the office's east end, the body slanting away from the boss's window
const plowAt = (f: number): PlowS => {
  if (f <= PLOW_K[0][0]) return { x: PLOW_K[0][1], z: 0, yaw: 0, dist: 0, front: 0, rear: 0 };
  let i = 0; while (i + 1 < PLOW_K.length - 1 && f >= PLOW_K[i + 1][0]) i++;
  const a = PLOW_K[i], b = PLOW_K[i + 1], u = clamp01((f - a[0]) / (b[0] - a[0])), k = i === 0 ? u : smooth(u) * 0.5 + u * 0.5;
  const x = lerp(a[1], b[1], k), z = lerp(a[2], b[2], k);
  return { x, z, yaw: lerp(a[3], b[3], k), dist: x - PLOW_K[0][1] + Math.abs(z), front: lerp(a[4], b[4], k), rear: lerp(a[5], b[5], k) };
};
const plowLocal = (p: PlowS, l: V3): V3 => { const c = Math.cos(p.yaw), sn = Math.sin(p.yaw); return [p.x + l[0] * c + l[2] * sn, l[1], p.z - l[0] * sn + l[2] * c]; };

// ---------------- the story state as one function of the frame ----------------
const CTL16 = (f: number): Ctl => {
  const c: Record<string, number> = {};
  const night = f < 1110;
  c.snow = night ? (f >= 660 && f < 915 ? 1 : 0.8) : 0.6;   // light flurries at sunrise
  c.wind = f >= 660 && f < 915 ? 1.4 : f >= 915 && f < 981 ? 2.5 * bump((f - 920) / 60) : 0.2;
  // the flame fronts (burner x <= front is lit unless x <= gust): the hook lights the west half and races past the lens,
  // he walks the line lighting the rest (S3 to x 2, S7 to the end), the gust blows them out in a domino sweep (S16), the
  // yard cheers in the dark (S17), one match relights everything (S19); at sunrise all burn
  c.f7front = f < 99 ? lerp(-4.0, 1.0, sm(f, 0, 58)) : f < 351 ? 1.0 : f < 915 ? (f < 398 ? lerp(1.0, 3.9, sm(f, 356, 398)) : lerp(3.9, 7.2, sm(f, 398, 436))) : f < 981 ? 7.2 : f < 1062 ? -99 : f < 1110 ? lerp(-4.2, 7.4, sm(f, 1056, 1090)) : 99;
  c.f7west = f < 147 ? -4.3 : f < 915 ? lerp(-4.3, -5.4, sm(f, 168, 186)) : f < 1062 ? -5.4 : f < 1110 ? lerp(-4.2, -5.4, sm(f, 1056, 1064)) : -99;
  c.f7gust = f >= 915 && f < 981 ? (f < 928 ? 7.6 - 0.5 * Math.max(0, f - 920) : lerp(3.6, -6.5, clamp01((f - 928) / 44))) : -99; c.gustDir = f >= 915 && f < 981 ? -1 : 1;   // the gust runs away from the S16 lens, west down the line
  c.gustK = f >= 915 && f < 981 ? clamp01((f - 920) / 52) : 0;
  c.fireK = 1;
  c.dogs = f >= 351 ? 1 : 0; c.dogSwing = f >= 915 && f < 1062 ? clamp01((f - 929) / 10) * (1 - 0.6 * sm(f, 960, 1060)) : 0;
  c.hdSign = f < 453 ? 0 : f < 528 ? sm(f, 468, 512) : 1;
  c.therm = f < 545 ? 12 : f < 603 ? Math.round(lerp(12, -22, sm(f, 548, 572))) : -22;   // -22 by "twenty-two" (19.1 s)
  c.frost = f < 585 ? 0 : night ? 0.55 * sm(f, 585, 640) : 1;
  c.icicles = f < 586 ? 0 : sm(f, 586, 598);
  c.clock = f < 660 ? 0 : f < 741 ? 2 : f < 846 ? 4 : f < 1110 ? 6 : 7;
  c.drift8 = f < 660 ? 0.15 : f < 741 ? lerp(0.35, 0.8, sm(f, 660, 741)) : 1;
  c.broom8 = f >= 660 ? 1 : 0;
  c.ice8 = f < 660 ? 0 : f < 741 ? 0.35 : f < 846 ? 0.7 : 1;
  c.gap8 = f < 741 ? 0 : f < 846 ? 0.012 : f < 1644 ? lerp(0.012, 0.11, sm(f, 850, 880)) : 0.11;
  c.sw7 = f < 1192 ? 0 : f < 1248 ? sm(f, 1194, 1212) : f < 1302 ? 1 - bump((f - 1258) / 40) : 1;
  c.lever7 = c.sw7;
  c.lock7 = f < 1150 ? 0 : sm(f, 1150, 1158); c.lockPuff = f >= 1150 && f < 1179 ? clamp01((f - 1150) / 26) : 0;
  c.butter = f >= 1110 && f < 1302 ? 1 : 0; c.melt = f < 1179 ? 0.1 : lerp(0.1, 0.85, sm(f, 1190, 1240));
  c.win = (f >= 246 && f < 300) ? sm(f, 246, 252) : 0;
  c.heat = 1; c.potSteam = f >= 288 && f < 351 ? 0.8 : 0;
  // the boss's pickup door (S25-S26): open, slammed, bounces back; slammed harder, bounces wide
  c.pkDoor = f < 1425 || f >= 1539 ? 0 : f < 1440 ? 0.65 : f < 1446 ? lerp(0.65, 0, (f - 1440) / 6) : f < 1462 ? 0.55 * Math.sin(Math.PI * Math.min(1, (f - 1446) / 22)) + 0.0 : f < 1476 ? lerp(0.5, 0.5, 1) : f < 1484 ? lerp(0.5, 0, (f - 1476) / 8) : lerp(0, 0.95, sm(f, 1500, 1510));
  // the commuter trains: S21 one glides along track B behind him; S23 one crawls through his switch onto the diverging route
  c.comB = f >= 1179 && f < 1248 ? 1 : 0; c.comBX = lerp(-26, 16, (f - 1179) / 69);
  c.com = f >= 1302 && f < 1374 ? 1 : 0; c.comX = lerp(-8.6, -2.6, (f - 1302) / 72);
  // the plow
  const pl = plowAt(f); c.plow = f >= 1644 ? 1 : 0; c.plX = pl.x; c.plZ = pl.z; c.plYaw = pl.yaw; c.plDist = pl.dist; c.plFront = pl.front; c.plRear = pl.rear;
  c.plBob = f >= 1644 ? (f < 1905 ? 0.8 : 0.2) : 0; c.plowSnow = f >= 1644 && f < 1780 ? 1 : f >= 1780 && f < 1905 ? 0.6 : 0;
  { const ft = plowLocal(pl, [4.75, 0, 0]); c.spark = f >= 1790 && f < 1905 ? 1 : 0; c.spX = ft[0]; c.spZ = ft[2]; }
  c.crash = f < 1905 ? 0 : clamp01((f - 1905) / 22); c.crashX = -10.2; c.mugDesk = f >= 1905 ? 0 : 1;
  c.cityFire = night ? 0 : 1;
  return c as Ctl;
};
const SW2: [string, V3][] = [[W2, [-9.0, 0, 0.95]], [W3, [-10.8, 0, -0.95]], [W1, [-12.6, 0, 0.95]], [W4, [-14.4, 0, -0.95]]];
const SEATS16 = [{ name: "boss chair", top: RP.CHAIR[1] + 0.51, min: [RP.CHAIR[0] - 0.25, RP.CHAIR[2] - 0.25] as [number, number], max: [RP.CHAIR[0] + 0.25, RP.CHAIR[2] + 0.25] as [number, number] }];
const BOSS_WIN: V3 = [-12.1, RP.OF, -11.4];   // the boss standing at his window, inside
const bossLegs = sitLegFor(CASTS_T[BOSS] as Look, 0.51 / BSC);

// ================================================= S1 (0-99) "He set his own railroad tracks on fire the night before the deep
// freeze.": low on the ballast, the hero already kneeling at his gas pipe touching the drip torch to it; the flame front races east
// along the pipe and past the lens; he stands and shakes out the torch; the camera cranes up and back over the burning line
// toward the yard where the others sweep.
const H1: V3 = [-4.4, 0, -1.45];
const c1a = cam3([-2.25, 0.62, 0.2], [-4.4, 0.6, -1.62], 50), c1b = cam3([-2.5, 0.78, -0.12], [-4.4, 0.7, -1.66], 50), c1c = cam3([-1.4, 2.3, 2.0], [-8.4, 0.7, -1.7], 52);
SHOT_CAMS[1] = () => [K(0, PAN((f: number) => (f < 48 ? glideTo(stillC(c1a), 0, stillC(c1b), 48)(f) : glideTo(stillC(c1b), 48, stillC(c1c), 99)(f)), [[10, 5, 8], [28, -5, 18]]), 1, true)];
SHOT_ACTS[1] = (f, s) => {
  const fc = faceAt(1, s, f, H1, [0, 0.4, PIPE_Z]), stand = sm(f, 40, 54);
  // the torch is ~0.4 m long: the hand holds it above and in front of the burner it lights
  const hand: V3 = [-4.2, 0.6, -1.25];
  const arm = f < 44 ? armTo(1, s, f, H1, hand, 1, fc, HSC, "kneel", 10, 80) : [[24, -6], [36 + 6 * bump((f - 66) / 14), -30 - 14 * bump((f - 66) / 14)]] as A2;
  const o = flow(f, [[0, { expr: "determined", facing: fc, tilt: 6 }], [42, { expr: "calm", facing: fc, tilt: 2 }, 12], [72, { expr: "smug", facing: fc, tilt: 4 }, 8]]);
  return { cast: [C(HERO, H1, { ...o, mode: stand < 0.5 ? "kneel" : "stand", kneelK: 0.9 * (1 - stand), armR: arm, armRFront: true, armL: AR.hipL, propR: "dripTorch", propRAng: f < 44 ? 0.9 : -0.2 + 0.5 * bump((f - 66) / 14) } as FigOpts, { scale: HSC }), ...sweepers2(1, s, f)],
    subj: HERO, focus: HD(HERO, H1, HSC), ctl: CTL16(f) };
};
lens(-2, DOF_MS, 1, () => [-4.4, 0.6, -1.6]); lens(56, DOF_WS, 18);

// ================================================= S2 (99-147) move "Everybody else is sweeping switches,": the camera glides west along
// track A to a row of yard workers in hi-vis vests sweeping snow off the rails and switches in step, snow puffing off the brooms; the
// nearest one stops and stares back east at the fire, broom raised.
function sweepers2(id: number, s: SetDef, f: number): CastPlace[] {
  return SW2.map(([who, P], i) => {
    const stop = who === W2 && f >= 128;
    if (!stop) { const sw = sweeper(who, P, f + i * 7, i, faceAt(id, s, f, P, [P[0] - 1, 0, P[2]])); return who === W2 ? { ...sw, idx: undefined } : sw; }
    const fc = faceAt(id, s, f, P, [0, 0.4, PIPE_Z]);
    return C(who, P, flow(f, [[128, { expr: "neutral", facing: fc, armR: [[18, 30], [8, 52]] as A2, armRFront: true, propR: "broom" }], [132, { expr: "stare", facing: fc, armR: AR.liftHiR, propR: "broom", tilt: -4 }, 6]]) as FigOpts, { scale: 0.94 });
  });
}
const c2 = frameOn(HDm(W2, [-9.0, 0, 0.95], 0.94), 72, 0.16, 38, 50, 0.35, 0.42);
SHOT_CAMS[2] = () => [K(99, F(() => c2, 132, 0.0012), 40)];
SHOT_ACTS[2] = (f, s) => ({ cast: sweepers2(2, s, f), subj: W2, focus: [-11, 1, 0], ctl: CTL16(f),
  fx: SW2.map(([, P], i) => dustCard("sw2s" + i, [P[0] - 0.5, 0.25, P[2] * 0.6], 0.4, 0.5 * (0.5 + 0.5 * Math.sin(f * 0.32 + i)), i + 1)) });
lens(99, DOF_WS);

// ================================================= S3 (147-195) dissolve "...and he's igniting a gas pipe.": he walks the line to the valve
// end with the drip torch and dips it to the pipe; the last burners catch.
const P3: V3[] = [[-3.2, 0, LINE_Z], [-4.9, 0, LINE_Z]];
const c3 = cam3([-1.2, 1.35, 1.8], [-4.2, 0.85, -1.5], 52);
SHOT_CAMS[3] = () => [K(147, PAN(F(() => c3, 147, 0.0014), [[176, -5, 8]]), 1, true)];
SHOT_ACTS[3] = (f, s) => {
  const w = walkS(3, s, HERO, P3, f, 150, 178, HSC), dip = bump((f - 172) / 16);
  const hand: V3 = [w.p[0] - 0.3, 0.72, w.p[2] + 0.22];
  const arm = f >= 168 ? armTo(3, s, f, w.p, hand, 1, w.facing, HSC, "stand", 10, 90) : ([[24, 10], [40, 30]] as A2);
  return { cast: [C(HERO, w.p, { expr: "determined", facing: w.facing, ...w.o, armR: arm, armRFront: true, armL: AR.hipL, propR: "dripTorch", propRAng: 0.6 + 0.4 * dip, tilt: 4 * dip } as FigOpts, { scale: HSC })],
    subj: HERO, focus: HD(HERO, w.p, HSC), ctl: CTL16(f) };
};
lens(147, DOF_FS);

// ================================================= S4 (195-246) dissolve "The boss hammers on his window.": the yard office's lit window:
// the boss pounds on the glass with both fists; the pane rattles, his mug jumps on the desk.
const c4a = cam3([-11.3, 2.2, -7.0], [-12.1, 2.55, -11.0], 50), c4b = frameOn(HDm(BOSS, [-12.1, 1.0, -11.4], 1.12), 12, 0.3, 50, 48, 0.15, 0.42);
SHOT_CAMS[4] = () => [K(195, glideTo(stillC(c4a), 195, F(() => c4b, 226, 0.0012), 226), 1, true)];
SHOT_ACTS[4] = (f, s) => {
  const fc = faceAt(4, s, f, BOSS_WIN, [-12.1, 2.8, -8]);
  const hit = (k: number) => Math.max(0, Math.sin(((f - 206) / 9 + k * 0.5) * Math.PI));
  const armR: A2 = [[30, -14 + 10 * hit(0)], [46, -44 + 18 * hit(0)]], armL: A2 = [[-30, -14 + 10 * hit(1)], [-46, -44 + 18 * hit(1)]];
  const o = flow(f, [[195, { expr: "tache", facing: fc }], [204, { expr: "fury", facing: fc, shake: 0.4, phase: f / 6 }, 6]]);
  return { cast: [C(BOSS, BOSS_WIN, { ...o, armR: f >= 204 ? armR : AR.hipR, armL: f >= 204 ? armL : AR.hipL, armRFront: true, armLFront: true } as FigOpts, { scale: BSC })],
    subj: BOSS, focus: HD(BOSS, BOSS_WIN, BSC), ctl: CTL16(f) };
};
lens(195, DOF_MS);

// ================================================= S5 (246-288) move "\"You're gonna melt my railroad!\"": he has shoved the sash up and
// leans out: arms flung at the yard, face red, steam puffing off his head.
const c5 = frameOn(HDm(BOSS, [-12.1, 1.0, -11.4], 1.12), 18, 0.38, 50, 46, 0.1, 0.4);
SHOT_CAMS[5] = () => [K(246, F(() => c5, 262, 0.0014), 16)];
SHOT_ACTS[5] = (f, s) => {
  const fc = faceAt(5, s, f, BOSS_WIN, [-10, 2.8, -4]);
  const o = flow(f, [[246, { expr: "fury", facing: fc, armR: ARMS.wideR, armL: ARMS.wideL, tilt: -3 }], [262, { expr: "fury", facing: fc, armR: [[34, -14], [64, -40]] as A2, armL: [[-34, -14], [-64, -40]] as A2, tilt: 3, headBack: 0.2 }, 6]]);
  return { cast: [C(BOSS, BOSS_WIN, { ...speak(f, 248, 283, o) } as FigOpts, { scale: BSC })], subj: BOSS, focus: HD(BOSS, BOSS_WIN, BSC), ctl: CTL16(f),
    fx: [0, 1].map((i) => { const a = ((f + i * 9) % 18) / 18; return steamCard("st5" + i, [BOSS_WIN[0] + (i ? 0.2 : -0.2), BOSS_WIN[1] + HY(BOSS) * BSC + 0.32 + 0.3 * a, BOSS_WIN[2] + 0.1], 0.14 + 0.2 * a, 0.75 * (1 - a), i + 4); }) };
};
lens(246, DOF_CU);

// ================================================= S6 (288-351) dissolve "He pats his coffeepot. \"Coffee's on.\"": the hero beside the
// flames: an enamel coffeepot sits right on a burner, lid rattling; he pats it without looking up; deadpan "Coffee's on."
const H6: V3 = [-1.75, 0, -1.48];
const c6 = frameOn(HDm(HERO, [-1.75, 0, -1.48], 0.88), -54, 0.3, 40, 50, 0.15, 0.42);
SHOT_CAMS[6] = () => [K(288, PAN(F(() => c6, 288, 0.0014), [[306, -5, 8]]), 1, true)];
SHOT_ACTS[6] = (f, s) => {
  const fc = faceAt(6, s, f, H6, [-1.4, 0.5, PIPE_Z]), pat = bump((f - 296) / 9) + bump((f - 307) / 9);
  const potTop: V3 = [RP.POT[0] - 0.08, RP.POT_Y + 0.28 + 0.05 * pat, RP.POT[2] - 0.12];
  const armR = f >= 290 && f < 324 ? armTo(6, s, f, H6, potTop, 1, fc, HSC, "stand", 10, 80) : AR.hipR;
  const o = flow(f, [[288, { expr: "calm", facing: fc, tilt: 3 }], [326, { expr: "neutral", facing: fc, tilt: -2 }, 8]]);
  return { cast: [C(HERO, H6, { ...speak(f, 334, 344, o), armR, armRFront: true, armL: AR.hipL } as FigOpts, { scale: HSC })], subj: HERO, focus: HD(HERO, H6, HSC), ctl: CTL16(f),
    fx: f >= 338 ? [steamCard("ring6", [RP.POT[0] + 0.15, RP.POT_Y + 0.32 + 0.012 * (f - 338), RP.POT[2]], 0.1 + 0.008 * (f - 338), 0.7 * (1 - clamp01((f - 338) / 14)), 7)] : [] };
};
lens(288, DOF_MS);

// ================================================= S7 (351-402) dissolve "He lights every burner": he walks the rest of the line dipping the
// drip torch; each burner pops alight as he passes; he stops at the hot dogs he has strung over the flames.
const P7: V3[] = [[1.6, 0, LINE_Z], [3.1, 0, -1.3]];
const c7a = frameOn(HDm(HERO, [1.6, 0, -1.5], 0.88), 20, 0.22, 45, 52, 0.2, 0.42), c7b = frameOn(HDm(HERO, [3.1, 0, -1.3], 0.88), 10, 0.24, 45, 50, 0.2, 0.42);
SHOT_CAMS[7] = () => [K(351, PAN(glideTo(stillC(c7a), 354, stillC(c7b), 402), [[372, 5, 8]]), 1, true)];
SHOT_ACTS[7] = (f, s) => {
  const w = walkS(7, s, HERO, P7, f, 354, 396, HSC), dip = 0.5 + 0.5 * Math.sin((f - 354) * 0.55);
  const hand: V3 = [w.p[0] + 0.3, 0.72, w.p[2] + 0.15];
  const arm = f < 396 ? armTo(7, s, f, w.p, hand, 1, w.facing, HSC, "stand", 10, 90) : ([[24, 10], [40, 30]] as A2);
  return { cast: [C(HERO, w.p, { expr: f < 380 ? "determined" : "smug", facing: w.facing, ...w.o, armR: arm, armRFront: true, armL: AR.hipL, propR: "dripTorch", propRAng: f < 396 ? 0.4 + 0.4 * dip : 0.6 } as FigOpts, { scale: HSC })],
    subj: HERO, focus: HD(HERO, w.p, HSC), ctl: CTL16(f) };
};
lens(351, DOF_FS);

// ================================================= S8 (402-453) move "...and dangles a dozen hot dogs over the flames.": insert: a wire
// strung over the flames with a dozen hot dogs; his hand turns them one by one; they sizzle and drip.
const H8: V3 = [3.1, 0, -1.3];
const c8 = frameOn(HDm(HERO, H8, 0.88), 8, 0.26, 50, 46, 0.25, 0.4);
SHOT_CAMS[8] = () => [K(402, F(() => c8, 438, 0.0018), 36)];
SHOT_ACTS[8] = (f, s) => {
  const fc = faceAt(8, s, f, H8, [3.0, 0.6, -1.06]), k = Math.floor((f - 408) / 12), dx = 2.9 + 0.12 * Math.max(0, Math.min(4, k));
  const turn = bump(((f - 408) % 12) / 12);
  const armR = armTo(8, s, f, H8, [dx, 0.8 - 0.04 * turn, -1.06], 1, fc, HSC, "stand", 10, 90);
  return { cast: [C(HERO, H8, { expr: "smile_closed", facing: fc, armR, armRFront: true, armL: [[-24, 10], [-40, 30]] as A2, propL: "dripTorch" } as FigOpts, { scale: HSC })], subj: HERO, focus: HD(HERO, H8, HSC), ctl: CTL16(f),
    fx: steam("dog8", [3.0, 0.75, -1.06], f, 24, 0.35) };
};
lens(402, DOF_MS);

// ================================================= S9 (453-528) dissolve "By midnight, everybody is calling him Hot Dog.": the crew crowds
// round his shed laughing, two waving ketchup bottles; the tall worker paints HOT DOG STAND over the door; the hero in the doorway
// sips his coffee, unbothered.
const H9: V3 = [2.75, 0, -2.1], C9: [string, V3][] = [[W1, [3.45, 0, -2.45]], [W2, [5.05, 0, -0.65]], [W3, [1.9, 0, -1.2]], [W4, [6.6, 0, -1.6]]];
const P9W: V3[] = [[3.45, 0, -2.45], [4.9, 0, -2.45]];
const c9 = cam3([3.6, 2.2, 5.2], [4.1, 1.2, -2.2], 58);
SHOT_CAMS[9] = () => [K(453, PAN(F(() => c9, 453, 0.0012), [[506, -3.5, 8]]), 1, true)];
SHOT_ACTS[9] = (f, s) => {
  const cast: CastPlace[] = [];
  const fh = faceAt(9, s, f, H9, [3.6, 1, 2]), sip = bump((f - 476) / 20);
  cast.push(C(HERO, H9, { ...flow(f, [[453, { expr: "calm", facing: fh }], [500, { expr: "smug", facing: fh }, 8]]), armR: [[20, 6 - 14 * sip], [18, -16 - 18 * sip]] as A2, armRFront: true, propR: "steamCup", armL: AR.hipL } as FigOpts, { scale: HSC }));
  let sign = 0;
  C9.forEach(([who, P], i) => {
    if (who === W1) { const w = walkS(9, s, W1, P9W, f, 470, 512, 1), stroke = Math.sin((f - 470) * 0.35), paint = f >= 468 && f < 514;
      const bx = w.p[0] + 0.25; sign = f < 470 ? 0 : Math.max(0, Math.min(1, (bx - 3.7) / 1.4 + (f >= 514 ? 1 : 0)));
      const fc = faceAt(9, s, f, w.p, [bx, 2.1, -2.67]);
      cast.push(C(who, w.p, { ...(f < 514 ? { expr: "scheme" } : laughP(f, 514, 0)), facing: fc, ...w.o, armR: armTo(9, s, f, w.p, [bx, 1.0 + (paint ? 0.06 * stroke : 0), w.p[2]], 1, fc, 1, "stand", 10, 95), armRFront: true, propR: "roller", propRAng: 0, armL: AR.hipL } as FigOpts));
      return; }
    const fc = faceAt(9, s, f, P, H9), laughing = f >= 462 + i * 6;
    cast.push(C(who, P, { ...(laughing ? laughP(f, 462, i) : { expr: "grin" }), facing: fc, armR: i % 2 ? [[26, -10 + 10 * Math.sin(f * 0.4 + i)], [40, -38]] as A2 : AR.pointR, armRFront: true, propR: i % 2 ? "ketchup" : undefined, armL: AR.hipL } as FigOpts, { scale: who === W2 ? 0.94 : 1 }));
  });
  return { cast, subj: HERO, focus: HD(HERO, H9, HSC), ctl: { ...CTL16(f), hdSign: sign } as Ctl, fx: steam("cup9", [H9[0] + 0.3, 1.3, H9[2] + 0.1], f, 40, 0.4) };
};
lens(452, DOF_WS, 1);

// ================================================= S10 (528-603) dissolve "Then the freeze arrives, twenty-two below.": the giant TEMP
// thermometer on the office wall: the red line plunges to -22, frost spreads, icicles shoot down; the camera drifts to the window.
const c10a = cam3([-8.55, 2.35, -9.0], [-9.0, 2.15, -10.9], 40), c10b = cam3([-8.6, 1.75, -9.15], [-9.0, 1.45, -10.9], 40), c10c = cam3([-12.15, 2.8, -9.2], [-12.4, 2.55, -12.0], 48);
SHOT_CAMS[10] = () => [K(528, glideTo(stillC(c10a), 540, F(() => c10b, 592, 0.0012), 592), 1, true)];
void c10c;
const drift = (key: string, x0: number, x1: number, y: number, z: number, f: number, n = 3, w = 0.4): FxSpec[] => Array.from({ length: n }, (_, i) => { const a = ((f * 0.012 + i / n) % 1); return dustCard(key + i, [lerp(x0, x1, a), y + 0.25 * i, z + 0.1 * i], w, 0.42 * Math.sin(Math.PI * a), i + 1); });
SHOT_ACTS[10] = (f) => ({ cast: [], subj: null, focus: [-9.0, 1.9, -10.92], ctl: CTL16(f), fx: drift("sn10", -8.2, -9.8, 1.7, -10.6, f) });
lens(527, DOF_INSERT, 1); lens(588, DOF_MS, 14);

// ================================================= S11 (603-660) through "\"Enjoy your barbecue, Hot Dog!\"": the camera passes through the
// office window: the boss with his feet up on a stool between two glowing heaters, smug, says it into his yard radio.
const c11 = frameOn(HDm(BOSS, [RP.CHAIR[0], RP.OF, RP.CHAIR[2] + 0.05], 1.12, { mode: "sit", sitLeg: bossLegs } as P), 0, 0.42, 50, 56, 0.12, 0.42);
SHOT_CAMS[11] = () => [K(603, PAN(F(() => c11, 603, 0.0014), [[622, 5, 8]]), 1, true)];
SHOT_ACTS[11] = (f, s) => {
  const P: V3 = [RP.CHAIR[0], RP.OF, RP.CHAIR[2] + 0.05], fc = faceAt(11, s, f, P, [-12.6, 2, -11]);
  const o = flow(f, [[603, { expr: "tacheUp", facing: fc, tilt: -3 }], [640, { expr: "mock", facing: fc, tilt: 2, shake: 0.4, phase: f / 7 }, 6]]);
  return { cast: [C(BOSS, P, { ...speak(f, 608, 655, o), mode: "sit", sitLeg: bossLegs, feetUp: 0.6 + 0.1 * Math.sin(f * 0.35), armR: [[16, -2], [4, -30]] as A2, armRFront: true, propR: "walkie", armL: AR.hipL } as FigOpts, { scale: BSC })],
    subj: BOSS, focus: HD(BOSS, P, BSC), ctl: CTL16(f), qa: { seats: SEATS16 } } as Act;
};
lens(603, DOF_MS);

// ================================================= S12 (660-741) dissolve "By two, snow is packing the boss's switch.": 2 a.m. at SWITCH 8:
// no fire, snow blowing in sideways and piling into the rails like a dune; the short worker shovels in a panic; a broom stands frozen
// upright in the drift; the lamp-post clock reads 2:00.
const H12: V3 = [-22.6, 0, -1.6];
const c12 = cam3([-18.9, 1.45, 3.7], [-23.0, 0.85, -0.7], 54);
SHOT_CAMS[12] = () => [K(660, PAN(F(() => c12, 660, 0.0016), [[713, 5, 8]]), 1, true)];
SHOT_ACTS[12] = (f, s) => {
  const fc = faceAt(12, s, f, H12, [-24, 0.3, 0]);
  return { cast: [shoveler(W2, H12, f * 1.6, 0, fc, "worry")], subj: W2, focus: [-23, 0.7, 0], ctl: CTL16(f), fx: [dustCard("sn12", [-23.5, 0.45, 0.2], 0.6, 0.5 * (0.5 + 0.5 * Math.sin(f * 0.5)), 3)] };
};
lens(660, DOF_WS);

// ================================================= S13 (741-798) dissolve "By four, it's frozen solid, with a gap": 4 a.m.: the short worker
// kneels at the frozen points with a lantern, pulls the pencil from behind his ear and pushes it into the gap.
const H13: V3 = [-24.0, 0, 1.0], GAP8: V3 = [-23.72, RAIL_Y - 0.02, 0.64];
const c13 = frameOn(HDm(W2, H13, 0.94, { mode: "kneel", kneelK: 0.9 } as P), 58, 0.3, 42, 50, 0.15, 0.4);
SHOT_CAMS[13] = () => [K(741, PAN(F(() => c13, 741, 0.0016), [[771, -5, 8]]), 1, true)];
SHOT_ACTS[13] = (f, s) => {
  const fc = faceAt(13, s, f, H13, GAP8), reach = sm(f, 760, 782);
  const ear = HD(W2, H13, 0.94), from: V3 = [ear[0] + 0.12, ear[1] - 0.05, ear[2]];
  const tgt: V3 = [lerp(from[0], GAP8[0], reach), lerp(from[1], GAP8[1] + 0.06, reach), lerp(from[2], GAP8[2], reach)];
  return { cast: [C(W2, H13, { expr: f < 770 ? "worry" : "stare", facing: fc, mode: "kneel", kneelK: 0.9, sweat: 0.6, armR: armTo(13, s, f, H13, tgt, 1, fc, 0.94, "kneel", 10, 95), armRFront: true, propR: "pen", armL: [[-24, 14], [-8, 4]] as A2, propL: "lantern" } as FigOpts, { scale: 0.94 })],
    subj: W2, focus: [-23.8, 0.5, 0.8], ctl: CTL16(f), qa: { tags: [{ name: "pencil", pos: tgt, size: 0.15 }] } } as Act;
};
lens(741, DOF_MS);

// ================================================= S14 (798-846) move "...as skinny as a pencil.": looking steeply down on the gap: packed
// ice between the moving point and the stock rail; the pencil stands up in it on its own as his glove lets go.
const L14: V3 = [-23.86, 0.62, 0.81], c14 = cam3(lerp3(c13.pos, L14, 0.3), L14, 44);   // his stare above, the pencil in the gap below
SHOT_CAMS[14] = () => [K(798, F(() => c14, 834, 0.0016), 36)];
SHOT_ACTS[14] = (f, s) => {
  const fc = faceAt(14, s, f, H13, GAP8), let_ = sm(f, 822, 834);
  const hand: V3 = [GAP8[0] + 0.03 * let_, GAP8[1] + 0.12 + 0.25 * let_, GAP8[2] + 0.04 + 0.15 * let_];
  return { cast: [C(W2, H13, { expr: "stare", facing: fc, mode: "kneel", kneelK: 0.9, armR: armTo(14, s, f, H13, hand, 1, fc, 0.94, "kneel", 10, 95), armRFront: true, armL: [[-24, 14], [-8, 4]] as A2, propL: "lantern" } as FigOpts, { scale: 0.94 })],
    subj: null, focus: GAP8, ctl: { ...CTL16(f), pen: 1, pnX: GAP8[0] - 0.01, pnY: GAP8[1] + 0.07, pnZ: GAP8[2], pnRz: Math.PI / 2, pnRx: 0.06 } as Ctl };
};
lens(798, DOF_INSERT);

// ================================================= S15 (846-915) dissolve "By six, it could swallow a fist.": 6 a.m., low beside the points:
// the ice has pried the gap wide, the pencil lies in it; the worker pushes his whole gloved fist into the gap, aghast.
const c15 = frameOn(HDm(W2, H13, 0.94, { mode: "kneel", kneelK: 0.9 } as P), 55, 0.32, 40, 50, 0.2, 0.4);
SHOT_CAMS[15] = () => [K(846, PAN(F(() => c15, 846, 0.0018), [[898, -5, 8]]), 1, true)];
SHOT_ACTS[15] = (f, s) => {
  const fc = faceAt(15, s, f, H13, GAP8), push = sm(f, 872, 892);
  const hand: V3 = [GAP8[0] + 0.02, GAP8[1] + 0.3 - 0.3 * push, GAP8[2] + 0.02];
  return { cast: [C(W2, H13, { expr: f < 885 ? "worry" : "aghast", facing: fc, mode: "kneel", kneelK: 0.9, sweat: 1, armR: armTo(15, s, f, H13, hand, 1, fc, 0.94, "kneel", 10, 100), armRFront: true, armL: [[-24, 14], [-8, 4]] as A2, propL: "lantern" } as FigOpts, { scale: 0.94 })],
    subj: W2, focus: [-23.85, 0.5, 0.82], ctl: { ...CTL16(f), pen: 1, pnX: GAP8[0] + 0.06, pnY: GAP8[1] + 0.01, pnZ: GAP8[2] - 0.03, pnRz: 0, pnRy: 1.4 } as Ctl,
    qa: { tags: [{ name: "fist", pos: hand, size: 0.12 }] } } as Act;
};
lens(846, DOF_MS);

// ================================================= S16 (915-981) dissolve "Then a gust extinguishes every flame,": a gust blasts snow along
// his pipe; the flames go out one after another in a domino sweep; the hot dogs swing sideways; his cap pops up and lands; the crew
// who came to watch stare.
const H16: V3 = [0.8, 0, -1.9];
const D17: [string, V3][] = [[W1, [-0.9, 0, -2.5]], [W2, [2.3, 0, -2.75]], [W3, [-2.4, 0, -1.6]], [W4, [-0.1, 0, -3.55]]];
const c16a = cam3([6.4, 1.55, 2.4], [-0.6, 0.7, -1.4], 54), c16b = frameOn(HDm(HERO, [0.8, 0, -1.9], 0.88), 60, 0.16, 60, 54, 0.3, 0.42);
SHOT_CAMS[16] = () => [K(915, F(() => c16a, 915, 0.0018), 1, true), K(956, F(() => c16b, 980, 0.0012), 24)];
SHOT_ACTS[16] = (f, s) => {
  const fc = faceAt(16, s, f, H16, [-3, 0.6, PIPE_Z]), pop = bump((f - 940) / 14);
  const o = flow(f, [[915, { expr: "calm", facing: fc }], [940, { expr: "shock", facing: fc, tilt: -6 }, 4], [966, { expr: "stare", facing: fc }, 8]]);
  const crew = D17.map(([who, P], i) => C(who, P, { expr: f < 950 + i * 3 ? "stare" : "grin", facing: faceAt(16, s, f, P, H16), armR: AR.hipR, armL: AR.hipL, propR: i % 2 ? undefined : "broom" } as FigOpts, { scale: who === W2 ? 0.94 : 1 }));
  const boss = C(BOSS, BOSS_WIN, { expr: f < 950 ? "tacheUp" : "joy", facing: faceAt(16, s, f, BOSS_WIN, [0, 2, 0]), armR: AR.hipR, armL: AR.hipL } as FigOpts, { scale: BSC });
  return { cast: [C(HERO, H16, { ...o, hatLift: 0.35 * pop, armR: AR.hipR, armL: AR.hipL, shake: 0.3 * bump((f - 940) / 30), phase: f / 4 } as FigOpts, { scale: HSC }), ...crew, boss], subj: HERO, focus: HD(HERO, H16, HSC), ctl: CTL16(f) };
};
lens(915, DOF_WS);

// ================================================= S17 (981-1029) whip "...and the yard celebrates,": the crew dances round his dark pipe,
// brooms and hard hats flying; behind them the boss pumps both fists in his lit window; the hero stands still in the middle.
const H17 = H16;
const c17a = cam3([5.2, 1.6, 1.6], [-0.4, 1.1, -2.5], 52), c17b = cam3([6.4, 2.3, 3.6], [-6.0, 1.6, -8.6], 52);
SHOT_CAMS[17] = () => [K(981, glideTo(stillC(c17a), 993, stillC(c17b), 1028), 12)];
SHOT_ACTS[17] = (f, s) => {
  const cast: CastPlace[] = [];
  const fh = faceAt(17, s, f, H17, [0.8, 1, 2]);
  cast.push(C(HERO, H17, { expr: "calm", facing: fh, armR: AR.hipR, armL: AR.hipL } as FigOpts, { scale: HSC }));
  D17.forEach(([who, P], i) => { const hop = Math.abs(Math.sin((f - 981) * 0.3 + i)), fc = faceAt(17, s, f, P, H17), k = sm(f, 981, 990);
    cast.push(C(who, P, { ...laughP(f, 981, i), expr: i % 2 ? "joy" : "guffaw", facing: fc, mode: "hop", lift: 0.25 * hop * k, armR: ARMS.upR, armL: ARMS.upL, propR: i % 2 ? undefined : "broom", hatLift: i % 2 ? 0.5 * bump((f - 992 - i * 5) / 16) : 0 } as FigOpts, { scale: who === W2 ? 0.94 : 1 })); });
  const pump = Math.abs(Math.sin((f - 981) * 0.35));
  cast.push(C(BOSS, BOSS_WIN, { expr: "joy", facing: faceAt(17, s, f, BOSS_WIN, [0, 2, 0]), armR: [[26, -20 - 10 * pump], [30, -56 - 10 * pump]] as A2, armL: [[-26, -20 - 10 * pump], [-30, -56 - 10 * pump]] as A2 } as FigOpts, { scale: BSC }));
  return { cast, subj: W1, focus: [-0.5, 1.2, -2.4], ctl: CTL16(f) };
};
lens(981, DOF_WS);

// ================================================= S18 (1029-1062) CUT "...until a single match": close: the hero kneels at the west end
// of the pipe and strikes one match on the rail; he lowers it to the pipe.
const D19: [string, V3][] = [[W1, [1.4, 0, -2.4]], [W3, [2.6, 0, -2.0]], [W4, [0.8, 0, -2.75]], [W2, [3.6, 0, -2.7]]];
const H18: V3 = [-4.4, 0, -1.4];
const c18 = frameOn(HDm(HERO, [-4.4, 0, -1.4], 0.88, { mode: "kneel", kneelK: 0.9 } as P), -66, 0.36, 45, 44, 0.1, 0.4);
SHOT_CAMS[18] = () => [K(1029, F(() => c18, 1029, 0.003, [[1046, 0.008, 6]]), 1, true)];
SHOT_ACTS[18] = (f, s) => {
  const fc = faceAt(18, s, f, H18, [-4.0, 0.3, -0.72]), strike = sm(f, 1040, 1048);
  const T: V3 = f < 1040 ? [-4.25, 0.36, -1.12] : f < 1050 ? [lerp(-4.25, -4.15, strike), 0.36 + 0.06 * strike, -1.08] : [-4.2, 0.44, -1.12];
  const crew = D19.map(([who, P], i) => C(who, P, { expr: "joy", facing: faceAt(18, s, f, P, [P[0] - 1, 0.5, PIPE_Z]), armR: AR.waveR, armL: AR.hipL, tilt: 3 * Math.sin(f * 0.3 + i) } as FigOpts, { scale: who === W2 ? 0.94 : 1 }));
  return { cast: [...crew, C(HERO, H18, { expr: f < 1048 ? "determined" : "smug", facing: fc, mode: "kneel", kneelK: 0.9, armR: armTo(18, s, f, H18, T, 1, fc, HSC, "kneel", 10, 90), armRFront: true, propR: "match", propK: f >= 1047 ? 1 : 0, armL: AR.hipL } as FigOpts, { scale: HSC })],
    subj: HERO, focus: HD(HERO, H18, HSC), ctl: CTL16(f), fx: f >= 1046 && f < 1056 ? [glowBurst("m18", [-4.2, 0.5, -0.95], 0.4, bump((f - 1046) / 10))] : [] };
};
lens(1029, DOF_CU);

// ================================================= S19 (1062-1110) whip "...relights everything.": the camera whips east down the line: the
// fire races away from the hero along the whole pipe with a whoosh and reaches the crew; their faces drop, a broom falls.
const c19a = cam3([-6.9, 1.1, -0.6], [2.0, 0.9, -2.3], 46), c19b = cam3([-3.6, 1.3, 0.0], [2.4, 1.05, -2.4], 44);
SHOT_CAMS[19] = () => [K(1062, glideTo(stillC(c19a), 1076, stillC(c19b), 1108), 14)];
SHOT_ACTS[19] = (f, s) => {
  const cast = D19.map(([who, P], i) => { const fc = faceAt(19, s, f, P, [P[0] - 1, 0.5, PIPE_Z]);
    return C(who, P, flow(f, [[1062, { expr: "joy", facing: fc, armR: AR.waveR, armL: AR.hipL }], [1084 + i * 2, { expr: i % 2 ? "aghast" : "shock", facing: fc, armR: i === 1 ? [[20, 20], [24, 40]] as A2 : AR.hipR, armL: AR.hipL, tilt: -5 }, 3]]) as FigOpts, { scale: who === W2 ? 0.94 : 1 }); });
  const fh = faceAt(19, s, f, H18, [2, 0.5, -1]), up = sm(f, 1066, 1080);
  cast.push(C(HERO, H18, { expr: "smug", facing: fh, mode: up < 0.5 ? "kneel" : "stand", kneelK: 0.9 * (1 - up), armR: [[22, -4], [24, -24]] as A2, armRFront: true, propR: "match", propK: f < 1076 ? 1 : 0, armL: AR.hipL } as FigOpts, { scale: HSC }));
  return { cast, subj: f < 1082 ? HERO : W1, focus: [1.5, 1.2, -2.4], ctl: CTL16(f) };
};
lens(1062, DOF_WS);

// ================================================= S20 (1110-1179) dissolve "At sunrise, he turns his little brass key,": sunrise: the hero
// kneels at the switch stand and brings the little brass key on its red string to the padlock and turns it: click, the lock pops
// with a puff of warm steam (the unlock sting).
const H20: V3 = [1.52, 0, -1.65];
const c20 = frameOn(HDm(HERO, H20, 0.88, { mode: "kneel", kneelK: 0.95 } as P), -17, 0.3, 60, 50, 1.0, 0.38);
SHOT_CAMS[20] = () => [K(1110, PAN(F(() => c20, 1110, 0.0018), [[1140, -5, 8]]), 1, true)];
SHOT_ACTS[20] = (f, s) => {
  const fc = faceAt(20, s, f, H20, [1.32, 0.15, -1.74]), turn = sm(f, 1140, 1150);
  const back = sm(f, 1158, 1172), hip: V3 = [H20[0], 0.36, H20[2]], T: V3 = lerp3([1.38 + 0.02 * turn, 0.22, -1.7], hip, back), clipped = f >= 1172;
  return { cast: [C(HERO, H20, { expr: f < 1150 ? "calm" : "smug", facing: fc, mode: "kneel", kneelK: 0.95, armR: clipped ? AR.hipR : armTo(20, s, f, H20, T, 1, fc, HSC, "kneel", 10, 100), armRFront: true, propR: clipped ? undefined : "loopKey", propRAng: 0.6 * turn, noBeltKey: !clipped, armL: AR.hipL } as FigOpts, { scale: HSC })],
    subj: HERO, focus: [1.5, 0.4, -1.6], ctl: CTL16(f), qa: { tags: [{ name: "brass key", pos: clipped ? hip : T, size: 0.08 }] } } as Act;
};
lens(1110, DOF_MS);

// ================================================= S21 (1179-1248) move "...and his switch slides over like butter.": he stands and throws the
// lever with one finger; the points slide over smoothly; a stick of butter melts on the warm rail beside them.
const H21 = H20;
const c21 = frameOn(HDm(HERO, H20, 0.88), -15, 0.2, 60, 52, 0.5, 0.42);
SHOT_CAMS[21] = () => [K(1179, F(() => c21, 1225, 0.0012), 46)];
SHOT_ACTS[21] = (f, s) => {
  const fc = faceAt(21, s, f, H21, [1.2, 1.2, -2.0]), up = sm(f, 1180, 1190), push = sm(f, 1194, 1210);
  const grip: V3 = [1.24 + 0.16 * push, 1.1 - 0.22 * push, -1.94];
  const o = flow(f, [[1179, { expr: "smug", facing: fc, tilt: 3 }], [1214, { expr: "smile_closed", facing: fc, tilt: 5 }, 8]]);
  return { cast: [C(HERO, H21, { ...o, mode: up < 0.5 ? "kneel" : "stand", kneelK: 0.95 * (1 - up), armR: f >= 1191 ? armTo(21, s, f, H21, grip, 1, fc, HSC, "stand", 10, 95) : AR.hipR, armRFront: true, armL: AR.hipL } as FigOpts, { scale: HSC })], subj: HERO, focus: HD(HERO, H21, HSC), ctl: CTL16(f),
    qa: { tags: [{ name: "brass key", pos: [H21[0], lerp(0.36, 0.5, up), H21[2]] as V3, size: 0.08 }] },
    fx: steam("but21", [RP.SW7 + 1.8, RAIL_Y + 0.04, -0.72], f, 30, 0.35) };
};
lens(1179, DOF_FS);

// ================================================= S22 (1248-1302) move "You see, a switch is two skinny rails that slide sideways": steep
// over the switch: the two skinny point rails slide sideways together like scissors, and back.
const c22 = cam3([0.55, 2.3, 2.0], [1.9, 0.35, -0.75], 48);
SHOT_CAMS[22] = () => [K(1248, F(() => c22, 1300, 0.0012), 52)];
SHOT_ACTS[22] = (f, s) => ({ cast: [C(HERO, H21, { expr: "smile_closed", facing: faceAt(22, s, f, H21, [2.6, 0.3, 0]), armR: AR.hipR, armL: AR.hipL } as FigOpts, { scale: HSC })], subj: null, focus: [2.6, 0.3, 0], ctl: CTL16(f),
  qa: { tags: [{ name: "brass key", pos: [H21[0], 0.5, H21[2]] as V3, size: 0.08 }] } } as Act);
lens(1248, DOF_MS);

// ================================================= S23 (1302-1374) move "...to steer a locomotive,": low beside the points: the morning
// commuter's front wheel rolls in and the point rail steers its flange onto the other track; the camera follows the wheel.
const c23a = cam3([-3.5, 1.2, 7.0], [2.0, 0.8, 0.0], 46), c23b = cam3([0.0, 1.2, 7.2], [4.5, 0.8, 0.2], 46);   // back off the track: the whole commuter side, its wheel and the points
SHOT_CAMS[23] = () => [K(1302, PAN(glideTo(stillC(c23a), 1310, F(() => c23b, 1374, 0.0012), 1374), [[1349, 5, 8]]), 1, true)];
SHOT_ACTS[23] = (f) => {
  const k = CTL16(f), eng: V3 = [(k.comX ?? 0) + 7.0, RAIL_Y + 1.39, 0.6];
  const leg = sitLegFor(CASTS_T["rengineer"] as Look, 0.6 / 0.9);
  return { cast: [C("rengineer", eng, { expr: "smile", facing: 1, mode: "sit", sitLeg: leg } as FigOpts, { scale: 0.9 })], subj: null, focus: [2.5, 0.5, 0.6], ctl: k,
    qa: { seats: [{ name: "commuter seat", top: eng[1] + 0.61, min: [eng[0] - 0.3, eng[2] - 0.3] as [number, number], max: [eng[0] + 0.3, eng[2] + 0.3] as [number, number] }] } } as Act;
};
lens(1302, DOF_MS);

// ================================================= S24 (1374-1425) dissolve "...and ice jams them.": the same steep view at the boss's switch:
// a brick of ice wedges his points apart in the dawn light.
const c24 = cam3([-22.2, 1.7, 2.8], [-23.5, 0.35, 0.45], 40);
SHOT_CAMS[24] = () => [K(1374, F(() => c24, 1374, 0.0018), 1, true)];
SHOT_ACTS[24] = (f) => ({ cast: [], subj: null, focus: [-23.6, 0.3, 0.6], ctl: { ...CTL16(f), drift8: 0.3 } as Ctl });   // the crew dug the rails out at six: the ice in the gap reads
lens(1374, DOF_MS);

// ================================================= S25 (1425-1500) dissolve "Ever tried closing a car door with ice in the frame?": by the
// office, the boss slams his frosted pickup door with both hands; it bounces right back open; he grabs it again, red-faced.
const B25: V3 = [-4.55, 0, -6.6];
const c25 = cam3([-4.1, 1.55, -2.6], [-4.6, 1.3, -6.9], 52);
SHOT_CAMS[25] = () => [K(1425, PAN(F(() => c25, 1425, 0.0014), [[1457, 5, 8]]), 1, true)];
SHOT_ACTS[25] = (f, s) => {
  const fc = faceAt(25, s, f, B25, [-4.9, 1.2, -7.6]), slam = bump((f - 1434) / 14) + bump((f - 1470) / 12);
  const o = flow(f, [[1425, { expr: "tache", facing: fc }], [1436, { expr: "strain", facing: fc, tilt: 6 }, 4], [1452, { expr: "aghast", facing: fc, tilt: -4 }, 4], [1466, { expr: "fury", facing: fc, tilt: 8 }, 4]]);
  return { cast: [C(BOSS, B25, { ...o, armR: [[-14, 10 - 14 * slam], [-40, 4 - 10 * slam]] as A2, armL: [[-28, 12 - 14 * slam], [-52, 8 - 10 * slam]] as A2, armRFront: true, armLFront: true, shake: 0.3 * sm(f, 1460, 1480), phase: f / 5 } as FigOpts, { scale: BSC })],
    subj: BOSS, focus: HD(BOSS, B25, BSC), ctl: CTL16(f) };
};
lens(1425, DOF_FS);

// ================================================= S26 (1500-1539) CUT "It bounces right back.": he slams harder; the door bounces back so
// hard it spins him round and knocks his hat off.
const c26 = frameOn(HDm(BOSS, [-4.55, 0, -6.6], 1.12), 5, 0.38, 50, 42, 0.05, 0.42);
SHOT_CAMS[26] = () => [K(1500, F(() => c26, 1500, 0.003, [[1504, 0.01, 6]]), 1, true)];
SHOT_ACTS[26] = (f, s) => {
  const spin = sm(f, 1503, 1513), fc0 = faceAt(26, s, f, B25, [-4.9, 1.2, -7.6]);
  return { cast: [C(BOSS, B25, { expr: f < 1506 ? "strain" : "dazed", facing: spin < 0.5 ? fc0 : -fc0, back: spin > 0.25 && spin < 0.75, hatLift: 0.9 * sm(f, 1505, 1520), tilt: -10 * bump((f - 1505) / 20), armR: ARMS.wideR, armL: ARMS.wideL } as FigOpts, { scale: BSC })],
    subj: BOSS, focus: HD(BOSS, B25, BSC), ctl: CTL16(f) };
};
lens(1500, DOF_CU);

// ================================================= S27 (1539-1644) move "Railroads really light burners like these beside their switches
// every deep freeze.": crane up over the yard at dawn: the hero's line of fire; higher, every switch of the city junction burning.
const c27a = cam3([-6, 10, 12], [2, 0, -1], 54), c27b = cam3([-10, 22, 24], [30, 0, -2], 52);
SHOT_CAMS[27] = () => [K(1539, glideTo(stillC(c27a), 1542, stillC(c27b), 1644), 1, true)];
SHOT_ACTS[27] = (f, s) => {
  const fc = faceAt(27, s, f, H21, [0, 1, 0]);
  return { cast: [C(HERO, [0.6, 0, -2.3], { expr: "smug", facing: fc, propR: "steamCup", armR: [[20, 6], [18, -16]] as A2, armRFront: true, armL: AR.hipL } as FigOpts, { scale: HSC })], subj: null, focus: [10, 0, 0], ctl: CTL16(f) };
};
lens(1539, DOF_WS);

// ================================================= S28 (1644-1698) dissolve "Then the boss's own snowplow locomotive": low by the boss's frozen
// switch: his yellow snowplow locomotive rumbles toward it throwing a wall of snow, its driver in the cab; the short worker dives out
// of the way.
const H28: V3 = [-23.0, 0, 2.3];
const c28 = cam3([-14.5, 0.9, 1.7], [-30, 1.5, 0.9], 50);
const plowDriver = (id: number, s: SetDef, f: number, o: P = {}): CastPlace => {
  const p = plowAt(f), seat = plowLocal(p, [-4.4, RAIL_Y + 1.39, 0.7]), fc = faceAt(id, s, f, seat, plowLocal(p, [6, 2.5, 0]));
  const sc = 0.9, leg = sitLegFor(CASTS_T[DRV] as Look, 0.6 / sc);
  return C(DRV, seat, { expr: "whistle", facing: fc, mode: "sit", sitLeg: leg, armR: [[26, 10], [44, 4]] as A2, armL: [[-10, 14], [18, 8]] as A2, armRFront: true, armLFront: true, headTilt: 3 * Math.sin(f * 0.3), ...o } as FigOpts, { scale: sc });
};
const plowSeatQ = (f: number) => { const p = plowAt(f), st = plowLocal(p, [-4.4, RAIL_Y + 1.39 + 0.61, 0.7]); return [{ name: "plow seat", top: st[1], min: [st[0] - 0.3, st[2] - 0.3], max: [st[0] + 0.3, st[2] + 0.3] }]; };
SHOT_CAMS[28] = () => [K(1644, PAN(F(() => c28, 1644, 0.0022), [[1682, 5, 8]]), 1, true)];
SHOT_ACTS[28] = (f, s) => {
  const fc = faceAt(28, s, f, H28, [-40, 1, 0]), dive = sm(f, 1676, 1690);
  return { cast: [C(W2, [H28[0] + 0.9 * dive, 0, H28[2] + 0.8 * dive], { expr: f < 1672 ? "stare" : "shock", facing: fc, mode: f >= 1676 ? "air" : "stand", lift: 0.3 * bump((f - 1676) / 14), armR: ARMS.upR, armL: ARMS.upL, tilt: 18 * dive } as FigOpts, { scale: 0.94 }), plowDriver(28, s, f)],
    subj: W2, focus: [-28, 1.5, 0], ctl: CTL16(f), qa: { seats: plowSeatQ(f) } } as Act;
};
lens(1644, DOF_WS);

// ================================================= S29 (1698-1734) CUT "...rumbles into his frozen switch.": the boss's eye line out of his
// office window: his yellow snowplow charges down the track at his frozen switch, a wall of snow off its blade.
const c29 = cam3([-12.25, 2.75, -11.25], [-30, 1.0, 0], 46);
SHOT_CAMS[29] = () => [K(1698, F(() => c29, 1698, 0.0016), 1, true)];
SHOT_ACTS[29] = (f, s) => ({ cast: [plowDriver(29, s, f)], subj: null, focus: [-30, 1.2, 0], ctl: CTL16(f), qa: { seats: plowSeatQ(f) } } as Act);
lens(1698, DOF_WS, 1);

// ================================================= S30 (1734-1770) CUT "...his frozen switch.": the boss in his office window, mug raised,
// smug, watching his plow come.
const c30 = frameOn(HDm(BOSS, [-12.1, 1.0, -11.4], 1.12), 14, 0.34, 50, 46, 0.1, 0.42);
SHOT_CAMS[30] = () => [K(1734, F(() => c30, 1734, 0.0025), 1, true)];
SHOT_ACTS[30] = (f, s) => {
  const fc = faceAt(30, s, f, BOSS_WIN, [-24, 2, 0]);
  return { cast: [C(BOSS, BOSS_WIN, { expr: "tacheUp", facing: fc, armR: [[20, 4 - 8 * sm(f, 1740, 1752)], [18, -18 - 16 * sm(f, 1740, 1752)]] as A2, armRFront: true, propR: "teaMug", armL: AR.hipL } as FigOpts, { scale: BSC })],
    subj: BOSS, focus: HD(BOSS, BOSS_WIN, BSC), ctl: CTL16(f), fx: steam("mug30", [BOSS_WIN[0] + 0.35, 3.0, BOSS_WIN[2] + 0.15], f, 30, 0.45) };
};
lens(1734, DOF_MS);

// ================================================= S31 (1770-1854) CUT "The front wheels go left, the back wheels go right,": low beside the
// switch: the front truck takes the siding, the rear truck the straight track: the locomotive jackknifes in a fan of sparks.
const c31a = cam3([-31.0, 7.0, 10.0], [-23.0, 0.5, -1.0], 54), c31b = cam3([-22.0, 8.5, 9.5], [-19.0, 1.0, -3.5], 54);   // from the south-west: both trucks, then the slide toward the office   // high enough to see both trucks split
SHOT_CAMS[31] = () => [K(1770, glideTo(stillC(c31a), 1776, stillC(c31b), 1852), 1, true)];
SHOT_ACTS[31] = (f, s) => ({ cast: [plowDriver(31, s, f, { expr: f < 1800 ? "whistle" : "aghast" }), C(BOSS, BOSS_WIN, { expr: f < 1812 ? "tacheUp" : "aghast", facing: faceAt(31, s, f, BOSS_WIN, [-20, 2, 0]), armR: [[20, -4], [18, -30]] as A2, armRFront: true, propR: "teaMug", armL: AR.hipL } as FigOpts, { scale: BSC })], subj: null, focus: [-23, 1, 0], ctl: CTL16(f), qa: { seats: plowSeatQ(f) } } as Act);
lens(1770, DOF_WS);

// ================================================= S32 (1854-1947) ride "...and it slides sideways into his office.": wide: the locomotive
// slides sideways across the yard and its nose bursts the office front: bricks and papers fly; the blast pops the boss out of his
// window and he lands sitting on his own plow's hood, dazed, still holding his empty mug; the camera pushes in on him.
const HOOD_TOP = RAIL_Y + 3.69, HOODL: V3 = [4.4, HOOD_TOP - 0.51, 0.0];
const hoodAt = (f: number): V3 => plowLocal(plowAt(f), HOODL);
const bossHead32 = HDm(BOSS, hoodAt(1947), BSC, { mode: "sit", sitLeg: bossLegs } as P);
const c32b = cam3([-14.0, 10.0, 9.0], [-12.0, 2.5, -9.5], 54);   // high from the south: over the hood into the window; the nose bursts the office's east end   // south-west of the office: the window, the plow slanting across to the right, its nose bursting the east end
const c32d = ((): V3 => { const d = [c32b.pos[0] - bossHead32[0], c32b.pos[1] - bossHead32[1], c32b.pos[2] - bossHead32[2]], L = Math.hypot(d[0], d[1], d[2]); return [bossHead32[0] + d[0] / L * 8.0, bossHead32[1] + d[1] / L * 8.0, bossHead32[2] + d[2] / L * 8.0]; })();
const c32c = cam3(c32d, bossHead32, 50);   // 7.2 m off his head along the line back to the wide
SHOT_CAMS[32] = () => [K(1854, glideTo(stillC(c31b), 1854, F(() => c32b, 1900, 0.001, [[1905, 0.008, 7]]), 1900), 1, true), K(1909, F(() => c32c, 1946, 0.0008), 37)];
SHOT_ACTS[32] = (f, s) => {
  const fly = sm(f, 1905, 1927), H = hoodAt(f), P: V3 = [lerp(BOSS_WIN[0], H[0], fly), lerp(BOSS_WIN[1], H[1], fly) + 0.8 * Math.sin(Math.PI * fly), lerp(BOSS_WIN[2], H[2], fly)];
  const fc = faceAt(32, s, f, P, [-8, 3, 6]), sat = fly >= 0.98;
  const boss = f < 1905 ? C(BOSS, BOSS_WIN, { expr: f < 1880 ? "tacheUp" : "aghast", facing: faceAt(32, s, f, BOSS_WIN, [-16, 2, -6]), armR: [[20, -4], [18, -30]] as A2, armRFront: true, propR: "teaMug", armL: AR.hipL, sweat: f >= 1880 ? 1 : 0 } as FigOpts, { scale: BSC })
    : C(BOSS, sat ? H : P, { expr: f < 1927 ? "shock" : "dazed", facing: fc, mode: sat ? "sit" : "air", sitLeg: bossLegs, tilt: sat ? -6 * bump((f - 1927) / 10) : -20 * Math.sin(Math.PI * fly), armR: [[20, -4], [18, -24]] as A2, armRFront: true, propR: "teaMug", armL: sat ? AR.hipL : ARMS.upL, hatLift: 0.5 * bump((f - 1905) / 20) } as FigOpts, { scale: BSC });
  const seat = [{ name: "plow hood", top: HOOD_TOP, min: [H[0] - 0.35, H[2] - 0.35] as [number, number], max: [H[0] + 0.35, H[2] + 0.35] as [number, number] }];
  return { cast: [boss, plowDriver(32, s, f, { expr: f < 1905 ? "aghast" : "dazed" })], subj: f < 1905 ? null : BOSS, focus: f < 1912 ? [-14, 1.8, -10] : bossHead32, ctl: CTL16(f), fx: [...(f >= 1928 ? dizzy(HDm(BOSS, H, BSC, { mode: "sit", sitLeg: bossLegs } as P), f) : []),
      ...(f >= 1905 && f < 1930 ? Array.from({ length: 6 }, (_, i) => { const a = (f - 1905) / 25, nose = plowLocal(plowAt(f), [7.2, 1.6, 0]), ang = i * 1.05;   // the dust and brick cloud where the nose bursts the wall
        return dustCard("hit32" + i, [nose[0] + Math.cos(ang) * (0.4 + 2.2 * a), nose[1] + 0.3 * i + 1.6 * a, nose[2] + Math.sin(ang) * (0.3 + 1.2 * a) + 0.6], 1.2 + 1.8 * a, 0.7 * (1 - a) ** 1.3, i + 1); }) : [])],
    qa: { seats: [...SEATS16, ...plowSeatQ(f), ...seat] } } as Act;
};
lens(1854, DOF_WS); lens(1930, DOF_MS, 16);

// ================================================= breath: everyone outdoors puffs a little cloud of breath (-22 F) every ~1.3 s; people indoors
// (the boss behind his window) or up in the cab are skipped. Added on top of each shot's own fx.
const BREATH_IDS = [1, 2, 3, 6, 7, 9, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 25, 26, 28];
for (const id of BREATH_IDS) {
  const base = SHOT_ACTS[id];
  SHOT_ACTS[id] = (f, s) => {
    const a = base(f, s), fx = [...(a.fx ?? [])], c = camAt(id, s, f), dx = c.look[0] - c.pos[0], dz = c.look[2] - c.pos[2], L = Math.hypot(dx, dz) || 1;
    a.cast.slice(0, 4).forEach((q, i) => {
      const o = (q.o ?? {}) as FigOpts & P, sc = (q as { scale?: number }).scale ?? 1;
      if (q.pos[1] > 0.5 || o.mode === "lie" || o.mode === "air") return;
      const h = HDm(q.who, q.pos as V3, sc, o), side = (o.facing ?? 1) >= 0 ? 1 : -1;
      fx.push(...steam("br" + id + "_" + i, [h[0] - (dz / L) * 0.16 * sc * side, h[1] - 0.09 * sc, h[2] + (dx / L) * 0.16 * sc * side], f, 40, 0.32, i * 13 + id * 7));
    });
    return { ...a, fx };
  };
}
