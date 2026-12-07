#!/bin/bash
# p18 final fixes: re-render the 40-frame chunks touched by a fix (fan spin blur; full-speed whips at 275, 682, 1505; the roof snow fade at 28 s; the whole roll stack in S9; the key moved into the reveal shot), one chunk per call
cd /home/claude/p18/app
for a in 1280 1320 1360 1400 1480 1520; do f=$(printf "out/chunks18/c_%04d.mp4" $a); [ -f "$f" ] && continue
  b=$((a+39))
  SERVE_URL=/home/claude/rtmp/remotion-webpack-bundle-4yKe38 CHUNK=40 TMPDIR=/home/claude/rtmp timeout 585 node scripts/render_chunks18.mjs $a $b 2>&1 | grep -E "^done|rror" | grep -v "404" | head -3
  break; done
ls out/chunks18 | grep -c '^c_'
