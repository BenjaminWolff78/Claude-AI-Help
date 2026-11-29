#!/bin/bash
# splice the shot block, type-check, dump every frame, run the previz guard; prints the guard rows and a summary
set -e
cd /home/claude/p16 && python3 work/splice16.py > /dev/null
(cd app && npx tsc --noEmit -p . 2>&1 | grep -E "shots.ts|fig.ts|story.ts" | head -5) || true
cd camdump && timeout 300 /home/claude/proj/app/node_modules/.bin/esbuild dump16.ts --bundle --platform=node --format=esm --alias:remotion=./stub_remotion.js --outfile=dump16.mjs --log-level=error
timeout 600 node dump16.mjs 1 > frames16.jsonl 2> dump_err.txt; tail -1 dump_err.txt | cut -c1-160
cd /home/claude/p16 && python3 -E -s tools_local/guard_full.py camdump/frames16.jsonl plan/plan.json --solids camdump/solids16.json --out work/guard_$1.md > /dev/null 2>&1 || true
grep -E "^\| G" work/guard_$1.md | awk -F'|' '{print $2, $4, $6}' | grep -v PASS | cut -c1-110; tail -1 work/guard_$1.md
python3 tools_local/gsum.py 2>&1 | cut -c1-1400
