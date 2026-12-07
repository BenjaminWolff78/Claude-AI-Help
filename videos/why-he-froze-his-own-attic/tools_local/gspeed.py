#!/usr/bin/env python3
"""gspeed.py frames.jsonl a-b [c-d ...]: the guard's own G1 image speed per frame (px/f)"""
import sys, json, importlib.util
spec = importlib.util.spec_from_file_location('pg', '/home/claude/p18/design/previz_guard.py'); src = open('/home/claude/p18/design/previz_guard.py').read()
ns = {'__name__': 'pgmod'}; exec(compile(src, 'pg', 'exec'), ns)
R = {}
for l in open(sys.argv[1]):
    r = json.loads(l); R[r['f']] = r
for rg in sys.argv[2:]:
    a, b = map(int, rg.split('-')); out = []
    for f in range(a, b + 1):
        if f - 1 in R and f in R:
            A, B = R[f - 1]['cam'], R[f]['cam']
            out.append(f"{f}:{ns['cam_speed_px'](ns['basis'](A), ns['basis'](B), A, B):.0f}")
    print(rg, ' '.join(out))
