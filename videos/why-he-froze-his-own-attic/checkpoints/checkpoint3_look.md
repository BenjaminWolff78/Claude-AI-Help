# Checkpoint 3 — look-dev: "Why He Froze His Own Attic"

**FAIL rows: none.** The look gate (kit/still_check.py, 27 stills, one or more per place and light) passes on every median; per-frame flags below are the frames to watch, not failures.

## What changed in look-dev (decided by me)
- CLEAN: street snow is now smooth white (no grey grit), the attic frost is soft blooms + crisp six-armed crystals, wallpaper speckle removed.
- Kitchen toned down (it measured 195 brightness, Rick's p90 is 155): wallpaper tinted, kitchen light and sky light lowered.
- 3 a.m. kitchen has its own darker night grade; the camera now frames the wall clock reading 3:00 above the sleeping neighbor, face clear of the caption band.
- The mechanism cutaway (46-52 s) now reads: a blue meltwater drop and a blue water film under the snow, a solid blue ice-dam wedge at the eave, a blue pond behind it, the roof cut showing wood deck + dark shingles, and a row of pines behind the slice so the sky isn't empty.
- S14 (frozen spiders) pulled back so both the web and a scarfed spider read; granny in S16 laughs with hands on her belly instead of pointing across the hero.

## Look gate (kit/still_check.py)
| frame | detail | flat % | bright | dark % | white % | sat |
|---|---|---|---|---|---|---|
| g_15.jpg **white** | 10.2 | 25 | 117 | 5.3 | 0.1 | 0.40 |
| g_195.jpg **edge** | 8.6 | 25 | 173 | 2.9 | 5.6 | 0.41 |
| g_240.jpg **white** | 15.8 | 29 | 146 | 8.5 | 0.6 | 0.31 |
| g_300.jpg **edge,white** | 8.1 | 42 | 141 | 7.8 | 0.0 | 0.33 |
| g_330.jpg **dark,white** | 13.4 | 5 | 144 | 1.2 | 0.5 | 0.32 |
| g_420.jpg | 12.4 | 12 | 109 | 5.3 | 3.0 | 0.32 |
| g_470.jpg **edge,flat,dark** | 7.8 | 60 | 130 | 1.5 | 2.0 | 0.45 |
| g_575.jpg | 15.3 | 3 | 126 | 8.5 | 1.7 | 0.39 |
| g_610.jpg **edge,flat,white** | 7.2 | 53 | 101 | 15.1 | 1.2 | 0.30 |
| g_700.jpg **white** | 11.9 | 13 | 101 | 6.9 | 0.2 | 0.63 |
| g_720.jpg | 14.7 | 15 | 128 | 4.5 | 3.0 | 0.49 |
| g_760.jpg | 23.1 | 18 | 173 | 8.0 | 4.3 | 0.23 |
| g_890.jpg | 12.7 | 30 | 153 | 9.6 | 1.3 | 0.27 |
| g_975.jpg | 16.4 | 4 | 113 | 7.2 | 6.6 | 0.54 |
| g_1100.jpg | 18.6 | 14 | 152 | 11.1 | 3.6 | 0.32 |
| g_1165.jpg **white** | 11.3 | 19 | 167 | 6.5 | 0.7 | 0.30 |
| g_1220.jpg **edge,dark** | 8.0 | 30 | 177 | 1.4 | 12.8 | 0.38 |
| g_1300.jpg **dark** | 12.7 | 32 | 137 | 0.7 | 12.1 | 0.41 |
| g_1420.jpg **edge,dark** | 8.1 | 29 | 153 | 0.0 | 15.9 | 0.28 |
| g_1450.jpg **edge,dark,sat** | 8.3 | 26 | 168 | 0.0 | 4.1 | 0.22 |
| g_1505.jpg **dark** | 11.3 | 32 | 178 | 0.0 | 18.3 | 0.23 |
| g_1540.jpg **edge,flat,dark** | 6.7 | 67 | 138 | 0.1 | 19.2 | 0.40 |
| g_1590.jpg **white** | 13.4 | 13 | 142 | 4.5 | 0.5 | 0.40 |
| g_1690.jpg **white** | 9.5 | 39 | 169 | 3.7 | 0.1 | 0.31 |
| g_1750.jpg **white** | 10.2 | 46 | 166 | 4.0 | 0.1 | 0.25 |
| g_1785.jpg **white** | 9.4 | 5 | 161 | 4.2 | 0.0 | 0.51 |
| g_1866.jpg **dark** | 9.3 | 38 | 121 | 2.0 | 2.9 | 0.50 |

| Check | Median | Rick (p10 / median / p90) | Verdict |
|---|---|---|---|
| Detail (edge strength) | 11.33 | 9.1 / 13.8 / 20.4 | PASS |
| Flat (empty) area % | 25.62 | 11.2 / 32.5 / 45.2 | PASS |
| Brightness | 143.90 | 56.5 / 119.5 / 154.8 | PASS |
| Dark shadow % | 4.51 | 2.6 / 8.3 / 42.8 | PASS |
| White % | 1.97 | 1.4 / 5.2 / 14.5 | PASS |
| Saturation | 0.33 | 0.20 / 0.40 / 0.60 | PASS |

0 FAIL

## Model sheet verdicts (look/sheet/cast.jpg)
| who | verdict | note |
|---|---|---|
| hero (orange quilted jacket, teal beanie) | PASS | thin silhouette, reads at thumbnail size; strain/calm faces clean |
| neighbor (Hawaiian shirt, round body) | PASS | silhouette clearly different from the hero; shades and straw-hat variants keep the same body |
| kid (red hat, green coat) | PASS | child scale, bright, distinct |
| granny (purple coat, white bobble hat) | PASS | tall, distinct colour |
| mailman (navy uniform, satchel) | PASS | |
| builder (yellow hard hat, tool belt) | PASS | |
All eight are flat white-headed cartoon people with thin black limbs; no two share a colour block.

## Gates on the plan/previz dump (render-free), latest run
previz_guard 0 FAIL (4 WARN: G1j, G3b, G10 off-plane hands, G6c), v37_checks 0 FAIL, cap_place 169 chunks / 0 over a face, v36_checks O1 O2 P1 E1 PASS, C1 WARN, plan_check 0 FAIL 0 WARN.

Next: draft previz render (270x480) and the camera/jump/clean scans (checkpoint 4).
