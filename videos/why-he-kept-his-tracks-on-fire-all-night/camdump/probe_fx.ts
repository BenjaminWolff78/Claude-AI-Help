import { SHOT_ACTS } from "../app/src/videos/ice/shots";
import { STORY_SHOTS } from "../app/src/videos/ice/story";
const S = { cams: {}, marks: {} } as never;
for (const f of [0, 40, 330]) {
  const sh = STORY_SHOTS.find((s) => s.a <= f && f < s.b)!;
  const a = SHOT_ACTS[sh.id](f, S as never) as { fx?: { kind: string; key: string; pos: number[]; w?: number; h?: number }[] };
  console.log(f, sh.id, JSON.stringify((a.fx ?? []).map((x) => ({ k: x.key, kind: x.kind, p: x.pos.map((v) => +v.toFixed(2)), w: x.w, h: x.h }))));
}
