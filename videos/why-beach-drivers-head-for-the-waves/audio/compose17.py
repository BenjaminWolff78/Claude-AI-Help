"""Original underscore for "Why Beach Drivers Head for the Waves" (65.6 s; it stops dead on the final hit at 64.38 s, "submarine").
Quirky beach comedy at 120 BPM in G major: plucked ukulele chords on the off-beats, an upright bass on 1 and 3, a shaker on the
eighths, a glockenspiel answer at the end of each phrase. The fake-out (the wave swallows his truck, 19.9-23.2 s) drops to a
low tremolo; "he's still rolling" kicks it back in. The chrome truck's sinking (25.5-37.4 s) walks the bass down by semitones
with a ticking clock. The ramp (37.6 s) lifts to C with the glock tune; the explanation after "You see," (42.0 s) thins to
ukulele and glock; the payoff builds with a snare roll and a rising bass and stops dead on the hit. Original composition."""
import numpy as np, soundfile as sf, os
SR = 44100; BPM = 120; B = 60 / BPM; L = 65.6; HIT = 64.38
N = int(L * SR); out = np.zeros((N, 2)); rng = np.random.default_rng(1717)
HERE = os.path.dirname(os.path.abspath(__file__))
def midi(n): return 440 * 2 ** ((n - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def add(x, t, pan=0.0, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i >= N or j <= i or t >= HIT: return
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    out[i:j, 0] += x[:j - i] * g * l; out[i:j, 1] += x[:j - i] * g * r
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def uke(f, d=0.6, bright=1.0):
    t = tt(d); y = sum((1 / k ** 1.25) * np.sin(2 * np.pi * k * f * t + k) * np.exp(-t * (3.2 + 2.2 * k / bright)) for k in range(1, 9))
    return y * (1 - np.exp(-t * 1500)) + 0.15 * bp(rng.normal(0, 1, len(t)), 1500, 6000) * np.exp(-t * 120)
def strum(notes, d=0.5, g=1.0, spread=0.012):
    y = np.zeros(int((d + spread * len(notes)) * SR))
    for i, n in enumerate(notes): x = uke(midi(n), d); a = int(i * spread * SR); y[a:a + len(x)] += x
    return y * g
def bass(f, d):
    t = tt(d); y = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.1 * np.sin(6 * np.pi * f * t)
    return y * np.exp(-t * 4.5) * (1 - np.exp(-t * 600)) * np.minimum(1, np.maximum(0, (d - t) / 0.04))
def glock(f, d=0.9):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 12)) * np.exp(-t * 3.5) * (1 - np.exp(-t * 2000))
def shaker(d=0.07, g=1.0):
    t = tt(d); return bp(rng.normal(0, 1, len(t)), 3500, 11000) * np.exp(-t * 55) * np.minimum(1, t / 0.006) * g
def tick(): t = tt(0.05); return np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 110) + 0.4 * bp(rng.normal(0, 1, len(t)), 2000, 7000) * np.exp(-t * 160)
def trem(f, d):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.003 * f * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 7.5 * t)) * np.minimum(1, t / 0.4) * np.minimum(1, np.maximum(0, (d - t) / 0.3))
def snare(g=1.0): t = tt(0.12); return (bp(rng.normal(0, 1, len(t)), 1200, 8000) * np.exp(-t * 32) + 0.4 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 40)) * g
def kick(g=1.0): t = tt(0.25); return np.sin(2 * np.pi * np.cumsum(55 * (1 + 1.5 * np.exp(-t * 35))) / SR) * np.exp(-t * 9) * g

# chords (ukulele voicings, MIDI) and bass roots
CH = {"G": [67, 71, 74, 79], "Em": [64, 67, 71, 76], "C": [60, 64, 67, 72], "D": [62, 66, 69, 74], "Am": [57, 64, 69, 72]}
ROOT = {"G": 43, "Em": 40, "C": 36, "D": 38, "Am": 45}
PROG = ["G", "Em", "C", "D"]
T0 = 0.0
def section(a, b, prog=PROG, sh=True, gl=True, gain=1.0, bassOn=True):
    """steady groove from a to b: off-beat strums, bass on 1 and 3, shaker on the eighths, a glock answer every 4 bars"""
    nb = int(np.floor((b - a) / B))
    for k in range(nb):
        t = a + k * B; bar = int((t - T0) / (4 * B)); ch = prog[bar % len(prog)]; beat = k % 4
        if t >= b: break
        add(strum(CH[ch], 0.45, 0.32 * gain), t + B / 2, 0.25)                        # the off-beat chop
        if bassOn and beat in (0, 2): add(bass(midi(ROOT[ch] + (7 if beat == 2 else 0)), B * 0.95), t, -0.05, 0.55 * gain)
        if sh: add(shaker(0.07, 0.10 * gain), t, -0.35); add(shaker(0.06, 0.16 * gain), t + B / 2, -0.35)
        if gl and beat == 0 and bar % 4 == 3:
            for i, n in enumerate([79, 83, 86, 84]): add(glock(midi(n + 12 * 0)), t + i * B / 2, 0.4, 0.14 * gain)

# 0.0-19.9 the setup: the groove from frame 1 (he is already driving at the sea)
section(0.0, 19.9)
add(kick(0.5), 0.0)
# 14.3-17.2 "the whole beach calls him the Submarine": the glock mocks a "sub-ma-rine" fall
for i, n in enumerate([84, 83, 79]): add(glock(midi(n)), 15.0 + i * 0.25, 0.4, 0.18)
# 19.9-23.16 the fake-out: the wave swallows the truck; the groove drops to a low tremolo and a held E minor
add(trem(midi(40), 3.4), 19.9, -0.2, 0.22); add(trem(midi(47), 3.4), 19.9, 0.2, 0.14); add(trem(midi(52), 3.2), 20.1, 0.0, 0.08)
# 23.16 "But when the foam slides back, he's still rolling": a bright strum kicks the groove back in
add(strum(CH["G"], 0.8, 0.5), 23.16, 0.2); add(kick(0.6), 23.16)
section(23.66, 25.5)
# 25.5-37.4 the chrome truck sinks: the bass walks down by semitones every bar, a clock ticks, the strums thin out
for k in range(int((37.4 - 25.5) / B)):
    t = 25.5 + k * B; bar = k // 4; beat = k % 4
    root = 43 - bar % 12
    if beat in (0, 2): add(bass(midi(root), B * 0.95), t, -0.05, 0.55)
    if beat == 1 or beat == 3: add(strum([root + 24, root + 27, root + 31], 0.35, 0.22), t + B / 2, 0.25)
    add(tick(), t, 0.5, 0.10); add(tick(), t + B / 2, 0.5, 0.05)
    if beat == 0 and bar % 2 == 1: add(glock(midi(root + 36)), t, -0.4, 0.10)
# 37.64-42.0 the old man rolls up the ramp: the lift to C, the glock tune
T0 = 37.64
section(37.64, 42.0, ["C", "G", "D", "G"])
for i, n in enumerate([76, 79, 84, 83, 81, 79]): add(glock(midi(n)), 37.64 + i * B, 0.35, 0.16)
# 42.02-56.3 the explanation after "You see,": thinner (no shaker, no bass for the first phrase), curious glock steps
T0 = 42.02
section(42.02, 46.0, ["Em", "C", "G", "D"], sh=False, bassOn=False, gain=0.85)
section(46.0, 56.3, ["Em", "C", "G", "D"], sh=False, gain=0.9)
for k, n in enumerate([76, 79, 83, 81, 79, 76, 74, 76]): add(glock(midi(n)), 46.46 + k * 2 * B, 0.4, 0.1)
# 56.3-60.7 the ranger: the full groove again
T0 = 56.3
section(56.3, 60.76)
# 60.76-64.38 the payoff: a snare roll speeding up, the bass climbing, then nothing on the hit
section(60.76, 63.0, ["D", "D", "D", "D"], gain=1.0)
t = 60.76; gap = 0.25
while t < HIT - 0.02:
    add(snare(0.10 + 0.25 * (t - 60.76) / (HIT - 60.76)), t, 0.1); t += gap; gap = max(0.045, gap * 0.93)
for i, n in enumerate([38, 40, 42, 43, 45, 47, 49, 50]): add(bass(midi(n), 0.42), 61.0 + i * 0.42, -0.05, 0.5)

# the cut: silence from the hit on (the final hit is an effect, nothing musical follows it)
out[int(HIT * SR):] = 0
fade = int(0.004 * SR); out[int(HIT * SR) - fade:int(HIT * SR)] *= np.linspace(1, 0, fade)[:, None]
# stereo width: a 18 ms Haas on a little of the strum side
d = int(0.018 * SR); side = np.zeros_like(out); side[d:, 1] = out[:-d, 0] * 0.12; out += side
out /= np.abs(out).max() + 1e-9; out *= 0.8
sf.write(os.path.join(HERE, "music17.wav"), out.astype(np.float32), SR)
print("music17.wav", round(L, 2), "s")
