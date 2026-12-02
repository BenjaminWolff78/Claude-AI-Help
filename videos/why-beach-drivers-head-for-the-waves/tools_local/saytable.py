"""saytable.py frames.jsonl plan.json : one row per plan line: the words, its say (who verb object), the shots under it and the share of
its frames with the who and the object on screen and readable (guard G8 rules: a head 4%+ of the width, a tag 3%+; a plural
subject such as "trucks" or "sandcastle" counts when any one of them is). Markdown table on stdout."""
import json, sys, math
import numpy as np
fr = {}
for l in open(sys.argv[1]):
    d = json.loads(l); fr[d['f']] = d
P = json.load(open(sys.argv[2]))
def basis(c):
    p = np.array(c['pos'], float); l = np.array(c['look'], float); f = l - p; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= (np.linalg.norm(r) or 1); u = np.cross(r, f); th = math.tan(math.radians(c['fov']) / 2); return p, f, r, u, th, th * 9 / 16
def proj(B, q):
    p, f, r, u, th, tw = B; d = np.array(q, float) - p; z = d @ f
    if z < 0.05: return None
    return (0.5 + (d @ r) / (z * tw) / 2, 0.5 - (d @ u) / (z * th) / 2, z)
def seen(nm, r):
    if not nm or nm == 'narrator': return None
    B = basis(r['cam'])
    for c in r['cast']:
        if c['who'] == nm or c['who'].split('#')[0] == nm.split('#')[0]:
            q = proj(B, c['head']); return bool(q and 0 < q[0] < 1 and 0 < q[1] < 1 and c['headW'] / (q[2] * B[5] * 2) >= 0.04)
    grp = [t for t in r.get('tags', []) if t['name'] == nm]
    if not grp: return None
    ok = [bool(q and 0 < q[0] < 1 and 0 < q[1] < 1 and t.get('size', 0.3) / (q[2] * B[5]) * 0.5 >= 0.03) for t in grp for q in [proj(B, t['pos'])]]
    return any(ok) if grp[0].get('group') else ok[0]
print("| line (s) | words | say | shots | who on screen | object on screen | both | verdict |"); print("|---|---|---|---|---|---|---|---|")
for L in P['lines']:
    fs = [f for f in range(int(L['t0'] * 30), int(L['t1'] * 30) + 1) if f in fr]
    if not fs: continue
    who, obj = L['say']['who'], L['say']['object']
    sw = [seen(who, fr[f]) for f in fs]; so = [seen(obj, fr[f]) for f in fs]
    shots = sorted(set(fr[f]['shot'] for f in fs), key=lambda s: int(s[1:]))
    pc = lambda v: '-' if all(x is None for x in v) else f"{100 * sum(bool(x) for x in v) / len(v):.0f}%"
    both = [all(x for x in (a, b) if x is not None) for a, b in zip(sw, so)]
    known = [x for x in (sw[0], so[0]) if x is not None] or [None]
    share = 100 * sum(both) / len(both)
    verdict = 'narration over the subject' if who == 'narrator' and all(x is None for x in so) else ('PASS' if share >= 50 else 'SHORT')
    print(f"| {L['t0']:.2f}-{L['t1']:.2f} | {L['text'][:60]} | {who} {L['say']['verb']} {obj} | {', '.join(shots)} | {pc(sw)} | {pc(so)} | {share:.0f}% | {verdict} |")
