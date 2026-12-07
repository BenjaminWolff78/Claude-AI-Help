#!/usr/bin/env python3
"""proj.py 'px,py,pz' 'lx,ly,lz' fov name:x,y,z,size ... -> screen x%, y% (from top), width% for each point (9:16, vertical fov)"""
import sys, math
import numpy as np
P = np.array(list(map(float, sys.argv[1].split(',')))); L = np.array(list(map(float, sys.argv[2].split(',')))); fov = float(sys.argv[3])
f = L - P; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
th = math.tan(math.radians(fov / 2)); tw = th * 9 / 16
for a in sys.argv[4:]:
    nm, v = a.split(':'); x, y, z, s = map(float, v.split(','))
    d = np.array([x, y, z]) - P; zc = d @ f
    if zc <= 0: print(nm, 'behind'); continue
    sx = 0.5 + (d @ r) / zc / tw * 0.5; sy = 0.5 - (d @ u) / zc / th * 0.5; w = s / zc / tw * 0.5
    print(f"{nm}: x{sx*100:.0f} y{sy*100:.0f} w{w*100:.0f}  dist {zc:.2f}")
