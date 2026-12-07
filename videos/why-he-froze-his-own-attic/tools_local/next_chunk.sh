#!/bin/bash
# render the next missing 40-frame chunk from 880 on (one per call, foreground), reusing one bundle
cd /home/claude/p18/app
for a in $(seq 920 40 1879); do f=$(printf "out/chunks18/c_%04d.mp4" $a); [ -f "$f" ] && continue
  b=$((a+39)); [ $b -gt 1879 ] && b=1879
  SERVE_URL=/home/claude/rtmp/remotion-webpack-bundle-OccDLl CHUNK=40 TMPDIR=/home/claude/rtmp timeout 585 node scripts/render_chunks18.mjs $a $b 2>&1 | grep -E "^done|rror"
  break; done
ls out/chunks18 | wc -l
for d in /home/claude/rtmp/org.chromium.Chromium.*; do [ -d "$d" ] && echo "$d"; done | wc -l
