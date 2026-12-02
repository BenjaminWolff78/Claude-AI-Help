"""gruns.py notes.json KEY [KEY..]: guard notes grouped into time runs (one line per run)."""
import json, re, sys
d = json.load(open(sys.argv[1]))
for k in sys.argv[2:]:
    ts = []
    for m in d['notes'].get(k, []):
        mm = re.match(r'([\d.]+)s (.*)', m)
        if mm: ts.append((float(mm.group(1)), mm.group(2)))
    out = []
    for t, msg in sorted(ts):
        key2 = re.sub(r'[\d.]+ ?(px/f|cm|m/f|m)', '#', msg)
        if out and t - out[-1][1] <= 0.2 and out[-1][3] == key2: out[-1][1] = t; out[-1][4] += 1
        else: out.append([t, t, msg, key2, 1])
    print(f"{k} {len(ts)} notes, {len(out)} runs")
    for a, b, m, _, n in out[:40]: print(f"   {a:.1f}-{b:.1f} ({n}) {m[:90]}")
