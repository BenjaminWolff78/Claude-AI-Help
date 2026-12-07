#!/bin/bash
# assemble the shot code, dump every frame, run the previz guard; print FAIL/WARN rows
cd /home/claude/box && cat part_head.ts part_story.ts part_tail.ts > app/src/videos/plug/shots.ts
cd camdump && npx --prefix /home/claude/alaska/app esbuild dump.ts --bundle --platform=node --format=esm --alias:remotion=./stub_remotion.js --loader:.json=json --outfile=dump.mjs --log-level=error || { echo "BUILD FAILED: the shot code does not compile"; rm -f frames.jsonl guard.md; exit 1; }
node dump.mjs 1 > frames.jsonl 2> dump_err.txt || { tail -5 dump_err.txt; exit 1; }
python3 -E -s /home/claude/v37/design/previz_guard.py frames.jsonl /home/claude/box/plan/plan.json --solids solids.json --out guard.md > /dev/null 2>&1
grep -E "FAIL \||WARN \|" guard.md | cut -c1-${1:-600}; tail -1 guard.md
