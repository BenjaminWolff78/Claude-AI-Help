"""splice.py base.mp4 out.mp4 fix_prefix a-b [a-b ...]: rebuild a previz with the frame ranges a-b (inclusive) taken from
<fix_prefix>_<a>.mp4 (each holding exactly those frames) and every other frame from base.mp4 (one re-encode, crf 20)."""
import subprocess, sys
base, out, pre = sys.argv[1:4]
R = sorted(tuple(map(int, r.split('-'))) for r in sys.argv[4:])
total = int(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", base], capture_output=True, text=True).stdout.strip().strip(','))
inputs, parts, f = [base], [], 0
for a, b in R:
    if f < a: parts.append((0, f, a))
    inputs.append(f"{pre}_{a}.mp4"); parts.append((len(inputs) - 1, 0, b - a + 1)); f = b + 1
if f < total: parts.append((0, f, total))
fc = ''.join(f"[{i}:v]trim=start_frame={s}:end_frame={e},setpts=PTS-STARTPTS[p{k}];" for k, (i, s, e) in enumerate(parts))
fc += ''.join(f"[p{k}]" for k in range(len(parts))) + f"concat=n={len(parts)}:v=1:a=0[v]"
cmd = ["ffmpeg", "-v", "error", "-y"] + sum([["-i", x] for x in inputs], []) + ["-filter_complex", fc, "-map", "[v]", "-c:v", "libx264", "-crf", "10", "-pix_fmt", "yuv420p", "-r", "30", out]
subprocess.run(cmd, check=True); print("spliced", len(parts), "parts ->", out)
