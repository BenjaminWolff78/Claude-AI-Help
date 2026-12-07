"""saycheck.py frames.jsonl plan.json t0 : per frame of the plan line starting at t0, is its who / object seen (guard G8 rules)"""
import json, sys, math
import numpy as np
sys.path.insert(0, '/home/claude/p18/tools_local')
fr = {json.loads(l)['f']: json.loads(l) for l in open(sys.argv[1])}
P = json.load(open(sys.argv[2])); t0 = float(sys.argv[3])
L = [l for l in P['lines'] if abs(l['t0'] - t0) < 0.05][0]
who, obj = L['say']['who'], L['say']['object']
def basis(c):
    p = np.array(c['pos'], float); l = np.array(c['look'], float); f = l - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= (np.linalg.norm(r) or 1); u = np.cross(r, f); th = math.tan(math.radians(c['fov']) / 2); return p, f, r, u, th, th * 9 / 16
def proj(B, q):
    p, f, r, u, th, tw = B; d = np.array(q, float) - p; z = d @ f
    if z < 0.05: return None
    return (0.5 + (d @ r) / (z * tw) / 2, 0.5 - (d @ u) / (z * th) / 2, z)
def seen(nm, r):
    B = basis(r['cam'])
    for c in r['cast']:
        if c['who'] == nm or c['who'].split('#')[0] == nm.split('#')[0]:
            q = proj(B, c['head']); 
            if not q: return 'behind'
            w = c['headW'] / (q[2] * B[5] * 2); return f"{'Y' if (0 < q[0] < 1 and 0 < q[1] < 1 and w >= 0.04) else 'n'}({q[0]*100:.0f},{q[1]*100:.0f},w{w*100:.1f})"
    for t in r.get('tags', []):
        if t['name'] == nm:
            q = proj(B, t['pos'])
            if not q: return 'behind'
            w = t.get('size', 0.3) / (q[2] * B[5]) * 0.5; return f"{'Y' if (0 < q[0] < 1 and 0 < q[1] < 1 and w >= 0.03) else 'n'}({q[0]*100:.0f},{q[1]*100:.0f},w{w*100:.1f})"
    return 'absent'
for f in range(int(L['t0'] * 30), int(L['t1'] * 30) + 1, 6):
    r = fr.get(f)
    if r: print(f, r['shot'], who, seen(who, r), '|', obj, seen(obj, r))
