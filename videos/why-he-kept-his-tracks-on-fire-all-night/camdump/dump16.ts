// p16 dump (rail yard video), from dump_previz_template.ts — render-free scene dump for kit/previz_guard.py and kit/rule_audit.py (every frame).
// Copy into <project>/camdump/, fix the imports and the four TODO blocks for your video, then:
//   npx esbuild dump_previz.ts --bundle --platform=node --format=esm --alias:remotion=./stub_remotion.js --outfile=dump.mjs
//   node dump.mjs 1 > frames.jsonl 2> clear.txt
//   python3 kit/previz_guard.py frames.jsonl plan.json --solids solids.json
// stub_remotion.js exports no-op staticFile, delayRender, continueRender, getInputProps, useCurrentFrame, useVideoConfig,
// interpolate, Easing, Internals. The dump must use THE SAME functions the renderer uses (camFor, the scene acts, dofAt),
// never a copy, or it checks a different video.
import { camFor } from "../app/src/videos/ice/cams";
import { strideM, seatHeight, headOf } from "../app/src/videos/ice/fig";
import { CAST } from "../app/src/videos/ice/casts";          // TODO: your video folder
import { SHOT_ACTS, REACH_LOG, AIM_STATS } from "../app/src/videos/ice/shots";
import { STORY_SHOTS, dofAt, TOTAL } from "../app/src/videos/ice/story";

const S = { cams: {}, marks: {} } as never;
const step = Number(process.argv[2] ?? 1);                       // 1 = every frame (seams need every frame)
const DOF_MAX = 7;                                               // your strongest DOF value (insert) -> blur 1.0

// TODO 1: head-centre height above the card's feet for each character and pose, MEASURED on a preview still
// (the Alaska video: a standing kid 1.28 m, a seated adult 0.90 m, a standing adult 1.36 m). Guessing these breaks G5/G6.
const headY = (_who: string, mode?: string) => (mode === "sit" ? 0.9 : 1.36);
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
const HEAD_W = 0.44;                                             // head width in metres as drawn

// TODO 2: the plan id for each code shot id (plan.json uses "S1", "S2", ...)
const planId = (id: number) => "S" + id;

// the plan's role "crew" resolves to ONE named crewman per shot (the others are crew#n)
const MAIN_CREW: Record<number, string> = { 1: "rcrew2", 16: "rcrew1", 18: "rcrew1", 2: "rcrew2", 9: "rcrew1", 12: "rcrew2", 13: "rcrew2", 14: "rcrew2", 15: "rcrew2", 17: "rcrew1", 19: "rcrew1", 28: "rcrew2" };
const nm16 = (w: string, id: number) => /^rcrew\d$/.test(w) ? (w === MAIN_CREW[id] ? "crew" : "crew#" + w.slice(5)) : w === "rhero" ? "hero" : w === "rboss" ? "boss" : w === "rdriver" ? "driver" : w === "rengineer" ? "engineer" : w;
const END = Math.min(TOTAL, STORY_SHOTS[STORY_SHOTS.length - 1].b);   // a shorter test timeline ends with its last shot
for (let f = 0; f < END; f += step) {
  const sh = STORY_SHOTS.find((s) => s.a <= f && f < s.b)!;
  const c = camFor(sh.id, f, S);
  const a = SHOT_ACTS[sh.id](f, S);
  const k = (a.ctl ?? {}) as Record<string, number>;
  const d = dofAt(f);
  const focusPt = d.focus ? d.focus(f) : null;
  const focus = focusPt ? Math.hypot(focusPt[0] - c.pos[0], focusPt[1] - c.pos[1], focusPt[2] - c.pos[2]) : null;

  // TODO 3: every story object the script names AND everything that can pass in front of a face (props in hands, food,
  // flames, smoke puffs, signs), with centre and rough width in metres. Leave an object out while it is hidden.
  const tags: { name: string; pos: number[]; size: number; fx?: boolean }[] = [];   // fx: true for flames/smoke/splashes (they may start and stop on screen; G3c checks props for pops)
  // p16 tags: held props at the hand, the story objects of each place (positions from the act's ctl), fx while they play
  const PROP: Record<string, string> = { steamCup: "coffee", dripTorch: "match", match: "match", paintBrush: "paintbrush", ketchup: "ketchup", walkie: "radio", teaMug: "mug", broom: "brooms", roller: "paint roller", shovel: "shovel", lantern: "lantern" };
  for (const q of a.cast) { const o = (q.o ?? {}) as { propR?: string; propL?: string }; for (const pr of [o.propR, o.propL]) if (pr && pr !== "pen" && pr !== "loopKey") tags.push({ name: PROP[pr] ?? pr, pos: [q.pos[0], q.pos[1] + 1.0 * ((q as { scale?: number }).scale ?? 1), q.pos[2]], size: 0.18 }); }
  const id = sh.id, T = (name: string, pos: number[], size: number, fx = false, vehicle = false) => tags.push({ name, pos, size, ...(fx ? { fx } : {}), ...(vehicle ? { vehicle } : {}) } as never);
  const front = k.f7front ?? -99, gust = k.f7gust ?? -99, west = k.f7west ?? -99;
  // one tag per name (the guard reads the first of a name): for long things, the point nearest the camera's aim
  const best = (name: string, cands: number[][], size: number, fx = false) => { let b = cands[0], bd = 1e9; for (const p of cands) { const d = Math.hypot(p[0] - c.look[0], p[2] - c.look[2]); if (d < bd) { bd = d; b = p; } } T(name, b, size, fx); };
  // long things (a pipe, a track, a burner line, a window): the point of the segment nearest the camera's aim, so the tag
  // glides with the camera instead of hopping between sample points
  const fw = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], fl = Math.hypot(fw[0], fw[1], fw[2]) || 1; for (let i = 0; i < 3; i++) fw[i] /= fl;
  const rt = [-fw[2], 0, fw[0]], rl = Math.hypot(rt[0], rt[2]) || 1; rt[0] /= rl; rt[2] /= rl;
  const upv = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
  const th = Math.tan((c.fov * Math.PI) / 360), tw = th * 9 / 16;
  const scr = (q: number[]) => { const d = [q[0] - c.pos[0], q[1] - c.pos[1], q[2] - c.pos[2]], z = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2]; if (z < 0.3) return 1e9;
    const x = (d[0] * rt[0] + d[2] * rt[2]) / (z * tw), y = (d[0] * upv[0] + d[1] * upv[1] + d[2] * upv[2]) / (z * th); return x * x + y * y; };
  const along = (name: string, p0: number[], p1: number[], size: number, fx = false) => {
    const L = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]), n = Math.max(2, Math.ceil(L / 0.2)); let best_: number[] | null = null, bd = 1e9;
    for (let i = 0; i <= n; i++) { const t = i / n, q = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t], v = scr(q); if (v < bd) { bd = v; best_ = q; } }
    if (best_) T(name, best_, size, fx); };
  along("gas pipe", [-5.6, 0.24, -1.0], [7.0, 0.24, -1.0], 0.5);
  if (id === 27 && (k.cityFire ?? 0) > 0.3) best("burners", [[Math.max(-5.6, Math.min(7.0, c.look[0])), 0.3, -1.0], [40, 0.4, -3], [54, 0.4, -9], [70, 0.4, -14], [86, 0.4, -4], [102, 0.4, -9]], 4);
  else along("burners", [-5.6, 0.3, -1.0], [7.0, 0.3, -1.0], 0.5);
  if (id === 1 || id === 2) along("railroad tracks", [-70, 0.3, -0.72], [70, 0.3, -0.72], 0.5);
  const gdir = k.gustDir ?? 1, lit0 = Math.max(-5.6, west - 0.05, gdir < 0 ? -99 : gust), lit1 = Math.min(7.0, front, gdir < 0 ? gust : 99);
  if (lit1 > lit0) along("flames", [lit0, 0.45, -0.95], [lit1, 0.45, -0.95], 0.6, true);
  T("coffeepot", [-1.4, 0.55, -1.0], 0.2); T("shed", [4.6, 1.3, -2.75], 0.6); T("HOT DOG STAND sign", [4.4, 2.13, -2.66], 0.5);
  if ((k.dogs ?? 0) > 0.5) T("hot dogs", [3.2, 0.72, -1.06], 0.5);
  T("switch stand", [1.2, 0.7, -2.0], 0.3); T("padlock", [1.32, 0.13, -1.74], 0.1); T("switch lever", [1.25, 1.1, -2.0], 0.2);
  if (c.look[0] > -10) along("switch points", [0.2, 0.3, 0], [5.0, 0.3, 0], 0.4); else along("switch points", [-24.6, 0.3, 0], [-19.8, 0.3, 0], 0.4); best("switches", [[2.6, 0.3, 0], [-9.5, 0.3, 0.4], [-11.3, 0.3, -0.4], [-13.1, 0.3, 0.4], [-14.9, 0.3, -0.4], [45, 0.4, 0], [80, 0.4, 0], [115, 0.4, 0]], 0.4);
  if ((k.butter ?? 0) > 0.5) T("butter", [1.8, 0.36, -0.72], 0.12);
  if ((k.gustK ?? 0) > 0.02 && (k.gustK ?? 0) < 1) T("gust", [Math.max(-6.5, Math.min(7.6, gust)), 0.6, -1.0], 0.8, true);
  if ((k.com ?? 0) > 0.5 && (k.plow ?? 0) < 0.5) { T("locomotive wheel", [(k.comX ?? 0) + 6.95, 0.5, 0.72], 0.5); tags.push({ name: "locomotive", pos: [(k.comX ?? 0) + 7.0, 2.4, 0.6], size: 2, vehicle: true } as never); }
  if (id === 27) T("city", [80, 2, 10], 10);
  // the yard office (always listed)
  const wx = Math.max(-15, Math.min(-11, c.look[0])), wy = Math.max(2.2, Math.min(3.4, c.look[1]));
  void wy; T("office window", [wx, 2.12, -10.98], 0.4); T("window", [wx, 2.12, -10.98], 0.4); T("office", [-13, 3.92, -10.87], 1.0); T("thermometer", [-9.0, 2.2, -10.92], 0.3);
  T("-22 on the thermometer dial", [-9.0, 1.9, -10.92], 0.2); T("pickup truck", [-4.8, 1.0, -8.4], 1.5); T("truck door", [-4.7, 1.2, -7.5], 0.5);
  if ((k.mugDesk ?? 1) > 0.5) T("mug", [-13.8, 1.85, -11.65], 0.12);
  T("radio", [-12.9, 1.95, -13.3], 0.15); along("heaters", [-13.4, 1.35, -13.15], [-11.8, 1.35, -13.15], 0.4);
  // the boss's switch
  along("boss's switch", [-24.6, 0.3, 0], [-21.0, 0.3, 0], 0.5); T("snow", [-22.5, 0.3, 0.4], 0.5); if ((k.broom8 ?? 0) > 0.5) T("broom", [-21.4, 0.8, 1.25], 0.3);
  if ((k.ice8 ?? 0) > 0.3) T("ice", [-23.2, 0.32, 0.64], 0.25);
  if (id === 14 || id === 15) T("pencil", [-23.72, 0.38, 0.64], 0.1);
  if ((k.plow ?? 0) > 0.5) { const yw = k.plYaw ?? 0, fx = Math.cos(yw), fz = -Math.sin(yw), P0 = [k.plX - fx * 7.0, 2.0, k.plZ - fz * 7.0], P1 = [k.plX + fx * 7.0, 2.0, k.plZ + fz * 7.0];
    along("snowplow", P0, P1, 2.5); along("locomotive", P0, P1, 2.5);
    tags.push({ name: "snowplow cab", pos: [k.plX - fx * 4.4, 3.2, k.plZ - fz * 4.4], size: 2.5, vehicle: true } as never);
    T("wheels", [k.plX + fx * 4.75, 0.6, k.plZ + fz * 4.75], 0.8); T("front wheels", [k.plX + fx * 4.75, 0.6, k.plZ + fz * 4.75], 0.8); T("back wheels", [k.plX - fx * 4.75, 0.6, k.plZ - fz * 4.75], 0.8);
    if ((k.spark ?? 0) > 0.5) T("sparks", [k.spX, 0.5, k.spZ], 0.8, true); }
  // TODO 4: MOVING solids as axis-aligned boxes (door leaves, carts, a swinging sign); static walls go in solids.json per place
  const solids: { name: string; min: number[]; max: number[] }[] = [];
  // the office front stands until the plow's nose bursts it (crash), then its chunks are gone
  if ((k.crash ?? 0) < 0.3) for (const w of [{ name: "office wall L", min: [-20.2, 0, -11.25], max: [-15.12, 4.6, -10.95] }, { name: "office wall R", min: [-10.88, 0, -11.25], max: [-7.8, 4.6, -10.95] },
    { name: "office wall under window", min: [-15.12, 0, -11.25], max: [-10.88, 2.08, -10.95] }, { name: "office wall over window", min: [-15.12, 3.52, -11.25], max: [-10.88, 4.6, -10.95] }]) solids.push(w);

  // review r1: a lying card (mode lie, rolled +-90 deg) has its head ~one standing head-height to screen-left (+90) or right (-90)
  // of the mark, just above the mark's height; the card faces the camera (world.ts yaw)
  const headPt = (q: { who: string; pos: number[]; roll?: number; scale?: number }, o: { mode?: string }): number[] => {
    const L = headOf(CAST[q.who], o as never).y * (q.scale ?? 1), roll = q.roll ?? 0;
    if (o.mode !== "lie" || Math.abs(Math.abs(roll) - Math.PI / 2) > 0.2) return [q.pos[0], q.pos[1] + L, q.pos[2]];
    const yaw = Math.atan2(c.pos[0] - q.pos[0], c.pos[2] - q.pos[2]), sg = roll > 0 ? 1 : -1;
    return [q.pos[0] - sg * Math.cos(yaw) * L, q.pos[1] + 0.2, q.pos[2] + sg * Math.sin(yaw) * L];
  };
  const cast = a.cast.map((q) => {
    const o = (q.o ?? {}) as { mode?: string; tilt?: number; headTilt?: number; look?: number; expr?: string; phase?: number; facing?: number };
    // pose: the micro values the life layer moves (deg / -1..1) and the face; previz_guard G3b catches one-frame snaps at seams
    return { who: nm16(q.who, sh.id) + (q.idx && q.idx % 200 ? "#" + (q.idx % 200) : ""), head: headPt(q, o), feet: q.pos, headW: headOf(CAST[q.who], o as never).w * ((q as { scale?: number }).scale ?? 1),
      pose: { tilt: +(o.tilt ?? 0).toFixed(2), headTilt: +(o.headTilt ?? 0).toFixed(2), look: +(o.look ?? 0).toFixed(3), expr: o.expr ?? "",
        seatH: o.mode === "sit" && CAST[q.who] ? +(q.pos[1] + seatHeight(CAST[q.who], o as never) * ((q as { scale?: number }).scale ?? 1)).toFixed(3) : null,
        reach: REACH_LOG.get(f + "|" + q.pos.map((v: number) => v.toFixed(2)).join(",")) ?? null,
        mode: o.mode ?? "stand", mouth: (o as { mouth?: string }).mouth ?? "", phase: +(o.phase ?? 0).toFixed(3), facing: +(o.facing ?? 0).toFixed(2), strideM: CAST[q.who] ? +(strideM(CAST[q.who], o as never) * ((q as { scale?: number }).scale ?? 1)).toFixed(4) : null } };
  });
  // v34.1: an act may declare its own QA objects (a moving vehicle with "vehicle": true, a carried prop, a moving seat)
  const qa = (a as { qa?: { tags?: typeof tags; solids?: typeof solids; seats?: unknown[] } }).qa;
  if (qa?.tags) tags.push(...qa.tags); if (qa?.solids) solids.push(...qa.solids);
  console.log(JSON.stringify({ f, shot: planId(sh.id), subj: a.subj ? nm16(a.subj, sh.id) : undefined, cam: { pos: c.pos, look: c.look, fov: c.fov, focus, blur: Math.min(1, (d.cInf ?? 0) / DOF_MAX) }, cast, tags, solids, ...(qa?.seats ? { seats: qa.seats } : {}) }));
}
console.error("AIM_STATS", JSON.stringify(AIM_STATS));
