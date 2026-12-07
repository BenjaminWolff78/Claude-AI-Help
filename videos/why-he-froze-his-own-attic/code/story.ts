// Timeline of "Why He Froze His Own Attic" (p18, 2026-12-06, master prompt v38). One set (frost), five places.
import { getInputProps } from "remotion";
import type { LightName } from "./lights";
export const FPS = 30;
export const TOTAL = 1880; // story frames (62.7 s; the voice ends at 62.6 s on "pickup", the final hit lands on it at 62.15 s)
/** re-voiced Nov 25 (v30 3.22: no word endings cut): output frame -> story frame through remap.json (a smooth least-squares
 *  map through the shared word starts; the dropped phrase is skipped at the hard cut that already sat there) */
export const WARP = 1, TOTAL_REAL = 1880;
export const storyF = (n: number) => Math.max(0, Math.min(1879, Math.floor(n)));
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
  S(1, 0, 30, "frost", "fzDusk", "1 0.0 0.0 already blasting: the hero stands on a ladder at his gable vent holding the big "),
  S(2, 30, 61, "frost", "fzDusk", "2 1.0 1.0 whip up and over the roofs: a black wall of blizzard rolls over the hills toward"),
  S(3, 61, 88, "frost", "fzDusk", "3 2.0 2.05 the camera dives down onto the fan blasting the frost plume into the vent slats"),
  S(35, 88, 110, "frost", "fzAttic", "35 2.9 2.93 inside the dark attic: the frost plume pours through the slats and spreads over the floor"),
  S(4, 110, 176, "frost", "fzDusk", "4 3.7 3.68 dusk outside again, high by the ladder: the camera looks down at the driveway n"),
  S(5, 176, 214, "frost", "fzKit", "5 5.8 5.85 inside his warm kitchen by the window"),
  S(6, 214, 275, "frost", "fzDusk", "6 7.1 7.12 over the low fence the neighbor in his Hawaiian shirt points his coffee mug up "),
  S(7, 275, 314, "frost", "fzDusk", "7 9.2 9.18 the hero on the ladder turns calmly to the neighbor"),
  S(8, 314, 346, "frost", "fzSlice", "8 10.4 10.45 the hero's house opens as a dollhouse slice: a warm orange living room with a"),
  S(9, 346, 388, "frost", "fzAttic", "9 11.5 11.52 a stack of pink PINK CLOUD rolls under the bulb with a delivery tag 30 ROLLS"),
  S(10, 388, 442, "frost", "fzAttic", "10 12.9 12.92 the hero kneels on the joists and stuffs a pink roll down between them"),
  S(11, 442, 490, "frost", "fzNight", "11 14.7 14.72 night, snow beginning: the hero on his roof flips open the vent cap by the r"),
  S(12, 490, 538, "frost", "fzAttic", "12 16.3 16.32 the hatch in the attic floor: the GALE FORCE fan is shoved up into it"),
  S(13, 538, 589, "frost", "fzAttic", "13 17.9 17.95 the whole attic frosts over, white crawling over every rafter"),
  S(14, 589, 643, "frost", "fzAttic", "14 19.6 19.62 a frozen web in the rafter corner: two spiders in tiny striped scarves"),
  S(15, 643, 733, "frost", "fzMorn", "15 21.4 21.42 morning: the snow stake by the hero's mailbox reads 3 FT, snow up to the 3"),
  S(16, 733, 790, "frost", "fzMorn", "16 24.4 24.42 in the front yard the kids' snowman wears an orange beanie and holds a toy f"),
  S(17, 790, 860, "frost", "fzMorn", "17 26.3 26.32 whip across to the neighbor's house: his roof steams like a kettle"),
  S(18, 860, 930, "frost", "fzMorn", "18 28.7 28.66 the neighbor drops into a lawn chair on his bare driveway, sunglasses on"),
  S(19, 930, 1021, "frost", "fzAtticHot", "19 31.0 31.0 the neighbor's attic glows orange; he wears a straw hat and waters a row of t"),
  S(20, 1021, 1065, "frost", "fzNoon", "20 34.0 34.02 noon: low under the neighbor's gutter, a row of icicles"),
  S(21, 1065, 1119, "frost", "fzNoon", "21 35.5 35.5 the neighbor snaps off an icicle as long as a baseball bat"),
  S(22, 1119, 1196, "frost", "fzAft", "22 37.3 37.3 two o'clock: a curtain of icicles hangs to the ground at the neighbor's door"),
  S(23, 1196, 1244, "frost", "fzKit", "23 39.9 39.85 dinner: the neighbor at his table in his Hawaiian shirt, spoon over a bowl o"),
  S(24, 1244, 1288, "frost", "fzKit", "24 41.3 41.3 close: drips fall from the light into the soup, plink, plink"),
  S(25, 1288, 1382, "frost", "fzSlice", "25 42.9 42.92 the neighbor's house opens as a dollhouse slice, the camera on its kitchen"),
  S(26, 1382, 1480, "frost", "fzSlice", "26 46.0 46.05 one drop of meltwater runs down the warm roof under the snow"),
  S(27, 1480, 1558, "frost", "fzSlice", "27 49.3 49.32 behind the ice dam a pond of water rises"),
  S(28, 1558, 1612, "frost", "fzSunset", "28 51.9 51.92 sunset: the hero walks up to the parked pickup; its hood is bare and steamin"),
  S(29, 1612, 1651, "frost", "fzSunset", "29 53.7 53.72 the hero lifts his hand to the cab roof, still wearing a thick hat of snow"),
  S(30, 1651, 1710, "frost", "fzSunset", "30 55.0 55.02 whip to the hero's house: a builder in a yellow hard hat up a ladder at the "),
  S(31, 1710, 1765, "frost", "fzDusk", "31 57.0 57.0 pull back: the two houses side by side at dusk"),
  S(32, 1765, 1800, "frost", "fzKit3", "32 58.8 58.82 3 a.m.: the wall clock reads 3:00; the neighbor is asleep at his table besid"),
  S(33, 1800, 1846, "frost", "fz3am", "33 60.0 60.0 under the orange streetlight the gutter groans and bends"),
  S(34, 1846, 1880, "frost", "fz3am", "34 61.5 61.52 the rest of the ice dam and the gutter tilt off the roof edge"),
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
export const XFADE: Record<number, number> = (getInputProps() as { testScene?: boolean }).testScene ? { 103: 6 } : {35: 6, 4: 5, 5: 5, 6: 5, 8: 5, 9: 5, 10: 5, 11: 5, 12: 5, 14: 5, 15: 6, 19: 5, 20: 5, 22: 5, 23: 5, 25: 5, 28: 5, 30: 5, 31: 5, 32: 5, 33: 5};   // p18 plan: 5-6 frame dissolves at every place / time change (plan_check P3)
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
