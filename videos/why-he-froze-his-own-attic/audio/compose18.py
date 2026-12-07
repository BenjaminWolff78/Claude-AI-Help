"""Original underscore for "Why He Froze His Own Attic" (62.67 s; it stops dead on the final hit at 62.12 s, "pickup").
A wintry comedy at 116 BPM: pizzicato strings on the off-beats, an upright bass on 1 and 3, sleigh bells on the eighths, a
celesta answer at the end of each phrase. The setup (the hero's cold attic) sits in B minor, sly and tiptoeing; "By morning"
lifts to D major with full sleigh bells; "But by ten" (the neighbour's turn) moves to G; from "By two" the bass walks down by
semitones under a ticking clock (it is going wrong); after "You see," it thins to pizzicato and celesta; "At three a.m." drops
to a low tremolo, a snare roll speeds up, the bass climbs, and the music stops dead on the hit. Original composition."""
import numpy as np, soundfile as sf, os
SR = 44100; BPM = 116; B = 60 / BPM; L = 62.67; HIT = 62.12
N = int(L * SR); out = np.zeros((N, 2)); rng = np.random.default_rng(1818)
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
def pizz(f, d=0.35):
    t = tt(d); y = sum((1 / k ** 1.4) * np.sin(2 * np.pi * k * f * t + 0.3 * k) * np.exp(-t * (9 + 4 * k)) for k in range(1, 8))
    return y * (1 - np.exp(-t * 2500)) + 0.08 * bp(rng.normal(0, 1, len(t)), 800, 4000) * np.exp(-t * 200)
def chord(notes, d=0.3, g=1.0, spread=0.008):
    y = np.zeros(int((d + spread * len(notes)) * SR))
    for i, n in enumerate(notes): x = pizz(midi(n), d); a = int(i * spread * SR); y[a:a + len(x)] += x
    return y * g
def bass(f, d):
    t = tt(d); y = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    return y * np.exp(-t * 5.0) * (1 - np.exp(-t * 500)) * np.minimum(1, np.maximum(0, (d - t) / 0.04))
def celesta(f, d=1.0):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 8) + 0.08 * np.sin(2 * np.pi * 4.1 * f * t) * np.exp(-t * 16)) * np.exp(-t * 3.0) * (1 - np.exp(-t * 1500))
def bells(d=0.12, g=1.0):
    t = tt(d); jing = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f in rng.uniform(5200, 9000, 6)) / 6
    return (0.6 * bp(rng.normal(0, 1, len(t)), 4000, 12000) + jing) * np.exp(-t * 32) * np.minimum(1, t / 0.004) * g
def tick(): t = tt(0.05); return np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 110) + 0.4 * bp(rng.normal(0, 1, len(t)), 2000, 7000) * np.exp(-t * 160)
def trem(f, d):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.003 * f * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 8 * t)) * np.minimum(1, t / 0.3) * np.minimum(1, np.maximum(0, (d - t) / 0.3))
def snare(g=1.0): t = tt(0.12); return (bp(rng.normal(0, 1, len(t)), 1200, 8000) * np.exp(-t * 32) + 0.4 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 40)) * g
def timp(f=55, g=1.0): t = tt(0.9); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 1.5 * f * t)) * np.exp(-t * 3.5) * (1 - np.exp(-t * 400)) * g

CH = {"Bm": [59, 62, 66, 71], "G": [55, 59, 62, 67], "Em": [52, 55, 59, 64], "F#": [54, 58, 61, 66], "D": [57, 62, 66, 69],
      "A": [57, 61, 64, 69], "C": [55, 60, 64, 67], "Am": [57, 60, 64, 69]}
ROOT = {"Bm": 35, "G": 31, "Em": 28, "F#": 30, "D": 38, "A": 33, "C": 36, "Am": 33}
T0 = 0.0
def section(a, b, prog, bl=True, ce=True, gain=1.0, bassOn=True, tune=(83, 86, 90, 88)):
    """off-beat pizzicato, bass on 1 and 3, sleigh bells on the eighths, a celesta answer every 4 bars"""
    nb = int(np.floor((b - a) / B))
    for k in range(nb):
        t = a + k * B; bar = int((t - T0) / (4 * B)); ch = prog[bar % len(prog)]; beat = k % 4
        add(chord(CH[ch], 0.3, 0.34 * gain), t + B / 2, 0.25)
        if bassOn and beat in (0, 2): add(bass(midi(ROOT[ch] + 12 + (7 if beat == 2 else 0)), B * 0.95), t, -0.05, 0.55 * gain)
        if bl: add(bells(0.1, 0.07 * gain), t, -0.35); add(bells(0.08, 0.11 * gain), t + B / 2, -0.35)
        if ce and beat == 0 and bar % 4 == 3:
            for i, n in enumerate(tune): add(celesta(midi(n)), t + i * B / 2, 0.4, 0.14 * gain)

# 0.0-21.5 the setup, B minor, tiptoeing: groove from frame 1 (he is already blasting cold air in)
section(0.0, 21.5, ["Bm", "G", "Em", "F#"], bl=False, tune=(78, 81, 83, 82))
add(timp(41.2, 0.7), 1.18, 0.0)                              # "blizzard": the storm wall
for i, n in enumerate([83, 82, 81]): add(celesta(midi(n)), 7.7 + i * 0.22, 0.4, 0.16)       # "Building a freezer?" mocks
for i, n in enumerate([90, 93, 95, 98]): add(celesta(midi(n)), 19.7 + i * 0.16, -0.3, 0.12)  # spiders in scarves: a shiver
# 21.58-26.4 "By morning": D major, sleigh bells, the street calls him the Snowman (a two-note fall)
T0 = 21.58
add(chord(CH["D"], 0.6, 0.5), 21.58, 0.2)
section(21.58, 26.4, ["D", "A", "G", "A"])
for i, n in enumerate([86, 81]): add(celesta(midi(n)), 25.8 + i * 0.3, 0.4, 0.2)
# 26.42-37.3 "But by ten": the neighbour's turn, G major, smug
T0 = 26.42
add(chord(CH["G"], 0.6, 0.5), 26.42, -0.2); add(timp(49, 0.4), 26.42)
section(26.42, 37.3, ["G", "C", "G", "D"], tune=(79, 83, 86, 84))
# 37.38-42.9 "By two": it goes wrong: the bass walks down by semitones, a clock ticks
for k in range(int((42.9 - 37.38) / B)):
    t = 37.38 + k * B; bar = k // 4; beat = k % 4; root = 43 - bar % 12
    if beat in (0, 2): add(bass(midi(root), B * 0.95), t, -0.05, 0.55)
    if beat in (1, 3): add(chord([root + 24, root + 27, root + 31], 0.25, 0.24), t + B / 2, 0.25)
    add(tick(), t, 0.5, 0.10); add(tick(), t + B / 2, 0.5, 0.05)
# 43.02-52.0 after "You see,": thinner (no bells, no bass for the first phrase), curious celesta steps
T0 = 43.02
section(43.02, 46.1, ["Em", "C", "G", "D"], bl=False, bassOn=False, gain=0.85)
section(46.1, 52.0, ["Em", "C", "G", "D"], bl=False, gain=0.9)
for k, n in enumerate([76, 79, 83, 81, 79, 76]): add(celesta(midi(n)), 46.5 + k * 2 * B, 0.4, 0.1)
# 52.04-58.9 the proof and the builder: the groove again, lighter bells
T0 = 52.04
section(52.04, 58.9, ["D", "A", "Bm", "G"], gain=0.95)
# 58.94-62.12 "At three a.m.": a low tremolo, then a snare roll speeding up, the bass climbing, nothing on the hit
add(trem(midi(35), 1.2), 58.94, -0.2, 0.22); add(trem(midi(42), 1.2), 58.94, 0.2, 0.12)
t = 59.9; gap = 0.25
while t < HIT - 0.02:
    add(snare(0.10 + 0.25 * (t - 59.9) / (HIT - 59.9)), t, 0.1); t += gap; gap = max(0.045, gap * 0.92)
for i, n in enumerate([35, 37, 38, 40, 42, 43]): add(bass(midi(n + 12), 0.37), 59.95 + i * 0.36, -0.05, 0.5)

out[int(HIT * SR):] = 0
fade = int(0.004 * SR); out[int(HIT * SR) - fade:int(HIT * SR)] *= np.linspace(1, 0, fade)[:, None]
d = int(0.018 * SR); side = np.zeros_like(out); side[d:, 1] = out[:-d, 0] * 0.12; out += side
out /= np.abs(out).max() + 1e-9; out *= 0.8
sf.write(os.path.join(HERE, "music18.wav"), out.astype(np.float32), SR)
print("music18.wav", round(L, 2), "s")
