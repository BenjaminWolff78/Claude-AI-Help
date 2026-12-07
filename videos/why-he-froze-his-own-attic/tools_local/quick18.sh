#!/bin/bash
# quick18.sh F0 F1 : bundle the dump and dump frames F0..F1 only (to work/quick.jsonl), print hand gaps, seats and head framing
cd /home/claude/p18/camdump && timeout 300 npx esbuild dump18.ts --bundle --platform=node --format=esm --alias:remotion=./stub_remotion.js --outfile=dump18q.mjs --log-level=error || exit 1
F0=$1 F1=$2 REG_OUT=/tmp/v37reg_q.json timeout 600 node dump18q.mjs ${3:-1} > ../work/quick.jsonl 2> ../work/quick_err.txt; tail -1 ../work/quick_err.txt | cut -c1-200
python3 - <<'PY'
import json
for l in open('/home/claude/p18/work/quick.jsonl'):
    r = json.loads(l)
    out = []
    for c in r['cast']:
        p = c.get('pose') or {}
        rc = p.get('reach')
        s = c['who']
        if rc: s += f" gap{rc['gap']*100:.0f}cm d{rc['depth']:+.2f}"
        if p.get('mode') == 'sit': s += f" seatH{p.get('seatH')}"
        out.append(s)
    print(r['f'], r['shot'], ' | '.join(out))
PY
