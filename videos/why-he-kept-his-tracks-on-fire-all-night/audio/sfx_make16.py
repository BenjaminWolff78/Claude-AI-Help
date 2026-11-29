"""Sounds for "Why He Kept His Tracks on Fire All Night" (48 kHz, original synthesis, no samples). Helpers from p15.
The unlock stinger and the crew cheer are copied from p15 (the stinger is the channel's one sound, never remade)."""
import numpy as np, soundfile as sf, os
SR = 48000; R = np.random.default_rng(1628)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sfx16"); os.makedirs(OUT, exist_ok=True)
def tt(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def tilt(x, lo, hi, slope=1.0):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); f[0] = 1
    X *= (1 / f ** (slope / 2)) * (f >= lo) * (1 / (1 + (f / hi) ** 4)); return np.fft.irfft(X, len(x))
def put(y, x, t, pan=0.0):
    i = int(t * SR); j = min(len(y), i + len(x))
    if j <= i: return y
    if y.ndim == 1: y[i:j] += x[:j - i]
    else:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); y[i:j, 0] += x[:j - i] * l; y[i:j, 1] += x[:j - i] * r
    return y
def ring(fs, d, dec): c = tt(d); return sum(np.sin(2 * np.pi * f * c) * a for f, a in fs) * np.exp(-c * dec)
def noise(d): return R.normal(0, 1, int(d * SR))
def mx(*xs):
    n = max(len(x) for x in xs); y = np.zeros(n)
    for x in xs: y[:len(x)] += x
    return y
def env(d, a=0.005, r=None):
    c = tt(d); e = np.minimum(1, c / max(a, 1e-4))
    if r: e *= np.minimum(1, np.maximum(0, (d - c) / r))
    return e
def save(name, y, peak=0.7):
    y = y / (np.abs(y).max() + 1e-9) * peak; sf.write(os.path.join(OUT, name + ".wav"), y.astype(np.float32), SR)
def loopify(y, xf=1.0):
    n = int(xf * SR); r = np.linspace(0, 1, n)[:, None]; z = y[n:].copy(); z[-n:] = y[-n:] * (1 - r) + y[:n] * r; return z
def wood(d=0.18, f0=180):
    return ring([(f0, 1), (f0 * 2.13, 0.5), (f0 * 3.7, 0.25)], d, 30) * 0.6 + bp(noise(d), 150, 2200) * np.exp(-tt(d) * 45) * 0.7
def metal(f0, d=0.4, dec=9):
    return ring([(f0, 1), (f0 * 2.76, 0.6), (f0 * 5.4, 0.35), (f0 * 8.9, 0.2)], d, dec)
def thud(f0=70, d=0.3, amp=1.0):
    c = tt(d); return (np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-c * 30))) / SR) * np.exp(-c * 14) + bp(noise(d), 100, 1500) * np.exp(-c * 40) * 0.5) * amp
def crackle(d, rate=60, seed=0, lo=1200, hi=9000):
    g = np.random.default_rng(seed); y = np.zeros(int(d * SR))
    for k in range(int(d * rate)): put(y, bp(g.normal(0, 1, int(0.012 * SR)), lo, hi) * np.exp(-tt(0.012) * 260) * g.uniform(0.1, 1.0) ** 2, g.uniform(0, d - 0.02))
    return y
def roar(d, lo=60, hi=900, seed=0):
    """the soft roar of gas flames: low rumbling noise with a slow flutter"""
    g = np.random.default_rng(seed); c = tt(d); x = tilt(g.normal(0, 1, len(c)), lo, hi, 1.3); x /= x.std() + 1e-9
    return x * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * c + g.uniform(0, 6)))
def whoosh(d, f0=300, f1=2500, seed=0):
    g = np.random.default_rng(seed); c = tt(d); x = g.normal(0, 1, len(c)); y = np.zeros(len(c)); n = 10
    for k in range(n):   # a swept band
        a, b = int(k * len(c) / n), int((k + 1) * len(c) / n); fc = f0 + (f1 - f0) * (k + 0.5) / n
        y[a:b] = bp(x, fc * 0.6, fc * 1.6)[a:b]
    return y * np.sin(np.pi * c / d) ** 1.2

# 1 the hook: his burner line catches and the flame front races 30 m down the pipe (a lit fuse): a soft woomph, the roar
#   running away, crackle on top (S1); reused for the relight (S19)
d = 2.4; y = np.zeros((int(d * SR), 2)); c = tt(d)
put(y, thud(55, 0.5, 1.6) + bp(noise(0.5), 80, 900) * np.exp(-tt(0.5) * 9) * 1.2, 0.0, 0.0)
run = roar(d - 0.05, 80, 1400, 3) * np.minimum(1, c[:int((d - 0.05) * SR)] / 0.08) * np.exp(-c[:int((d - 0.05) * SR)] * 1.1)
put(y, run * 0.9, 0.05, -0.1); put(y, run * 0.6, 0.12, 0.35)
put(y, crackle(d - 0.1, 70, 4) * np.exp(-tt(d - 0.1) * 0.7) * 1.4, 0.08, 0.2)
put(y, whoosh(1.2, 400, 1800, 5) * 0.8, 0.02, 0.3)
save("fire_run", y, 0.8)
# 2 the sweepers' brooms on snowy rails: a row of brushy strokes in step (S2)
d = 1.6; y = np.zeros((int(d * SR), 2))
for k in range(4):
    for j, p in enumerate([-0.5, -0.2, 0.15, 0.45]):
        st = bp(noise(0.22), 1500, 9000) * np.sin(np.pi * tt(0.22) / 0.22) ** 1.5 * R.uniform(0.5, 0.9); put(y, st, k * 0.4 + j * 0.03 + R.uniform(0, 0.02), p)
save("brooms", y, 0.6)
# 3 burners popping alight one after another (S3, S7): little gas pops with a puff of roar each
d = 1.4; y = np.zeros((int(d * SR), 2))
for k in range(6):
    t0 = k * 0.2 + R.uniform(-0.02, 0.02); p = -0.4 + k * 0.15
    put(y, mx(thud(140 + 20 * k, 0.12, 0.8), bp(noise(0.1), 600, 5000) * np.exp(-tt(0.1) * 50) * 0.7), t0, p)
    put(y, roar(0.5, 100, 1500, 20 + k) * np.minimum(1, tt(0.5) / 0.04) * np.exp(-tt(0.5) * 5) * 0.25, t0 + 0.02, p)
save("burner_pops", y, 0.7)
# 4 the boss hammers on his window: three fist bangs on a rattling pane (S4)
d = 1.3; y = np.zeros((int(d * SR), 2))
for k, t0 in enumerate([0.0, 0.32, 0.6]):
    put(y, thud(95, 0.25, 1.2) + ring([(1450, 0.6), (2650, 0.35), (4100, 0.2)], 0.25, 22) * 0.9, t0, 0.0)
    put(y, bp(noise(0.3), 2000, 8000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 34 * tt(0.3)))) * np.exp(-tt(0.3) * 14) * 0.3, t0 + 0.02, 0.0)
save("window_bangs", y, 0.8)
# 5 he pats his coffeepot: two soft taps on enamel and the lid rattling on the boil (S6)
d = 1.2; y = np.zeros((int(d * SR), 2))
for t0 in (0.0, 0.25): put(y, mx(metal(620, 0.3, 18) * 0.7, thud(180, 0.08, 0.4)), t0, 0.1)
for k in range(9): put(y, metal(1900 + R.uniform(-80, 80), 0.06, 60) * 0.25, 0.5 + k * 0.07, 0.1)
put(y, bp(noise(1.0), 2500, 9000) * np.minimum(1, tt(1.0) / 0.2) * 0.08, 0.15, 0.1)
save("pot_pat", y, 0.6)
# 6 hot dogs sizzling on the wire over the flames, a drip spitting now and then (S8)
d = 1.8; y = np.zeros((int(d * SR), 2)); c = tt(d)
for ch, p in ((0, -0.15), (1, 0.15)):
    s = bp(R.normal(0, 1, len(c)), 2500, 11000) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.1 * c + ch))); s += crackle(d, 140, 40 + ch, 3000, 11000) * 1.6
    y[:, ch] += s * np.minimum(1, c / 0.1) * np.minimum(1, (d - c) / 0.3)
save("sizzle", y, 0.55)
# 7 the crew laughing round his shed (S9): a crowd of "ha"s (voice_ha from p15)
def voice_ha(f0, n, gap, d0, seed):
    g = np.random.default_rng(seed); y = np.zeros(int((n * gap + 0.5) * SR))
    for k in range(n):
        dd = d0 * g.uniform(0.8, 1.15); c = tt(dd); f = f0 * (1 - 0.18 * k / n) * (1 + 0.06 * np.sin(2 * np.pi * 7 * c)) * (1 - 0.08 * c / dd)
        ph = np.cumsum(f) / SR; src = (np.mod(ph, 1.0) - 0.5) * 2; src = src - np.convolve(src, np.ones(9) / 9, "same") * 0.3
        vow = bp(src, 500, 1100) * 1.0 + bp(src, 1100, 1600) * 0.6 + bp(src, 2300, 3000) * 0.25
        asp = bp(g.normal(0, 1, len(c)), 900, 4000) * 0.25 * np.exp(-c * 30); e = np.minimum(1, c / 0.02) * np.minimum(1, (dd - c) / 0.05)
        put(y, (vow + asp) * e * g.uniform(0.7, 1.0), k * gap * g.uniform(0.92, 1.08))
    return y
d = 2.2; y = np.zeros((int(d * SR), 2))
for k, (f0, n_, gap, d0, p, t0) in enumerate([(140, 8, 0.17, 0.11, -0.4, 0.0), (112, 7, 0.19, 0.13, 0.3, 0.1), (178, 7, 0.15, 0.1, 0.0, 0.25), (126, 6, 0.21, 0.12, 0.5, 0.4)]):
    put(y, voice_ha(f0, n_, gap, d0, 70 + k), t0, p)
save("laugh_crowd", y, 0.7)
# 8 the freeze: the thermometer's red line plunging (a falling whistle) and icicles shooting down, tinkling (S10)
d = 2.4; y = np.zeros((int(d * SR), 2)); c = tt(1.4)
fall = np.sin(2 * np.pi * np.cumsum(1500 * np.exp(-c * 1.6) + 180) / SR) * np.sin(np.pi * c / 1.4) ** 0.8 * 0.35
put(y, fall, 0.0, 0.0)
for k in range(14): put(y, ring([(R.uniform(3000, 6500), 1), (R.uniform(6500, 9000), 0.4)], 0.25, 25) * R.uniform(0.2, 0.6), 1.3 + k * 0.05 + R.uniform(0, 0.03), R.uniform(-0.5, 0.5))
put(y, bp(noise(0.6), 3000, 10000) * np.exp(-tt(0.6) * 6) * 0.25, 1.3, 0.0)
save("freeze", y, 0.7)
# 9 the gust: a howling blast running down the line and the flames going out one after another (pfft pfft) (S16)
d = 2.3; y = np.zeros((int(d * SR), 2)); c = tt(d)
w = tilt(R.normal(0, 1, len(c)), 120, 3000, 0.8); w = w / w.std() * np.sin(np.pi * c / d) ** 0.7
howl = np.sin(2 * np.pi * np.cumsum(520 + 260 * np.sin(np.pi * c / d)) / SR) * np.sin(np.pi * c / d) ** 2 * 0.25
for ch in (0, 1): y[:, ch] += (w * (0.6 + 0.4 * (c / d if ch == 0 else 1 - c / d)) + howl) * 0.9
for k in range(9): put(y, bp(noise(0.15), 300, 3000) * np.exp(-tt(0.15) * 30) * 0.6, 0.25 + k * 0.17, 0.5 - k * 0.12)
save("gust_out", y, 0.8)
# 10 the match: a scratch, the pop of the head catching, a tiny flame hiss (S18)
d = 0.9; y = np.zeros((int(d * SR), 2))
put(y, bp(noise(0.12), 1500, 9000) * np.sin(np.pi * tt(0.12) / 0.12) * 0.8, 0.0, 0.0)
put(y, thud(300, 0.08, 0.6) + bp(noise(0.08), 800, 7000) * np.exp(-tt(0.08) * 40), 0.11, 0.0)
put(y, roar(0.7, 300, 4000, 9) * np.exp(-tt(0.7) * 2.5) * 0.25, 0.13, 0.0)
save("match_strike", y, 0.7)
# 11 the lever thrown with one finger and the points sliding over smooth as butter, a soft clack home (S21)
d = 1.3; y = np.zeros((int(d * SR), 2)); c = tt(0.6)
put(y, mx(metal(240, 0.3, 14) * 0.4, thud(160, 0.1, 0.4)), 0.0, -0.1)
put(y, bp(R.normal(0, 1, len(c)), 400, 3500) * np.sin(np.pi * c / 0.6) * 0.35 + np.sin(2 * np.pi * np.cumsum(90 + 40 * c) / SR) * np.sin(np.pi * c / 0.6) * 0.3, 0.1, 0.0)
put(y, mx(metal(380, 0.5, 11) * 0.9, thud(110, 0.2, 0.9)), 0.7, 0.1)
save("lever_slide", y, 0.75)
# 12 the commuter's wheel rolling over the points: a heavy steel rumble and the clack-clack of the joints (S23)
d = 2.4; y = np.zeros((int(d * SR), 2)); c = tt(d)
rum = tilt(R.normal(0, 1, len(c)), 30, 700, 1.4); rum = rum / rum.std() * np.minimum(1, c / 0.4) * np.minimum(1, (d - c) / 0.5)
for ch in (0, 1): y[:, ch] += rum * 0.6
for t0 in (0.4, 0.55, 1.2, 1.35): put(y, mx(metal(300, 0.25, 18) * 0.7, thud(90, 0.15, 1.0)), t0, 0.2)
put(y, np.sin(2 * np.pi * np.cumsum(1800 + 100 * np.sin(2 * np.pi * 3 * c)) / SR) * 0.04 * np.minimum(1, c / 0.5), 0.0, 0.3)
save("wheel_roll", y, 0.7)
# 13 the boss slams his truck door: a hard metal slam and a jammed shudder (S25); 14 it bounces back open: a twang and a creak (S26)
d = 0.9; y = np.zeros((int(d * SR), 2))
put(y, mx(thud(80, 0.35, 1.6), metal(210, 0.4, 16) * 0.6, bp(noise(0.1), 500, 5000) * np.exp(-tt(0.1) * 50) * 0.8), 0.0, 0.0)
put(y, metal(520, 0.3, 24) * 0.2, 0.05, 0.0); save("door_slam", y, 0.8)
d = 1.1; y = np.zeros((int(d * SR), 2)); c = tt(0.7)
put(y, mx(thud(85, 0.3, 1.3), metal(230, 0.35, 15) * 0.5), 0.0, 0.0)
put(y, np.sin(2 * np.pi * np.cumsum(150 * (1 + 0.5 * np.sin(2 * np.pi * 9 * c) * np.exp(-c * 4))) / SR) * np.exp(-c * 4) * 0.5, 0.04, 0.0)   # boing
cr = tt(0.5); put(y, np.sin(2 * np.pi * np.cumsum(420 + 160 * np.sin(2 * np.pi * 1.5 * cr)) / SR) * bp(R.normal(0, 1, len(cr)), 3, 40) * 0.15, 0.4, 0.1)
save("door_bounce", y, 0.8)
# 15 the snowplow locomotive: a big diesel rumble growing, the plow blade hissing through snow, two horn blasts (S28)
d = 3.4; y = np.zeros((int(d * SR), 2)); c = tt(d)
f = 28 * (1 + 0.02 * np.sin(2 * np.pi * 0.6 * c)); ph = np.cumsum(f) / SR; pulse = np.maximum(0, np.sin(2 * np.pi * ph)) ** 5
eng = bp(pulse, 20, 500) + bp(R.normal(0, 1, len(c)) * pulse, 300, 2500) * 0.3; grow = np.minimum(1, (c / d) ** 0.6 + 0.2)
snow = bp(R.normal(0, 1, len(c)), 1500, 9000) * np.minimum(1, c / 1.0) * 0.35
for ch in (0, 1): y[:, ch] += (eng * 0.9 + snow) * grow
def horn(dd):
    cc = tt(dd); s = sum(np.sin(2 * np.pi * fr * k * cc) / k for fr in (277, 330, 415) for k in range(1, 6)); return bp(np.tanh(s * 0.9), 200, 4000) * env(dd, 0.03, 0.12)
put(y, horn(0.55) * 0.5, 0.9, -0.2); put(y, horn(0.9) * 0.55, 1.6, -0.2)
save("plow_rumble", y, 0.8)
# 16 the wheels split: a long steel screech, sparks crackling, the trucks grinding apart (S31)
d = 2.6; y = np.zeros((int(d * SR), 2)); c = tt(d)
scr = np.sin(2 * np.pi * np.cumsum(2300 + 400 * np.sin(2 * np.pi * 0.7 * c) + 120 * np.sin(2 * np.pi * 23 * c)) / SR) * 0.35
scr += np.sin(2 * np.pi * np.cumsum(3450 + 300 * np.sin(2 * np.pi * 0.9 * c)) / SR) * 0.15
e = np.minimum(1, c / 0.15) * np.minimum(1, (d - c) / 0.6)
for ch, p in ((0, 0.9), (1, 1.1)): y[:, ch] += scr * e * p + bp(R.normal(0, 1, len(c)), 60, 600) * e * 0.4
put(y, crackle(d, 160, 66, 2500, 11000) * 1.2, 0.3, 0.1)
save("screech", y, 0.75)
# THE FINAL HIT (63.50 s, "office"): the locomotive's nose bursts the office wall: a huge low boom, the wall crashing in,
# bricks and glass raining down
d = 1.4; y = np.zeros((int(d * SR), 2)); c = tt(1.3)
boom = np.sin(2 * np.pi * np.cumsum(40 + 90 * np.exp(-c * 16)) / SR) * np.exp(-c * 5.5) * (1 - np.exp(-c * 900))
put(y, boom * 6.0, 0.0, 0.0); put(y, np.sin(2 * np.pi * 36 * c) * np.exp(-c * 7) * (1 - np.exp(-c * 600)) * 5.0, 0.0, 0.0)
put(y, np.sin(2 * np.pi * 52 * c) * np.exp(-c * 9) * (1 - np.exp(-c * 600)) * 3.0, 0.0, 0.0)
put(y, bp(noise(0.25), 400, 9000) * np.exp(-tt(0.25) * 18) * 1.8, 0.0, 0.0)
for k in range(45): put(y, wood(0.1, R.uniform(150, 600)) * R.uniform(0.15, 0.5) * np.exp(-k * 0.04), abs(R.normal(0.18, 0.22)), R.uniform(-0.7, 0.7))
for k in range(25): put(y, ring([(R.uniform(3500, 7500), 1), (R.uniform(7500, 10000), 0.5)], 0.2, 28) * R.uniform(0.1, 0.35), abs(R.normal(0.1, 0.15)), R.uniform(-0.7, 0.7))
put(y, bp(noise(1.0), 150, 2500) * np.exp(-tt(1.0) * 3) * 0.4, 0.06, -0.2); put(y, bp(noise(1.0), 150, 2500) * np.exp(-tt(1.0) * 3) * 0.4, 0.06, 0.2)
save("final_hit", y, 0.9)

# ---------------------------------------------------------------- beds (13 s stereo loops)
L = 13.0; c = tt(L)
def gusts(seed, rate=0.13, depth=0.45):
    g = np.random.default_rng(seed); ph = g.uniform(0, 6, 3)
    return 1 - depth + depth * (0.5 + 0.5 * (0.6 * np.sin(2 * np.pi * rate * c + ph[0]) + 0.3 * np.sin(2 * np.pi * rate * 2.7 * c + ph[1]) + 0.1 * np.sin(2 * np.pi * rate * 6.1 * c + ph[2])))
def windch(seed, lo=60, hi=900, rate=0.13, depth=0.45):
    g = np.random.default_rng(seed); w = tilt(g.normal(0, 1, len(c)), lo, hi, 1.2); return w / w.std() * gusts(seed, rate, depth)
def room(seed, lo=40, hi=500):
    g = np.random.default_rng(seed); x = tilt(g.normal(0, 1, len(c)), lo, hi, 1.6); return x / x.std()
# the yard at night beside his burner line: a cold wind, the burners' soft roar and crackle, a far yard hum
b = np.stack([windch(101), windch(102)], 1) * 0.3 + np.stack([roar(L, 60, 700, 103), roar(L, 60, 700, 104)], 1) * 0.22
b += np.stack([crackle(L, 30, 105), crackle(L, 30, 106)], 1) * 0.6
save("amb_burners", loopify(b), 0.5)
# the yard at night away from the fire: wind, snow hiss, a sodium lamp buzz
n_ = np.stack([windch(111), windch(112)], 1) * 0.42 + np.stack([bp(R.normal(0, 1, len(c)), 3000, 9000), bp(R.normal(0, 1, len(c)), 3000, 9000)], 1) * 0.03
n_ += (np.sin(2 * np.pi * 120 * c) * 0.01 + np.sin(2 * np.pi * 240 * c) * 0.006)[:, None]
save("amb_yard_night", loopify(n_), 0.5)
# the boss's office: room tone, two heaters humming and ticking
o = np.stack([room(121, 60, 600), room(122, 60, 600)], 1) * 0.3 + (np.sin(2 * np.pi * 60 * c) * 0.04 + bp(R.normal(0, 1, len(c)), 200, 2000) * 0.05)[:, None]
for k in range(12): put(o, ring([(R.uniform(2000, 3500), 1)], 0.04, 90) * 0.06, R.uniform(0, L - 0.1), R.uniform(-0.6, 0.6))
save("amb_office", loopify(o), 0.45)
# the boss's switch in the small hours: a blizzard, strong gusting wind, snow blasting the rails
bz = np.stack([windch(131, 80, 1600, 0.2, 0.6), windch(132, 80, 1600, 0.2, 0.6)], 1) * 0.5 + np.stack([bp(R.normal(0, 1, len(c)), 2500, 9000), bp(R.normal(0, 1, len(c)), 2500, 9000)], 1) * 0.06
save("amb_blizzard", loopify(bz), 0.55)
# sunrise in the yard: still, light wind, an ice tick, a far locomotive idling
dw = np.stack([windch(141), windch(142)], 1) * 0.16 + np.stack([room(143, 25, 160), room(144, 25, 160)], 1) * 0.12
for k in range(8): put(dw, ring([(R.uniform(2000, 4000), 1)], 0.05, 70) * 0.06, R.uniform(0, L - 0.2), R.uniform(-0.8, 0.8))
save("amb_dawn", loopify(dw), 0.45)
# high over the junction: wind at height, the far hum of the city
hi_ = np.stack([windch(151, 100, 2000), windch(152, 100, 2000)], 1) * 0.3 + np.stack([room(153, 40, 300), room(154, 40, 300)], 1) * 0.15
save("amb_aerial", loopify(hi_), 0.5)
print("ok")
