# previz_v5_mux.mp4 vs Rick's 27 story Shorts

Frames measured: 1947

| Metric | Ours | Rick typical (middle half) | Rick median | Verdict | Fix |
|---|---|---|---|---|---|
| Camera perfectly still (% of frames) | 3.0 | 4.55 - 12.35 | 8.9 | OK (harmless side) |  |
| Camera drifting slowly (% of frames) | 28.7 | 22.9 - 33.7 | 25.8 | OK |  |
| Camera clearly moving (% of frames) | 68.2 | 53.85 - 71.9 | 64.0 | OK |  |
| Median camera speed (px/frame @720) | 2.73 | 2.21 - 4.1 | 3.29 | OK |  |
| Fast-move speed (p90) (px/frame @720) | 14.61 | 14.29 - 25.36 | 19.96 | OK |  |
| Camera moves per 10 s (count) | 5.1 | 5.6 - 7.5 | 6.9 | LOW | Too few distinct moves: add a new move per sentence. |
| Typical move length (s) | 0.47 | 0.4 - 0.65 | 0.52 | OK |  |
| Ease-in to peak speed (frames) | 6 | 4.0 - 7.0 | 5.0 | OK |  |
| Moves that are mostly push-in/pull-out (%) | 62.9 | 63.9 - 75.9 | 69.4 | LOW | Use more push-ins/pull-outs instead of sideways pans. |
| Camera roll per frame (p95) (deg) | 0.367 | 0.31 - 0.67 | 0.39 | OK |  |
| Longest still holds (p90) (s) | 0.21 | 0.25 - 0.54 | 0.38 | OK (harmless side) |  |
| Camera speed in the first 3 s (px/frame) | 4.4 | 3.68 - 7.83 | 6.04 | OK |  |
| Hard cuts (per min) | 4.62 | 0.92 - 4.98 | 1.94 | OK |  |
| Caption changes (per s) | 2.62 | 2.55 - 2.79 | 2.65 | OK |  |
| Brightness (0-255) | 116.7 | 106.5 - 132.2 | 116.7 | OK |  |
| Saturation (0-1) | 0.441 | 0.44 - 0.5 | 0.46 | OK |  |
| Near-black pixels (% (median)) | 1 | 0.0 - 1.0 | 1.0 | OK |  |
| Pure white pixels (%) | 1.55 | 0.95 - 3.32 | 2.06 | OK |  |
| Background detail (edge strength) | 20.1 | 14.2 - 19.8 | 17.5 | HIGH | Picture too busy/noisy. |
| Animation outside camera move (0-255 (median)) | 6.0 | 4.0 - 5.5 | 5.0 | HIGH | Too much motion noise. |
| Blurry frames (detail under 6.5, Rick's 5th percentile) (% of frames) | 0.0 | 0.2 - 5.6 | 2.6 | OK (harmless side) |  |
| Length (s) | 64.9 | 46.1 - 64.35 | 59.5 | HIGH | Longer than most of Rick's Shorts. |
| Shot changes (whips, fast moves, cuts) per 10 s (count) | 4.93 | 4.03 - 6.14 | 5.04 | OK |  |
| Longest calm stretches (p90 time between shot changes) (s) | 3.46 | 3.48 - 5.62 | 4.53 | LOW | No calm stretches: give the key lines a 3-5 s shot with only a slow drift or push-in. |
| Calm stretches of 3 s or more (count) | 9 | 4.0 - 7.0 | 5.0 | HIGH | Too many long calm shots. |
| Voice speed (syllables per s) | 4.53 | 4.55 - 4.85 | 4.67 | LOW | Voice too slow. |
| Sentence length (info only) (words per sentence) | 11.5 | 12.5 - 16.4 | 15.1 | LOW | Info only: our punctuation differs from YouTube captions. |
| Very short sentences (info only) (% of sentences) | 5.6 | 0.0 - 14.0 | 7.0 | OK |  |

## WHERE (times in s)

- Hard cuts (5): 34.3, 43.4, 50.0, 56.6, 59.0
- Shot changes (32): 0.4, 1.2, 6.0, 6.8, 10.3, 12.5, 17.0, 18.4, 19.4, 20.8, 23.9, 25.8, 27.0, 30.0, 34.3, 35.5, 38.1, 39.8, 40.5, 42.1, 42.7, 43.4, 45.2, 48.7, 50.0, 51.9, 52.4, 53.0, 56.2, 59.0, 60.4, 63.9
- Calm stretches of 3 s or more (9): 1.2-6.0, 6.8-10.3, 12.5-17.0, 20.8-23.9, 27.0-30.0, 30.0-34.3, 45.2-48.7, 53.0-56.2, 60.4-63.9
- Blurry stretches of 0.2 s or more (0): none

The detector misses some cuts that land on a similar picture; check the frames around each listed time.
