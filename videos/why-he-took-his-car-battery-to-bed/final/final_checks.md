# Delivery: Why He Took His Car Battery to Bed

**0 FAIL** on every gate. None of the items below is a gate FAIL. These are the WARNs and kit rows that are still open:

| Open item | Where |
|---|---|
| G6: face in the caption band, 143 frames | 0.0-2.5, 15.3-16.0, 19.0-19.3, 23.5-24.7 s |
| G6b: half-cut faces at the frame edge (not the subject) | foreman 11.3 s, crew 17.8-18.3, 18.3-20.0, 21.4, 30.4 s |
| G10: a held point 0.31-0.38 m off the card plane | hero 0.9-1.8, 25.3, 40.6-41.8, 42.4 s; cook 46.4-49.3 s; foreman 52.7, 54.3, 63.0-63.9 s |
| G1j: a move starts or stops in one frame | 25.60 s, 39.90 s |
| G3b: a 5-degree tilt step inside a shot | 16.57, 37.13, 59.00, 64.03 s |
| mix_check: quote 1 pitch only +19% over the narrator | 10.2 s |
| Sharpness, final file: 0.639. The target is 0.64; chunk 0 measured 0.661 OK. | |
| Kit rows: fast moves p90 12.8 (LOW); moves per 10 s 3.8 (LOW); push-in share 84% (HIGH); opening camera 3.4 (LOW); saturation 0.415 (LOW); brightness 106.4 (LOW by 0.1); animation outside the camera 3.0 (LOW); captions 2.47/s (LOW); shot changes 3.4 per 10 s (LOW); longest calm p90 8.8 s (HIGH); length 65.5 s (v34 allows 44-67) | |
| Kit, hard cuts detected: 7 | real cuts at 34.6, 41.8 and 43.5 s. The rest are false detections: 15.3 and 46.4 s (6-frame dissolves) and 21.4 and 42.7 s (camera punches). |

## Files
- **Video:** `Why He Took His Car Battery to Bed.mp4` (1080x1920, 30 fps, 65.5 s, 1965 frames, -14.3 LUFS, true peak -1.2 dBFS).
- **Voice:** `Why He Took His Car Battery to Bed.mp3`. The quoted lines are acted (mock +19%, "got cables?" -30%).
- **Cover:** `cover_Why He Took His Car Battery to Bed.jpg` (1.6 s: he has the battery tucked into his bunk, and the bunkmates are staring).
- **Budgets:**
  - vidIQ: 45 of 60 credits (2,833 → 2,788).
  - ElevenLabs: 1 voice take.
  - Effects: 0 ElevenLabs generations. Every effect, the ambience beds, the stinger and the score are original synthesis.

## Title, description, pinned comment, tags

**Title:** Why He Took His Car Battery to Bed (vidIQ 96)

Other options:
- The Only Car That Started at 40 Below (94)
- He Put His Car Battery to Bed Every Night (90)
- The Logger Who Tucked His Battery Into Bed (86)
- The Car Battery That Slept Indoors (85)

**Description:**
> The whole logging camp laughed at the new guy for tucking his car battery into bed every night. Then it hit forty below, and his was the only engine that started. Smartest guy in camp, or did he just get lucky?
>
> #shorts #carbattery #winterdriving

**Pinned comment:**
> Be honest: would you have lent the foreman your jumper cables, or let him walk to work?

**Tags** (each checked against the story):
car battery, car battery cold weather, battery in cold weather, car won't start in cold, winter car tips, cold weather car tips,
jump start car, forty below, logging camp, animated story, story shorts, winter driving

## Final table

### Gates

| Gate | Step | Result |
|---|---|---|
| script_check | 2 | 0 FAIL |
| voice_cuts | 3 | 0 cut words, 0 word differences |
| plan_check | 4 | 0 FAIL, 1 WARN: the S20 cut is not on a punch |
| still_check, look-dev | 5 | 0 FAIL |
| previz_guard | 6 / 9 | 0 FAIL (WARN G1j, G3b, G6, G6b, G10); guard22 after the review fixes |
| rule_audit | 6 / 9 | A-F all PASS (7 of 7) |
| mix_check, mix | 7 | OK |
| sharpness, chunk 0 | 8 | 0.661 OK |
| Blank-frame scan, every frame | 8 / 9 | 0 bad |
| Seam check, all 24 seams | 8 / 9 | 0 jumps after the fixes. The first render flagged 1599→1600; it was the foreman's facing, which snapped in the picture itself. |
| Pop scan, every frame (work/popscan.py) | 9 | only expression swaps, punches and walk starts/stops left |
| measure_like_rick, final | 9 | rows above |
| still_check, final.mp4 | 9 | 0 FAIL |
| mix_check, final.mp4 | 9 | 0 FAIL (1 WARN, quote pitch) |

### Review round (step 9): fixes to the first render (10 chunks re-rendered)

| Shot | Problem in render 1 | Fix |
|---|---|---|
| S6, 12.1 s | The FIT camera backed into the foreman's bunk. A mattress filled the first half second, a bed rail crossed the frame and the hero was tiny. | A hand-set camera from the aisle: the hero is big, kneeling by the battery, with the stove glowing behind him, on one slow push. The chalk walk was dropped (the pan lost him for 10 frames), and so was its sound. |
| S8, 15.3 s | Mode "lie" needs a rolled card. Without the roll, the hero stood upright on the sleeping bag. | He now lies on the floor in the bag (the bag was moved to sit under him), with a zoom-out pan from the battery on his pillow. The scene dump was made roll-aware. |
| S20, 43.5 s | The headlamp hid the battery cutaway: the shot showed a glowing white box. | A new "nose" cutaway: the grille, lamps and bumper slide down as the case opens. The camera now pushes in above the bumper line onto the open cells. |
| S21, 46.4 s | The cook stood inside the counter block, so only his head showed. | He now stands in front of the counter, framed from the front-left so the bottle shows beside him. His turn is blended over 10 frames. |
| S22, 49.4 s | The camera was too close: the hero's head ran off the edge, his feet off the bottom, and half the foreman's face sat on the left edge. | A wider full shot with full-shot depth of field. The foreman waits off-screen. |
| S23, 53.3 s | The foreman's facing snapped at 1600. | The turn is now blended over 11 frames. His walk is 27 frames long and the dipstick grab lines up with its end. |

### Say-see

22 checkable lines, all on screen (G8: 0 short). The line-by-line table is in checkpoint 4. The review fixes made S6 (battery and stove), S8 (the hero on the floor) and S20 (the reaction inside the battery) match their lines.

### Signature

| Beat | Time | What happens |
|---|---|---|
| Hook | 0-2.5 s | he tucks the battery into his bunk with a red wool blanket |
| Doubter quote | 10.2 s | "Gonna read it a bedtime story too?" |
| Nickname | 19.3 s | the camp calls him the battery babysitter |
| Fake-out | 23.1 s | the first cold morning, every truck starts fine |
| Night it hits -40 | 28.0 s | the thermometer sinks |
| click, click, click | 33.4 s | |
| Turn and unlock sting | 41.86 s | "First try." |
| "You see," | 43.6 s | the battery cutaway |
| Comparison | 46.4 s | honey from the fridge |
| Payoff line | 57.2 s | "Hey, babysitter, got cables?" |
| Final hit | 64.04 s | on "bed"; the music stops dead |

The cue sheet is in cue_sheet.md.
