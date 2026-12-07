"""Stream raw RGB frames through: inside planned whip windows, replace frame n with a centred 1-2-1 blend of n-1, n, n+1
(a stand-in for sub-frame motion blur); every other frame passes untouched. No delay: frame n stays frame n."""
import sys, numpy as np
W, H = 1080, 1920; SZ = W * H * 3
WIN = [(32, 44), (64, 76), (685, 694), (793, 810), (1070, 1092), (1508, 1519), (1851, 1859)]
inwin = lambda n: any(a <= n <= b for a, b in WIN)
rd = sys.stdin.buffer; wr = sys.stdout.buffer
def get():
    b = rd.read(SZ); return np.frombuffer(b, np.uint8).reshape(H, W, 3) if len(b) == SZ else None
prev = None; cur = get(); n = 0
while cur is not None:
    nxt = get()
    if inwin(n) and prev is not None and nxt is not None:
        out = ((prev.astype(np.uint16) + 2 * cur.astype(np.uint16) + nxt.astype(np.uint16) + 2) // 4).astype(np.uint8)
    else: out = cur
    wr.write(out.tobytes()); prev, cur = cur, nxt; n += 1
sys.stderr.write(f"frames {n}\n")
