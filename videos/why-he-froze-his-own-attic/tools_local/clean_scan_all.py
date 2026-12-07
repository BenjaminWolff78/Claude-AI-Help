#!/usr/bin/env python3
"""clean_scan.py (master prompt v37, 0c.0a CLEAN PICTURES): scans a rendered mp4 frame by frame for things that are not clean.
Usage: python3 clean_scan.py video.mp4 [--cuts 120,300] [--impacts 410:1,1743:3] [--snaps 370,532] [--out clean.md] [--size 270x480]
--snaps: the plan's reaction snaps (v37_checks S1); f-1..f+4 are excused like an impact (a planned 3-frame snap moves a limb far).
v37b: a blob that is a THIN STROKE (at most 4 px thick at 270 wide: a streak of rain, snow or wind) or a dark ink stroke up to 10 px
(a limb or a prop handle swinging) is motion, not a blip.

BLIP    a solid region (3x3-opened blobs of 60+ px at 270x480, so rain, snow and thin limbs do not count) that differs from BOTH neighbouring frames while those two agree with each other, and (v37b) whose patch
        is found nowhere within +-24 px in either neighbour (so a leg or streak that simply moved is not a blip): a one-frame flicker,
        z-fight, shimmer or pop (an object or a light that is there for one frame only). FAIL when the blip covers more
        than 0.30% of the frame outside +-1 frame of a planned cut, dissolve frame or impact (impact stars are planned).
STUTTER a frame that repeats the previous one while the frames around it move: a dropped or doubled frame in a move.
BLANK   a frame that is nearly black, nearly white or nearly flat (a render glitch).
Reads frames with ffmpeg at --size (default 270x480, grey). Prints a table and exits 1 on any FAIL."""
import subprocess, sys, numpy as np
from scipy import ndimage

def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default

def frames_of(path, w, h):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area,format=gray",
                          "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    n = w * h
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w).copy()

def main():
    src = sys.argv[1]
    w, h = map(int, arg("--size", "270x480").split("x"))
    cuts = [int(v) for v in arg("--cuts", "").split(",") if v.strip()]
    # impacts: "f" or "f:tier" (tier 1/2/3 shakes for 5/8/12 frames: v37 0c.2); the whole shake is excused
    imps, iw = [], {}
    for v in arg("--impacts", "").split(","):
        if v.strip():
            a, _, b = v.partition(":"); imps.append(int(a)); iw[int(a)] = {"1": 5, "2": 8, "3": 12}.get(b, 2)
    out = arg("--out")
    excused = set()
    for v in arg("--snaps", "").split(","):
        if v.strip(): excused.update(range(int(v) - 1, int(v) + 5))
    for c in cuts:
        excused.update(range(c - 1, c + 3))
    for c in imps:
        excused.update(range(c - 1, c + iw[c] + 2))
    fr = list(frames_of(src, w, h))
    N = len(fr)
    blips, stutters, blanks = [], [], []
    BL_T, SAME_T, AREA = 18, 6, 0.003
    MS, MATCH = 24, 20.0   # +-24 px at 270 wide (96 px/frame at 1080); a swinging limb or a sliding streak still matches under 20
    def ink(f, lab, i):
        # a thin dark stroke (a limb, a strap): dark in frame t and nowhere thicker than 4 px
        # (or any thin streak at most 4 px thick: rain, snow, wind and speed lines are motion, as the 3x3 opening intends)
        m = lab == i; th = float(ndimage.distance_transform_edt(m).max())
        return th <= 2.0 or (float(np.median(f[m])) < 70 and th <= 5.0)
    def moved(f, g, sl):
        y0, y1, x0, x1 = max(0, sl[0].start - 2), min(h, sl[0].stop + 2), max(0, sl[1].start - 2), min(w, sl[1].stop + 2)
        P = f[y0:y1, x0:x1]; best = 1e9
        for dy in range(-MS, MS + 1):
            for dx in range(-MS, MS + 1):
                if y0 + dy < 0 or y1 + dy > h or x0 + dx < 0 or x1 + dx > w or (dx == 0 and dy == 0): continue
                v = float(np.abs(P - g[y0 + dy:y1 + dy, x0 + dx:x1 + dx]).mean())
                if v < best: best = v
        return best < MATCH
    for t in range(N):
        f = fr[t].astype(np.int16)
        m, s = float(f.mean()), float(f.std())
        if m < 8 or m > 247 or s < 3:
            blanks.append((t, round(m, 1), round(s, 1)))
        if 0 < t < N - 1:
            a, b = fr[t - 1].astype(np.int16), fr[t + 1].astype(np.int16)
            dp, dn, ds = np.abs(f - a), np.abs(f - b), np.abs(b - a)
            mask = (dp > BL_T) & (dn > BL_T) & (ds < SAME_T)
            # particles, rain, snow and thin fast limbs are small or thin: open with a 3x3 and keep blobs of 60+ px
            mask = ndimage.binary_opening(mask, structure=np.ones((3, 3), bool))
            lab, nl = ndimage.label(mask)
            if nl:
                sizes = ndimage.sum(mask, lab, range(1, nl + 1))
                big = 1 + np.where(sizes >= 60)[0]
                # v37b motion check: a thin thing that MOVED (a leg in a pan, a wind streak sliding along) also differs from both
                # neighbours, but it is still there one frame later at a new place. A blob is a blip only when its patch of
                # frame t matches nowhere within +-MS px in frame t-1 AND nowhere in frame t+1 (a pop, a flicker, a z-fight).
                objs = ndimage.find_objects(lab)
                real = [i for i in big if not (ink(f, lab, i) or moved(f, a, objs[i - 1]) or moved(f, b, objs[i - 1]))]
                mask = np.isin(lab, real)
            share = float(mask.mean())
            if share > AREA and t not in excused:
                ys, xs = np.where(mask)
                blips.append((t, round(100 * share, 2), int(np.median(xs) * 100 / w), int(np.median(ys) * 100 / h)))
        if 1 < t < N - 1:
            p1, p2, n1 = fr[t - 1].astype(np.int16), fr[t - 2].astype(np.int16), fr[t + 1].astype(np.int16)
            d0 = float(np.abs(f - p1).mean())
            dm = float(np.abs(p1 - p2).mean())
            d1 = float(np.abs(n1 - f).mean())
            if d0 < 0.15 and dm > 1.2 and d1 > 1.2 and t not in excused:
                stutters.append((t, round(dm, 2), round(d1, 2)))
    rows = ["| Check | Frames | Verdict | Where (frame, share %, x %, y %) |", "|---|---|---|---|",
            f"| BLIP (one-frame flicker / z-fight / pop over 0.30% of the frame) | {len(blips)} | {'PASS' if not blips else 'FAIL'} | {blips} |",
            f"| STUTTER (repeated frame inside a move) | {len(stutters)} | {'PASS' if not stutters else 'FAIL'} | {stutters[:12]} |",
            f"| BLANK (black, white or flat frame) | {len(blanks)} | {'PASS' if not blanks else 'FAIL'} | {blanks[:12]} |"]
    nf = sum(1 for r in (blips, stutters, blanks) if r)
    txt = f"clean_scan {src}: {N} frames at {w}x{h}; excused (cuts/impacts +-1): {sorted(cuts + imps)}\n\n" + "\n".join(rows) + f"\n\n{nf} FAIL\n"
    print(txt)
    if out:
        open(out, "w").write(txt)
    sys.exit(1 if nf else 0)

if __name__ == "__main__":
    main()
