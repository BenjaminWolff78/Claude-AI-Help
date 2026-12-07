// v37b shot helpers (from the pizza-box video). They assume the pipeline's cam3, lerp, lerp3, glideF, cruiseE, sm, Shot, Cam, P.

// ---- trackable camera moves (0d.1) ----
// v37 action floor (kit/measure_like_rick: shot changes 4.5+ per 10 s): a quick push-in on a key word. The field of view narrows by k in
// n frames (a smooth glide, ~20-26 px/frame tracked), holds, then releases slowly over rel frames. A camera move, not a punch.
const zpush = (f: number, f0: number, n: number, k: number, hold: number, rel: number) =>
  f < f0 ? 1 : f < f0 + n ? 1 - k * glideF((f - f0) / n) : f < f0 + n + hold ? 1 - k : 1 - k * (1 - cruiseE((f - f0 - n - hold) / rel));
// v37 action floor: a QUICK PAN the kit's tile tracker can follow (it searches +-24 px/frame at 720 wide; zooms, dollies and snaps
// faster than that read as n/a and are not counted). The look starts wx frame-widths to the right (wy frame-heights up) of the base
// framing and glides onto it in n frames from f0: peak 1.5 x wx x 720 / n px/frame (aim 18-22).
const qpan = (c: Shot, f: number, f0: number, n: number, wx: number, wy = 0): Shot => {
  const k = 1 - glideF((f - f0) / n); if (k <= 0) return c;
  const fx = c.look[0] - c.pos[0], fy = c.look[1] - c.pos[1], fz = c.look[2] - c.pos[2], D = Math.hypot(fx, fy, fz), h = Math.hypot(fx, fz) || 1;
  const th = Math.tan((c.fov * Math.PI) / 360), a = wx * 2 * D * th * (9 / 16) * k, b = wy * 2 * D * th * k;
  return { ...c, look: [c.look[0] - (fz / h) * a, c.look[1] + b, c.look[2] + (fx / h) * a] };
};

// ---- example: the hook (tilt + zoom from frame 1, then a quick tilt on the key word) ----
// v37 action floor: the hook TILTS UP and ZOOMS IN from frame 1 (already moving: the move starts at -40). A pure rotation plus zoom
// is what the kit's tile tracker can follow (an orbit's parallax reads as n/a, i.e. a still camera): ~5 px/frame in the first 3 s.
// The new guy stays wholly outside the left edge. Then a quick tilt down onto the box on "over his grille" (98-113, a shot change).
const H0P: V3 = [9.39992, 1.2, 3.13912], H0L: V3 = [7.4, 1.08, 0.95];
const H0D = Math.hypot(H0L[0] - H0P[0], H0L[1] - H0P[1], H0L[2] - H0P[2]), H0H = Math.hypot(H0L[0] - H0P[0], H0L[2] - H0P[2]);
const H0R: V3 = [-(H0L[2] - H0P[2]) / H0H, 0, (H0L[0] - H0P[0]) / H0H];
reg([1, 2], (f) => {
  const k = cruiseE((f + 40) / 136), fov = lerp(54, 36, k), dy = -0.34 * (1 - k) * 2 * H0D * Math.tan((fov * Math.PI) / 360) - 0.33 * glideF((f - 98) / 15), sx = 0.16 * (1 - k);
  return cam3(H0P, [H0L[0] + H0R[0] * sx, H0L[1] + dy, H0L[2] + H0R[2] * sx], fov);
});

// ---- clean oscillations (0d.4d) ----
const shiverP = (f: number, k = 1): P => ({ tilt: 1.0 * k * Math.sin((2 * Math.PI * f) / 7), headTilt: 0.8 * k * Math.sin((2 * Math.PI * f) / 7 + 1.4) });
// v37 CLEAN: a shiver eases in and out over 6 frames ON TOP of the pose (it used to replace tilt/headTilt at full strength on its first
// frame: a one-frame pose pop that clean_scan caught at the -40 sign)
const shiverOn = (o: { tilt?: number; headTilt?: number }, f: number, a: number, b: number, k = 1): P => {
  const r = k * sm(f, a, a + 6) * (1 - sm(f, b - 6, b)); if (r <= 0) return {} as P;
  const v = shiverP(f, r); return { tilt: (o.tilt ?? 0) + (v.tilt ?? 0), headTilt: (o.headTilt ?? 0) + (v.headTilt ?? 0) } as P;
};

// ---- an effect that speeds up without teleporting (0d.4a) ----
    // v37 CLEAN: the blizzard speeds the lines up and adds 8 more WITHOUT a jump: the phase is integrated (0.14 -> 0.26 per frame over
    // 1160-1180) and the new lines fade in (a speed and count switch at 1160 used to teleport every line for one frame)
    const ph = f < 1160 ? f * 0.14 : 1160 * 0.14 + (f - 1160) * 0.14 + 0.12 * (f < 1180 ? ((f - 1160) ** 2) / 40 : (f - 1170)), k2 = sm(f, 1160, 1185);
    if (!boxIn) fx.push(...windLines("rad", [0, 1.6, 4.8], [0, -0.02, -1], ph, 8, 7.5, 0.65, 1, col, 1), ...(k2 > 0 ? windLines("rad2", [0, 1.6, 4.8], [0, -0.02, -1], ph + 2.8, 8, 7.0, 0.65, 1, col, k2) : []));
