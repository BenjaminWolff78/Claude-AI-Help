import re, collections, json
P=json.load(open('/home/claude/p18/plan/plan.json'))
def shot_at(t):
    for s in P['shots']:
        if s['t0'] <= t < s['t1']: return s['id']
    return '?'
G=open('/home/claude/p18/work/guard_diag.md').read()
for row in G.split('\n'):
    m=re.match(r'\| (G\w+) \|', row)
    if not m or 'PASS' in row.split('|')[5]: continue
    notes=row.split('|')[6]
    by=collections.defaultdict(list)
    for it in notes.split(';'):
        it=it.strip(); tm=re.match(r'(\d+\.\d+)s', it) or re.search(r'(\d+\.\d+)-', it)
        if tm: by[shot_at(float(tm.group(1))+0.001)].append(it[:90])
    print('==', m.group(1), {k:(len(v), v[0]) for k,v in by.items()})
