"""frep.py frames.jsonl [shots] : per shot, at the start / middle / end frames, where each head and key tag sits on screen
(x, y as % of width/height; head width %), so framing can be checked without a render."""
import json, sys, math
import numpy as np
fr = [json.loads(l) for l in open(sys.argv[1])]
want = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
def basis(c):
    p = np.array(c['pos'], float); l = np.array(c['look'], float); f = l - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= (np.linalg.norm(r) or 1); u = np.cross(r, f)
    th = math.tan(math.radians(c['fov']) / 2); return p, f, r, u, th, th * 9 / 16
def proj(B, q):
    p, f, r, u, th, tw = B; d = np.array(q, float) - p; z = d @ f
    if z < 0.05: return None
    return (0.5 + (d @ r) / (z * tw) / 2, 0.5 - (d @ u) / (z * th) / 2, z)
by = {}
for r in fr: by.setdefault(r['shot'], []).append(r)
KEYT = {'old truck', 'chrome truck', 'wave', 'tires', 'key', 'sign', 'clock', 'sandcastle', 'antenna', 'rims', 'watch', 'cooler lid', 'bucket', 'trucks'}
for sid, rs in by.items():
    if want and sid not in want: continue
    for r in [rs[0], rs[len(rs) // 2], rs[-1]]:
        B = basis(r['cam']); out = []
        for c in r['cast']:
            q = proj(B, c['head'])
            if q and -0.1 < q[0] < 1.1 and -0.1 < q[1] < 1.1: out.append(f"{c['who']}({q[0]*100:.0f},{q[1]*100:.0f} w{c['headW']/(q[2]*B[5]*2)*100:.0f}% {q[2]:.1f}m)")
        tg = []
        for t in r.get('tags', []):
            if t['name'] in KEYT:
                q = proj(B, t['pos'])
                if q and -0.05 < q[0] < 1.05 and -0.05 < q[1] < 1.05: tg.append(f"{t['name']}({q[0]*100:.0f},{q[1]*100:.0f})")
        print(f"{sid} f{r['f']} subj={r.get('subj')} | " + ' '.join(out) + ' || ' + ' '.join(dict.fromkeys(tg)))
