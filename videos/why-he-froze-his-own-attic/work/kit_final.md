# Why He Froze His Own Attic.mp4 vs Rick's 27 story Shorts

Frames measured: 1880

| Metric | Ours | Rick typical (middle half) | Rick median | Verdict | Fix |
|---|---|---|---|---|---|
| Camera perfectly still (% of frames) | 10.0 | 4.55 - 12.35 | 8.9 | OK |  |
| Camera drifting slowly (% of frames) | 33.3 | 22.9 - 33.7 | 25.8 | OK |  |
| Camera clearly moving (% of frames) | 56.7 | 53.85 - 71.9 | 64.0 | OK |  |
| Median camera speed (px/frame @720) | 2.26 | 2.21 - 4.1 | 3.29 | OK |  |
| Fast-move speed (p90) (px/frame @720) | 9.4 | 14.29 - 25.36 | 19.96 | LOW | Big moves are too timid: make key moves faster. |
| Camera moves per 10 s (count) | 5.7 | 5.6 - 7.5 | 6.9 | OK |  |
| Typical move length (s) | 0.47 | 0.4 - 0.65 | 0.52 | OK |  |
| Ease-in to peak speed (frames) | 7 | 4.0 - 7.0 | 5.0 | OK |  |
| Moves that are mostly push-in/pull-out (%) | 66.6 | 63.9 - 75.9 | 69.4 | OK |  |
| Camera roll per frame (p95) (deg) | 0.315 | 0.31 - 0.67 | 0.39 | OK |  |
| Longest still holds (p90) (s) | 0.4 | 0.25 - 0.54 | 0.38 | OK |  |
| Camera speed in the first 3 s (px/frame) | 3.42 | 3.68 - 7.83 | 6.04 | LOW | Opening is too static: move the camera from frame 1. |
| Hard cuts (per min) | 12.45 | 0.92 - 4.98 | 1.94 | HIGH | Too many hard cuts: use motivated transitions or camera moves. |
| Caption changes (per s) | 2.44 | 2.55 - 2.79 | 2.65 | LOW | Captions change too slowly: 1-3 words, swap on every word group. |
| Brightness (0-255) | 132.0 | 106.5 - 132.2 | 116.7 | OK |  |
| Saturation (0-1) | 0.444 | 0.44 - 0.5 | 0.46 | OK |  |
| Near-black pixels (% (median)) | 1.0 | 0.0 - 1.0 | 1.0 | OK |  |
| Pure white pixels (%) | 1.8 | 0.95 - 3.32 | 2.06 | OK |  |
| Background detail (edge strength) | 14.7 | 14.2 - 19.8 | 17.5 | OK |  |
| Animation outside camera move (0-255 (median)) | 3.0 | 4.0 - 5.5 | 5.0 | LOW | Characters and world too still: add the life layer and moving props. |
| Blurry frames (detail under 6.5, Rick's 5th percentile) (% of frames) | 0.5 | 0.2 - 5.6 | 2.6 | OK |  |
| Length (s) | 62.7 | 46.1 - 64.35 | 59.5 | OK |  |
| Shot changes (whips, fast moves, cuts) per 10 s (count) | 4.63 | 4.03 - 6.14 | 5.04 | OK |  |
| Longest calm stretches (p90 time between shot changes) (s) | 3.47 | 3.48 - 5.62 | 4.53 | LOW | No calm stretches: give the key lines a 3-5 s shot with only a slow drift or push-in. |
| Calm stretches of 3 s or more (count) | 6 | 4.0 - 7.0 | 5.0 | OK |  |
| Voice speed (syllables per s) | 4.47 | 4.55 - 4.85 | 4.67 | LOW | Voice too slow. |
| Sentence length (info only) (words per sentence) | 10.5 | 12.5 - 16.4 | 15.1 | LOW (outside all 27) | Info only: our punctuation differs from YouTube captions. |
| Very short sentences (info only) (% of sentences) | 0.0 | 0.0 - 14.0 | 7.0 | OK |  |

## WHERE (times in s)

- Hard cuts (12): 7.3, 12.9, 24.4, 26.3, 28.7, 30.9, 34.0, 36.7, 41.5, 51.9, 59.9, 61.5
- Shot changes (29): 1.3, 3.1, 3.8, 7.3, 9.2, 12.2, 12.9, 15.3, 18.4, 19.2, 24.4, 26.3, 28.7, 30.9, 34.0, 36.3, 37.5, 38.0, 41.5, 42.5, 43.4, 45.3, 47.9, 50.3, 51.9, 59.9, 60.8, 61.5, 62.1
- Calm stretches of 3 s or more (6): 3.8-7.3, 15.3-18.4, 19.2-24.4, 30.9-34.0, 38.0-41.5, 51.9-59.9
- Blurry stretches of 0.2 s or more (1): 61.5-61.8

The detector misses some cuts that land on a similar picture; check the frames around each listed time.

