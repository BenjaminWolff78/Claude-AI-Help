# Checkpoint 3: look-dev (master prompt v36)

**still_check on the graded look stills: 0 FAIL.**
- Medians: detail 12.3, flat area 34%, brightness 131, dark shadow 13.8%, white 1.9%, saturation 0.39.
- The per-still flags are listed in the table below. I'll fix them while building the shots:
  - The close-ups (s01, s03) read low on detail because of their soft backgrounds.
  - The cutaway still (s20) is dark: it is lit only by sky.
  - s29 is the payoff placeholder.

## The set

One set, "tide": a long fishing beach at golden late afternoon, 300 x 87 m.

**Real Poly Haven assets:**
- Textures: coast_sand_01 for dry sand, damp_beach_sand for the wet strip, weathered planks, blue painted planks for the tower, asphalt.
- Models: lifebuoy, shells, rocks, monobloc chairs, a picnic table, a pier, buoys, a trash can, crates, a jerrycan, a street lamp, a driftwood trunk.
- HDRI: fish_hoek_beach.

**The ground:** one heightfield. Everything below the height "tide + 0.45 m" blends into dark hard wet sand, and a glossy swash film sits just above the waterline. As the tide rises, the hard strip narrows by itself where the dune comes close at the exit ramp.

**The sea:**
- A vertex-wave sea with a procedural normal map.
- A foam lace ribbon and a swash film that follow the waterline every frame.
- A breaking-wave mesh that rises, curls, crashes and spreads, used for the hook wave, the wave over the old man's truck and the payoff.

**Dressing:**
- Dune grass: 2,600 tufts that sway.
- Sand fences with wire, about 1,500 slats.
- 8 striped umbrellas that flap, coolers, towels, chairs, a kettle grill with smoke.
- The lifeguard tower with a live LED clock (4:00, 4:10, 4:30).
- The KING TIDE TODAY / HIGH TIDE 4:40 board.
- A wrack line of seaweed and shells, tyre ruts that grow behind every truck, a kite, lit 3D gulls, a crab.
- Far off: the pier, a lighthouse on rocks, sailboats.

**Trucks:**
- **The old man's pickup** (hollow cab, board CB1). Bench seat, wheel, gauges, the brass key on its red string in the ignition, wipers, windshield foam, seaweed on the mirror, a crab on the hood. The passenger side can be hidden for the inside-the-cab shots.
- **The lifted chrome pickup** (1.3x, metallic). Light bar, bull bar, BEAST on the tailgate, a whip antenna. Sand humps pile around its wheels as it sinks, and it throws rooster-tail sprays.
- Three convoy trucks.
- The ranger's truck.

**The ramp:** a wooden boardwalk climbing the dune to the road, with railings, the BEACH EXIT sign, the ranger's DRIVE ON HARD SAND / BELOW HIGH TIDE LINE sign, and a street lamp.

**The cutaway:** a real slice through the beach at x = -6.9. In front of it the ground, sea and foam are clipped away, and the face shows big loose dry grains above the wet line and packed wet grains below it, with the sea in section. There are also two macro dioramas: dry grains rolling away under a giant tread, and wet grains joined by glassy water bridges under a pressing pebble.

## Light and grade

- **Light:** one, tideAft. A golden sun low over the sea, a blue sky with lit clouds, and fog.
- **Grade:** tideAftG, fitted by kit/grade_fit.py to five raw stills:
  - Curve: ky [0.015, 0.053, 0.143, 0.419, 0.773, 0.975, 1.0].
  - Saturation: [1.2, 1.2, 1.0].
  - It predicts a lit white head at 246.
- Head and character tints are set to pure white, so the heads stay white.

## Characters (style lock against AX1/AX2)

All of them use Joe's rig with the measured head (fig.ts head v2).

| Row | Hero (old fisherman) | Chrome guy | Kid | Buddies / ranger / crowd |
|---|---|---|---|---|
| Head and face | PASS | PASS | PASS | PASS |
| 3 expressions used | PASS (neutral, smug, smile_closed) | PASS (mock, aghast, worry/strain) | PASS (shock, joy, beam) | PASS |
| Hat or hair | PASS: khaki bucket hat with crown volume and brim | PASS: red cap + aviators | PASS: curly ginger | PASS: straw hat, cap, campaign hat, sun hat, cowboy hat, flat cap |
| Body and costume | PASS: red plaid flannel, suspenders, jeans | PASS: blue tank top with white stripe, chain, watch, board shorts | PASS: striped tee, green shorts | PASS |
| Limbs + prop | PASS: thermos, key | PASS | PASS: bucket | PASS: megaphone |
| 3/4 view, acting pose | PASS | PASS | PASS | PASS |
| Scene light | PASS (look stills) | PASS | PASS | PASS |

**Silhouettes by role:**
- The chrome guy is the biggest (stout).
- The old man is small and thin.
- The kid is tiny.
- The buddies are tall-lanky and plump.

**Leads:** the old man is red, the chrome guy blue, 150 degrees of hue apart.

## Files

- checkpoint3_look_stills.jpg: the ten graded look stills (s01 hook through s29 payoff).
- checkpoint3_model_sheets.jpg: the old man and the chrome guy.
- checkpoint3_model_sheets2.jpg: the kid, the buddies, the ranger, the crowd and a lineup.

## still_check

| frame | detail | flat % | bright | dark % | white % | sat |
|---|---|---|---|---|---|---|
| look_s01hook.jpg **edge** | 6.0 | 46 | 124 | 18.8 | 1.4 | 0.54 |
| look_s03chrome.jpg **edge,white** | 7.8 | 39 | 130 | 17.3 | 0.4 | 0.37 |
| look_s07crowd.jpg **flat** | 11.1 | 58 | 155 | 2.6 | 5.0 | 0.53 |
| look_s14spin.jpg | 8.8 | 32 | 131 | 6.4 | 1.2 | 0.39 |
| look_s17whale.jpg | 24.4 | 14 | 120 | 19.3 | 2.3 | 0.36 |
| look_s18ramp.jpg | 15.0 | 36 | 144 | 8.9 | 2.9 | 0.42 |
| look_s20cut.jpg **lum,white** | 14.0 | 30 | 64 | 43.2 | 0.2 | 0.41 |
| look_s25tower.jpg **white** | 13.5 | 23 | 121 | 17.2 | 0.7 | 0.34 |
| look_s26ranger.jpg | 14.0 | 46 | 161 | 10.4 | 11.2 | 0.39 |
| look_s29payoff.jpg **dark** | 10.7 | 29 | 168 | 1.3 | 8.7 | 0.36 |

| Check | Median | Rick (p10 / median / p90) | Verdict |
|---|---|---|---|
| Detail (edge strength) | 12.29 | 9.1 / 13.8 / 20.4 | PASS |
| Flat (empty) area % | 34.09 | 11.2 / 32.5 / 45.2 | PASS |
| Brightness | 130.94 | 56.5 / 119.5 / 154.8 | PASS |
| Dark shadow % | 13.79 | 2.6 / 8.3 / 42.8 | PASS |
| White % | 1.88 | 1.4 / 5.2 / 14.5 | PASS |
| Saturation | 0.39 | 0.20 / 0.40 / 0.60 | PASS |

0 FAIL
