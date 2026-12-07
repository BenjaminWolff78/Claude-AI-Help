// p18 dump ("Why He Froze His Own Attic"), from dump17.ts: render-free scene dump for previz_guard / rule_audit / v36 / v37 checks.
// It uses THE SAME functions the renderer uses (camFor, the shot acts, dofAt) and writes v37reg.json (the craft registries).
import fs from "node:fs";
import { camFor } from "../app/src/videos/ice/cams";
import { strideM, seatHeight, headOf } from "../app/src/videos/ice/fig";
import { CAST } from "../app/src/videos/ice/casts";
import { SHOT_ACTS, REACH_LOG, AIM_STATS, SNAPS, IMPACTS, POPS, SYMS, PUNCHES, KICKS18 } from "../app/src/videos/ice/shots";
import { STORY_SHOTS, dofAt, TOTAL } from "../app/src/videos/ice/story";
import { FZ } from "../app/src/videos/ice/sets/frost";

const S = { cams: {}, marks: {} } as never;
const step = Number(process.argv[2] ?? 1);
const DOF_MAX = 7;
const planId = (id: number) => "S" + id;
const NM: Record<string, string> = { fzHero: "hero", fzNbr: "neighbor", fzNbrS: "neighbor", fzNbrStraw: "neighbor", fzKid: "kid", fzGranny: "granny", fzMail: "mailman", fzBuilder: "builder" };
const nm = (w: string) => NM[w] ?? w;
const PROP: Record<string, [string, number]> = { coffeeCup: ["coffee", 0.14], shovel: ["shovel", 0.5], wcan: ["watering can", 0.4], icicleBat: ["icicles", 0.5], thermoPair: ["thermometers", 0.5], spoon: ["spoon", 0.1], mailbag: ["mail bag", 0.4], teaMug: ["mug", 0.12] };
const END = Math.min(TOTAL, STORY_SHOTS[STORY_SHOTS.length - 1].b);
const SLN = FZ.SLN[0], SLH = FZ.SLH[0];
const SNOWPT: Record<number, number[]> = {};
const ALONG: Record<string, Record<number, number[]>> = {};
const CHAIN = new Set([2, 3, 7, 13, 16, 17, 18, 21, 26, 27, 29, 30, 31]);   // shots entered by a move, whip or ride (no cut or dissolve)
const F0 = Number(process.env.F0 ?? 0), F1 = Number(process.env.F1 ?? END);
for (let f = F0; f < Math.min(END, F1); f += step) {
  const sh = STORY_SHOTS.find((s) => s.a <= f && f < s.b)!;
  const c = camFor(sh.id, f, S);
  const a = SHOT_ACTS[sh.id](f, S);
  const k = (a.ctl ?? {}) as Record<string, number>;
  const d = dofAt(f);
  const focusPt = d.focus ? d.focus(f) : null;
  const focus = focusPt ? Math.hypot(focusPt[0] - c.pos[0], focusPt[1] - c.pos[1], focusPt[2] - c.pos[2]) : null;
  const tags: { name: string; pos: number[]; size: number; fx?: boolean; vehicle?: boolean; ground?: boolean; group?: boolean; glass?: boolean }[] = [];
  const solids: { name: string; min: number[]; max: number[] }[] = [];
  const T = (name: string, pos: number[], size: number, o: { fx?: boolean; vehicle?: boolean; ground?: boolean } = {}) => tags.push({ name, pos, size, ...o, ...(o.ground || o.fx ? { glass: true } : {}) });
  const fw = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], fl = Math.hypot(fw[0], fw[1], fw[2]) || 1; for (let i = 0; i < 3; i++) fw[i] /= fl;
  const rt = [-fw[2], 0, fw[0]], rl = Math.hypot(rt[0], rt[2]) || 1; rt[0] /= rl; rt[2] /= rl;
  const upv = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
  const th = Math.tan((c.fov * Math.PI) / 360), tw = th * 9 / 16;
  const scr = (q: number[]) => { const dd = [q[0] - c.pos[0], q[1] - c.pos[1], q[2] - c.pos[2]], z = dd[0] * fw[0] + dd[1] * fw[1] + dd[2] * fw[2]; if (z < 0.3) return 1e9;
    const x = (dd[0] * rt[0] + dd[2] * rt[2]) / (z * tw), y = (dd[0] * upv[0] + dd[1] * upv[1] + dd[2] * upv[2]) / (z * th); return x * x + y * y; };
  /** a long thing: tagged at the point of its length nearest the camera's aim */
  const along = (name: string, p0: number[], p1: number[], size: number, o: { fx?: boolean; ground?: boolean } = {}) => {
    const key = name + "|" + p0.join(","), M = (ALONG[key] ??= {});
    if (!M[sh.id]) { if (CHAIN.has(sh.id) && M[sh.id - 1]) M[sh.id] = M[sh.id - 1]; else { const n = 240; let b = p0, bd = 1e9;
      for (let i = 0; i <= n; i++) { const t = i / n, q = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t], v = scr(q); if (v < bd) { bd = v; b = q; } } M[sh.id] = b; } }
    T(name, M[sh.id], size, o); };
  const slice = sh.id === 8 || (sh.id >= 25 && sh.id <= 27);
  // ---- the street and the houses ----
  if (!slice) {
    T("house", [7.6, 4.75, 0.0], 6.0, { ground: true });   // its front wall, right behind the hero on his ladder as the low fence camera sees him
    if (sh.id === 11) { along("vent", [FZ.HX0 - 0.3, FZ.HEY - 0.05, -6.6], [FZ.HX0 - 0.3, FZ.HEY - 0.05, -0.2], 0.4); const vp = tags[tags.length - 1].pos; T("mv:vents", [vp[0], vp[1] - 0.05, vp[2] - 0.6], 0.3); } else T("vent", [FZ.VENT[0], FZ.VENT[1], FZ.VENT[2] + 0.05], 0.85);
    if (sh.id === 15 || sh.id === 16) along("roof", [5.0 - 1.5, FZ.HW + 1.6, FZ.HZ0], [5.0 - 1.5, FZ.HW + 1.6, FZ.HZ1], 4.0, { ground: true });   // the hero's snowy roof (the morning lines)
    along("roof", [FZ.NEX - 1.4, FZ.NEY + 0.9, FZ.NZ0], [FZ.NEX - 1.4, FZ.NEY + 0.9, FZ.NZ1], 4.0, { ground: true });
    T("gutter", [FZ.NEX, FZ.NEY - 0.14 - 2.4 * (k.drop ?? 0) ** 2, -2.6], 2.2);
    if ((k.iceN ?? 0) > 0.05) { along("icicles", [FZ.NEX, FZ.NEY - 0.5, FZ.NZ0], [FZ.NEX, FZ.NEY - 0.5, FZ.NZ1], 1.2 * Math.min(1, k.iceN ?? 0)); }   // grows from nothing
    if ((k.damN ?? 0) > 0.05) along("ice dam", [FZ.NEX - 0.25, FZ.NEY + 0.15, FZ.NZ0], [FZ.NEX - 0.25, FZ.NEY + 0.15, FZ.NZ1], 1.0);
    if ((k.slab ?? 0) > 0 || (k.drop ?? 0) > 0 || sh.id >= 33) T("ice", [FZ.TRUCK[0] - 0.3, 2.0, FZ.CAB_Z], 1.6, { fx: true });
    if ((k.truckOn ?? 0) > 0.5) { const z = k.truckZ ?? FZ.TRUCK[2]; T("pickup", [FZ.TRUCK[0], 1.2, z - 0.12], 4.6, { vehicle: true }); T("hood", [FZ.TRUCK[0], 1.25, z - 1.8], 1.3); }
    T("fence", [FZ.FENCE_X, 0.6, Math.max(-7, Math.min(4, c.look[2]))], 2.0, { ground: true });
    T("ladder", [5.55, 2.2, 0.9], 0.6);
    if ((k.deep ?? 0) > 0.5) { T("snow stake", [FZ.STAKE[0], 1.0, FZ.STAKE[2]], 0.36); T("snowman", [FZ.SNOWMAN[0], 1.0, FZ.SNOWMAN[2]], 1.0); }
    T("snow", [7.2, 0.45, 5.6], 4.0, { ground: true });   // the deep snow of the front yards (by the stake)
    if ((k.chairOn ?? 0) > 0.5) T("lawn chair", [FZ.CHAIR[0], 0.45, FZ.CHAIR[2]], 0.6);
    T("clock", FZ.PORCH_CLOCK, 0.95); T("door", [FZ.NX1 + 0.05, 1.3, FZ.DOOR_N[2]], 0.9);
    if ((k.storm ?? 0) > 0) T("storm", [-150, 30, -54], 120, { ground: true });
    if ((k.steamN ?? 0) > 0.05) T("steam", [FZ.NXR + (FZ.NEX - FZ.NXR) * 0.5, FZ.NW + FZ.NRISE * 0.5 + 0.8, -3.5], 3.0, { fx: true });
    // the attic(s) and the kitchen: tagged only in the shots inside them (the dump has no walls: a kitchen tag would read as seen from the street)
    const HA = [1, 2, 3, 35, 9, 10, 12, 13, 14].includes(sh.id), NK = [5, 23, 24, 32].includes(sh.id), NA = sh.id === 19;
    if (HA) {
    T("attic", [5, 4.0, -3.5], 5.0, { ground: true });
    if (sh.id === 9) T("insulation", [6.4, FZ.HW + 0.6, -6.1], 1.1); else T("insulation", [4.0, FZ.HW + 0.1, -3.2], 1.2); T("tag", [5.84, 3.92, -6.0], 0.42); T("joists", [4.0, FZ.HW, -3.0], 2.0, { ground: true });
    tags.push({ name: "hatch", pos: [FZ.HATCH[0], FZ.HATCH[1], FZ.HATCH[2]], size: 0.8, glass: true });   // an opening: he rises through it T("frost", [5, 5.0, -3.5], 4.0, { ground: true }); T("thermometer", FZ.THERMO_H, 0.3);
    T("spiders", [FZ.WEB[0] + 0.01, FZ.WEB[1], FZ.WEB[2] + 0.02], 0.26); T("scarves", [FZ.WEB[0] + 0.01, FZ.WEB[1] + 0.01, FZ.WEB[2] + 0.02], 0.26); T("web", FZ.WEB, 0.62);
    }
    if (NK) {
    T("thermostat", FZ.THERMOSTAT, 0.32); T("ceiling light", FZ.LIGHT, 0.41); T("radiator", [FZ.NX1 - 0.17, 0.72, FZ.WIN_N[2]], 1.1); T("table", [FZ.TABLE[0], 0.8, FZ.TABLE[2]], 1.1);
    T("soup", FZ.SOUP, 0.27); T("drop", [FZ.LIGHT[0] + 0.12, FZ.LIGHT[1] - 0.2, FZ.LIGHT[2]], 0.05, { fx: true });
    }
    if (NA) T("thermometer", FZ.THERMO_N, 0.3);
    if (NA) T("tomatoes", [FZ.TOMATO[0], FZ.NW + 0.95, FZ.TOMATO[2]], 1.2);
    T("shingles", [FZ.NEX - 1.0, FZ.NEY + 0.6, FZ.CAB_Z], 2.0, { ground: true });
    // the fan and its frost plume
    if ((k.fanShow ?? 0) > 0.5) { T("fan", [k.fanX ?? 0, k.fanY ?? 0, k.fanZ ?? 0], 0.66);
      if ((k.plume ?? 0) > 0.1) { const yaw = k.fanYaw ?? 0, pit = k.fanPitch ?? 0, ax = [Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), Math.cos(yaw) * Math.cos(pit)], L = (k.plumeLen ?? 1) * 0.5;
        T("cold air", [(k.fanX ?? 0) + ax[0] * L, (k.fanY ?? 0) + ax[1] * L, (k.fanZ ?? 0) + ax[2] * L], 0.7 + 0.4 * (k.plumeLen ?? 1), { fx: true }); } }
    if (sh.id === 3 || sh.id === 35) T("cold air", [c.pos[0] + fw[0] * 1.0, c.pos[1] + fw[1] * 1.0, c.pos[2] + fw[2] * 1.0], 1.6, { fx: true });   // the ride: the plume fills the view ahead
    // moving set things (v37 B1): chimney smoke, steam, snowfall, the cat's tail, the clock's pendulum, the bulb, drips, the desk fan, the duct glow
    T("mv:smoke", [-10.1, FZ.NW + FZ.NRISE + 1.6, -5.9], 0.25);
    if ((k.heroSmoke ?? 0) > 0.5) T("mv:hsmoke", [6.6, FZ.HW + FZ.HRISE + 1.6, -5.0], 0.25, { fx: true });
    if ((k.birds ?? 0) > 0.5) T("mv:birds", [k.birdX ?? 0, 7.0, k.birdZ ?? -14], 1.2);
    if (!(sh.id in SNOWPT)) { const c0 = camFor(sh.id, sh.a, S); const d0 = [c0.look[0] - c0.pos[0], c0.look[1] - c0.pos[1], c0.look[2] - c0.pos[2]], l0 = Math.hypot(d0[0], d0[1], d0[2]) || 1; SNOWPT[sh.id] = [c0.pos[0] + d0[0] / l0 * 5, c0.pos[1] + d0[1] / l0 * 5, c0.pos[2] + d0[2] / l0 * 5]; }
    // falling snow is everywhere: one fixed point per shot, named per shot (a particle field, not an object that travels)
    if ([1, 2, 4, 6, 7, 11, 28, 29, 30, 31, 33, 34].includes(sh.id)) T(`mv:snowfall@${sh.id}`, SNOWPT[sh.id], 0.3, { fx: true });
    if ([3, 12, 13].includes(sh.id)) T(`mv:flakes@${sh.id}`, SNOWPT[sh.id], 0.2, { fx: true });
    if ((k.steamN ?? 0) > 0.05) T("mv:steam", [FZ.NXR + (FZ.NEX - FZ.NXR) * 0.55, FZ.NW + FZ.NRISE * 0.45 + 0.9, -3.0], 0.25, { fx: true });
    if ((k.thaw ?? 0) > 0.05) T("mv:drips", [FZ.NEX, FZ.NEY - 1.0, -4.0], 0.25, { fx: true });
    if ((k.fanShow ?? 0) > 0.5) T("mv:fan", [k.fanX ?? 0, k.fanY ?? 0, k.fanZ ?? 0], 0.25);
    if ((k.plume ?? 0) > 0.1 && (k.fanShow ?? 0) > 0.5) T("mv:plume", [(k.fanX ?? 0), (k.fanY ?? 0), (k.fanZ ?? 0) - 0.5], 0.25, { fx: true });
    if (NK && (k.dripT ?? -1) > -0.99) T("mv:drip", [FZ.LIGHT[0] + 0.12, FZ.LIGHT[1] - 0.25, FZ.LIGHT[2]], 0.2, { fx: true });
    if (NK) { T("mv:cat", [-7.5, FZ.NFL + 1.1, FZ.NZ0 + 0.45], 0.25); T("mv:pendulum", [FZ.CLOCK_K[0] + 0.05, FZ.CLOCK_K[1] - 0.35, FZ.CLOCK_K[2]], 0.15); T("mv:soupsteam", [FZ.SOUP[0], FZ.SOUP[1] + 0.3, FZ.SOUP[2]], 0.2); }
    if ((k.flakeT ?? -1) >= 0) { const u = k.flakeT; const a = 0.15 - 0.004 * u, b = 0.18 - 0.004 * u; T("mv:flake", [FZ.WEB[0] + 0.088 + 0.66 * a, FZ.WEB[1] + 0.016 + b, FZ.WEB[2] - 0.079 + 0.73 * a], 0.1, { fx: true }); }
    if (HA && sh.id === 10) T("mv:insul", [4.0, FZ.HW + 0.15, -3.2], 0.3);
    if (HA) { T("mv:bulb", FZ.BULB, 0.25); T("mv:webshiver", FZ.WEB, 0.25); T("mv:spiders", [FZ.WEB[0] + 0.02, FZ.WEB[1] - 0.03, FZ.WEB[2] + 0.03], 0.2); T("mv:frostglint", [4.0, FZ.HW + 1.4, -4.6], 0.25); }
    if (NA) T("mv:deskfan", [-10.3, FZ.NW + 0.8, -3.0], 0.25); T("mv:heat", [FZ.DUCT[0] - 0.6, FZ.NW + 0.6, FZ.DUCT[2] - 0.4], 0.6);
    if (NA) T("mv:attic-steam", [FZ.NXR, FZ.NW + FZ.NRISE - 0.4, -4.0], 0.25);
    if ((k.alarm ?? 0) > 0) T("mv:alarm", [FZ.TRUCK[0], 0.9, FZ.TRUCK[2] + 2.5], 0.25, { fx: true });
    if ((k.hoodSteam ?? 0) > 0) T("mv:hoodsteam", [FZ.TRUCK[0], 1.6, (k.truckZ ?? FZ.TRUCK[2]) - 2.0], 0.25);
    if ((k.truckOn ?? 0) > 0.5 && sh.id === 4) T("mv:truck", [FZ.TRUCK[0], 1.0, k.truckZ ?? FZ.TRUCK[2]], 2.0);
    if ((k.sledOn ?? 0) > 0.5) T("mv:sled", [k.sledX ?? 0, 0.2, k.sledZ ?? 0], 0.25);
    if (sh.id === 2) T("mv:lightning", [-20, 40, -120], 0.25);
    // solids that can hide a face: the fan, the ladder rails, the table, the pickup body

  } else if (sh.id === 8) {
    T("house", [SLH, 2.5, -1.5], 6.0, { ground: true }); T("insulation", [SLH, 3.2, -0.2], 5.4, { ground: true }); T("attic", [SLH, 4.3, -1.5], 5.0, { ground: true });
    T("mv:fire", [SLH, 0.7, -2.7], 0.25); T("mv:heat", [SLH, 1.8, -0.8], 0.25); T("mv:snowfall", [SLH + 2, 5, 1], 0.25);
  } else {
    const SEX = SLN + 3.9 + 1.1;
    T("attic", [SLN, 4.3, -1.3], 6.0, { ground: true }); T("snow", [SLN + 2.0, 5.0, -0.2], 4.0, { ground: true }); T("roof", [SLN + 2.0, 4.6, -0.2], 4.0, { ground: true });
    T("tomatoes", [SLN, 4.1, -1.6], 2.4); T("ice dam", [SEX - 0.3, 3.0, -0.2], 1.0); T("shingles", [SEX - 1.2, 3.3, -0.2], 1.6, { ground: true });
    T("ceiling light", [332.65, 2.65, -1.3], 0.41); T("soup", [332.77, 1.1, -1.12], 0.27);
    if (sh.id === 26) { const d1 = k.drop1 ?? 0, u = Math.max(0, Math.min(1, d1)), x = Math.min(334.55, 330.8 + (334.55 - 330.8) * u), y = 3.4 + 2.4 * (1 - (x - 330) / 3.9) + 0.1; T("water", [x, y, -0.15], 0.14, { fx: true }); }
    if (sh.id === 27) T("water", [c.look[0], c.look[1], c.look[2]], 0.14, { fx: true });
    T("mv:heat", [SLN, 4.3, -0.6], 0.25); T("mv:snowfall", [SLN + 2, 6, 1], 0.25); T("mv:melt", [SLN + 2.5, 4.3, -0.1], 0.25);
    T("mv:key", [332.2, 4.1, 0.05], 0.25); T("key", [332.2, 4.1, 0.05], 0.35);   // p18 final: the key hangs under the roof deck in the reveal shot; it always swings a little (idle sway), so it is tagged as moving on every frame
    T("mv:icicles", [SEX + 0.04, 2.6, -0.4], 0.25); T("mv:drops", [SEX - 0.9, 3.5, -0.3], 0.25); T("mv:pond", [SEX - 0.95, 3.45, -0.6], 0.25); T("mv:lamp", [332.65, 2.6, -1.3], 0.25); T("mv:tomato-heat", [SLN + 0.5, 4.2, -1.4], 0.25);
  }
  for (const q of a.cast) { const o = (q.o ?? {}) as { propR?: string; propL?: string }; for (const pr of [o.propR, o.propL]) if (pr && PROP[pr]) T(PROP[pr][0], [q.pos[0], q.pos[1] + 1.0 * ((q as { scale?: number }).scale ?? 1), q.pos[2]], PROP[pr][1]); }
  const cast = a.cast.map((q) => {
    const o = (q.o ?? {}) as { mode?: string; tilt?: number; headTilt?: number; look?: number; expr?: string; phase?: number; facing?: number; mouth?: string; shake?: number; squash?: number; back?: boolean };
    const sc = (q as { scale?: number }).scale ?? 1;
    return { who: nm(q.who) + (q.idx && q.idx % 200 ? "#" + (q.idx % 200) : ""), head: [q.pos[0], q.pos[1] + headOf(CAST[q.who], o as never).y * sc, q.pos[2]], feet: q.pos, headW: headOf(CAST[q.who], o as never).w * sc,
      pose: { tilt: +(o.tilt ?? 0).toFixed(2), headTilt: +(o.headTilt ?? 0).toFixed(2), look: +(o.look ?? 0).toFixed(3), expr: o.expr ?? "",
        seatH: o.mode === "sit" && CAST[q.who] ? +(q.pos[1] + seatHeight(CAST[q.who], o as never) * sc).toFixed(3) : null,
        reach: REACH_LOG.get(f + "|" + q.pos.map((v: number) => v.toFixed(2)).join(",")) ?? null,
        mode: o.mode ?? "stand", mouth: o.mouth ?? "", phase: +(o.phase ?? 0).toFixed(3), facing: +(o.facing ?? 0).toFixed(2), strideM: CAST[q.who] ? +(strideM(CAST[q.who], o as never) * sc).toFixed(4) : null,
        shake: +(o.shake ?? 0).toFixed(2), squash: +(o.squash ?? 0).toFixed(2), back: !!o.back } };
  });
  const fx = (a.fx ?? []).filter((x) => x.kind !== "blob").map((x) => ({ key: x.key ?? "", pos: x.pos }));
  // seats under seated cards (measured: the dining chairs' seat 0.44 m above the floor, the monobloc 0.43, the pickup's bench 1.10, the sled deck 0.165)
  const seats: { min: number[]; max: number[]; top: number }[] = [];
  const box = (x: number, z: number, hx: number, hz: number, top: number) => seats.push({ min: [x - hx, z - hz], max: [x + hx, z + hz], top });
  if ((k.truckOn ?? 0) > 0.5) box(FZ.TRUCK[0] - 0.42, (k.truckZ ?? FZ.TRUCK[2]) - 0.12, 0.3, 0.3, 1.10);
  if ((k.sledOn ?? 0) > 0.5) box(k.sledX ?? 0, k.sledZ ?? 0, 0.3, 0.5, 0.165);
  if ((k.chairOn ?? 0) > 0.5) box(FZ.CHAIR[0], FZ.CHAIR[2], 0.3, 0.3, 0.43);
  box(FZ.TABLE[0] - 0.75, FZ.TABLE[2] + 0.1, 0.25, 0.25, FZ.NFL + 0.44); box(FZ.TABLE[0] + 0.72, FZ.TABLE[2], 0.25, 0.25, FZ.NFL + 0.44); box(331.9, -1.3, 0.25, 0.25, 0.3 + 0.44);
  console.log(JSON.stringify({ f, shot: planId(sh.id), seats, subj: a.subj ? nm(a.subj) : undefined, cam: { pos: c.pos, look: c.look, fov: c.fov, focus, blur: Math.min(1, (d.cInf ?? 0) / DOF_MAX) }, cast, tags, solids, fx }));
}
fs.writeFileSync(process.env.REG_OUT ?? "v37reg.json", JSON.stringify({ SNAPS, IMPACTS, POPS, SYMS, PUNCHES, KICKS: KICKS18 }));
console.error("AIM_STATS", JSON.stringify(AIM_STATS));
