"""Original underscore for \"Why He Kept His Tracks on Fire All Night\" (64.9 s; it stops dead on the final hit at 63.50 s).
Quirky plucked strings at 118 BPM in D minor: a bass on 1 and 3, pizzicato off-beats, a ticking clock under the freeze countdown;
the fake-out drops to a pad; at sunrise (37.1 s) it lifts to F with a clarinet tune and glockenspiel. Original composition."""
import numpy as np, soundfile as sf, sys
SR = 44100; BPM = 118; B = 60 / BPM; L = 64.9; HIT = 63.50
N = int(L * SR); out = np.zeros((N, 2)); rng = np.random.default_rng(1528)
def midi(n): return 440 * 2 ** ((n - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def add(x, t, pan=0.0, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i >= N or j <= i: return
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    out[i:j, 0] += x[:j - i] * g * l; out[i:j, 1] += x[:j - i] * g * r
_ks = {}
def banjo(f, d=0.5, bright=0.5):
    key = (round(f, 1), d, bright)
    if key in _ks: return _ks[key]
    n = int(d * SR); P = max(2, int(SR / f)); buf = rng.uniform(-1, 1, P) * np.hanning(P) ** 0.2; y = np.zeros(n)
    for i in range(n):
        y[i] = buf[i % P]; nxt = buf[(i + 1) % P]; buf[i % P] = (bright * buf[i % P] + (1 - bright) * nxt) * 0.996
    t = tt(d); y *= np.exp(-t * 4.0) * (1 - np.exp(-t * 2000)); y += 0.22 * np.sin(2 * np.pi * f * t) * np.exp(-t * 14)
    _ks[key] = y; return y
def tuba(f, d):
    t = tt(d); ph = 2 * np.pi * f * t
    y = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph) + 0.1 * np.sin(4 * ph))
    return y * np.minimum(1, t / 0.03) * np.exp(-t * 2.4) * np.minimum(1, np.maximum(0, (d - t) / 0.06))
def pizz(f, d=0.22):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) + 0.15 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 14) * (1 - np.exp(-t * 900))
def clar(f, d):
    t = tt(d); vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.25)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = np.sin(ph) + 0.55 * np.sin(3 * ph) + 0.25 * np.sin(5 * ph) + 0.1 * np.sin(7 * ph)
    return y * np.minimum(1, t / 0.04) * np.minimum(1, np.maximum(0, (d - t) / 0.08)) * (0.85 + 0.15 * np.exp(-t * 3))
def pad(fs, d, soft=1.0):
    t = tt(d); y = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2.003 * f * t) for f in fs) / len(fs)
    return y * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.6) * 0.5 * soft
def brush(d=0.1):
    x = rng.normal(0, 1, int(d * SR)); t = tt(d); return np.diff(x, prepend=0) * np.exp(-t * 32) * 0.4
def wood(d=0.06):
    t = tt(d); return (np.sin(2 * np.pi * 1200 * t) * 0.6 + rng.normal(0, 1, len(t)) * 0.2) * np.exp(-t * 90)

def glock(f, d=0.8):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 3.2) * (1 - np.exp(-t * 3000))
def tick(d=0.05):
    t = tt(d); return (np.sin(2 * np.pi * 2100 * t) * 0.7 + rng.normal(0, 1, len(t)) * 0.25) * np.exp(-t * 140)
n = midi
Dm, A7, Gm, Bb, C7, F, C, E7 = [50, 53, 57], [45, 49, 52, 55], [43, 46, 50], [46, 50, 53], [48, 52, 55, 58], [53, 57, 60], [48, 52, 55], [52, 56, 59, 62]
def plucks(t0, t1, prog, g=1.0, bass=True, pz=True, ticks=False, brushes=True, shaker=False, lead=None, glk=False):
    """quirky plucked strings: a bass on 1 and 3, pizzicato chords on the off-beats, a walking pizz on the 'and's"""
    beat = int(round(t0 / B)); t = t0
    while t < t1 - 0.01:
        ch = prog[(beat // 4) % len(prog)]; b = beat % 4; r = ch[0]
        if bass and b in (0, 2): add(tuba(n(r - 12 + (7 if b == 2 else 0)), B * 0.7), t, 0, 0.22 * g)
        if pz and b in (1, 3):
            for k, x in enumerate(ch[:3]): add(pizz(n(x + 12), 0.25), t + k * 0.01, -0.4 + 0.4 * k, 0.05 * g)
        if pz: add(pizz(n(ch[(beat + 1) % len(ch)] + 24), 0.18), t + B / 2, 0.45, 0.035 * g)
        if ticks: add(tick(), t, 0.25, 0.05 * g); add(tick(0.03), t + B / 2, -0.25, 0.025 * g)
        if brushes: add(brush(), t, 0.3, 0.025 * g)
        if shaker: add(brush(0.05), t + B / 4, -0.2, 0.014 * g); add(brush(0.05), t + 3 * B / 4, -0.2, 0.014 * g)
        if glk and b == 0: add(glock(n(ch[-1] + 24)), t, -0.3, 0.05 * g)
        if lead is not None:
            for (off, dur, deg) in lead[beat % len(lead)]:
                if deg is None: continue
                add(clar(n(ch[deg % len(ch)] + 12 + (12 if deg >= len(ch) else 0)), dur * B), t + off * B, 0.25, 0.05 * g)
        beat += 1; t = beat * B
def padS(t0, t1, ch, g=1.0):
    fs = [n(x) for x in ch]; add(pad(fs[::2], t1 - t0, 0.8), t0, -0.6, 0.12 * g); add(pad(fs[1::2], t1 - t0, 0.8), t0, 0.6, 0.12 * g)
TUNE = [[(0, 0.5, 2), (0.5, 0.5, 1)], [(0, 1.0, 0)], [(0, 0.5, 1), (0.5, 0.5, 2)], [(0, 1.0, 3)],
        [(0, 0.5, 3), (0.5, 0.5, 2)], [(0, 0.5, 1), (0.5, 0.5, 2)], [(0, 1.5, 0)], [(0, 0.5, None)]]
# shot starts 3.3 4.9 6.5 8.2 9.6 11.7 13.4 15.1 17.6 20.1 22.0 24.7 26.6 28.2 30.5 32.7 34.3 35.4 37.0 39.3 41.6 43.4 45.8
# 47.5 50.0 51.3 54.8 56.6 57.8 59.0 61.8; the hit 63.50 ("office"). The bed never drops out.
plucks(0.0, 6.5, [Dm, A7, Dm, A7], 0.9)                                   # the hook: his tracks on fire, the sweepers, the gas pipe
plucks(6.5, 15.1, [Dm, Gm, A7, Dm], 0.8)                                 # the boss at his window, the coffeepot, the hot dogs
plucks(15.1, 17.6, [Dm, A7], 1.0, shaker=True)                           # "Hot Dog": the crew laughing
padS(17.6, 20.1, [38, 45, 50, 53, 57], 1.0); add(tuba(n(38), 2.2), 17.6, 0, 0.26)
for k in range(int(2.4 / B)): add(tick(), 17.6 + k * B, 0.2, 0.05)       # the freeze arrives: a held D minor and a clock
plucks(20.1, 22.0, [Gm, A7], 0.6, brushes=False)                         # the boss's barbecue jibe
plucks(22.0, 30.5, [Dm, Bb, Gm, A7], 0.7, ticks=True, brushes=False)     # 2 a.m., 4 a.m., 6 a.m.: the countdown ticks
padS(30.5, 32.86, [38, 45, 50, 53], 0.9)                                 # the gust: everything goes out (the fake-out)
plucks(32.86, 34.2, [F, C7], 1.0, shaker=True, glk=True)                 # the yard celebrates (a mocking major oom-pah)
padS(34.2, 37.1, [38, 45, 50, 57], 0.8); add(tuba(n(38), 1.2), 34.2, 0, 0.2)
for k, m in enumerate([62, 64, 65, 67, 69, 70, 72]): add(pizz(n(m + 12), 0.2), 36.1 + k * 0.14, 0.3, 0.05)   # the match: a hush, then a climb
plucks(37.1, 41.6, [F, Dm, Gm, C7], 0.9, shaker=True, lead=TUNE, glk=True) # sunrise: the key, the switch slides (lift to F)
plucks(41.6, 51.3, [F, C7, Dm, C7], 0.7)                                 # "You see": the points, the ice, the car door
padS(51.3, 54.86, [41, 48, 53, 57, 60], 0.8)
plucks(51.3, 54.86, [F, Bb, F, C7], 0.6, bass=False, lead=TUNE, glk=True) # high over the junction: every switch on fire
t0 = HIT - 4 * B
plucks(54.86, t0, [Dm, A7, Dm, E7], 1.0, shaker=True, ticks=True)        # the payoff: the boss's own plow, the wheels split
plucks(t0, HIT, [A7], 1.0, pz=False, bass=False)
for k, m in enumerate([45, 47, 49, 50]): add(tuba(n(m), B * 0.6), t0 + k * B, 0, 0.22)
nr = int(4 * B / 0.05)
for k in range(nr): add(brush(0.05), t0 + k * 0.05, -0.4 if k % 2 else 0.4, 0.02 + 0.07 * (k / nr) ** 2)
y = out.copy()
for (dl, dr), gg in (((0.061, 0.083), 0.17), ((0.131, 0.167), 0.12), ((0.229, 0.281), 0.08), ((0.37, 0.43), 0.05), ((0.53, 0.61), 0.03)):
    kl, kr = int(dl * SR), int(dr * SR); y[kl:, 0] += out[:-kl, 1] * gg; y[kr:, 1] += out[:-kr, 0] * gg
y[int(HIT * SR):] = 0
y /= np.abs(y).max() * 1.12
sf.write(sys.argv[1] if len(sys.argv) > 1 else "music.wav", y, SR, subtype="PCM_24"); print("ok", len(y) / SR)
