"""g1parts.py frames.jsonl f0 f1: the G1 speed split into rotation / lateral / zoom / dolly px per frame (720 px wide)."""
import json, sys, math
import numpy as np
f0, f1 = int(sys.argv[2]), int(sys.argv[3]); R = {}
for l in open(sys.argv[1]):
    d = json.loads(l)
    if f0 - 1 <= d['f'] <= f1: R[d['f']] = d
def fwd(c):
    p = np.array(c['pos'], float); f = np.array(c['look'], float) - p; return f / np.linalg.norm(f)
for f in range(f0, f1 + 1):
    if f not in R or f - 1 not in R: continue
    ca, cb = R[f - 1]['cam'], R[f]['cam']; fa, fb = fwd(ca), fwd(cb); tw = math.tan(math.radians(ca['fov']) / 2) * 9 / 16
    hf = math.degrees(2 * math.atan(tw)); rot = math.degrees(math.acos(max(-1, min(1, fa @ fb)))) / hf * 720
    dist = max(0.3, np.linalg.norm(np.array(ca['look']) - np.array(ca['pos']))); dp = np.array(cb['pos']) - np.array(ca['pos'])
    lat = np.linalg.norm(dp - (dp @ fa) * fa) / (2 * dist * tw) * 720; zoom = abs(cb['fov'] - ca['fov']) / ca['fov'] * 360; dol = abs(dp @ fa) / dist * 360
    print(f"{f} {R[f]['shot']} tot {rot + lat + zoom + dol:5.1f}  rot {rot:5.1f} lat {lat:5.1f} zoom {zoom:4.1f} dolly {dol:4.1f}  dist {dist:5.1f}")
