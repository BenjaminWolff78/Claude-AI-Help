#!/usr/bin/env python3
"""camsearch.py: grid-search a camera that frames a near head A and a far head B. args: A=x,y,z B=x,y,z [opts as key=val]
   aw=lo,hi (A width), ay=lo,hi (A y), bw=min, box=x0,x1,y0,y1,z0,z1, fovs=44,50,56"""
import sys, math, numpy as np
kv = dict(a.split('=') for a in sys.argv[1:])
A = np.array(list(map(float, kv['A'].split(',')))); B = np.array(list(map(float, kv['B'].split(','))))
aw = list(map(float, kv.get('aw', '0.15,0.32').split(','))); ay = list(map(float, kv.get('ay', '0.2,0.57').split(',')))
by = list(map(float, kv.get('by', '0.08,0.57').split(','))); bwm = float(kv.get('bw', '0.05'))
bx = list(map(float, kv.get('box', '-6,8,0.5,4,-8,10').split(','))); fovs = list(map(float, kv.get('fovs', '44,50,56').split(',')))
def proj(P, L, fov, pt, s):
    f = L - P; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    th = math.tan(math.radians(fov / 2)); tw = th * 9 / 16; d = np.array(pt) - P; zc = d @ f
    if zc <= 0.2: return None
    return 0.5 + (d @ r) / zc / tw * 0.5, 0.5 - (d @ u) / zc / th * 0.5, s / zc / tw * 0.5
out = []
for x in np.arange(bx[0], bx[1], 0.5):
    for z in np.arange(bx[4], bx[5], 0.5):
        for y in np.arange(bx[2], bx[3], 0.3):
            P = np.array([x, y, z])
            if np.linalg.norm(P - A) < 1.0: continue
            for w in (0.3, 0.5, 0.7):
                L = A * (1 - w) + B * w
                for fov in fovs:
                    a = proj(P, L, fov, A, 0.45); b = proj(P, L, fov, B, 0.45)
                    if not a or not b: continue
                    if not (0.15 < a[0] < 0.85 and ay[0] < a[1] < ay[1] and aw[0] <= a[2] <= aw[1]): continue
                    if not (0.12 < b[0] < 0.88 and by[0] < b[1] < by[1] and b[2] >= bwm): continue
                    if math.hypot(a[0] - b[0], (a[1] - b[1]) * 16 / 9) < 0.35: continue
                    out.append((round(b[2] + 0.3 * a[2], 3), [round(v, 2) for v in P], [round(v, 2) for v in L], fov, [round(v, 2) for v in a], [round(v, 2) for v in b]))
out.sort(reverse=True)
for o in out[:int(kv.get('n', 10))]: print(o)
