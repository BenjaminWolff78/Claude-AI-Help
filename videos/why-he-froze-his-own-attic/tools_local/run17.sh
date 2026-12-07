#!/bin/bash
# splice the shot block, type-check, dump every frame, run the previz guard; prints the guard rows and a summary
set -e
cd /home/claude/p17 && python3 work/splice17.py > /dev/null
(cd app && timeout 300 npx tsc --noEmit -p . 2>&1 | grep -E "shots.ts|story.ts|sets/tide|cams.ts" | head -8) || true
cd camdump && timeout 300 /home/claude/proj/app/node_modules/.bin/esbuild dump17.ts --bundle --platform=node --format=esm --alias:remotion=./stub_remotion.js --outfile=dump17.mjs --log-level=error
timeout 900 node dump17.mjs 1 > frames17.jsonl 2> dump_err.txt; tail -2 dump_err.txt | cut -c1-200
cd /home/claude/p17 && python3 -E -s tools_local/guard_full.py camdump/frames17.jsonl plan/plan.json --solids camdump/solids17.json --out work/guard_$1.md > /dev/null 2>&1 || true
grep -E "^\| G" work/guard_$1.md | awk -F'|' '{print $2, $4, $6}' | grep -v PASS | cut -c1-140; tail -1 work/guard_$1.md
python3 tools_local/gsum.py 2>&1 | cut -c1-1600
