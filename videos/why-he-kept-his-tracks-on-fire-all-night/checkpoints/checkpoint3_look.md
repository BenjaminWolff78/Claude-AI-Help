# Checkpoint 3: look-dev (Why He Kept His Tracks on Fire All Night)

## Sets (one set file, `rail`, four places)
- **The hero's switch (home base):** SWITCH 7, with a gas heater pipe along the outside rail. A burner sits every 0.6 m, each with its own animated flame. Four flickering fire lights light the pipe.
  - The enamel coffeepot sits on a grate over one burner, and a dozen hot dogs hang on a wire over the flames.
  - His tin shed has a lit window, a stovepipe with smoke, and the HOT DOG STAND sign, which gets painted on in S9.
  - The switch stand has a red/white target, the throw lever and a brass padlock.
  - Points move, and so does the butter on the warm rail.
- **The yard:** the brick yard office, raised on a concrete base.
  - The window sash slides up, and there's a door with steps and a YARD OFFICE sign.
  - A 2.6 m TEMP thermometer reads -22 when the freeze arrives, with frost and growing icicles. A clock sits on the office.
  - The front wall is built from chunks so the locomotive can knock it in.
  - Also here: the boss's red pickup (with a driver door), sodium lamp posts, a white flood mast and signals.
  - In the background: power poles, two rows of parked boxcars with painted reporting marks, warehouses, and a city skyline with lit windows.
- **The office (inside the same building, seen through the real window):**
  - Furniture: a desk, a radio set and a swivel chair, with two glowing space heaters.
  - On the walls: timetables, a track diagram, a bulletin board, a calendar, a locomotive photo and a safety poster.
  - Fittings: half-raised blinds, a coat rack, a desk lamp, a plant and a water cooler.
- **The boss's switch:** SWITCH 8, with no burners.
  - It has drifts that grow, an ice wedge that holds the closed point open by a set gap (pencil, then fist) and a frozen broom.
  - A lamp-post clock shows 12:00, 2:00, 4:00 and 6:00.
- **Vehicles:**
  - A yellow PLOW 9 snowplow locomotive. It has a hollow cab with a driver seat and see-through glass, a chevron nose and a wedge plow, and its two trucks can split apart.
  - A commuter train: a cab-forward locomotive with a side window plus METRO LINE coaches.
- **Effects:** falling snow, a wind gust, burner smoke, plow snow spray, sparks, and the city junction's lines of fire (for the aerial).

## Lights and fitted grades
There are three lights, each with its own grade fitted by kit/grade_fit.py to its raw stills (never reused by name): **railNight**, **railOffice** and **railDawn**.

## still_check (10 look stills, fitted grade, full size, deep focus on wides and mediums)

Two stills are flagged on their own, though the medians pass:
- s28 is overexposed by the plow's snow spray against a bright sky. I'll reduce the spray opacity before previz.
- The aerial reads low on white.

## Characters (head v2 fixed in code, v35 7.7)
- `toon.ts headBlob`: height/width is now 0.905-0.955 and the tilt is always 2.5-5.5 degrees (v34 allowed 0-4).
- `fig.ts`: the head outline's thick side is pulled down to the jaw (k 0.72).
- **Measured check (head_v2_check, every lead, five light angles):** height/width 0.908-0.938, tilt 2.6-5.4 degrees, jaw/crown outline 5.9x, shadow side/crown 3.8x. **0 FAIL.**
- **Hats with volume (7.9):** a new `railcap` for the hero, with a tall, ballooning hickory-stripe crown, a band and a stiff peak. Hard hats for the crew, a wide-brim fedora for the boss.
- **Silhouettes (7.12):** the hero is small (thin build, scale 0.88), the boss big and stout (scale 1.12), one tall lanky worker and one short round worker.
- **Costumes:**
  - Hero: a red plaid coat with blue overall straps, and the brass Loophole Key on its red string at his hip (the signature).
  - Boss: a green quilted parka with a fur collar and a huge black moustache.
  - Crew: hi-vis vests with reflective bands (a new `hivis` option).

## Model sheets: style lock vs AX1 / AX2 / CA1 (round 1)
| Row | Hero | Boss | Crew |
|---|---|---|---|
| Head and face (white bean, tilt, plum ink thicker at the jaw) | PASS | PASS | PASS |
| The faces the plan uses (calm, smug, shock, happy, worry; fury, mock, tache, aghast, dazed) | PASS | PASS (fury without the purple flush) | PASS |
| Hat or hair with volume, seen in 3/4 | PASS (railcap crown) | PASS (fedora) | PASS (hard hats) |
| Body and costume (2-4 details, a pattern, a job prop) | PASS (plaid, straps, key, drip torch / mug) | PASS (quilting, fur collar, radio / mug) | PASS (hi-vis bands, shovel / broom / brush) |
| Limbs holding a prop | PASS | PASS | PASS |
| 3/4 view, back view, walk | PASS | PASS | PASS |
| Silhouette by role | PASS (small) | PASS (big) | PASS (tall / short) |

Next: previz (shots, cameras, acting), the dump, previz_guard, rule_audit and the action floor.
