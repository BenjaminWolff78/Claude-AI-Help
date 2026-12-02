"""Sounds for "Why Beach Drivers Head for the Waves" (48 kHz, original synthesis, no samples; helpers from p15/p16).
The unlock stinger is the channel's one sound, copied from p16 (never remade); the crowd laugh is our own p16 synthesis."""
import numpy as np, soundfile as sf, os, shutil
SR = 48000; R = np.random.default_rng(1717)
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "sfx17"); os.makedirs(OUT, exist_ok=True)
for nm in ("stinger", "laugh_crowd"): shutil.copy(f"/home/claude/p16/audio/sfx16/{nm}.wav", os.path.join(OUT, nm + ".wav"))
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
def noise(d, seed=None): return (np.random.default_rng(seed) if seed is not None else R).normal(0, 1, int(d * SR))
def save(name, y, peak=0.7):
    y = y / (np.abs(y).max() + 1e-9) * peak; sf.write(os.path.join(OUT, name + ".wav"), y.astype(np.float32), SR)
def loopify(y, xf=1.0):
    n = int(xf * SR); r = np.linspace(0, 1, n)[:, None]; z = y[n:].copy(); z[-n:] = y[-n:] * (1 - r) + y[:n] * r; return z
def mx(*xs):
    n = max(len(x) for x in xs); y = np.zeros(n)
    for x in xs: y[:len(x)] += x
    return y
def thud(f0=70, d=0.3, amp=1.0):
    c = tt(d); return (np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-c * 30))) / SR) * np.exp(-c * 14) + bp(noise(d), 100, 1500) * np.exp(-c * 40) * 0.5) * amp
def surf(d, seed, lo=80, hi=3000, slope=1.1):
    """a breaking-wave roar: shaped noise"""
    x = tilt(noise(d, seed), lo, hi, slope); return x / (x.std() + 1e-9)
def engine(d, f0, f1, seed, rough=0.5):
    """a petrol engine: a pulse train at the firing rate through a low body resonance, plus intake noise"""
    c = tt(d); f = f0 + (f1 - f0) * np.clip(c / d, 0, 1) ** 0.7; ph = np.cumsum(f) / SR
    p = np.exp(-((np.mod(ph, 1.0) - 0.15) / 0.07) ** 2) * (1 + rough * np.random.default_rng(seed).normal(0, 0.3, len(c)))
    return bp(p - p.mean(), 30, 900) * 1.4 + bp(noise(d, seed + 1), 200, 2500) * 0.08 * (f / f1)
def whoosh(d, f0=300, f1=2500, seed=0):
    x = noise(d, seed); y = np.zeros(len(x)); n = 10; c = tt(d)
    for k in range(n):
        a, b = int(k * len(x) / n), int((k + 1) * len(x) / n); fc = f0 + (f1 - f0) * (k + 0.5) / n; y[a:b] = bp(x, fc * 0.6, fc * 1.6)[a:b]
    return y * np.sin(np.pi * c / d) ** 1.2
def env_ad(d, a, r): c = tt(d); return np.minimum(1, c / a) * np.exp(-np.maximum(0, c - a) / r)

# 1 the old truck already rolling down the soft sand (S1): an old six putters, the tires crunch
d = 2.6; c = tt(d); y = engine(d, 38, 46, 11, 0.6) * (0.9 + 0.1 * np.sin(2 * np.pi * 1.3 * c)) + bp(noise(d, 12), 300, 3000) * 0.12
save("engine_old", y * np.minimum(1, c / 0.05) * np.minimum(1, (d - c) / 0.6), 0.6)
# 2 the hook's wave rearing up ahead of him (1.1 s): a rising roar
d = 2.6; c = tt(d); save("wave_swell", surf(d, 21, 60, 2500) * (c / d) ** 1.6 * np.minimum(1, (d - c) / 0.25), 0.6)
# 3 the big guy slaps his door twice (5.9 s, 6.3 s): flat palm on sheet metal
d = 0.9; y = np.zeros(int(d * SR))
for t0 in (0.0, 0.4): put(y, ring([(310, 1), (720, 0.5), (1650, 0.25)], 0.3, 22) * 0.6 + bp(noise(0.3), 400, 5000) * np.exp(-tt(0.3) * 60), t0)
save("door_slap", y, 0.6)
# 4 the convoy guns it (7.4 s): three engines revving, sand hissing off the tires
d = 3.0; c = tt(d); y = np.zeros((int(d * SR), 2))
for k, (f0, f1, p, t0) in enumerate([(30, 70, 0.5, 0.0), (34, 78, 0.2, 0.15), (28, 64, 0.8, 0.3)]):
    e = engine(d - t0, f0, f1, 40 + k) * env_ad(d - t0, 0.15, 1.6); put(y, e, t0, p)
put(y, bp(noise(d, 45), 2500, 9000) * np.minimum(1, c / 0.3) * np.exp(-c * 0.8) * 0.35, 0.0, 0.4)
save("engines_rev", y, 0.6)
# 5 he pats the brass key on its string (10.2 s): a small jingle
d = 0.5; y = ring([(2950, 1), (4400, 0.6), (6100, 0.4)], d, 18) * 0.5 + ring([(3300, 1), (5200, 0.5)], d, 22) * 0.4 * (tt(d) > 0.06)
save("key_jingle", y, 0.45)
# 6 the wave rises over him (19.9 s, and the payoff wave at 60.8 s): a deep swelling roar
d = 1.9; c = tt(d); save("wave_rise", (surf(d, 61, 40, 1800, 1.3) * 1.0 + surf(d, 62, 800, 6000, 0.6) * 0.3) * (c / d) ** 1.3, 0.65)
# 7 the wave swallows his truck (21.4 s): a low boom, the crash, a long fizzing wash
d = 3.4; c = tt(d); y = np.zeros((int(d * SR), 2))
put(y, thud(48, 0.9, 1.6), 0.0)
cr = surf(d, 71, 60, 7000, 0.8) * env_ad(d, 0.03, 0.9); put(y, cr * 0.9, 0.0, -0.25); put(y, surf(d, 72, 60, 7000, 0.8) * env_ad(d, 0.03, 0.9) * 0.9, 0.0, 0.25)
put(y, bp(noise(d, 73), 2500, 12000) * env_ad(d, 0.2, 1.4) * 0.35, 0.1, 0.0)
save("wave_crash", y, 0.85)
# 8 he flicks the wipers on (22.1 s): the motor whirs, two thunks, a rubber squeak
d = 1.2; c = tt(d); y = bp(noise(d, 81), 150, 900) * 0.08 * np.minimum(1, c / 0.1)
for t0 in (0.15, 0.62): put(y, thud(120, 0.15, 0.6), t0); put(y, ring([(1800, 1), (2300, 0.5)], 0.18, 25) * 0.15 * np.sin(np.pi * tt(0.18) / 0.18), t0 + 0.08)
save("wipers", y, 0.5)
# 9 the foam slides back off his truck, water pouring out of the doors (23.8 s)
d = 2.2; c = tt(d); y = bp(noise(d, 91), 300, 4000) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * c + 1) ** 2) * env_ad(d, 0.1, 0.9)
for k in range(14): put(y, ring([(R.uniform(500, 1400), 1)], 0.06, 50) * R.uniform(0.1, 0.3), R.uniform(0, d - 0.1))
save("water_pour", y, 0.55)
# 10 the chrome truck guns it (26.4 s): a big V8 roar
d = 2.0; c = tt(d); save("engine_gun", (engine(d, 42, 110, 101, 0.4) * 1.2 + engine(d, 21, 55, 102, 0.3) * 0.6) * env_ad(d, 0.08, 1.1), 0.7)
# 11 the giant tires spin and throw a rooster tail of sand (27.6 s): a whining spin, sand hissing and spattering down
d = 2.8; c = tt(d); y = np.zeros((int(d * SR), 2))
put(y, engine(d, 60, 64, 111, 0.8) * 0.7 * np.minimum(1, (d - c) / 0.5), 0.0, -0.1)
put(y, bp(noise(d, 112), 1800, 9000) * np.minimum(1, c / 0.2) * np.minimum(1, (d - c) / 0.6) * 0.5, 0.0, 0.3)
for k in range(60): put(y, bp(noise(0.02, 200 + k), 2000, 9000) * np.exp(-tt(0.02) * 200) * R.uniform(0.2, 0.6), R.uniform(0.6, d - 0.05), R.uniform(-0.2, 0.9))
save("tire_spin", y, 0.65)
# 12 it sinks to the rims (30.5 s), the axles (32.4 s), its belly (34.2 s): a wet squelch and a groan of sand
d = 1.1; c = tt(d); f = 140 - 70 * c / d
y = bp(noise(d, 121), 80, 700) * env_ad(d, 0.05, 0.4) * 0.8 + np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ad(d, 0.1, 0.35) * 0.4
save("sink_squelch", y, 0.6)
# 13 his buddies dig with a frisbee and a cooler lid (32.6 s): rhythmic scoops of sand
d = 1.8; y = np.zeros(int(d * SR))
for k in range(6): t0 = k * 0.29 + R.uniform(0, 0.03); put(y, bp(noise(0.16, 130 + k), 900, 7000) * np.sin(np.pi * tt(0.16) / 0.16) * 0.6, t0); put(y, bp(noise(0.12, 140 + k), 300, 1500) * np.exp(-tt(0.12) * 25) * 0.3, t0)
save("dig_scrape", y, 0.5)
# 14 the teal truck rolls onto the wooden exit ramp (38.8 s): tires over boards
d = 2.2; y = engine(d, 36, 40, 141, 0.5) * 0.4
for k in range(9): put(y, mx(thud(95 + R.uniform(-10, 10), 0.16, 0.7), ring([(240, 1), (520, 0.4)], 0.12, 30) * 0.3), 0.1 + k * 0.23)
save("ramp_boards", y, 0.55)
# 15 a wave washes over the last strip of sand behind his rear tires (40.8 s)
d = 2.2; c = tt(d); save("wave_wash", (surf(d, 151, 150, 5000, 0.9) * env_ad(d, 0.25, 0.8)) * 0.9, 0.55)
# 16 dry grains roll out from under the tread like ball bearings (44.3 s): marbles clicking and rolling
d = 2.0; y = np.zeros(int(d * SR))
for k in range(70): put(y, ring([(R.uniform(2500, 5200), 1), (R.uniform(6000, 9000), 0.4)], 0.05, 80) * R.uniform(0.1, 0.5), R.uniform(0, d - 0.06))
y += bp(noise(d, 161), 600, 3000) * 0.05 * np.sin(np.pi * tt(d) / d)
save("grains_roll", y, 0.45)
# 17 knock knock on the wet tower (55.4 s): it clonks like a brick
d = 0.7; y = np.zeros(int(d * SR))
for t0 in (0.0, 0.3): put(y, mx(ring([(180, 1), (410, 0.6), (930, 0.25)], 0.2, 38) * 0.8, bp(noise(0.06, 170), 300, 2500) * np.exp(-tt(0.06) * 90) * 0.5), t0)
save("brick_knock", y, 0.6)
# 18 the ranger taps his sign with his megaphone (56.5 s): hollow plastic on painted wood, three taps
d = 0.9; y = np.zeros(int(d * SR))
for t0 in (0.0, 0.26, 0.52): put(y, mx(ring([(620, 1), (1340, 0.5), (2900, 0.2)], 0.15, 45) * 0.7, bp(noise(0.04, 180), 800, 5000) * np.exp(-tt(0.04) * 120) * 0.4), t0)
save("sign_tap", y, 0.5)
# 19 the big guy leaps off his roof (61.2 s): a whoosh, then his buddies catch him (61.8 s)
d = 1.0; y = whoosh(0.55, 250, 1800, 191) * 0.8; z = np.zeros(int(d * SR)); put(z, y, 0.0); put(z, mx(thud(90, 0.3, 1.0), bp(noise(0.2, 192), 200, 2000) * np.exp(-tt(0.2) * 30) * 0.4), 0.6)
save("leap_catch", z, 0.6)
# 20 THE FINAL HIT on "submarine" (64.38 s): the wave rolls over the chrome roof and bursts: a sub boom, the crash, the spray
d = 2.4; c = tt(d); y = np.zeros((int(d * SR), 2))
put(y, thud(38, 1.6, 2.2), 0.0)
put(y, surf(d, 201, 40, 9000, 0.7) * env_ad(d, 0.015, 0.7) * 1.1, 0.0, -0.3); put(y, surf(d, 202, 40, 9000, 0.7) * env_ad(d, 0.015, 0.7) * 1.1, 0.0, 0.3)
for k in range(30): put(y, bp(noise(0.08, 210 + k), 3000, 11000) * np.exp(-tt(0.08) * 40) * R.uniform(0.1, 0.4), abs(R.normal(0.15, 0.2)), R.uniform(-0.8, 0.8))
save("final_hit", y, 0.92)

# ---------------------------------------------------------------- beds (13 s stereo loops)
L = 13.0; c = tt(L)
def gusts(seed, rate=0.13, depth=0.45):
    g = np.random.default_rng(seed); ph = g.uniform(0, 6, 3)
    return 1 - depth + depth * (0.5 + 0.5 * (0.6 * np.sin(2 * np.pi * rate * c + ph[0]) + 0.3 * np.sin(2 * np.pi * rate * 2.7 * c + ph[1]) + 0.1 * np.sin(2 * np.pi * rate * 6.1 * c + ph[2])))
def windch(seed, lo=60, hi=900, rate=0.13, depth=0.45):
    w = tilt(noise(L, seed), lo, hi, 1.2); return w / w.std() * gusts(seed, rate, depth)
def sea(seed, period=6.4, lo=60, hi=2500):
    """surf: a roar that swells every few seconds with a hiss as each wave breaks"""
    g = np.random.default_rng(seed); ph = g.uniform(0, 1); s = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * (c / period + ph))) ** 3
    roar_ = tilt(g.normal(0, 1, len(c)), lo, hi, 1.2); hiss = bp(g.normal(0, 1, len(c)), 2500, 9000)
    return roar_ / roar_.std() * s + hiss / hiss.std() * 0.12 * s ** 2
def gull(f0, d, seed):
    g = np.random.default_rng(seed); cc = tt(d); f = f0 * (1 + 0.35 * np.sin(np.pi * cc / d)) * (1 - 0.2 * cc / d); ph = np.cumsum(f) / SR
    src = np.sin(2 * np.pi * ph) + 0.5 * np.sin(4 * np.pi * ph) + 0.25 * np.sin(6 * np.pi * ph); return src * np.sin(np.pi * cc / d) ** 0.7 * g.uniform(0.5, 1.0)
def gulls(y, n, seed, far=1.0):
    g = np.random.default_rng(seed)
    for k in range(n):
        t0 = g.uniform(0, L - 1.2); p = g.uniform(-0.8, 0.8)
        for j in range(g.integers(2, 4)): put(y, gull(g.uniform(1100, 1500), g.uniform(0.18, 0.32), seed + k * 7 + j) * 0.05 * far, t0 + j * 0.3, p)
def murmur(seed):
    g = np.random.default_rng(seed); y = np.zeros(len(c))
    for k in range(90):   # far voices: short vowel bursts
        d = g.uniform(0.15, 0.45); cc = tt(d); f = g.uniform(110, 240) * (1 + 0.05 * np.sin(2 * np.pi * 5 * cc)); ph = np.cumsum(f) / SR
        src = (np.mod(ph, 1.0) - 0.5); v = bp(src, 400, 1200) + 0.5 * bp(src, 1200, 2600); put(y, v * np.sin(np.pi * cc / d) * g.uniform(0.2, 1.0), g.uniform(0, L - 0.5))
    return y / (y.std() + 1e-9)
# the beach: surf on the left (the sea), wind, gulls
b = np.stack([sea(301) * 0.55 + windch(302) * 0.18, sea(303) * 0.4 + windch(304) * 0.18], 1); gulls(b, 6, 305)
save("amb_beach", loopify(b), 0.5)
# up on the dune: the crowd murmuring, the surf further off
dn = np.stack([murmur(311) * 0.25 + sea(312, 7.0, 60, 1500) * 0.3 + windch(313) * 0.15, murmur(314) * 0.25 + sea(315, 7.0, 60, 1500) * 0.25 + windch(316) * 0.15], 1); gulls(dn, 3, 317, 0.7)
save("amb_dune", loopify(dn), 0.5)
# big surf (the king tide arriving): louder, closer breaks
bs = np.stack([sea(321, 5.2, 40, 3500) * 0.7 + windch(322) * 0.2, sea(323, 5.2, 40, 3500) * 0.6 + windch(324) * 0.2], 1)
save("amb_surf_big", loopify(bs), 0.55)
# inside the cab under the wave: muffled water sloshing over the roof, the engine's low hum
cb = np.stack([tilt(noise(L, 331), 30, 400, 1.5), tilt(noise(L, 332), 30, 400, 1.5)], 1); cb /= cb.std()
cb = cb * 0.4 + (np.sin(2 * np.pi * 44 * c) * 0.05)[:, None]
save("amb_cab", loopify(cb), 0.45)
# the sand close-ups (slice and macro dioramas): near silence, a soft grain hiss, surf far away
mc = np.stack([bp(noise(L, 341), 2000, 8000) * 0.03 + sea(342, 8.0, 60, 800) * 0.12, bp(noise(L, 343), 2000, 8000) * 0.03 + sea(344, 8.0, 60, 800) * 0.12], 1)
save("amb_macro", loopify(mc), 0.4)
# high over the beach: wind at height, surf below
hi_ = np.stack([windch(351, 100, 2000) * 0.3 + sea(352, 6.0, 60, 1800) * 0.35, windch(353, 100, 2000) * 0.3 + sea(354, 6.0, 60, 1800) * 0.35], 1)
save("amb_high", loopify(hi_), 0.5)
print("ok", sorted(os.listdir(OUT)))
