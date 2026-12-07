#!/bin/bash
# concat the 24 chunks, smear the planned whips with a 3-frame trailing blend (stand-in for sub-frame motion blur),
# mux the mix, write the final mp4 named exactly like the voice mp3
set -e
cd /home/claude/p18/app/out/chunks18
: > list.txt; for a in $(seq 0 80 1879); do printf "file 'c_%04d.mp4'\n" $a >> list.txt; done
ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy /home/claude/p18/final/video_nowhip.mp4
W="between(n,32,44)+between(n,64,74)+between(n,685,693)+between(n,793,808)+between(n,1070,1090)+between(n,1508,1517)+between(n,1851,1859)"
ffmpeg -v error -y -i /home/claude/p18/final/video_nowhip.mp4 -i /home/claude/p18/audio/mix18.wav \
  -filter_complex "[0:v]tmix=frames=3:weights='1 2 3':enable='$W'[v]" -map "[v]" -map 1:a \
  -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -r 30 -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart \
  "/home/claude/p18/final/Why He Froze His Own Attic.mp4"
rm -f /home/claude/p18/final/video_nowhip.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,nb_frames -of compact "/home/claude/p18/final/Why He Froze His Own Attic.mp4"
