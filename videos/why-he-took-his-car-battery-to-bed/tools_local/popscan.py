"""popscan.py chunks_dir - frame-to-frame jump scan over the whole render: flags a frame whose change from the previous frame is
far bigger than its neighbours' (a pop), skipping shot boundaries. Prints frame, diff, neighbour level."""
import glob, os, subprocess, sys
import numpy as np
d = sys.argv[1]; cuts = set(int(x) for x in sys.argv[2].split(","))
X = []
for c in sorted(c for c in glob.glob(os.path.join(d, "c_*.mp4")) if not c.endswith(".part.mp4")):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", c, "-vf", "scale=68:120", "-vsync", "0", "-pix_fmt", "gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    X.append(np.frombuffer(raw, np.uint8).reshape(-1, 120, 68).astype(np.float32))
X = np.concatenate(X); keep = np.r_[0:66, 91:120]; X = X[:, keep, :]
D = np.r_[0, np.abs(np.diff(X, axis=0)).mean((1, 2))]
print("frames", len(X))
for i in range(2, len(D) - 2):
    if any(abs(i - c) <= 1 for c in cuts): continue
    near = max(D[i - 2], D[i - 1] if D[i-1] < D[i] else 0, D[i + 1] if D[i+1] < D[i] else 0, D[i + 2], 0.5)
    nb = np.median([D[i - 2], D[i - 1], D[i + 1], D[i + 2]])
    if D[i] > max(6.0, 2.5 * nb + 2): print(i, round(float(D[i]), 1), round(float(nb), 1))
