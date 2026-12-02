"""vs_previz.py final.mp4 previz.mp4 : per-frame brightness of the final against the previz (top 60%, 90x160 grey); flags frames
where the final is far brighter or darker than the previz (render glitches: white-outs, unlit scenes) and prints runs."""
import subprocess, sys
import numpy as np
def frames(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", "scale=90:160,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, 160, 90)[:, :96, :].astype(np.float32); return a
A, B = frames(sys.argv[1]), frames(sys.argv[2]); n = min(len(A), len(B))
ma, mb = A[:n].mean((1, 2)), B[:n].mean((1, 2)); d = ma - mb
# local reference: the median difference over the surrounding second (grade differences between previz and final are smooth)
ref = np.array([np.median(d[max(0, i - 15):i + 16]) for i in range(n)])
bad = [i for i in range(n) if abs(d[i] - ref[i]) > 22]
runs = []
for i in bad:
    if runs and i == runs[-1][1] + 1: runs[-1][1] = i
    else: runs.append([i, i])
print(f"{n} frames; {len(bad)} flagged")
for a, b in runs: print(f"  {a}-{b} ({a/30:.2f}-{(b+1)/30:.2f} s) final {ma[a]:.0f} vs previz {mb[a]:.0f}")
