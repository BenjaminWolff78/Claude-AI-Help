# Why He Froze His Own Attic: final report (step 10 of 10)

## Open rows first

- **FAIL (action floor, kit row "Animation outside camera move"): 3.0 against Rick's 4.0-5.5; the floor is 4.5.** The people and the world move less between camera moves than his do, across the whole video. Fixing it means a busier world (more life in every shot) and a full re-render of about 3-5 hours. Not done: offered.
- WARN (mix_check): the hero's quoted line at 9.4 s ("Heat stays downstairs,") sits 19% below the narrator's pitch, so it sounds read rather than acted. There was one voice take and the budget allows a second only for pace or a mangled word.
- WARN (rick_scan): every camera row is inside Rick's range, and several sit under his middle half: median speed 1.78 (his 2.80-6.70), fast moves p90 21 (24.8-35.9), whip share 0.06 (0.08-0.12). One hold of 3.2 s at 23.2-26.4 s (the snowman, the kid and granny laughing, a crash-in at 24.4 s), with the picture animating inside it.
- Kit rows that misread whips (the v38 prompt retired the kit's tracker for moves; rick_scan is the camera measure): hard cuts 12.45 per minute HIGH (rick_scan counts 3 real cuts: 24.45, 28.68 and 61.55 s), fast moves p90 LOW, first 3 s camera speed LOW.
- Other LOW kit rows: voice speed 4.47 syllables/s (Rick 4.55-4.85), caption changes 2.44/s (2.55-2.79), longest calm stretches 3.47 s (3.48-5.62).
- Gate WARNs on the previz (unchanged all along): G1j, G3b, G10, G6b.
- 0 FAIL on every other gate: previz_guard, v37_checks, v36_checks, rule_audit, plan_check, say-see (23 of 23 lines), still_check, clean_scan (BLANK, STUTTER and BLIP), jump_scan, sharpness.

## What changed in the final pass

1. The running fan is now a cartoon spin blur (a soft disc and faint blades). The real blades turned 76 degrees a frame, strobed, and clean_scan flagged them at 2.7 s and 17.5-18.1 s.
2. Two whips (22.7 s and 50.2 s) and the swing round to the hero at 9.2 s now spend most of their frames at full speed. Whip share went from 0.0495 (FAIL) to 0.06, and the 3.7 s hold at 7.1-10.8 s is gone.
3. The snow on the neighbour's roof fades as it melts. It used to vanish in one frame at 28.1 s.
4. The stack of pink rolls stays whole in its close-up. The top roll used to vanish next to the lens at 12.7 s.
5. The brass key now hangs under the roof deck, right of the neighbour, in the reveal shot. In its old spot by the east wall it was outside the frame at 43 s.
6. The grade's saturation went from 1.15 to 1.22: the kit's saturation row moved from 0.427 (LOW) to 0.444 (OK).

Delivery: "Why He Froze His Own Attic.mp4" (1080x1920, 30 fps, 62.67 s, 1880 frames, AAC 48 kHz) next to the voice "Why He Froze His Own Attic.mp3". Loudness -14.3 LUFS integrated, true peak -1.3 dBFS, LRA 2.2 LU. Cover: cover.jpg (frame 18, without captions: the hero on his ladder pushing the GALE FORCE 3000 into his gable vent at dusk). Budgets: vidIQ 60 of 60 credits; ElevenLabs 1 voice take and 0 of 16 effect generations (effects reused from earlier videos or synthesised).

## previz_guard on the final shot code (every frame)

| # | Check | Value | Target | Verdict | Where |
|---|---|---|---|---|---|
| G0 | Plan names found in the dump, dump complete | 0 problems | every shot's subject and cast name matches a dump key (exactly, or the same who without '#n'); a missing name turns G5-G7 off for it | PASS |  |
| G1 | Camera never jumps | 0 frames over 60 px/frame (140 inside a planned whip or punch) | Rick (33 Shorts, v38): p90 25-36, p99 54-79 px/frame at 720 wide, whips to 135 with motion blur; never a seam jump | PASS |  |
| G1j | Camera starts and stops eased | 6 frames where speed changes by 14+ px/frame in one frame | moves ease in and out over 4-8 frames | WARN | 2.73-2.83 s, 46.17 s, 47.93 s |
| G2 | Depth of field eases | 0 frames with a blur/focus snap | blur changes at most 0.08 per frame outside a cut/dissolve (ease over 12-18 frames) | PASS |  |
| G3 | Nobody teleports, pops or vanishes | 0 frames | heads move under 0.15 m/frame (0.35 if the plan marks them fast); nobody appears/disappears while on screen | PASS |  |
| G3b | No pose snaps at shot changes | 0 seam frames; 8 frames inside shots | at a non-cut seam a person on screen changes body tilt under 2.5 deg, head tilt under 3 deg, eye look under 0.25 in one frame (inside shots 5 / 5 / 0.35); needs the dump's "pose" | WARN | 38.30s mailman tilt 8.36; 38.33s mailman tilt 10.70; 38.37s mailman tilt 10.69; 38.40s mailman tilt 8.33; 39.23s mailman tilt 8.38; 39.27s mailman tilt 10.73; 39.30s mailman tilt 10.72; 39.33s mailman tilt 8.36 |
| G3d | Feet never skate | 0 frames | a person moving over 0.012 m/frame with feet in frame uses mode "stride" and travels strideM per phase unit (within 30%); "walk" swings the legs in place (needs "feet" and pose.mode/phase/strideM in the dump) | PASS |  |
| G9 | Seated people sit on the seat | 0 frames | mode "sit": the seat contact height (pose.seatH) within 6 cm of the top of a listed seat under the card; a card in a profile view sits over the seat on its camera side | PASS |  |
| G10 | Hands reach what they hold | 0 frames short; 106 frames off-plane | a held or touched point is within the arm's reach (no gap over 6 cm) and within 0.3 m of the card's plane (needs pose.reach from the act's arm helper) | WARN | hero 1.83-2.27s (holds a point -0.30 m off its plane); neighbor 39.87-42.90s (holds a point +0.57 m off its plane) |
| G11 | Moving vehicles have a driver | 0 frames | a tag marked "vehicle": true that moves on screen has a person's head inside it ("driverless": true only when the story says so) | PASS |  |
| G3c | Props never teleport or pop | 0 frames | story objects and props (the dump's tags) move under max(0.25 m, 0.6 x size) per frame and never appear/disappear on screen (fast lifts it for a thrown thing) | PASS |  |
| G4 | Lens clearance | 0 frames | nothing within 0.5 m in frame, no head within 0.8 m, the camera never inside a solid | PASS |  |
| G5 | Faces never covered | 0 frames | no prop, solid or head nearer the lens covers 35%+ of an important face | PASS |  |
| G6 | Subject framing | 0 frames sliced; 0 frames with the face in the caption band | the subject head whole inside the frame; faces above the captions (y < 60%) | PASS |  |
| G6b | No big half-cut faces | 1 frames | a face wider than 16% of the frame that is not the subject is not cut by the edge by more than a quarter (a planned over-the-shoulder shot sets "ots": true) | WARN | hero 2.90-2.90s (half-cut by the frame edge) |
| G7 | A readable face at least every 4 s | 0 stretches | outside inserts, cutaways, aerials, POV and the payoff | PASS |  |
| G12 | Quoted lines are lip-synced | 0 of 3 quotes | the speaker's mouth changes 2+ times per second with open shapes in a fifth of the frames or more during the quote (needs pose.mouth and plan lines kind "quote" with speaker) | PASS |  |
| G8 | Say-see on the previz | 0 of 23 checkable lines short | each line's who and object (plan say, matched to dump cast keys and tag names) on screen, readable, for half the line or more | PASS |  |

## v37_checks

| Row | Check | Verdict | Value | Notes |
|---|---|---|---|---|
| CL1 | jitter: head/body flipping back and forth (3 flips in 6 f, > 4 mm or 0.6 deg) | PASS | 0 | [] |
| CL1b | oscillation aliasing: shake phase faster than 1/24 per frame, walk phase faster than 1/12 (under 6 f per cycle) | PASS | 0 | [] |
| CL2 | glide: a body sliding > 0.012 m/frame without walking or riding | PASS | 0 | [] |
| CL3 | holds: each lead still 20-75% of his screen time | PASS | [('hero', 25), ('neighbor', 44)] | under 20 = wobble, over 75 = statue |
| CL4 | pops: someone appears or vanishes inside the frame without a pop-in or an exit | PASS | 0 | [] |
| CL5 | every shot names its one action and what everyone else does | PASS | 0 | [] |
| I1 | impact package: tier shake, burst, squash, sound on the contact frame | PASS | 5 | [] (cues not given: sound not checked) |
| S1 | snaps: every planned reaction winds up, moves in 2-4 f, overshoots 8-18%, settles | PASS | 9 | [] |
| Y1 | reaction symbols: 4-8 per video, each on its beat | PASS | 6 | [] |
| W1 | camera punches (v38): 6-20 whips, snap zooms and crash-ins, each within its frame limit and landing on a beat or a say-see picture | PASS | 15 | [] |
| O3 | no subject seen from behind without a readable second face | PASS | 0 | [] |
| K1 | say-see: each line's key object at 20%+ of the width (a person: head 14%+) for 60%+ of its word | PASS | 25 | [] |
| B1 | living background: 3+ moving things in view in every shot over 1.5 s | PASS | 0 | [] |
| P2 | payoff: 40-70% of the width, tier-3 impact, nothing after it but 0.5 s | PASS | 1864 | [] |

## v36 checks (O1 O2 P1 E1 C1, with the captions the render uses)

| Check | What | Result | Verdict |
|---|---|---|---|
| O1 | Frame 1 already moving | subject head moved 0.033 m in 6 frames, modes ['stand'], camera moved 0.196 | PASS |
| O2 | Frame 1 subject big | smallest head width 0.0-1.5 s: 0.24 (need 0.22) | PASS |
| P1 | People on screen | no long people-less stretch | PASS |
| E1 | The ending is big | smallest largest-head width in the last 1.5 s: 0.00 (need 0.18); payoff event ice, pickup at least 25% of the width: True | PASS |
| C1 | Captions clear of faces | 0 captions over a face | PASS |

## rule_audit (every frame)

| Check | Ours | Target | Verdict | Where |
|---|---|---|---|---|
| A. A readable face on screen | 81% of frames; no-face stretches of 2 s+: 46.4-50.5 s, 60.0-62.6 s | Rick (vidIQ, probably): Storm Oil about 68% with the longest stretch before the payoff 4 s; Samurai Thunder about 85%, longest 4.5 s (a mechanism insert) | PASS |  |
| B. No empty frames | 0 stretches with no face and no story object at 8%+ width | never an empty frame (rule 4.10) | PASS |  |
| C. Hook: the act with the hero, and the danger | act + hero first at 0.0 s | Rick: the act is being done at frame 1 and the danger is big by 3 s (Storm Oil, Samurai Thunder, Prisoner) | PASS | danger first at 1.1 s |
| D. Payoff: the story object big and readable | the story object at 25%+ of the width for 2.7 s, peak 231%; hero head 0%; hero in line with it in 0% of the shot | Rick: the event fills 40-60%+ (Storm Oil wave, Railroads fireball, Samurai cloud about 60% of the frame, Cart cloud about 70%) and the object stays readable through it; hero big beside it | PASS | list only the story object in event_tags (a splash or smoke is not the object) |
| E. Leads in different colours | hero vs neighbor: hue 180 deg apart, lightness 0.01 apart | Rick: Astronauts yellow / red / purple suits; Storm Oil white chef, blue captain, red pirate | PASS |  |
| F. Quoted line at 7.3 s (neighbor) | speaker head 43% of the width | a close-up or medium close-up: head 25-45% (rule 4.9) | PASS |  |
| F. Quoted line at 9.4 s (hero) | speaker head 28% of the width | a close-up or medium close-up: head 25-45% (rule 4.9) | PASS |  |
| F. Quoted line at 28.8 s (neighbor) | speaker head 57% of the width | a close-up or medium close-up: head 25-45% (rule 4.9) | PASS |  |

## plan_check

| # | Check | Value | Target (Rick) | Verdict | Where |
|---|---|---|---|---|---|
| P1 | Shots tile the timeline, fields valid | 35 shots; gaps/overlaps: 0; bad fields: 0 | no gap or overlap; size, kind, in.type and place from the schema | PASS |  |
| P2 | Shot rhythm | 5.4 set-ups per 10 s; median 1.7 s; under 1 s outside chains: 0; sub-1 s run 2; shots over 4 s without a camera move: 0 | Rick ~3-4.5 set-ups per 10 s (Pink Prison 20 in 65 s), 4-6 per 10 s once moves inside shots are counted; every shot over 4 s has a planned move ("cam"); under 1 s only inside a chain, at most 3 | PASS |  |
| P3 | Shot changes | 4 hard cuts, 21 dissolves, 9 moves | cuts at most 4 and only on a punchline/impact/reaction; a new place or time = a 4-8 frame dissolve or a move that rides/passes through something; whips stay in one place | PASS |  |
| P4 | A readable face at least every 4 s | stretches without a face: 0; inserts over 2.5 s: 0 | never 4 s without a face except inserts (1-2.5 s), a cutaway/aerial/POV or the payoff spectacle | PASS |  |
| P5 | Say-see: every line on screen | 23 lines, 0 misses | who, verb and object of each line in the shot under it; quotes on the speaker in close-up | PASS |  |
| P6 | Hook frame | shot S1: cast ['hero'], objects ['fan', 'vent', 'house', 'cold air']; hook line ends 3.7 s | frame 1 shows the hook's doer doing the act to the named object, face readable; hook ends by 6 s | PASS |  |
| P7 | Places and home base | 6 places; home base 53% of the runtime in 9 stretches | Rick 3-9 places; home base 40-70% and returned to; every place has one light and time of day | PASS |  |
| P8 | Inserts and in-world text | 5 inserts; 19 painted/printed texts; numbers said but not shown: 0 | Rick: 3-8 object inserts (hands in frame, lit like the set); 6-15 signs/screens/labels naming the key words; each key number (key_numbers) printed on an object when it is said | PASS |  |
| P9 | Ending | event 'half a ton of ice and the gutter crash onto the br' at 62.1 s; last shot S34 1.1 s | the video ends ON the payoff event, on the last key word, with the biggest sound hit (Rick: a 1-2 s punch like the rage burst or the fireball); the story object in the last shot | PASS |  |
| P10 | Cast | 6 roles; closest leads: hero vs neighbor: 180 deg, lightness 0.01 apart; speakers seen once: none | leads 45+ degrees of hue apart or clearly lighter/darker (two whites only with a different silhouette + hair/hat, declared as "distinct"); everyone who speaks appears in 2+ shots; roles, not names | PASS |  |
| P11 | Shot variety | 16 sizes/kinds/angles; special: ['aerial', 'cutaway']; repeated framings: none | never two shots in a row with the same place, size and subject; 7+ sizes/kinds/angles incl. at least one POV, cutaway or aerial (most Nov Shorts have two) | PASS |  |
| P12 | Calm stretches | 4 shots of 3 s or more | Rick 3-9 (median 5) stretches of 3 s+ where the camera only drifts and people act inside the shot | PASS |  |
| P13 | Story beats | hook@0%, setup@6%, quote@12%, escalation@29%, time_jump@34%, mock@39%, fake_out@42%, you_see@69%, mechanism@74%, comparison@83%, real_tag@88%, payoff@94% | hook first; "You see," or a bridge question; a fake-out or turn at 35-75% (Samurai 41%, Instinct 45%, Mine Salting 50%, Pink 66%, Prisoner 67%, Railroads 70%); a quoted doubter; ends on payoff/twist/callback | PASS |  |
| P14 | Comparisons acted by our cast | 1 comparisons; object-only: none | at most 2; each acted by the story's own characters (the cook blows on his soup), the object alone only as a follow-up insert | PASS |  |

## Say-see, line by line

| line (s) | words | say | shots | who on screen | object on screen | both | verdict |
|---|---|---|---|---|---|---|---|
| 0.00-3.66 | He spent the night before the blizzard blowing freezing air  | hero blows fan | S1, S2, S3, S35 | 73% | 80% | 73% | PASS |
| 3.80-5.90 | His neighbor parks a new pickup under his gutter | neighbor parks pickup | S4, S5 | 56% | 59% | 56% | PASS |
| 5.90-6.98 | and cranks the heat. | neighbor cranks thermostat | S5 | 100% | 100% | 100% | PASS |
| 7.26-9.12 | "Building a freezer?" the neighbor laughs. | neighbor laughs at hero | S6 | 100% | 100% | 100% | PASS |
| 9.36-11.42 | "Heat stays downstairs," says the guy. | hero points at house | S7, S8 | 100% | 100% | 100% | PASS |
| 11.64-14.56 | So he stuffs thirty rolls of pink insulation under his feet. | hero stuffs insulation | S9, S10 | 56% | 100% | 56% | PASS |
| 14.82-16.22 | He pops open every vent | hero pops vent | S11 | 100% | 100% | 100% | PASS |
| 16.22-17.78 | and wedges a fan in the hatch. | hero wedges fan | S11, S12 | 100% | 92% | 100% | PASS |
| 18.10-21.42 | His attic gets so cold the spiders start wearing scarves. | spiders wear scarves | S13, S14 | 54% | 54% | 54% | PASS |
| 21.58-24.34 | By morning, three feet of snow covers every roof. | snow covers roof | S15 | 100% | 100% | 100% | PASS |
| 24.52-26.26 | The whole street calls him the Snowman. | kid laughs at hero | S16 | 100% | 100% | 100% | PASS |
| 26.42-28.80 | But by ten, the neighbor's roof steams clean. | roof steams steam | S17, S18 | 75% | 92% | 75% | PASS |
| 28.80-30.82 | "Mine shovels itself, Snowman!" | neighbor mocks hero | S18 | 100% | 100% | 100% | PASS |
| 31.22-33.96 | His attic is so toasty he's growing tomatoes up there. | neighbor waters tomatoes | S19 | 100% | 100% | 100% | PASS |
| 34.12-37.20 | By noon, his icicles are as long as baseball bats. | icicles grow icicles | S20, S21 | 100% | 100% | 100% | PASS |
| 37.38-39.80 | By two, the mailman has to limbo under them. | mailman limbos under icicles | S22 | 100% | 100% | 100% | PASS |
| 39.96-42.80 | And by dinner, his ceiling light is dripping into his soup. | ceiling light drips into soup | S23, S24 | 53% | 100% | 53% | PASS |
| 43.02-45.80 | You see, his warm attic melts the snow from underneath. | attic melts snow | S25 | 74% | 100% | 74% | PASS |
| 46.14-49.16 | The water runs to the frozen edge and freezes into a dam. | water runs to ice dam | S26 | 100% | 58% | 58% | PASS |
| 49.42-51.84 | So everything behind it leaks under his shingles. | water leaks under shingles | S27 | 100% | 66% | 66% | PASS |
| 52.04-54.90 | Ever seen snow melt off a car's hood but stay on its roof? | hero touches hood | S28, S29 | 100% | 100% | 100% | PASS |
| 55.10-58.68 | Builders really say the trick is a roof as cold as the air o | builder holds up thermometers | S30, S31 | 100% | 100% | 100% | PASS |
| 58.94-62.36 | At three a.m., half a ton of ice lands on his brand-new pick | ice lands on pickup | S32, S33, S34 | 69% | 69% | 69% | PASS |

## rick_scan on the final (v38 camera measure)

```
sp% <1,1-3,3-8,8-20,20-40,40-80,>80: 33,24,17,14,8,3,0 na0
sp p10/50/90/99 0.3/1.8/21.1/51.1
anim p10/50/90 1.4/7.1/25.6
static frames 623 anim p10/50/90 0.57/2.78/22.41
identical frames 2
d: n39 total 17.2s median 0.27s max 1.17 | M: n25 total 11.8s median 0.30s max 1.37 | H: n36 total 30.1s median 0.63s max 3.23 | W: n11 total 3.5s median 0.30s max 0.57
phase changes per s: 1.77

row                      ours     Rick middle half   Rick range   verdict
sp_p50                      1.78     2.80-6.70          1.10-19.40   WARN
sp_p90                     21.15    24.80-35.90        13.60-45.80   WARN
sp_p99                     51.09    54.10-79.20        34.10-88.70   WARN
whip_share                  0.06     0.08-0.12          0.05-0.33    WARN
hold_share                  0.48     0.25-0.48          0.03-0.59    WARN
phase_changes_per_s         1.77     1.43-1.80          1.16-2.00    PASS
dissolves                  21.00     8.00-13.00         5.00-16.00   WARN (Rick's counts were read from contact sheets; check the list below)
dissolve_frames_median      6.00     5.00-11.00         3.00-13.00   PASS
hard_cuts                   3.00     0.00-4.00          0.00-4.00    PASS
longest_hold_s              3.23     1.40-4.30          0.70-9.50    WARN (only if the picture animates inside it)

long holds over 2.5 s: 23.2s(3.2)
dissolves: 2.85(7f), 3.62(6f), 5.82(6f), 7.08(6f), 10.42(6f), 11.48(6f), 12.88(6f), 14.68(6f), 16.28(6f), 19.58(6f), 21.35(7f), 30.95(6f), 33.98(6f), 37.25(6f), 39.82(6f), 42.88(6f), 51.88(6f), 54.98(6f), 56.95(6f), 58.78(5f), 59.95(6f)
hard cuts: 24.45, 28.68, 61.55
```

## The kit on the final (measure_like_rick.py, every row)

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
- Hard cuts (12): 7.3, 12.9, 24.4, 26.3, 28.7, 30.9, 34.0, 36.7, 41.5, 51.9, 59.9, 61.5
- Shot changes (29): 1.3, 3.1, 3.8, 7.3, 9.2, 12.2, 12.9, 15.3, 18.4, 19.2, 24.4, 26.3, 28.7, 30.9, 34.0, 36.3, 37.5, 38.0, 41.5, 42.5, 43.4, 45.3, 47.9, 50.3, 51.9, 59.9, 60.8, 61.5, 62.1
- Calm stretches of 3 s or more (6): 3.8-7.3, 15.3-18.4, 19.2-24.4, 30.9-34.0, 38.0-41.5, 51.9-59.9
- Blurry stretches of 0.2 s or more (1): 61.5-61.8

## still_check on the final (one frame every 2 s)

| frame | detail | flat % | bright | dark % | white % | sat |
|---|---|---|---|---|---|---|
| Why He Froze His Own 0s | 11.4 | 18 | 103 | 7.0 | 2.3 | 0.48 |
| Why He Froze His Own 2s **white** | 12.1 | 2 | 87 | 6.4 | 0.1 | 0.53 |
| Why He Froze His Own 4s **white** | 10.7 | 39 | 158 | 3.9 | 0.2 | 0.46 |
| Why He Froze His Own 6s | 12.2 | 13 | 165 | 5.1 | 7.8 | 0.50 |
| Why He Froze His Own 8s | 16.8 | 26 | 135 | 10.0 | 4.2 | 0.38 |
| Why He Froze His Own 10s **dark** | 14.6 | 5 | 139 | 2.4 | 1.8 | 0.41 |
| Why He Froze His Own 12s **dark,white** | 12.7 | 4 | 109 | 1.0 | 0.5 | 0.35 |
| Why He Froze His Own 14s **edge,flat,dark** | 7.7 | 59 | 96 | 0.8 | 1.4 | 0.68 |
| Why He Froze His Own 16s | 19.2 | 3 | 140 | 7.9 | 2.0 | 0.42 |
| Why He Froze His Own 18s | 15.3 | 1 | 120 | 16.6 | 1.3 | 0.47 |
| Why He Froze His Own 20s **edge,flat,white** | 7.2 | 55 | 96 | 11.3 | 0.6 | 0.32 |
| Why He Froze His Own 22s | 13.5 | 15 | 112 | 5.3 | 3.0 | 0.63 |
| Why He Froze His Own 24s | 23.3 | 17 | 170 | 9.1 | 9.2 | 0.29 |
| Why He Froze His Own 26s | 12.9 | 20 | 153 | 12.4 | 10.6 | 0.44 |
| Why He Froze His Own 28s | 13.8 | 30 | 145 | 10.4 | 3.0 | 0.36 |
| Why He Froze His Own 30s **white** | 13.9 | 3 | 124 | 4.9 | 0.8 | 0.31 |
| Why He Froze His Own 32s | 17.6 | 5 | 109 | 10.9 | 8.7 | 0.63 |
| Why He Froze His Own 34s | 10.8 | 22 | 165 | 8.1 | 7.3 | 0.43 |
| Why He Froze His Own 36s | 22.0 | 9 | 135 | 15.7 | 6.0 | 0.44 |
| Why He Froze His Own 38s **white** | 12.2 | 20 | 160 | 6.9 | 1.0 | 0.39 |
| Why He Froze His Own 40s **dark** | 10.0 | 24 | 171 | 2.2 | 12.6 | 0.51 |
| Why He Froze His Own 42s **dark,white** | 14.6 | 14 | 136 | 0.5 | 1.2 | 0.41 |
| Why He Froze His Own 44s **dark** | 13.5 | 40 | 111 | 0.5 | 8.7 | 0.55 |
| Why He Froze His Own 46s **dark** | 14.1 | 29 | 139 | 0.4 | 16.7 | 0.38 |
| Why He Froze His Own 48s **lum,dark** | 14.6 | 26 | 183 | 0.3 | 27.9 | 0.24 |
| Why He Froze His Own 50s **edge,flat,dark** | 8.4 | 68 | 131 | 0.5 | 20.6 | 0.49 |
| Why He Froze His Own 52s **white** | 12.1 | 17 | 123 | 10.4 | 0.5 | 0.56 |
| Why He Froze His Own 54s **white** | 9.5 | 18 | 138 | 3.5 | 0.0 | 0.44 |
| Why He Froze His Own 56s **dark,white** | 10.5 | 37 | 161 | 0.8 | 0.2 | 0.33 |
| Why He Froze His Own 58s **white** | 10.8 | 4 | 154 | 5.8 | 0.7 | 0.65 |
| Why He Froze His Own 60s **edge,white** | 6.2 | 32 | 84 | 35.9 | 0.0 | 0.66 |
| Check | Median | Rick (p10 / median / p90) | Verdict |
|---|---|---|---|
| Detail (edge strength) | 12.66 | 9.1 / 13.8 / 20.4 | PASS |
| Flat (empty) area % | 17.77 | 11.2 / 32.5 / 45.2 | PASS |
| Brightness | 136.46 | 56.5 / 119.5 / 154.8 | PASS |
| Dark shadow % | 5.83 | 2.6 / 8.3 / 42.8 | PASS |
| White % | 1.96 | 1.4 / 5.2 / 14.5 | PASS |
| Saturation | 0.44 | 0.20 / 0.40 / 0.60 | PASS |

## clean_scan on the final

Raw (cuts and impacts excused):

| Check | Frames | Verdict | Where (frame, share %, x %, y %) |
|---|---|---|---|
| BLIP (one-frame flicker / z-fight / pop over 0.30% of the frame) | 9 | FAIL | [(278, 0.67, 16, 58), (279, 0.55, 9, 61), (686, 0.6, 31, 63), (687, 1.51, 50, 64), (688, 1.52, 65, 68), (796, 0.88, 81, 85), (797, 1.07, 93, 90), (1090, 0.36, 60, 59), (1862, 0.42, 28, 55)] |
| STUTTER (repeated frame inside a move) | 0 | PASS | [] |
| BLANK (black, white or flat frame) | 0 | PASS | [] |

With the planned camera punches also excused (the snap at 9.2 s, the whips at 22.7, 26.3, 35.5 and 50.2 s, the crash at 62.0 s): every raw blip sits inside one, where the camera moves faster than the scan's +-24 px search. A strip of 22.8-23.0 s and 26.5-26.6 s was looked at: smooth motion, no pop.

| Check | Frames | Verdict | Where (frame, share %, x %, y %) |
|---|---|---|---|
| BLIP (one-frame flicker / z-fight / pop over 0.30% of the frame) | 0 | PASS | [] |
| STUTTER (repeated frame inside a move) | 0 | PASS | [] |
| BLANK (black, white or flat frame) | 0 | PASS | [] |

## Jump scan on the final (planned cuts and dissolves excluded)

1880 frames; blank frames: []
| frame | s | change | verdict |
|---|---|---|---|
| 277 | 9.23 | 44.8 | OPEN |
| 278 | 9.27 | 41.8 | OPEN |
| 733 | 24.43 | 71.8 | planned |
| 790 | 26.33 | 32.8 | planned |
| 799 | 26.63 | 40.4 | OPEN |
| 800 | 26.67 | 40.3 | OPEN |
| 860 | 28.67 | 67.6 | planned |
| 994 | 33.13 | 13.5 | OPEN |
| 1244 | 41.47 | 53.6 | planned |
| 1846 | 61.53 | 68.9 | planned |

5 unplanned jumps to open and explain

Explained: 9.23-9.27 s is the planned snap zoom onto the hero; 26.63-26.67 s is inside the planned whip to the neighbour's house; 33.13 s is the neighbour's frown turning into a laugh through closed eyes (a planned face change).

## mix_check on the final

| Row | Ours | Rick | Verdict | Fix |
|---|---|---|---|---|
| Stereo width (side/mid, dB) | -24.2 | -23.6 to -26.9 | OK |  |
| Dead air (frames >24 dB under the voice) | 0.5% (2nd pct -20.5 dB) | 0.3-0.7% (2nd pct -20.3 to -20.9) | OK |  |
| Final impact (last 2.5 s) | low band +14.5 dB at 62.2 s | Rick 3 of 3 | OK |  |
| Quoted line at 7.3 s "Building a freezer?" | pitch +100% vs narration | Rick +60/+40% (Storm Oil +5-9%) | OK |  |
| Quoted line at 9.4 s "Heat stays downstairs," | pitch -19% vs narration | Rick +60/+40% (Storm Oil +5-9%) | WARN | Sounds like the narrator reading it: act it in the character's register (higher and pushed for a yell or a mock, lower and flat for a deadpan or a tough guy). |
| Quoted line at 28.8 s "Mine shovels itself, Snowman!" | pitch +58% vs narration | Rick +60/+40% (Storm Oil +5-9%) | OK |  |
| Narrator pitch (median F0) | 174 Hz | 205-211 Hz | info | |

## Sharpness

```
{
 "median": 0.651,
 "frames": [
  [
   1.0,
   0.628
  ],
  [
   7.7,
   0.653
  ],
  [
   14.5,
   0.63
  ],
  [
   21.2,
   0.68
  ],
  [
   28.0,
   0.705
  ],
  [
   34.7,
   0.648
  ],
  [
   41.4,
   0.627
  ],
  [
   48.2,
   0.95
  ],
  [
   54.9,
   0.654
  ],
  [
   61.7,
   0.634
  ]
 ],
 "target": 0.64,
 "verdict": "OK"
}
```

## Signature (mute test)

- The loophole key (brass, on a red string) is on screen at 42.9-45.4 s, 46.3-46.9 s and 50.5-51.9 s (keytimes.py on the final shot code: 138 frames). It hangs from a nail under the neighbour's roof deck and turns at 43.0 s, on "You see,".
- The unlock sting: 43.02 s, centre, the same lock-click stinger as every video (a key click at 43.00 s leads into it).
- Mute test: yes. Muted, the key turning at the reveal and the dollhouse cutaways carry the story, and all 23 lines pass say-see (each line's who and object on screen for half the line or more).

## Music and sound cue sheet

| time | what happens | music | effect | pan |
|---|---|---|---|---|
| 0.00 s | the big fan already blasting freezing air into his gable vent | pizzicato groove from frame 1 (116 BPM, B minor, tiptoeing) | fan_roar | +0.25 |
| 1.00 s | whip up over the roofs |  | whoosh_soft | -0.20 |
| 1.10 s | the black wall of blizzard rolls over the hills | a timpani hit on 'blizzard' | storm_swell | -0.30 |
| 2.05 s | the camera dives with the frost plume through the vent slats |  | whoosh_soft | +0.10 |
| 4.10 s | the neighbor parks his new pickup under the gutter |  | engine | -0.25 |
| 5.30 s | his truck door shuts |  | slam | -0.20 |
| 6.16 s | he cranks the thermostat dial to 90 |  | ratchet | +0.20 |
| 7.30 s | 'Building a freezer?' the neighbor laughs, mug up | the celesta mocks a falling three-note figure | laugh_small | -0.25 |
| 10.45 s | the house opens as a dollhouse slice |  | whoosh_soft | +0.00 |
| 11.60 s | thirty pink rolls thump down under the bulb |  | bags_thud | +0.15 |
| 13.30 s | he stuffs a pink roll down between the joists |  | brush | -0.10 |
| 13.90 s | and another |  | brush | +0.10 |
| 15.20 s | he flips open the vent cap on the roof |  | clank | +0.25 |
| 16.55 s | the GALE FORCE fan is shoved up into the hatch |  | crate_thunk | -0.10 |
| 16.90 s | the fan kicks on |  | fan_roar | -0.10 |
| 18.05 s | frost crawls over every rafter |  | ice_creak | +0.20 |
| 18.30 s | the frost glints |  | shimmer | -0.20 |
| 19.80 s | a frozen flake drifts across the web; the spiders shiver in their scarves | a celesta shiver | plink | +0.30 |
| 21.60 s | morning: three feet of snow on the stake | lifts to D major with sleigh bells | snow_poof | +0.00 |
| 24.57 s | the kid and granny laugh: 'the Snowman' | a two-note celesta fall on 'Snowman' | crowd_laugh | +0.20 |
| 26.32 s | whip to the neighbor's house | 'But by ten': the turn to G major | whoosh_soft | -0.20 |
| 26.60 s | his roof steams like a kettle |  | steam | -0.20 |
| 27.47 s | IMPACT: the snow sheet slides off his roof and thumps onto the lawn |  | snow_poof | +0.10 |
| 28.70 s | he drops into the lawn chair, sunglasses on |  | gate_squeak | +0.15 |
| 31.50 s | in the hot attic he waters his tomatoes |  | pour | +0.20 |
| 34.15 s | a row of icicles under his gutter |  | ice_creak | -0.20 |
| 35.85 s | he snaps off an icicle as long as a bat |  | wood_crack | +0.15 |
| 36.80 s | IMPACT: the icicle bat whacks a snowball |  | thud | +0.10 |
| 36.82 s | the snowball bursts |  | snow_poof | +0.10 |
| 38.40 s | the mailman limbos under the icicle curtain |  | whoosh_soft | -0.15 |
| 40.20 s | his spoon taps the soup bowl | from 'By two' the bass walks down, a clock ticks | glass_tap | +0.10 |
| 41.60 s | drip from the ceiling light into the soup |  | plink | +0.00 |
| 42.05 s | and another |  | plink | +0.05 |
| 42.53 s | IMPACT: a fat drop plops in and splashes his face |  | splash | +0.00 |
| 43.00 s | the brass key turns in the cutaway |  | key_click | +0.10 |
| 43.02 s | 'You see,': the explanation turns | the unlock stinger | stinger | centre |
| 46.30 s | a drop of meltwater runs down the warm roof under the snow | thins to pizzicato and celesta after 'You see,' | taps | +0.10 |
| 47.98 s | it freezes at the cold edge: the ice dam grows |  | ice_creak | +0.20 |
| 49.60 s | the pond rises behind the dam |  | pour | +0.00 |
| 50.70 s | it leaks under the shingles into the light |  | plink | -0.10 |
| 52.10 s | the hero walks up to the pickup | the groove again | snow_step | +0.15 |
| 52.50 s |  |  | snow_step | +0.10 |
| 52.90 s | the hood is bare and steaming |  | steam | -0.10 |
| 54.10 s | his glove pats the thick hat of snow on the cab roof |  | snow_poof | +0.10 |
| 55.02 s | whip to the builder on his ladder |  | whoosh_soft | -0.20 |
| 55.60 s | he taps the vent |  | hammer | +0.20 |
| 56.10 s |  |  | hammer | +0.20 |
| 58.88 s | 3 a.m.: the wall clock ticks over the sleeping neighbor | a low tremolo, then a snare roll speeding up | ticks | -0.10 |
| 60.15 s | under the streetlight the gutter groans and bends |  | ice_creak | +0.10 |
| 60.40 s | the gutter brackets give |  | wood_crack | +0.10 |
| 60.97 s | IMPACT: the first slab slams onto the cab |  | slab_slam | +0.05 |
| 62.12 s | FINAL HIT on 'pickup': the ice dam and gutter crush the pickup | the music stops dead on the hit | final_hit18 | +0.00 |

Beds (never drop out): 0.0-2.0 s amb_town_wind (dusk before the blizzard: wind over the street); 2.0-3.7 s amb_attic (his attic: cold air whistling in); 3.7-5.8 s amb_town_wind (the driveway at dusk); 5.8-7.1 s amb_kitchen_night (the neighbor's warm kitchen); 7.1-10.4 s amb_town_wind (over the fence at dusk); 10.4-14.7 s amb_attic (the slice and his attic); 14.7-16.3 s amb_night_out (night on his roof, snow starting); 16.3-21.4 s amb_attic (the attic freezes over); 21.4-31.0 s amb_morning (morning on the snowed-in street); 31.0-34.0 s amb_hot (the neighbor's hot attic); 34.0-39.9 s amb_thaw (noon and two o'clock: dripping eaves); 39.9-42.9 s amb_kitchen_night (dinner in his kitchen); 42.9-51.9 s amb_thaw (the roof cutaway: melt and drip); 51.9-58.8 s amb_town_wind (sunset and dusk on the street); 58.8-60.0 s amb_kitchen_night (3 a.m. in the kitchen); 60.0-62.7 s amb_night_out (3 a.m. under the streetlight)

## Self-review (next to Rick's frames, area by area)

- Script: the hook (0-3.7 s) is a finished absurd act racing a deadline (the night before the blizzard) and does not give the outcome away; the doubters (7.3 s, 24.5 s, 28.8 s) and the turn on "You see," (43.0 s) are in place, and the ending is an event on the last words (62.1 s). Miss: delivery is a little slower than his (4.47 syllables/s) and the sentences are shorter (10.5 words against about 15).
- Picture: 34 shots over two houses, two attics, the street and two dollhouse cutaways; a new picture every 0.5-2 s; clean after the fixes above (0 blank, 0 stutter, no blip outside a planned camera punch). Miss: at 44.5 s soft heat puffs drift across the neighbour's body in the cutaway and make him look see-through for a moment.
- Characters: big readable heads in every speaking shot (O2, P1 and E1 pass); fast comic faces on the laughs (7.3 s, 24.5 s, 33.1 s).
- World: invented names on what matters (GALE FORCE 3000, 30 ROLLS / DELIVERED: FROSTBITE LN, BIGHORN, the FROSTBITE water tower, the SNOWMAN sign); light tells time (dusk, 3 a.m. blue, morning sun, noon, night). Miss: the biggest gap to Rick: the world and people move less between camera moves (animation 3.0 against his 4.0-5.5).
- Camera: real whips and dissolves of 5-6 frames; 3 hard cuts. Miss: overall slower than his middle half (median 1.78, p90 21, whips 6% of the runtime against his 8-12%).
- Acting: the neighbour's lines are acted high (+100%, +58%). Miss: the hero's line at 9.4 s sounds like the narrator.
- Sound: -14.3 LUFS, the bed never drops, effects on visible events with stereo placement, the sting on the turn, the final hit on 'pickup' with the music stopping dead (62.12 s).

