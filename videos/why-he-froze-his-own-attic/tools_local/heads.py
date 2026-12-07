#!/usr/bin/env python3
"""heads.py frames.jsonl f1 f2 ... : each cast head's screen x, y (from top) and width (% of frame) at those frames"""
import sys, json
ns = {'__name__': 'x'}; exec(compile(open('/home/claude/p18/design/previz_guard.py').read(), 'pg', 'exec'), ns)
want = set(int(a) for a in sys.argv[2:])
for l in open(sys.argv[1]):
    r = json.loads(l)
    if r['f'] not in want: continue
    B = ns['basis'](r['cam']); out = []
    for c in r['cast']:
        d = ns['head_disc'](B, c)
        if d and -0.2 < d[0] < 1.2 and 0 < d[2]: out.append(f"{c['who']}:x{d[0]*100:.0f} y{d[1]*100:.0f} w{d[3]*200:.0f}")
    print(r['f'], r['shot'], ' '.join(out))
