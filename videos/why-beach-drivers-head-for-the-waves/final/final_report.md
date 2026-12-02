# Why Beach Drivers Head for the Waves: final report (step 10 of 10)

**0 FAIL.** Open WARNs:
- mix_check: the old man's quoted line at 11.4 s ("Ocean's the road,") is only +4% in pitch over the narration. His calm, low voice is in the single voice take, and there is no pitch shift by rule.
- previz_guard G6b: two short half-cut faces at the frame edge, the chrome guy at 46.4-46.7 s and one crowd member at 62.6-63.0 s.
- previz_guard G10: steering-wheel hands sit about 0.3 m off the figure's own plane at 2.4-3.7 s, 9.3-9.7 s, 22.0-23.1 s and 27.6-30.3 s. On screen the hands meet the wheel.
- previz_guard G1j: sharp camera speed changes at 2.2 s, 12.4-12.5 s and 18.0 s. G3b: small head-tilt snaps on the chrome guy at 61.2 s and 61.8 s.
- Kit rows outside Rick's middle half: camera clearly moving 79% (HIGH), slow drift 19% (LOW), camera moves 5.5 per 10 s (LOW), saturation 0.40 (LOW), near-black 3.0% (HIGH, the macro shots), blurry frames 8% (HIGH, at 10.7-13.0 s, 44.3-46.3 s and 49.6-50.2 s), length 65.6 s (HIGH, inside our 44-67 s limit), calm stretches of 3 s+ 8 (HIGH), voice 4.04 syllables/s (LOW; the take was trimmed of pauses but not sped up, as you chose).

## Files

- Video: final/Why Beach Drivers Head for the Waves.mp4 (1080x1920, 30 fps, 65.6 s, -14.3 LUFS, peak -1.3 dBTP, sharpness 0.67, 4 hard cuts, 0 unplanned jumps, 0 blank frames)
- Voice: final/Why Beach Drivers Head for the Waves.mp3 (take 2, pauses trimmed, no speed-up)
- Cover: final/Why Beach Drivers Head for the Waves - cover.jpg (frame 640, 21.3 s, without captions: the old truck beside the curling wave)

## Title

**Why Beach Drivers Head for the Waves** (vidIQ 90). The other four: Why Trucks Drive Toward the Ocean (88), The Truck That Drove Into the Tide (87), How a Tiny Truck Beat the Tide (87), He Drove Straight at the Ocean (86).

## Description

When the biggest tide of the year rolled in, every truck raced for the dunes except one old man, who drove straight at the sea and was the only one who got out. Genius or just lucky?

#shorts #beachdriving #offroad

## Pinned comment

Be honest: with the biggest tide of the year coming in, are you following the old man toward the waves, or the chrome truck up to the dunes?

## Tags (each checked against the story)

beach driving, driving on the beach, driving on sand, truck stuck in sand, stuck in the sand, wet sand vs dry sand, why wet sand is hard, high tide, king tide, beach truck, off road, 4x4, sand physics, animated story, animated shorts

## vidIQ credits

60 of 60, all in step 1 (7 outlier searches and 5 title scores). None since.

## Fixed after the first full render (re-rendered as fresh parts)

- Two white frames, each followed by an unlit stretch, at the dissolves into S27 (58.4 s) and S28 (60.8-61.3 s). They came from the long chunk render; the same frames render clean as fresh parts. vs_previz.py (new) now compares every final frame with the previz and found nothing else.
- S26 (56.3-58.5 s): the camera pulls back, so the ranger's whole sign is readable and the old man is no longer cut by the right edge.
- S24 (50.5-51.2 s): framed 2.5 degrees left, so the chrome guy and his buddy are no longer half-cut at the edges.

## previz_guard on the final shot code (every frame, run r78)

| # | Check | Value | Target | Verdict | Where |
|---|---|---|---|---|---|
| G0 | Plan names found in the dump, dump complete | 0 problems | every shot's subject and cast name matches a dump key (exactly, or the same who without '#n'); a missing name turns G5-G7 off for it | PASS |  |
| G1 | Camera never jumps | 0 frames over 40 px/frame (80 in a planned whip's first 12 frames) | Rick p90 14-25 px/frame at 720 wide, never a seam jump | PASS |  |
| G1j | Camera starts and stops eased | 5 frames where speed changes by 14+ px/frame in one frame | moves ease in and out over 4-8 frames | WARN | 2.23 s, 12.40-12.50 s, 18.03 s |
| G2 | Depth of field eases | 0 frames with a blur/focus snap | blur changes at most 0.08 per frame outside a cut/dissolve (ease over 12-18 frames) | PASS |  |
| G3 | Nobody teleports, pops or vanishes | 0 frames | heads move under 0.15 m/frame (0.35 if the plan marks them fast); nobody appears/disappears while on screen | PASS |  |
| G3b | No pose snaps at shot changes | 0 seam frames; 2 frames inside shots | at a non-cut seam a person on screen changes body tilt under 2.5 deg, head tilt under 3 deg, eye look under 0.25 in one frame (inside shots 5 / 5 / 0.35); needs the dump's "pose" | WARN | 61.20s chrome tilt 5.50, headTilt 5.56; 61.80s chrome headTilt 6.39 |
| G3d | Feet never skate | 0 frames | a person moving over 0.012 m/frame with feet in frame uses mode "stride" and travels strideM per phase unit (within 30%); "walk" swings the legs in place (needs "feet" and pose.mode/phase/strideM in the dump) | PASS |  |
| G9 | Seated people sit on the seat | 0 frames | mode "sit": the seat contact height (pose.seatH) within 6 cm of the top of a listed seat under the card; a card in a profile view sits over the seat on its camera side | PASS |  |
| G10 | Hands reach what they hold | 0 frames short; 163 frames off-plane | a held or touched point is within the arm's reach (no gap over 6 cm) and within 0.3 m of the card's plane (needs pose.reach from the act's arm helper) | WARN | hero 2.43-3.67s (holds a point -0.30 m off its plane); chrome 9.30-9.70s (holds a point -0.30 m off its plane); hero 22.00-23.07s (holds a point -0.33 m off its plane); chrome 27.60-30.27s (holds a point -0.31 m off its plane) |
| G11 | Moving vehicles have a driver | 0 frames | a tag marked "vehicle": true that moves on screen has a person's head inside it ("driverless": true only when the story says so) | PASS |  |
| G3c | Props never teleport or pop | 0 frames | story objects and props (the dump's tags) move under max(0.25 m, 0.6 x size) per frame and never appear/disappear on screen (fast lifts it for a thrown thing) | PASS |  |
| G4 | Lens clearance | 0 frames | nothing within 0.5 m in frame, no head within 0.8 m, the camera never inside a solid | PASS |  |
| G5 | Faces never covered | 0 frames | no prop, solid or head nearer the lens covers 35%+ of an important face | PASS |  |
| G6 | Subject framing | 0 frames sliced; 0 frames with the face in the caption band | the subject head whole inside the frame; faces above the captions (y < 60%) | PASS |  |
| G6b | No big half-cut faces | 21 frames | a face wider than 16% of the frame that is not the subject is not cut by the edge by more than a quarter (a planned over-the-shoulder shot sets "ots": true) | WARN | chrome 46.40-46.70s (half-cut by the frame edge); crowd#3 62.63-62.97s (half-cut by the frame edge) |
| G7 | A readable face at least every 4 s | 0 stretches | outside inserts, cutaways, aerials, POV and the payoff | PASS |  |
| G12 | Quoted lines are lip-synced | 0 of 3 quotes | the speaker's mouth changes 2+ times per second with open shapes in a fifth of the frames or more during the quote (needs pose.mouth and plan lines kind "quote" with speaker) | PASS |  |
| G8 | Say-see on the previz | 0 of 21 checkable lines short | each line's who and object (plan say, matched to dump cast keys and tag names) on screen, readable, for half the line or more | PASS |  |

## rule_audit (every frame)

| Check | Ours | Target | Verdict | Where |
|---|---|---|---|---|
| A. A readable face on screen | 85% of frames; no-face stretches of 2 s+: 37.5-39.9 s, 44.2-46.4 s, 58.7-60.7 s | Rick (vidIQ, probably): Storm Oil about 68% with the longest stretch before the payoff 4 s; Samurai Thunder about 85%, longest 4.5 s (a mechanism insert) | PASS |  |
| B. No empty frames | 0 stretches with no face and no story object at 8%+ width | never an empty frame (rule 4.10) | PASS |  |
| C. Hook: the act with the hero, and the danger | act + hero first at 0.0 s | Rick: the act is being done at frame 1 and the danger is big by 3 s (Storm Oil, Samurai Thunder, Prisoner) | PASS | danger first at 1.1 s |
| D. Payoff: the story object big and readable | the story object at 25%+ of the width for 2.8 s, peak 122%; hero head 0%; hero in line with it in 0% of the shot | Rick: the event fills 40-60%+ (Storm Oil wave, Railroads fireball, Samurai cloud about 60% of the frame, Cart cloud about 70%) and the object stays readable through it; hero big beside it | PASS | list only the story object in event_tags (a splash or smoke is not the object) |
| E. Leads in different colours | hero vs chrome: hue 150 deg apart, lightness 0.03 apart | Rick: Astronauts yellow / red / purple suits; Storm Oil white chef, blue captain, red pirate | PASS |  |
| F. Quoted line at 4.5 s (chrome) | speaker head 30% of the width | a close-up or medium close-up: head 25-45% (rule 4.9) | PASS |  |
| F. Quoted line at 11.4 s (hero) | speaker head 28% of the width | a close-up or medium close-up: head 25-45% (rule 4.9) | PASS |  |
| F. Quoted line at 17.9 s (chrome) | speaker head 28% of the width | a close-up or medium close-up: head 25-45% (rule 4.9) | PASS |  |

## v36 checks (O1 O2 P1 E1 C1)

| Check | What | Result | Verdict |
|---|---|---|---|
| O1 | Frame 1 already moving | subject head moved 0.262 m in 6 frames, modes ['sit'], camera moved 0.857 | PASS |
| O2 | Frame 1 subject big | smallest head width 0.0-1.5 s: 0.29 (need 0.22) | PASS |
| P1 | People on screen | no long people-less stretch | PASS |
| E1 | The ending is big | smallest largest-head width in the last 1.5 s: 0.14 (need 0.18); payoff event antenna, chrome truck, wave at least 25% of the width: True | PASS |
| C1 | Captions clear of faces | 0 captions over a face | PASS |

## Say-see, line by line

| line (s) | words | say | shots | who on screen | object on screen | both | verdict |
|---|---|---|---|---|---|---|---|
| 0.00-4.16 | With the biggest tide of the year rolling in, he drove his t | hero drives straight at ocean | S1, S2 | 89% | 65% | 54% | PASS |
| 4.50-5.50 | "Wrong way, grandpa!" | chrome yells at old truck | S3 | 100% | 100% | 100% | PASS |
| 5.76-9.86 | yells the big guy in the chrome pickup, as every other truck | trucks race for dunes | S3, S4 | 50% | 100% | 50% | PASS |
| 10.10-11.14 | The old man just says, | hero pats key | S5 | 100% | 100% | 100% | PASS |
| 11.40-12.16 | "Ocean's the road," | hero says ocean | S5 | 100% | 100% | 100% | PASS |
| 12.52-13.98 | and rolls along the edge of the foam. | old truck rolls along foam | S6 | 100% | 73% | 73% | PASS |
| 14.26-17.18 | By the next wave, the whole beach calls him the Submarine. | crowd mocks old truck | S7, S8 | 56% | 56% | 56% | PASS |
| 17.90-19.50 | "Say hi to the fish, Submarine!" | chrome shouts at old truck | S9 | 100% | 100% | 100% | PASS |
| 19.88-22.98 | shouts the chrome guy, as a wave swallows the old man's truc | wave swallows old truck | S9, S10, S11 | 100% | 100% | 100% | PASS |
| 23.16-25.52 | But when the foam slides back, he's still rolling. | old truck rolls out of foam | S12, S13 | 99% | 99% | 99% | PASS |
| 25.52-30.12 | Up by the dunes, the chrome truck guns it, and its giant tir | chrome truck spins tires | S13, S14 | 100% | 55% | 55% | PASS |
| 30.38-32.10 | At four, they sink to the rims. | tires sink to rims | S15 | 100% | 100% | 100% | PASS |
| 32.36-33.92 | By ten past, the axles. | bud1 digs out chrome truck | S16 | 100% | 100% | 100% | PASS |
| 34.20-37.30 | By half past, it's lying on its belly like a beached whale. | kid pours water on chrome truck | S17 | 80% | 100% | 80% | PASS |
| 37.64-41.54 | The old man rolls up the exit ramp as the last strip of hard | old truck rolls up exit ramp | S18, S19 | 100% | 69% | 69% | PASS |
| 42.02-46.14 | You see, dry sand is tiny loose balls that roll out from und | narrator shows dry sand | S19, S20, S21 | - | 98% | 100% | PASS |
| 46.46-50.36 | But wet sand is glued grain to grain by tiny bridges of wate | narrator shows wet sand | S22, S23 | - | 58% | 58% | PASS |
| 50.68-52.60 | Ever built a sandcastle with dry sand? | kid flips bucket | S24 | 100% | 100% | 100% | PASS |
| 52.86-56.08 | It pours away, but damp sand stands up like a brick. | kid knocks on sandcastle | S25 | 80% | 68% | 52% | PASS |
| 56.40-60.48 | Rangers really tell beach drivers to stay on the hard sand b | ranger taps sign | S26, S27 | 51% | 51% | 51% | PASS |
| 60.76-64.68 | And as a wave rolls over the chrome roof, the beach finally  | wave rolls over chrome truck | S28, S29 | 100% | 100% | 100% | PASS |

## The kit on the final (measure_like_rick.py, every row counts)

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
- Hard cuts (4): 4.4, 20.8, 22.0, 27.6
- Shot changes (31): 0.2, 0.8, 2.5, 4.4, 7.0, 8.5, 10.5, 12.9, 16.0, 17.4, 20.8, 22.0, 22.6, 26.6, 27.6, 31.7, 36.5, 38.5, 44.3, 44.8, 45.4, 45.9, 46.9, 48.1, 51.2, 53.0, 55.6, 56.9, 59.6, 61.0, 64.3
- Calm stretches of 3 s or more (8): 12.9-16.0, 17.4-20.8, 22.6-26.6, 27.6-31.7, 31.7-36.5, 38.5-44.3, 48.1-51.2, 61.0-64.3
- Blurry stretches of 0.2 s or more (3): 10.7-13.0, 44.3-46.3, 49.6-50.2

## still_check on the final (one frame every 2 s, above the captions)

| frame | detail | flat % | bright | dark % | white % | sat |
|---|---|---|---|---|---|---|
| Why Beach Drivers He 0s **edge,white** | 8.6 | 40 | 128 | 10.5 | 0.1 | 0.47 |
| Why Beach Drivers He 2s | 9.4 | 42 | 145 | 12.5 | 10.7 | 0.42 |
| Why Beach Drivers He 4s | 13.6 | 32 | 145 | 13.7 | 5.8 | 0.33 |
| Why Beach Drivers He 6s | 14.0 | 26 | 141 | 15.2 | 4.8 | 0.31 |
| Why Beach Drivers He 8s | 16.0 | 26 | 161 | 7.7 | 4.4 | 0.33 |
| Why Beach Drivers He 10s **edge,flat** | 4.9 | 55 | 121 | 15.8 | 6.5 | 0.52 |
| Why Beach Drivers He 12s **edge** | 5.9 | 40 | 142 | 14.3 | 7.2 | 0.40 |
| Why Beach Drivers He 14s | 14.5 | 34 | 173 | 6.4 | 13.6 | 0.30 |
| Why Beach Drivers He 16s | 18.7 | 25 | 164 | 5.2 | 3.2 | 0.36 |
| Why Beach Drivers He 18s | 9.2 | 46 | 168 | 4.9 | 15.2 | 0.36 |
| Why Beach Drivers He 20s **edge,dark** | 8.5 | 42 | 158 | 2.1 | 4.0 | 0.47 |
| Why Beach Drivers He 22s **flat,white** | 9.6 | 53 | 75 | 59.6 | 1.2 | 0.50 |
| Why Beach Drivers He 24s | 9.4 | 45 | 155 | 7.1 | 6.0 | 0.40 |
| Why Beach Drivers He 26s | 10.8 | 42 | 141 | 13.9 | 1.8 | 0.35 |
| Why Beach Drivers He 28s **white** | 10.4 | 30 | 157 | 6.0 | 0.3 | 0.29 |
| Why Beach Drivers He 30s **edge,flat,lum,white** | 3.2 | 55 | 50 | 52.8 | 0.0 | 0.28 |
| Why Beach Drivers He 32s | 20.6 | 27 | 134 | 13.7 | 3.1 | 0.37 |
| Why Beach Drivers He 34s | 24.3 | 12 | 124 | 20.7 | 3.4 | 0.38 |
| Why Beach Drivers He 36s **white** | 21.6 | 14 | 108 | 32.8 | 0.4 | 0.33 |
| Why Beach Drivers He 38s | 12.3 | 19 | 128 | 9.8 | 4.6 | 0.54 |
| Why Beach Drivers He 40s | 10.1 | 29 | 136 | 12.2 | 9.2 | 0.45 |
| Why Beach Drivers He 42s **white** | 12.4 | 32 | 84 | 35.0 | 0.1 | 0.38 |
| Why Beach Drivers He 44s **edge,flat,lum,white** | 0.9 | 84 | 19 | 96.1 | 0.0 | 0.25 |
| Why Beach Drivers He 46s **white** | 18.6 | 21 | 106 | 25.5 | 0.7 | 0.48 |
| Why Beach Drivers He 48s | 9.0 | 40 | 104 | 20.2 | 3.3 | 0.29 |
| Why Beach Drivers He 50s | 23.6 | 13 | 112 | 19.7 | 1.4 | 0.32 |
| Why Beach Drivers He 52s **white** | 23.6 | 13 | 109 | 21.3 | 1.2 | 0.33 |
| Why Beach Drivers He 54s | 13.8 | 35 | 173 | 2.5 | 4.6 | 0.30 |
| Why Beach Drivers He 56s | 16.0 | 40 | 171 | 7.7 | 9.5 | 0.35 |
| Why Beach Drivers He 58s **dark** | 13.0 | 38 | 166 | 1.3 | 13.2 | 0.37 |
| Why Beach Drivers He 60s | 20.9 | 22 | 146 | 9.4 | 8.9 | 0.35 |
| Why Beach Drivers He 62s **dark** | 13.8 | 13 | 164 | 2.0 | 3.3 | 0.34 |
| Why Beach Drivers He 64s | 20.7 | 3 | 143 | 3.5 | 15.3 | 0.39 |
| Check | Median | Rick (p10 / median / p90) | Verdict |
|---|---|---|---|
| Detail (edge strength) | 13.04 | 9.1 / 13.8 / 20.4 | PASS |
| Flat (empty) area % | 32.44 | 11.2 / 32.5 / 45.2 | PASS |
| Brightness | 141.16 | 56.5 / 119.5 / 154.8 | PASS |
| Dark shadow % | 12.45 | 2.6 / 8.3 / 42.8 | PASS |
| White % | 4.04 | 1.4 / 5.2 / 14.5 | PASS |
| Saturation | 0.36 | 0.20 / 0.40 / 0.60 | PASS |

## mix_check on the final

| Row | Ours | Rick | Verdict | Fix |
|---|---|---|---|---|
| Stereo width (side/mid, dB) | -24.0 | -23.6 to -26.9 | OK |  |
| Dead air (frames >24 dB under the voice) | 0.8% (2nd pct -20.4 dB) | 0.3-0.7% (2nd pct -20.3 to -20.9) | OK |  |
| Final impact (last 2.5 s) | high band +12.3 dB at 64.3 s | Rick 3 of 3 | OK |  |
| Quoted line at 4.5 s "Wrong way, grandpa!" | pitch +102% vs narration | Rick +60/+40% (Storm Oil +5-9%) | OK |  |
| Quoted line at 11.4 s "Ocean's the road," | pitch +4% vs narration | Rick +60/+40% (Storm Oil +5-9%) | WARN | Sounds like the narrator reading it: act it in the character's register (higher and pushed for a yell or a mock, lower and flat for a deadpan or a tough guy). |
| Quoted line at 17.9 s "Say hi to the fish, Submarine!" | pitch +59% vs narration | Rick +60/+40% (Storm Oil +5-9%) | OK |  |
| Narrator pitch (median F0) | 173 Hz | 205-211 Hz | info | |

## Jump scan on the final (planned cuts and dissolves excluded)

1968 frames; blank frames: []
| frame | s | change | verdict |
|---|---|---|---|
| 132 | 4.40 | 44.0 | planned |
| 624 | 20.80 | 53.7 | planned |
| 660 | 22.00 | 102.8 | planned |
| 828 | 27.60 | 55.3 | planned |

0 unplanned jumps to open and explain

## Music and sound cue sheet

| time | what happens | music | effect | pan |
|---|---|---|---|---|
| 0.00 s | the old truck already rolling down the soft sand straight at the sea | ukulele groove from frame 1 (120 BPM, G major), bass, shaker | engine_old | +0.15 |
| 1.10 s | a big wave rears up ahead of him |  | wave_swell | -0.30 |
| 5.87 s | the big guy slaps his door twice, laughing |  | door_slap | -0.35 |
| 7.40 s | the convoy guns it up the beach toward the dunes |  | engines_rev | +0.35 |
| 10.20 s | the old man pats the brass key on its string |  | key_jingle | +0.15 |
| 14.40 s | the whole beach on the dune laughs: 'the Submarine' | the glock mocks a falling 'sub-ma-rine' | laugh_crowd | +0.20 |
| 19.90 s | a wave twice as tall as the truck rises over it | drops to a low tremolo in E minor (the fake-out) | wave_rise | -0.30 |
| 21.40 s | the wave crashes down and buries the truck in foam |  | wave_crash | +0.00 |
| 22.10 s | inside, he flicks the wipers on |  | wipers | +0.10 |
| 23.80 s | the foam slides back, water pouring out of his doors | a bright strum kicks the groove back in at 23.16 | water_pour | -0.20 |
| 26.40 s | the big guy floors it |  | engine_gun | -0.20 |
| 27.70 s | the giant tires spin; a rooster tail of sand buries the umbrella and the castle | the bass walks down by semitones, a clock ticks | tire_spin | +0.25 |
| 30.40 s | it sinks to the rims |  | sink_squelch | -0.10 |
| 32.55 s | his buddies dig with a frisbee and a cooler lid |  | dig_scrape | +0.30 |
| 34.20 s | it sinks to its belly |  | sink_squelch | +0.00 |
| 38.80 s | the teal truck rolls onto the wooden exit ramp | lifts to C with the glock tune at 37.64 | ramp_boards | +0.20 |
| 40.80 s | a wave washes over the last strip of sand behind his rear tires |  | wave_wash | -0.30 |
| 42.02 s | 'You see,': the explanation turns | the unlock stinger | stinger | centre |
| 44.30 s | dry grains roll out from under the tread like ball bearings | thins to ukulele and glock after 'You see,' | grains_roll | +0.00 |
| 55.40 s | knock knock: the wet tower clonks like a brick |  | brick_knock | +0.10 |
| 56.45 s | the ranger taps his sign with his megaphone | the full groove again | sign_tap | -0.10 |
| 60.80 s | a big wave rears up behind the chrome truck | a snare roll speeds up, the bass climbs | wave_rise | -0.30 |
| 61.20 s | he leaps off his roof into his buddies' arms |  | leap_catch | +0.10 |
| 64.38 s | FINAL HIT on 'submarine': the wave rolls over the chrome roof and bursts | the music stops dead on the hit | final_hit | +0.00 |

Beds (never drop out): 0.0-14.2 s amb_beach (the beach: surf, wind, gulls); 14.2-17.6 s amb_dune (the crowd on the dune); 17.6-22.0 s amb_surf_big (the big wave builds); 22.0-23.1 s amb_cab (inside his cab under the foam); 23.1-42.1 s amb_beach (the beach, the sinking, the ramp); 42.1-50.5 s amb_macro (the sand close-ups); 50.5-58.5 s amb_beach (the kid's castles, the ranger); 58.5-60.7 s amb_high (high over the flooded beach); 60.7-65.6 s amb_surf_big (the king tide over the chrome roof)

## Our signature

- The loophole key (a brass key on a loop of red string, hanging from the old man's ignition) is on screen at 0.0-3.7 s, 10.0-14.2 s, 20.8-25.5 s and 39.9-42.1 s. He pats it at 10.2 s and again at 41.6 s, just before the reveal at 42.0 s.
- The unlock sting plays at 42.02 s, on "You see,".
- Mute test: yes. With the sound off you still see the key, the old man driving into the sea while every other truck runs for the dunes, the chrome truck sinking to its belly, the ranger's sign (DRIVE ON HARD SAND BELOW HIGH TIDE LINE) and the wave over the chrome roof. The twist reads without the words.

## Self-review: our video next to Rick's look (CA1), one round, area by area

- **Script.** It runs 65.6 s, longer than Rick's typical 46-64 s (inside our 44-67 s limit). The voice is slower than his (4.04 against 4.55-4.85 syllables/s) because the take was kept at its natural speed. The old man's "Ocean's the road" (11.4 s) is barely above the narrator in pitch.
- **Picture.** Rick's frames are more saturated (ours 0.40 against 0.44-0.50). Our macro shots are darker and softer: the sinking rim at 30-32 s, the grains under the tire at 44-46 s and the wet-sand bridges at 49.6-50.2 s. The rim at 30-32 s reads as a plain toy disk with five black squares, where Rick's props are textured. The red towel filling the S8 foreground (16-17 s) is flat. The truck bodies are smooth single-colour panels (8 s, 36 s, 40 s); Rick's vehicles carry more wear and detail.
- **Characters.** Heads are white and lit (4.0% white, PASS) with Rick's outline, hats and small oval eyes. Two faces are half-cut at the edge for about 0.3 s each (46.4 s and 62.6 s). In S24 (50.5-52.8 s) the kid's kneel reads as standing.
- **World.** The breaker still reads as a wall of water with streaks rather than a curling wave (20-22 s, 60-64 s). The wind-blown sand is thick in S26-S27 (56-60 s) and can read as snow at a glance. Rick's sets are denser and more layered. Our beach is open by nature but still scores in his range on detail (15.2) and empty area (32%).
- **Camera.** The camera moves more than Rick's (clearly moving 79% against 54-72%) and drifts less (19% against 23-34%). There are 4 hard cuts (4.4, 20.8, 22.0, 27.6 s), and dissolves elsewhere.
- **Acting.** The hands on the wheel sit a little off the figure's plane (G10 WARN, not visible as gaps). There are small head-tilt snaps on the chrome guy at 61.2 s and 61.8 s.
- **Sound.** -14.3 LUFS, peak -1.3 dBTP. The music stops dead on the final hit at 64.38 s ("submarine"); the unlock sting plays at 42.02 s.

