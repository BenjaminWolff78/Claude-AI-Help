# Checkpoint 4: the previz (step 6 of 10)

Why Beach Drivers Head for the Waves. Draft previz: 270 x 480, no depth of field, bloom or soft shadows, captions on, the shots and acting as they will render. All gates below are run on the full per-frame dump of the shot code and on the draft render.

## Where the gates stand

- previz_guard (run r76, every frame): 0 FAIL, 4 WARN (G1j a few sharp speed changes at pan starts, G3b 2 frames, G10 hands a little off their card's plane on the steering wheel, G6b). None of the WARN rows is a hard rule.
- rule_audit: all 8 rows PASS. v36 checks O1 O2 P1 E1 C1: all PASS. Say-see: 21 of 21 lines PASS. Captions: 0 chunks over a face.
- Action floor on the draft (measure_like_rick.py on previz/draft14.mp4): animation 5.0 (floor 4.5), shot changes 4.88 per 10 s (floor 4.5), p90 calm 3.46 s (ceiling 5.0; the kit marks it LOW against Rick's middle half by 0.02 s), opening camera 7.0 px/f (floor 4), hard cuts 4 (limit 4, none within 1 s of each other). PASS.
- Jump scan: 0 unplanned jumps; the 4 hard cuts and the dissolves are all planned.

## What changed in this pass (decided, not asked)

- Dissolve layers keep their own shot's state: the surges, the chrome guy on his sill and the clock no longer jump inside a dissolve.
- S5: the door handles are chrome now. Up close the black handle read as a censor bar under the old man.
- S18 and S19: the ranger only ever showed as half a face on the right edge, so he stays off screen until S26. S19 is now a real medium shot: the camera rides ahead of the climbing truck and looks in through his open window, with the sea behind. A quick pan follows the wave washing over the last strip. S18 got a quick pan as he reaches the ramp.
- S12: the pan on "still rolling" is a little stronger. S25: a quick pan up to the big guy staring at the brick. He had drifted half out of frame on the right.

## Contact sheet look (once, 1 frame a second with the words)

Every line shows what it says: the old man driving into the ocean (0-3 s), the chrome guy's "Wrong way, grandpa!" in close-up (4-6 s), the convoy racing for the dunes, the old man's "Ocean's the road", the Submarine nickname with the crowd, the wave swallowing the old truck while he keeps rolling, the chrome truck guns it and sinks to the rims, the axles and the beached whale, the old man up the exit ramp as the strip disappears, the dry-sand macro (balls rolling from under the tire), the wet-sand bridges, the kid's sandcastle test, the ranger's sign, and the payoff wave over the chrome roof.

Known and left as they are: the breaker reads as a wall of water with streaks; the kid's kneel in S24 reads as standing; a red towel fills the foreground of S8.

## previz_guard (every frame)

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
| G6b | No big half-cut faces | 75 frames | a face wider than 16% of the frame that is not the subject is not cut by the edge by more than a quarter (a planned over-the-shoulder shot sets "ots": true) | WARN | chrome 46.40-46.70s (half-cut by the frame edge); chrome 50.50-51.17s (half-cut by the frame edge); bud1 50.73-51.17s (half-cut by the frame edge); hero 57.23-58.30s (half-cut by the frame edge); crowd#3 62.63-62.97s (half-cut by the frame edge) |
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

## v36 checks (O1 O2 P1 E1 C1; captions placed by cap_place.py)

| Check | What | Result | Verdict |
|---|---|---|---|
| O1 | Frame 1 already moving | subject head moved 0.262 m in 6 frames, modes ['sit'], camera moved 0.857 | PASS |
| O2 | Frame 1 subject big | smallest head width 0.0-1.5 s: 0.29 (need 0.22) | PASS |
| P1 | People on screen | no long people-less stretch | PASS |
| E1 | The ending is big | smallest largest-head width in the last 1.5 s: 0.14 (need 0.18); payoff event antenna, chrome truck, wave at least 25% of the width: True | PASS |
| C1 | Captions clear of faces | 0 captions over a face | PASS |

## Say-see, line by line (dump: who and object on screen and readable; verdict from the dump and the contact sheet)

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

## The previz kit table (measure_like_rick.py on the draft; on the draft only the camera, shot-change, calm-stretch, caption and animation rows count)

| Metric | Ours | Rick typical (middle half) | Rick median | Verdict | Fix |
|---|---|---|---|---|---|
| Camera perfectly still (% of frames) | 1.6 | 4.55 - 12.35 | 8.9 | OK (harmless side) |  |
| Camera drifting slowly (% of frames) | 23.1 | 22.9 - 33.7 | 25.8 | OK |  |
| Camera clearly moving (% of frames) | 75.2 | 53.85 - 71.9 | 64.0 | HIGH | Camera too busy: calm some moves into drifts. |
| Median camera speed (px/frame @720) | 3.68 | 2.21 - 4.1 | 3.29 | OK |  |
| Fast-move speed (p90) (px/frame @720) | 19.15 | 14.29 - 25.36 | 19.96 | OK |  |
| Camera moves per 10 s (count) | 5.3 | 5.6 - 7.5 | 6.9 | LOW | Too few distinct moves: add a new move per sentence. |
| Typical move length (s) | 0.47 | 0.4 - 0.65 | 0.52 | OK |  |
| Ease-in to peak speed (frames) | 5 | 4.0 - 7.0 | 5.0 | OK |  |
| Moves that are mostly push-in/pull-out (%) | 71.4 | 63.9 - 75.9 | 69.4 | OK |  |
| Camera roll per frame (p95) (deg) | 0.42 | 0.31 - 0.67 | 0.39 | OK |  |
| Longest still holds (p90) (s) | 0.17 | 0.25 - 0.54 | 0.38 | OK (harmless side) |  |
| Camera speed in the first 3 s (px/frame) | 7.02 | 3.68 - 7.83 | 6.04 | OK |  |
| Hard cuts (per min) | 3.66 | 0.92 - 4.98 | 1.94 | OK |  |
| Caption changes (per s) | 2.64 | 2.55 - 2.79 | 2.65 | OK |  |
| Brightness (0-255) | 111.8 | 106.5 - 132.2 | 116.7 | OK |  |
| Saturation (0-1) | 0.413 | 0.44 - 0.5 | 0.46 | LOW | Colours too dull. |
| Near-black pixels (% (median)) | 3.0 | 0.0 - 1.0 | 1.0 | HIGH | Too much pure black: lift shadows, thinner/fewer black areas. |
| Pure white pixels (%) | 1.08 | 0.95 - 3.32 | 2.06 | OK |  |
| Background detail (edge strength) | 14.2 | 14.2 - 19.8 | 17.5 | OK |  |
| Animation outside camera move (0-255 (median)) | 5.0 | 4.0 - 5.5 | 5.0 | OK |  |
| Blurry frames (detail under 6.5, Rick's 5th percentile) (% of frames) | 7.4 | 0.2 - 5.6 | 2.6 | HIGH | Too much mush: inserts inside foliage, soft foreground layers, glows or slow dissolves. See the WHERE list for the times. |
| Length (s) | 65.6 | 46.1 - 64.35 | 59.5 | HIGH | Longer than most of Rick's Shorts. |
| Shot changes (whips, fast moves, cuts) per 10 s (count) | 4.88 | 4.03 - 6.14 | 5.04 | OK |  |
| Longest calm stretches (p90 time between shot changes) (s) | 3.46 | 3.48 - 5.62 | 4.53 | LOW | No calm stretches: give the key lines a 3-5 s shot with only a slow drift or push-in. |
| Calm stretches of 3 s or more (count) | 8 | 4.0 - 7.0 | 5.0 | HIGH | Too many long calm shots. |
| Voice speed (syllables per s) | 4.04 | 4.55 - 4.85 | 4.67 | LOW (outside all 27) | Voice too slow. |
| Sentence length (info only) (words per sentence) | 13.0 | 12.5 - 16.4 | 15.1 | OK |  |
| Very short sentences (info only) (% of sentences) | 0.0 | 0.0 - 14.0 | 7.0 | OK |  |
- Hard cuts (4): 4.4, 20.8, 22.0, 27.6
- Shot changes (32): 0.2, 0.8, 2.5, 4.4, 6.8, 8.8, 10.7, 12.9, 16.0, 17.5, 20.8, 22.0, 22.5, 23.1, 26.6, 27.6, 31.7, 36.5, 38.5, 44.3, 44.8, 45.4, 45.9, 46.9, 48.1, 51.3, 53.1, 55.4, 56.9, 59.6, 61.0, 64.3
- Calm stretches of 3 s or more (8): 12.9-16.0, 17.5-20.8, 23.1-26.6, 27.6-31.7, 31.7-36.5, 38.5-44.3, 48.1-51.3, 61.0-64.3
- Blurry stretches of 0.2 s or more (3): 10.7-13.0, 31.9-32.2, 44.2-46.3

## Jump scan (design/jump_scan.py on the draft, planned cuts and dissolves excluded)

1968 frames; blank frames: []
| frame | s | change | verdict |
|---|---|---|---|
| 132 | 4.40 | 44.5 | planned |
| 624 | 20.80 | 53.5 | planned |
| 660 | 22.00 | 102.7 | planned |
| 828 | 27.60 | 55.6 | planned |

0 unplanned jumps to open and explain

