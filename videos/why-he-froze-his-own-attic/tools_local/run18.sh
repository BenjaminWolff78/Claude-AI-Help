#!/bin/bash
# type-check, bundle the dump, dump every frame, run the previz guard + v37 checks; prints the failing rows
cd /home/claude/p18/app && (timeout 300 npx tsc --noEmit -p . 2>&1 | grep -E "shots.ts|story.ts|sets/frost|cams.ts|fig.ts" | head -8) || true
cd /home/claude/p18/camdump && timeout 300 npx esbuild dump18.ts --bundle --platform=node --format=esm --alias:remotion=./stub_remotion.js --outfile=dump18.mjs --log-level=error
REG_OUT=v37reg.json timeout 900 node dump18.mjs 1 > frames18.jsonl 2> dump_err.txt; tail -2 dump_err.txt | cut -c1-200
cd /home/claude/p18 && python3 -E -s design/previz_guard.py camdump/frames18.jsonl plan/plan.json --solids camdump/solids18.json --out work/guard_$1.md > /dev/null 2>&1 || true
grep -E "^\| G" work/guard_$1.md | awk -F'|' '{print $2, $4, $6}' | grep -v PASS | cut -c1-140; tail -1 work/guard_$1.md
python3 -E -s design/v37_checks.py camdump/frames18.jsonl plan/plan.json --reg camdump/v37reg.json --out work/v37_$1.md > /dev/null 2>&1 || true
grep -E "^\| " work/v37_$1.md | awk -F'|' '{print $2, $4, $5}' | grep -v PASS | cut -c1-160; tail -1 work/v37_$1.md
