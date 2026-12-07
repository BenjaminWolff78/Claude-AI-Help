"""trim2.py in.wav out.wav [thr_db=-40] [min=0.12] [to=0.08]: a second pass that shortens every real silence (below thr for
longer than min s) to `to` s, cutting from the middle of the silence with 10 ms crossfades (never into a word)."""
import subprocess, sys, re, numpy as np
src, out = sys.argv[1], sys.argv[2]
thr = float(sys.argv[3]) if len(sys.argv) > 3 else -40; mn = float(sys.argv[4]) if len(sys.argv) > 4 else 0.12; to = float(sys.argv[5]) if len(sys.argv) > 5 else 0.08
SR = 44100
o = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', f'silencedetect=n={thr}dB:d={mn}', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(v) for v in re.findall(r'silence_start: ([0-9.]+)', o)]; en = [float(v) for v in re.findall(r'silence_end: ([0-9.]+)', o)]
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '/tmp/t2in.f32'], check=True)
x = np.fromfile('/tmp/t2in.f32', dtype=np.float32); tot = len(x) / SR
cuts = []
for a, b in zip(st, en):
    if a <= 0.01 or b >= tot - 0.01: continue
    d = b - a; rm = d - to; m = (a + b) / 2
    cuts.append((m - rm / 2, m + rm / 2))
xf = int(0.01 * SR); keep = []; cur = 0.0
for a, b in cuts: keep.append((cur, a + 0.005)); cur = b - 0.005
keep.append((cur, tot)); y = None
for a, b in keep:
    seg = x[int(a * SR):int(b * SR)].copy()
    if y is None: y = seg; continue
    r = np.linspace(0, 1, xf, dtype=np.float32); y[-xf:] = y[-xf:] * (1 - r) + seg[:xf] * r; y = np.concatenate([y, seg[xf:]])
y.astype(np.float32).tofile('/tmp/t2out.f32')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '/tmp/t2out.f32', out], check=True)
import json; json.dump({'cuts': cuts}, open(out + '.cuts.json', 'w'))
print(f'{len(cuts)} silences shortened; {tot:.2f}s -> {len(y)/SR:.2f}s')
