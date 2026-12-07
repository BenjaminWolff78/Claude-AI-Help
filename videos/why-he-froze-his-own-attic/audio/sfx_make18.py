"""Sounds for "Why He Froze His Own Attic" (48 kHz). Reuses our own effects from earlier videos in the project (p11-p16:
original synthesis), and synthesizes the few this story needs that we do not have: the big fan, the storm swell, the cold
attic wind, the hot attic hum, the slab slam and the final hit. The unlock stinger is the channel's one sound (p16, never remade)."""
import numpy as np, soundfile as sf, os, shutil
SR = 48000; R = np.random.default_rng(1818)
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "sfx18"); os.makedirs(OUT, exist_ok=True)
SRC = {"p13": "/home/claude/p13/audio/sfx", "p11": "/home/claude/p11/audio/sfx", "p12": "/home/claude/p12/audio/sfx",
       "p14": "/home/claude/p14/audio/sfx", "p16": "/home/claude/p16/audio/sfx16"}
REUSE = {"p13": ["amb_kitchen_night", "amb_morning", "amb_night_out", "amb_thaw", "crowd_laugh", "gate_squeak", "ice_creak", "ice_shatter",
                 "laugh_small", "plink", "plop", "pour", "ratchet", "slam", "snow_poof", "snow_step", "splash", "steam", "thud", "ticks",
                 "whoosh_soft", "wood_crack", "taps"],
         "p11": ["bags_thud", "brush", "clank", "crate_thunk", "shimmer", "glass_tap", "key_click", "boom", "crumble", "engine"],
         "p12": ["hammer"], "p14": ["amb_town_wind"], "p16": ["stinger"]}
for p, names in REUSE.items():
    for n in names: shutil.copy(os.path.join(SRC[p], n + ".wav"), os.path.join(OUT, n + ".wav"))
def tt(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d): return R.normal(0, 1, int(d * SR))
def save(name, y, peak=0.7):
    y = np.asarray(y, float); y = y / (np.abs(y).max() + 1e-9) * peak
    sf.write(os.path.join(OUT, name + ".wav"), y.astype(np.float32), SR)
def loopify(y, xf=1.0):
    n = int(xf * SR); a = y[:n].copy(); y = y[n:].copy(); w = np.linspace(0, 1, n)
    if y.ndim == 2: w = w[:, None]
    y[-n:] = y[-n:] * (1 - w) + a * w; return y
def env(d, a, r): c = tt(d); return np.minimum(1, c / a) * np.exp(-np.maximum(0, c - a) / r)
# the GALE FORCE fan: a motor hum with blade-pass flutter, and a broad roar of air
d = 2.6; t = tt(d); f0 = 38
hum = sum(np.sin(2 * np.pi * k * f0 * t) / k for k in range(1, 6)) * (0.8 + 0.2 * np.sin(2 * np.pi * 19 * t))
air = bp(noise(d), 250, 5000) * (0.7 + 0.3 * np.sin(2 * np.pi * 19 * t + 1))
save("fan_roar", (0.35 * hum + air) * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.4))
# the storm wall: a low swell of wind and rumble that rises and falls
d = 2.2; t = tt(d); sw = np.sin(np.pi * np.minimum(1, t / d)) ** 1.5
save("storm_swell", (bp(noise(d), 30, 300) * 1.4 + bp(noise(d), 300, 2500) * 0.5) * sw)
# the cold attic: wind whistling through open vents (two slow whistles over a breathy bed), stereo loop
d = 13; t = tt(d); bed = np.stack([bp(noise(d), 200, 3000), bp(noise(d), 200, 3000)], 1) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t))[:, None]
wh = np.sin(2 * np.pi * np.cumsum(880 + 120 * np.sin(2 * np.pi * 0.07 * t)) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t)) ** 3
wh2 = np.sin(2 * np.pi * np.cumsum(1240 + 90 * np.sin(2 * np.pi * 0.05 * t + 2)) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.09 * t + 1)) ** 3
save("amb_attic", loopify(bed + np.stack([0.06 * wh, 0.06 * wh2], 1)), 0.5)
# the hot attic: a warm furnace hum and soft ticks of heat, stereo loop
d = 13; t = tt(d); hm = 0.5 * np.sin(2 * np.pi * 60 * t) + 0.25 * np.sin(2 * np.pi * 120 * t) + 0.3 * bp(noise(d), 80, 600)
tk = np.zeros(len(t))
for k in range(26):
    i = int(R.uniform(0, d - 0.05) * SR); x = np.sin(2 * np.pi * 3000 * tt(0.03)) * np.exp(-tt(0.03) * 140); tk[i:i + len(x)] += x * R.uniform(0.2, 0.6)
save("amb_hot", loopify(np.stack([hm + 0.3 * tk, hm * 0.95 + 0.3 * np.roll(tk, 9000)], 1)), 0.5)
# helpers to layer the reused files
def ld(n):
    x, sr = sf.read(os.path.join(OUT, n + ".wav"), always_2d=True); return x.mean(1)
def lay(d, parts):
    y = np.zeros(int(d * SR))
    for n, at, g in parts:
        x = ld(n) if isinstance(n, str) else n; i = int(at * SR); j = min(len(y), i + len(x)); y[i:j] += x[:j - i] * g
    return y
# the slab of ice slamming onto the cab: a thud, crumbling ice, a metal crunch
d = 1.2; t = tt(d); crunch = bp(noise(d), 400, 4000) * env(d, 0.003, 0.09) + 0.6 * np.sin(2 * np.pi * 140 * t) * env(d, 0.002, 0.15)
save("slab_slam", lay(d, [("thud", 0, 1.0), ("crumble", 0.02, 0.8), ("snow_poof", 0.03, 0.5), (crunch, 0, 0.7)]))
# the final hit: half a ton of ice on the pickup: a boom, shattering ice, crumpling metal, glass
d = 1.8; t = tt(d); metal = bp(noise(d), 300, 3500) * env(d, 0.004, 0.25) + 0.5 * sum(np.sin(2 * np.pi * f * t) for f in (183, 297, 431)) * env(d, 0.002, 0.3)
save("final_hit18", lay(d, [("boom", 0, 1.0), ("ice_shatter", 0.01, 0.9), (metal, 0, 0.6), ("crumble", 0.05, 0.7), ("glass_tap", 0.12, 0.25)]), 0.85)
print(sorted(os.listdir(OUT)))
