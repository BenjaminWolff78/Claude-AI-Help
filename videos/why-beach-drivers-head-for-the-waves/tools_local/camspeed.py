"""print per-frame camera image speed (guard G1 formula) with its parts, for frame ranges: camspeed.py frames.jsonl a-b [c-d ...]"""
import json, sys, math
import numpy as np
sys.path.insert(0, '/home/claude/p16/tools_local')
import guard_full as G
R = {}
for l in open(sys.argv[1]):
    r = json.loads(l); R[r['f']] = r
for rg in sys.argv[2:]:
    a, b = map(int, rg.split('-'))
    out = []
    for f in range(a, b + 1):
        if f - 1 not in R or f not in R: continue
        ca, cb = R[f - 1]['cam'], R[f]['cam']; Ba, Bb = G.basis(ca), G.basis(cb)
        fa, fb = Ba[1], Bb[1]
        ang = math.degrees(math.acos(max(-1.0, min(1.0, float(fa @ fb))))); hfov = math.degrees(2 * math.atan(Ba[5]))
        rot = ang / hfov * 720; dist = max(0.3, float(np.linalg.norm(np.array(ca['look']) - np.array(ca['pos']))))
        dp = np.array(cb['pos']) - np.array(ca['pos']); lat = float(np.linalg.norm(dp - (dp @ fa) * fa))
        tr = lat / (2 * dist * Ba[5]) * 720; zm = abs(cb['fov'] - ca['fov']) / ca['fov'] * 360; dl = abs(float(dp @ fa)) / dist * 360
        out.append(f"{f}:{rot + tr + zm + dl:.0f}(r{rot:.0f} t{tr:.0f} d{dl:.0f})")
    print(rg, ' '.join(out))
