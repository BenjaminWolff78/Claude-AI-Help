# Checkpoint 4 — previz: "Why He Froze His Own Attic"

**FAIL rows first:**
- Kit action floor, animation outside the camera move: **3.0** on the draft (gate 4.5+). Measured per shot, the calm shots were the kitchen, the slices, the pickup and the 3 a.m. shots. Fix applied after this draft: slow orbits (0.1-0.2°/frame) round the aim on 12 static shots so near and far parts of each set slide against each other. It is re-measured on the final render, and the result is in the final table.
- clean_scan BLIP: 15 one-frame pops, 10 of them inside planned whips and punches (the draft has no motion blur). The S3/S35 plume wash (a 9.5% white flicker) and the camera passing through the fan and vent slats were fixed. The rest are checked on every final chunk.

**Fixed after the first full draft (67 min render):**
- The S3 dive flew through the fan, past the hero's head and through the vent slats. Now the camera stops in front of the GALE FORCE fan, then a 6-frame dissolve (new shot S35) goes inside the attic, with the camera beside the plume.
- S29's camera was inside the pickup's open side and later inside the hero's house wall. The pickup comparison is now one high view from the hero's side: the snow hat on the cab roof, the bare steaming hood with its NEW tag, and the hero patting the roof. The neighbor was removed from those two shots (his face was cut by the bottom edge).
- White frames at 51.9 s and dark, wrong lighting for the rest of the long single render: a renderer glitch in long sessions. Fresh renders of the same frames are clean, so the final renders in 80-frame chunks.
- Holds: S5 pushes in on the dial, S6 and S18 arc, S30 pushes in, S31 pulls back and rises. S13 now pulls back along the ridge, so it no longer repeats S12's framing.
- Whips: there were 5 hard cuts and a 4% whip share. Now there are 2-3 hard cuts and a 5.4-6.1% whip share: S15 whips off the 3 FT stake over every roof, S27 whips out to the whole slice on "shingles", S34 tilts down with the falling ice onto the pickup, and the S17 and S21 whips are faster.
- Look fixes from checkpoint 3 are in: clean snow, the blue meltwater, ice dam and pond in the cutaway, the 3 a.m. grade and the clock reading 3:00.

## Gates on the dump (render-free), latest run
previz_guard 0 FAIL (WARN: G1j, G3b mailman limbo tilt, G10 neighbor's hand off-plane at dinner, G6b hero half-cut for one frame at 2.9 s), v37_checks 0 FAIL, cap_place 169 chunks / 0 over a face, v36 checks O1 O2 P1 E1 C1 all PASS, rule_audit 0 FAIL, plan_check 0 FAIL 0 WARN.

## rick_scan.py (draft10, the corrected draft)
sp% <1,1-3,3-8,8-20,20-40,40-80,>80: 35,22,18,14,8,2,0 na0
sp p10/50/90/99 0.3/2.0/20.4/52.4
anim p10/50/90 1.1/6.8/23.4
static frames 651 anim p10/50/90 0.56/2.71/16.74
identical frames 4
d: n38 total 18.4s median 0.40s max 1.30 | M: n27 total 11.8s median 0.27s max 1.77 | W: n11 total 3.4s median 0.33s max 0.57 | H: n34 total 29.1s median 0.60s max 3.67
phase changes per s: 1.76
row                      ours     Rick middle half   Rick range   verdict
sp_p50                      2.03     2.80-6.70          1.10-19.40   WARN
sp_p90                     20.40    24.80-35.90        13.60-45.80   WARN
sp_p99                     52.35    54.10-79.20        34.10-88.70   WARN
whip_share                  0.05     0.08-0.12          0.05-0.33    WARN
hold_share                  0.46     0.25-0.48          0.03-0.59    PASS
phase_changes_per_s         1.76     1.43-1.80          1.16-2.00    PASS
dissolve_frames_median      6.00     5.00-11.00         3.00-13.00   PASS
hard_cuts                   3.00     0.00-4.00          0.00-4.00    PASS
longest_hold_s              3.67     1.40-4.30          0.70-9.50    WARN (only if the picture animates inside it)
long holds over 2.5 s: 7.1s(3.7), 23.2s(3.2)

Holds over 3 s and what moves inside them: 7.1 s (3.7 s): the neighbor guffaws, shaking his mug over the fence; the snap zoom at 7.24 s; the hero turns at 9.2 s. 23.2 s (3.2 s): the snow-stake whip lands, then the crash-in on the kid and granny laughing, the kid's snap laugh and the HA HA pop.

## Kit (measure_like_rick.py, draft10; on the draft only the camera, shot-change, calm-stretch, caption and animation rows count)
| Metric | Ours | Rick typical (middle half) | Rick median | Verdict | Fix |
|---|---|---|---|---|---|
| Camera perfectly still (% of frames) | 13.2 | 4.55 - 12.35 | 8.9 | HIGH | Camera sits dead still too often: keep a slow push-in or drift under holds. |
| Camera drifting slowly (% of frames) | 36.6 | 22.9 - 33.7 | 25.8 | OK (harmless side) |  |
| Camera clearly moving (% of frames) | 50.3 | 53.85 - 71.9 | 64.0 | LOW | Too static: add push-ins, short glides and tracking on action. |
| Median camera speed (px/frame @720) | 2.03 | 2.21 - 4.1 | 3.29 | LOW | Camera too slow overall. |
| Fast-move speed (p90) (px/frame @720) | 9.92 | 14.29 - 25.36 | 19.96 | LOW | Big moves are too timid: make key moves faster. |
| Camera moves per 10 s (count) | 5.9 | 5.6 - 7.5 | 6.9 | OK |  |
| Typical move length (s) | 0.43 | 0.4 - 0.65 | 0.52 | OK |  |
| Ease-in to peak speed (frames) | 5 | 4.0 - 7.0 | 5.0 | OK |  |
| Moves that are mostly push-in/pull-out (%) | 65.6 | 63.9 - 75.9 | 69.4 | OK |  |
| Camera roll per frame (p95) (deg) | 0.242 | 0.31 - 0.67 | 0.39 | OK (harmless side) |  |
| Longest still holds (p90) (s) | 0.4 | 0.25 - 0.54 | 0.38 | OK |  |
| Camera speed in the first 3 s (px/frame) | 5.51 | 3.68 - 7.83 | 6.04 | OK |  |
| Hard cuts (per min) | 10.53 | 0.92 - 4.98 | 1.94 | HIGH | Too many hard cuts: use motivated transitions or camera moves. |
| Caption changes (per s) | 2.55 | 2.55 - 2.79 | 2.65 | OK |  |
| Brightness (0-255) | 137.6 | 106.5 - 132.2 | 116.7 | HIGH | Too bright/washed out. |
| Saturation (0-1) | 0.359 | 0.44 - 0.5 | 0.46 | LOW | Colours too dull. |
| Near-black pixels (% (median)) | 0.0 | 0.0 - 1.0 | 1.0 | OK |  |
| Pure white pixels (%) | 1.01 | 0.95 - 3.32 | 2.06 | OK |  |
| Background detail (edge strength) | 12.9 | 14.2 - 19.8 | 17.5 | LOW | Worlds too plain: add texture, props and small geometry. |
| Animation outside camera move (0-255 (median)) | 3.0 | 4.0 - 5.5 | 5.0 | LOW | Characters and world too still: add the life layer and moving props. |
| Blurry frames (detail under 6.5, Rick's 5th percentile) (% of frames) | 0.3 | 0.2 - 5.6 | 2.6 | OK |  |
| Length (s) | 62.7 | 46.1 - 64.35 | 59.5 | OK |  |
| Shot changes (whips, fast moves, cuts) per 10 s (count) | 4.47 | 4.03 - 6.14 | 5.04 | OK |  |
| Longest calm stretches (p90 time between shot changes) (s) | 4.22 | 3.48 - 5.62 | 4.53 | OK |  |
| Calm stretches of 3 s or more (count) | 7 | 4.0 - 7.0 | 5.0 | OK |  |
| Voice speed (syllables per s) | 4.47 | 4.55 - 4.85 | 4.67 | LOW | Voice too slow. |
| Sentence length (info only) (words per sentence) | 10.5 | 12.5 - 16.4 | 15.1 | LOW (outside all 27) | Info only: our punctuation differs from YouTube captions. |
| Very short sentences (info only) (% of sentences) | 0.0 | 0.0 - 14.0 | 7.0 | OK |  |

## Say-see (v37 K1 on the dump)
| line object | word time | verdict |
|---|---|---|
| storm | 1.17-1.53 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| cold air | 2.37-2.77 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| pickup | 4.83-5.10 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| thermostat | 6.17-6.53 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| neighbor | 7.63-8.30 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| hero | 9.37-9.83 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| insulation | 13.23-13.77 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| vent | 15.93-16.23 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| fan | 16.90-17.27 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| spiders | 19.77-20.20 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| snow stake | 22.33-22.77 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| roof | 23.57-24.03 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| snowman | 25.77-26.20 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| roof | 27.83-28.47 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| neighbor | 28.80-29.73 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| tomatoes | 32.97-33.37 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| icicles | 34.93-35.43 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| icicles | 38.97-39.27 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| soup | 42.53-42.90 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| snow | 44.87-45.17 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| ice dam | 48.90-49.30 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| shingles | 50.93-51.43 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| hood | 53.67-53.87 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| thermometers | 56.13-56.40 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |
| pickup | 62.13-62.47 s | PASS (K1: key object 20%+ wide, a person's head 14%+, for 60%+ of the word) |

## Clean scan (draft10)
clean_scan previz/draft10.mp4: 1880 frames at 270x480; excused (cuts/impacts +-1): [30, 61, 88, 110, 176, 214, 275, 314, 346, 388, 442, 490, 538, 589, 643, 733, 790, 824, 860, 930, 1021, 1065, 1104, 1119, 1196, 1244, 1276, 1288, 1382, 1480, 1558, 1612, 1651, 1710, 1765, 1800, 1829, 1846, 1864]

| Check | Frames | Verdict | Where (frame, share %, x %, y %) |
|---|---|---|---|
| BLIP (one-frame flicker / z-fight / pop over 0.30% of the frame) | 15 | FAIL | [(83, 0.38, 68, 60), (85, 1.67, 49, 55), (278, 0.52, 57, 86), (279, 0.32, 46, 79), (280, 0.39, 37, 83), (533, 0.6, 20, 36), (687, 0.64, 52, 65), (688, 1.08, 65, 67), (795, 0.46, 68, 83), (796, 1.0, 80, 86), (797, 1.27, 94, 90), (1072, 0.42, 8, 97), (1073, 0.36, 20, 97), (1074, 0.7, 29, 96), (1090, 0.43, 58, 58)] |
| STUTTER (repeated frame inside a move) | 0 | PASS | [] |
| BLANK (black, white or flat frame) | 0 | PASS | [] |

1 FAIL


Contact sheet: previz/checkpoint4_contact.jpg, one frame per second of the corrected draft (shot fixes made after the last range render, such as the neighbor's removal from S28-S29 and the orbits, are not in it).
Next: the final render in 80-frame chunks, then the sound (already mixed: -14.31 LUFS, true peak -1.25 dBTP, voice the loudest element), then QA.
