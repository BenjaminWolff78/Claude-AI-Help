# Why Beach Drivers Head for the Waves.mp4 vs Rick's 27 story Shorts

Frames measured: 1968

| Metric | Ours | Rick typical (middle half) | Rick median | Verdict | Fix |
|---|---|---|---|---|---|
| Camera perfectly still (% of frames) | 1.7 | 4.55 - 12.35 | 8.9 | OK (harmless side) |  |
| Camera drifting slowly (% of frames) | 18.9 | 22.9 - 33.7 | 25.8 | LOW | Add slow 0.3-2 px/frame drifts and push-ins between bigger moves. |
| Camera clearly moving (% of frames) | 79.3 | 53.85 - 71.9 | 64.0 | HIGH | Camera too busy: calm some moves into drifts. |
| Median camera speed (px/frame @720) | 3.87 | 2.21 - 4.1 | 3.29 | OK |  |
| Fast-move speed (p90) (px/frame @720) | 19.18 | 14.29 - 25.36 | 19.96 | OK |  |
| Camera moves per 10 s (count) | 5.5 | 5.6 - 7.5 | 6.9 | LOW | Too few distinct moves: add a new move per sentence. |
| Typical move length (s) | 0.47 | 0.4 - 0.65 | 0.52 | OK |  |
| Ease-in to peak speed (frames) | 6 | 4.0 - 7.0 | 5.0 | OK |  |
| Moves that are mostly push-in/pull-out (%) | 68.5 | 63.9 - 75.9 | 69.4 | OK |  |
| Camera roll per frame (p95) (deg) | 0.476 | 0.31 - 0.67 | 0.39 | OK |  |
| Longest still holds (p90) (s) | 0.16 | 0.25 - 0.54 | 0.38 | OK (harmless side) |  |
| Camera speed in the first 3 s (px/frame) | 6.84 | 3.68 - 7.83 | 6.04 | OK |  |
| Hard cuts (per min) | 3.66 | 0.92 - 4.98 | 1.94 | OK |  |
| Caption changes (per s) | 2.61 | 2.55 - 2.79 | 2.65 | OK |  |
| Brightness (0-255) | 113.5 | 106.5 - 132.2 | 116.7 | OK |  |
| Saturation (0-1) | 0.399 | 0.44 - 0.5 | 0.46 | LOW | Colours too dull. |
| Near-black pixels (% (median)) | 3.0 | 0.0 - 1.0 | 1.0 | HIGH | Too much pure black: lift shadows, thinner/fewer black areas. |
| Pure white pixels (%) | 1.67 | 0.95 - 3.32 | 2.06 | OK |  |
| Background detail (edge strength) | 15.2 | 14.2 - 19.8 | 17.5 | OK |  |
| Animation outside camera move (0-255 (median)) | 4.0 | 4.0 - 5.5 | 5.0 | OK |  |
| Blurry frames (detail under 6.5, Rick's 5th percentile) (% of frames) | 8.1 | 0.2 - 5.6 | 2.6 | HIGH | Too much mush: inserts inside foliage, soft foreground layers, glows or slow dissolves. See the WHERE list for the times. |
| Length (s) | 65.6 | 46.1 - 64.35 | 59.5 | HIGH | Longer than most of Rick's Shorts. |
| Shot changes (whips, fast moves, cuts) per 10 s (count) | 4.73 | 4.03 - 6.14 | 5.04 | OK |  |
| Longest calm stretches (p90 time between shot changes) (s) | 3.94 | 3.48 - 5.62 | 4.53 | OK |  |
| Calm stretches of 3 s or more (count) | 8 | 4.0 - 7.0 | 5.0 | HIGH | Too many long calm shots. |
| Voice speed (syllables per s) | 4.04 | 4.55 - 4.85 | 4.67 | LOW (outside all 27) | Voice too slow. |
| Sentence length (info only) (words per sentence) | 13.0 | 12.5 - 16.4 | 15.1 | OK |  |
| Very short sentences (info only) (% of sentences) | 0.0 | 0.0 - 14.0 | 7.0 | OK |  |

## WHERE (times in s)

- Hard cuts (4): 4.4, 20.8, 22.0, 27.6
- Shot changes (31): 0.2, 0.8, 2.5, 4.4, 7.0, 8.5, 10.5, 12.9, 16.0, 17.4, 20.8, 22.0, 22.6, 26.6, 27.6, 31.7, 36.5, 38.5, 44.3, 44.8, 45.4, 45.9, 46.9, 48.1, 51.2, 53.0, 55.6, 56.9, 59.6, 61.0, 64.3
- Calm stretches of 3 s or more (8): 12.9-16.0, 17.4-20.8, 22.6-26.6, 27.6-31.7, 31.7-36.5, 38.5-44.3, 48.1-51.2, 61.0-64.3
- Blurry stretches of 0.2 s or more (3): 10.7-13.0, 44.3-46.3, 49.6-50.2

The detector misses some cuts that land on a similar picture; check the frames around each listed time.

