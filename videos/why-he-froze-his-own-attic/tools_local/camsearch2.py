#!/usr/bin/env python3
"""camsearch2.py: camera search with several targets. Targets: name=x,y,z,size,wmin,wmax,ymax (wmin 0 = only in frame).
   options: box=x0,x1,y0,y1,z0,z1 look=x,y,z[;x,y,z...] fovs=.. n=.. avoid=x,y,z,r (camera keeps r m away)"""
import sys, math, numpy as np
T = []; opt = {}
for a in sys.argv[1:]:
    k, v = a.split('=', 1)
    if k in ('box', 'look', 'fovs', 'n', 'avoid', 'step'): opt[k] = v
    else: x, y, z, s, w0, w1, ym = map(float, v.split(',')); T.append((k, np.array([x, y, z]), s, w0, w1, ym))
bx = list(map(float, opt.get('box', '-6,8,0.3,4,-8,10').split(','))); fovs = list(map(float, opt.get('fovs', '44,50,56').split(',')))
looks = [np.array(list(map(float, l.split(',')))) for l in opt.get('look', '').split(';') if l] or [np.mean([t[1] for t in T], axis=0)]
av = [list(map(float, a.split(','))) for a in opt.get('avoid', '').split(';') if a]; st = float(opt.get('step', 0.5))
def proj(P, L, fov, pt, s):
    f = L - P; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    th = math.tan(math.radians(fov / 2)); tw = th * 9 / 16; d = pt - P; zc = d @ f
    if zc <= 0.2: return None
    return 0.5 + (d @ r) / zc / tw * 0.5, 0.5 - (d @ u) / zc / th * 0.5, s / zc / tw * 0.5
out = []
for x in np.arange(bx[0], bx[1] + 1e-6, st):
    for z in np.arange(bx[4], bx[5] + 1e-6, st):
        for y in np.arange(bx[2], bx[3] + 1e-6, 0.3):
            P = np.array([x, y, z])
            if any(np.linalg.norm(P - t[1]) < 0.9 for t in T) or any(np.linalg.norm(P - np.array(a[:3])) < a[3] for a in av): continue
            for L in looks:
                for fov in fovs:
                    ok = True; sc = 0; rs = []
                    for nm, p, s, w0, w1, ym in T:
                        q = proj(P, L, fov, p, s)
                        if not q: ok = False; break
                        half = q[2] / 2
                        if not (half < q[0] < 1 - half and 0.06 < q[1] < ym and w0 <= q[2] <= w1): ok = False; break
                        sc += min(q[2], w1) / max(w1, 1e-3); rs.append(f"{nm}:x{q[0]*100:.0f} y{q[1]*100:.0f} w{q[2]*100:.0f}")
                    if ok: out.append((round(sc, 3), [round(v, 2) for v in P], [round(v, 2) for v in L], fov, ' '.join(rs)))
out.sort(key=lambda o: -o[0])
for o in out[:int(opt.get('n', 10))]: print(o)
print(len(out), 'found')
