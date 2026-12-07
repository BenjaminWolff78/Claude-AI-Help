#!/bin/bash
# render the next missing chunk among the redo list (40 frames each), one per call, with the fixed bundle
cd /home/claude/p18/app
for a in 0 40 1040 1080 1680 1720 1760 1800 1840; do f=$(printf "out/chunks18/c_%04d.mp4" $a); [ -f "$f" ] && continue
  b=$((a+39)); [ $b -gt 1879 ] && b=1879
  SERVE_URL=/home/claude/rtmp/remotion-webpack-bundle-bThq8S CHUNK=40 TMPDIR=/home/claude/rtmp timeout 585 node scripts/render_chunks18.mjs $a $b 2>&1 | grep -E "^done|rror"
  break; done
ls out/chunks18 | grep -c '^c_'
