// Timeline of "Why Beach Drivers Head for the Waves" (p17, 2026-12-01, master prompt v36). One set (tide), four places.
import { getInputProps } from "remotion";
import type { LightName } from "./lights";
export const FPS = 30;
export const TOTAL = 1968; // story frames (65.6 s; the voice ends at 64.68 s on "submarine", the final hit lands on it)
/** re-voiced Nov 25 (v30 3.22: no word endings cut): output frame -> story frame through remap.json (a smooth least-squares
 *  map through the shared word starts; the dropped phrase is skipped at the hard cut that already sat there) */
export const WARP = 1, TOTAL_REAL = 1968;
export const storyF = (n: number) => Math.max(0, Math.min(1967, Math.floor(n)));
export const D0 = 0; // build.ts legacy import
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const T = (f: number) => f / FPS;

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; set: string; light: LightName; name: string };
const S = (id: number, a: number, b: number, set: string, light: LightName, name: string): ShotDef => ({ id, a, b, set, light, name });
const STORY_MAIN: ShotDef[] = [
  S(1, 0, 66, "tide", "tideAft", "1 0.0 0.0 already rolling: through the open side window the old man hauls the wheel toward"),
  S(2, 66, 132, "tide", "tideAft", "2 2.2 2.2 the camera cranes up and back off the cab: the little teal truck bounces down th"),
  S(3, 132, 222, "tide", "tideAft", "3 4.4 4.4 the big guy leans out of his giant chrome pickup's window, arm out, pointing dow"),
  S(4, 222, 300, "tide", "tideAft", "4 7.4 7.4 the chrome truck roars up the soft sand with three other trucks in a convoy, san"),
  S(5, 300, 372, "tide", "tideAft", "5 10.0 10.0 in his cab, 3/4 from the passenger side, he doesn't look up; he pats the brass"),
  S(6, 372, 426, "tide", "tideAft", "6 12.4 12.4 the camera pulls out through the windshield: the truck turns and rolls along t"),
  S(7, 426, 477, "tide", "tideAft", "7 14.2 14.2 on the dune the buddies and the crowd point down the beach and laugh"),
  S(8, 477, 528, "tide", "tideAft", "8 15.9 15.9 the second buddy holds up a cooler lid with SUBMARINE scrawled on it in marker"),
  S(9, 528, 624, "tide", "tideAft", "9 17.6 17.6 the big guy stands on his running board and cups his hands"),
  S(10, 624, 660, "tide", "tideAft", "10 20.8 20.8 low by the water: a wave twice as tall as the truck curls over it"),
  S(11, 660, 693, "tide", "tideAft", "11 22.0 22.0 inside, the windshield is solid foam; the old man calmly flicks the wipers on"),
  S(12, 693, 765, "tide", "tideAft", "12 23.1 23.1 the camera pulls out through the windshield as the foam slides back off the b"),
  S(13, 765, 828, "tide", "tideAft", "13 25.5 25.5 in his cab the big guy's jaw drops, sunglasses sliding"),
  S(14, 828, 909, "tide", "tideAft", "14 27.6 27.6 low beside the giant rear tire as it spins"),
  S(15, 909, 969, "tide", "tideAft", "15 30.3 30.3 low insert: the giant tire sunk to its rim in dry sand"),
  S(16, 969, 1023, "tide", "tideAft", "16 32.3 32.3 buried to the axles; the buddies dig with a frisbee and a cooler lid, sand fl"),
  S(17, 1023, 1125, "tide", "tideAft", "17 34.1 34.1 high: the chrome truck lies on its belly in the sand like a beached whale"),
  S(18, 1125, 1197, "tide", "tideAft", "18 37.5 37.5 at the far end of the beach the teal truck rolls along a narrowing strip of d"),
  S(19, 1197, 1263, "tide", "tideAft", "19 39.9 39.9 the truck climbs the ramp; the old man tips his bucket hat to the ranger"),
  S(20, 1263, 1326, "tide", "tideAft", "20 42.1 42.1 a slice cut through the beach under the chrome truck: the tire sits deep in l"),
  S(21, 1326, 1392, "tide", "tideAft", "21 44.2 44.2 grains big as marbles roll out from under the tread like ball bearings as the"),
  S(22, 1392, 1458, "tide", "tideAft", "22 46.4 46.4 the camera glides along the slice down the beach to the wet strip: the old tr"),
  S(23, 1458, 1515, "tide", "tideAft", "23 48.6 48.6 tiny bridges of water stretch between the grains like threads of glass"),
  S(24, 1515, 1584, "tide", "tideAft", "24 50.5 50.5 by the stuck truck the kid flips his bucket of dry sand"),
  S(25, 1584, 1689, "tide", "tideAft", "25 52.8 52.8 he scoops dark wet sand from the foam edge and packs the bucket"),
  S(26, 1689, 1755, "tide", "tideAft", "26 56.3 56.3 at the top of the ramp the ranger taps his sign with his megaphone"),
  S(27, 1755, 1821, "tide", "tideAft", "27 58.5 58.5 from the top of the ramp the whole beach: the water is up to the dunes"),
  S(28, 1821, 1884, "tide", "tideAft", "28 60.7 60.7 a big wave rears up behind the chrome truck"),
  S(29, 1884, 1968, "tide", "tideAft", "29 62.8 62.8 the wave rolls right over the chrome roof"),
];
/** v34 kit test (inputProps.testScene): a 330-frame scene built natively with the v34 architecture (one act per scene, a
 *  planted-feet walk, a two-handed carry, people sitting ON seats) to run every gate on new code */
export const TEST_SCENE = !!(getInputProps() as { testScene?: boolean }).testScene;
/** v34.1 sit/hold test (inputProps.carTest): Rick's three ways to show a driver, a passing car with its driver, and people
 *  sitting on a bench, a plastic chair and a picnic table (board CB1), each checked by previz_guard before a still is rendered */
export const CAR_TEST = !!(getInputProps() as { carTest?: boolean }).carTest;
const CAR_SHOTS: ShotDef[] = [
  S(201, 0, 60, "cartest", "road", "C1 the driver through the side window: door below the chest, hands on the wheel"),
  S(202, 60, 120, "cartest", "road", "C2 the driver through the windshield: dashboard and wheel in front of the chest"),
  S(203, 120, 180, "cartest", "road", "C3 inside the cabin from the passenger side: on the seat, hands on the wheel, a foot on the pedal"),
  S(204, 180, 240, "cartest", "road", "C4 a car drives past with its driver"),
  S(205, 240, 300, "cartest", "road", "C5 on the bench, front view, hands on the seat edge"),
  S(206, 300, 330, "cartest", "road", "C6 on the plastic chair, profile, an arm on the armrest"),
  S(207, 330, 360, "cartest", "road", "C7 at the picnic table, hands on the table"),
];
export const STORY_SHOTS: ShotDef[] = CAR_TEST ? CAR_SHOTS : TEST_SCENE ? [
  S(101, 0, 150, "bistro", "bsDin", "T1 the waiter carries the dessert from the kitchen door to the critic's table"),
  S(102, 150, 240, "bistro", "bsDin", "T2 he sets it down on the table; the critic stares at it"),
  S(103, 240, 330, "bistro", "bsKit", "T3 dissolve: the head chef sits on a stool in the kitchen with a mug"),
] : STORY_MAIN;
/** preview mode (style lock / set building): inputProps { preview: { set, light, cam?, pos?, look?, fov?, t?, ctl?, cast? } } */
export type PreviewCast = { who: string; mark?: string; pos?: V3; o?: Record<string, unknown>; scale?: number };
export type Preview = { set: string; light: LightName; cam?: string; pos?: V3; look?: V3; fov?: number; t?: number; ctl?: Record<string, number>; cast?: PreviewCast[]; cInf?: number; focus?: V3 };
export const PREVIEW = (getInputProps() as { preview?: Preview }).preview;
/** test renders: inputProps { only: [ids] } builds only those shots' sets (frames stay absolute) */
const ONLY = (getInputProps() as { only?: number[] }).only;
export const SHOTS: ShotDef[] = PREVIEW ? [S(1, 0, TOTAL, PREVIEW.set, PREVIEW.light, "preview")] : ONLY ? STORY_SHOTS.filter((s) => ONLY.includes(s.id)) : STORY_SHOTS;
/** crossfades (frames) where the place or time changes (6-8 f dissolves, measured) */
export const XFADE: Record<number, number> = (getInputProps() as { testScene?: boolean }).testScene ? { 103: 6 } : {4: 6, 5: 6, 7: 6, 8: 6, 9: 6, 12: 6, 13: 6, 15: 6, 16: 6, 17: 6, 18: 6, 19: 6, 20: 6, 21: 6, 22: 6, 23: 6, 24: 6, 26: 6, 27: 6, 28: 6};   // p17 plan: 6-frame dissolves at every place / time change (plan_check P3)
export const FLASH_AT = -1000; // no flash in this video
/** light dips (v10.10 rule 7: no crossfade between places with people in them): the frame floods with the light's
 *  colour for ~4 frames, the cut happens under the flood, then it clears over ~6 frames. [shot id] -> colour */
export const DIPS: Record<number, string> = {};
const DIP_K = [0.25, 0.55, 0.8, 0.92, 0.92, 0.78, 0.55, 0.32, 0.15, 0.05]; // from s.a-4 .. s.a+5
export const dipAt = (f: number): { col: string; k: number } | null => {
  for (const s of SHOTS) { const c = DIPS[s.id]; if (c && f >= s.a - 4 && f < s.a + 6) return { col: c, k: DIP_K[Math.round(f - (s.a - 4))] ?? 0 }; }
  return null;
};
export const STORY_BY_ID = (id: number) => SHOTS.find((s) => s.id === id) ?? SHOTS[0];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    const prev = SHOTS[SHOTS.indexOf(s) - 1];
    if (x && prev && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: prev.id, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera machinery ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Shot = Partial<Cam> & { pos: V3; look: V3 };
export type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
export const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
/** push-in factor since f0: subject grows ~rate per frame; `punch` raises it (8 f soft edges) for n frames */
export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
export const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// impact kicks: offset flips sign every frame, decays to 0 in 7 f (t in seconds, gain)
export const KICKS: [number, number][] = [];
/** r12 (v14 6.5: the sun stays fixed within a shot): per scene id, the frame whose camera sets the sun direction (default: the scene's first frame) */
export const SUN_REF: Record<number, number> = {};
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) { const n = Math.floor((t - t0) * FPS + 1e-6); if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5; }
  return a;
};
export const applyKick = (c: Cam, t: number): Cam => {
  const a = kickAt(t); if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens (filled by cams.ts) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
export const dofAt = (f: number) => {
  if (PREVIEW) return { cInf: PREVIEW.cInf ?? 10, focus: (PREVIEW.focus ? () => PREVIEW.focus as V3 : undefined) as undefined | ((f: number) => V3) };
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
