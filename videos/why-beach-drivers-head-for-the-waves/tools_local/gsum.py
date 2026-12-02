import json, re, sys
d = json.load(open('/home/claude/p17/work/guard_notes.json'))
print('LOST', d['lost'])
for k, v in d['notes'].items():
    if not v: continue
    ts = []
    for m in v:
        mm = re.match(r'([\d.]+)s (.*)', m)
        if mm: ts.append((float(mm.group(1)), re.sub(r'[\d.]+ (cm|m/f|px/f|m)', '#', mm.group(2))[:70]))
    runs = []
    for t, msg in sorted(ts):
        if runs and t - runs[-1][1] <= 0.2 and runs[-1][2] == msg: runs[-1][1] = t
        else: runs.append([t, t, msg])
    print(k, len(v), ' | '.join(f"{a:.1f}-{b:.1f} {m}" for a, b, m in runs[:18])[:1800])
print('SAY', d['say'])
