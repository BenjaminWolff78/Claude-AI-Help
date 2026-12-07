#!/usr/bin/env python3
"""gsum18.py N : summary of guard_N.md + v37_N.md notes grouped per shot"""
import re, sys, json, collections
n = sys.argv[1]
G = open(f'/home/claude/p18/work/guard_{n}.md').read(); V = open(f'/home/claude/p18/work/v37_{n}.md').read()
P = json.load(open('/home/claude/p18/plan/plan.json'))
def shot_at(t):
    for s in P['shots']:
        if s['t0'] <= t < s['t1']: return s['id']
    return '?'
for row in G.split('\n'):
    m = re.match(r'\| (G\w+) \|', row)
    if not m or 'PASS' in row.split('|')[5]: continue
    g = m.group(1); notes = row.split('|')[6].strip()
    items = [x.strip() for x in re.split(r';', notes) if x.strip()]
    by = collections.defaultdict(list)
    for it in items:
        tm = re.match(r'(\d+\.\d+)s', it) or re.search(r'(\d+\.\d+)-', it) or re.search(r'(\d+\.\d+) ?s', it)
        sid = shot_at(float(tm.group(1))) if tm else '?'
        by[sid].append(it[:110])
    print(f'== {g}: ' + ' | '.join(f"{k}: {v[0]}{' (+' + str(len(v) - 1) + ')' if len(v) > 1 else ''}" for k, v in sorted(by.items(), key=lambda kv: int(kv[0][1:]) if kv[0][1:].isdigit() else 0))[:1500])
for row in V.split('\n'):
    if row.startswith('| ') and '| FAIL |' in row: print('== ' + row[:900])
