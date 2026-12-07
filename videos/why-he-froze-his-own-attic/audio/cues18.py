"""The sound cue sheet for "Why He Froze His Own Attic": writes cues18.json (for mix18.py) and cue_sheet18.md
(time, what happens, music, effect, pan). Times are output seconds (frame / 30)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
BEDS = [(0.00, 2.05, "amb_town_wind", "dusk before the blizzard: wind over the street"), (2.05, 3.68, "amb_attic", "his attic: cold air whistling in"),
        (3.68, 5.85, "amb_town_wind", "the driveway at dusk"), (5.85, 7.12, "amb_kitchen_night", "the neighbor's warm kitchen"),
        (7.12, 10.45, "amb_town_wind", "over the fence at dusk"), (10.45, 14.72, "amb_attic", "the slice and his attic"),
        (14.72, 16.32, "amb_night_out", "night on his roof, snow starting"), (16.32, 21.42, "amb_attic", "the attic freezes over"),
        (21.42, 31.00, "amb_morning", "morning on the snowed-in street"), (31.00, 34.02, "amb_hot", "the neighbor's hot attic"),
        (34.02, 39.85, "amb_thaw", "noon and two o'clock: dripping eaves"), (39.85, 42.92, "amb_kitchen_night", "dinner in his kitchen"),
        (42.92, 51.92, "amb_thaw", "the roof cutaway: melt and drip"), (51.92, 58.82, "amb_town_wind", "sunset and dusk on the street"),
        (58.82, 60.00, "amb_kitchen_night", "3 a.m. in the kitchen"), (60.00, 62.67, "amb_night_out", "3 a.m. under the streetlight")]
FX = [  # (t, sfx, pan, gain_db, what happens, music)
    (0.00, "fan_roar", 0.25, -1, "the big fan already blasting freezing air into his gable vent", "pizzicato groove from frame 1 (116 BPM, B minor, tiptoeing)"),
    (1.00, "whoosh_soft", -0.2, -4, "whip up over the roofs", ""),
    (1.10, "storm_swell", -0.3, 0, "the black wall of blizzard rolls over the hills", "a timpani hit on 'blizzard'"),
    (2.05, "whoosh_soft", 0.1, -3, "the camera dives with the frost plume through the vent slats", ""),
    (4.10, "engine", -0.25, -3, "the neighbor parks his new pickup under the gutter", ""),
    (5.30, "slam", -0.2, -4, "his truck door shuts", ""),
    (6.16, "ratchet", 0.2, -2, "he cranks the thermostat dial to 90", ""),
    (7.30, "laugh_small", -0.25, -2, "'Building a freezer?' the neighbor laughs, mug up", "the celesta mocks a falling three-note figure"),
    (10.45, "whoosh_soft", 0.0, -4, "the house opens as a dollhouse slice", ""),
    (11.60, "bags_thud", 0.15, -2, "thirty pink rolls thump down under the bulb", ""),
    (13.30, "brush", -0.1, -4, "he stuffs a pink roll down between the joists", ""),
    (13.90, "brush", 0.1, -5, "and another", ""),
    (15.20, "clank", 0.25, -3, "he flips open the vent cap on the roof", ""),
    (16.55, "crate_thunk", -0.1, -3, "the GALE FORCE fan is shoved up into the hatch", ""),
    (16.90, "fan_roar", -0.1, -3, "the fan kicks on", ""),
    (18.05, "ice_creak", 0.2, -2, "frost crawls over every rafter", ""),
    (18.30, "shimmer", -0.2, -5, "the frost glints", ""),
    (19.80, "plink", 0.3, -6, "a frozen flake drifts across the web; the spiders shiver in their scarves", "a celesta shiver"),
    (21.60, "snow_poof", 0.0, -2, "morning: three feet of snow on the stake", "lifts to D major with sleigh bells"),
    (24.57, "crowd_laugh", 0.2, -3, "the kid and granny laugh: 'the Snowman'", "a two-note celesta fall on 'Snowman'"),
    (26.32, "whoosh_soft", -0.2, -3, "whip to the neighbor's house", "'But by ten': the turn to G major"),
    (26.60, "steam", -0.2, -2, "his roof steams like a kettle", ""),
    (27.47, "snow_poof", 0.1, 0, "IMPACT: the snow sheet slides off his roof and thumps onto the lawn", ""),
    (28.70, "gate_squeak", 0.15, -3, "he drops into the lawn chair, sunglasses on", ""),
    (31.50, "pour", 0.2, -4, "in the hot attic he waters his tomatoes", ""),
    (34.15, "ice_creak", -0.2, -3, "a row of icicles under his gutter", ""),
    (35.85, "wood_crack", 0.15, -2, "he snaps off an icicle as long as a bat", ""),
    (36.80, "thud", 0.1, 0, "IMPACT: the icicle bat whacks a snowball", ""),
    (36.82, "snow_poof", 0.1, -1, "the snowball bursts", ""),
    (38.40, "whoosh_soft", -0.15, -4, "the mailman limbos under the icicle curtain", ""),
    (40.20, "glass_tap", 0.1, -6, "his spoon taps the soup bowl", "from 'By two' the bass walks down, a clock ticks"),
    (41.60, "plink", 0.0, -3, "drip from the ceiling light into the soup", ""),
    (42.05, "plink", 0.05, -3, "and another", ""),
    (42.53, "splash", 0.0, 0, "IMPACT: a fat drop plops in and splashes his face", ""),
    (43.00, "key_click", 0.1, -4, "the brass key turns in the cutaway", ""),
    (46.30, "taps", 0.1, -5, "a drop of meltwater runs down the warm roof under the snow", "thins to pizzicato and celesta after 'You see,'"),
    (47.98, "ice_creak", 0.2, -2, "it freezes at the cold edge: the ice dam grows", ""),
    (49.60, "pour", 0.0, -6, "the pond rises behind the dam", ""),
    (50.70, "plink", -0.1, -4, "it leaks under the shingles into the light", ""),
    (52.10, "snow_step", 0.15, -4, "the hero walks up to the pickup", "the groove again"),
    (52.50, "snow_step", 0.1, -4, "", ""),
    (52.90, "steam", -0.1, -4, "the hood is bare and steaming", ""),
    (54.10, "snow_poof", 0.1, -4, "his glove pats the thick hat of snow on the cab roof", ""),
    (55.02, "whoosh_soft", -0.2, -4, "whip to the builder on his ladder", ""),
    (55.60, "hammer", 0.2, -4, "he taps the vent", ""),
    (56.10, "hammer", 0.2, -5, "", ""),
    (58.88, "ticks", -0.1, -2, "3 a.m.: the wall clock ticks over the sleeping neighbor", "a low tremolo, then a snare roll speeding up"),
    (60.15, "ice_creak", 0.1, 0, "under the streetlight the gutter groans and bends", ""),
    (60.40, "wood_crack", 0.1, -1, "the gutter brackets give", ""),
    (60.97, "slab_slam", 0.05, 2, "IMPACT: the first slab slams onto the cab", ""),
    (62.12, "final_hit18", 0.0, 8, "FINAL HIT on 'pickup': the ice dam and gutter crush the pickup", "the music stops dead on the hit"),
]
STING = (43.02, "stinger")
cues = []
for s, e, bed, _ in BEDS: cues.append({"t": s, "sfx": bed, "amb": True, "dur": round(e - s + (0.3 if e < 62.6 else 0), 2), "gain_db": 0})
for t, nm, pan, g, *_ in FX: cues.append({"t": t, "sfx": nm, "pan": pan, "gain_db": g})
cues.append({"t": STING[0], "sfx": STING[1], "gain_db": 0})
cues.sort(key=lambda c: c["t"])
json.dump(cues, open(os.path.join(HERE, "cues18.json"), "w"), indent=0)
rows = [(t, w, m, nm, f"{pan:+.2f}") for t, nm, pan, g, w, m in FX] + [(STING[0], "'You see,': the explanation turns", "the unlock stinger", "stinger", "centre")]
rows.sort(key=lambda r: r[0])
lines = ["| time | what happens | music | effect | pan |", "|---|---|---|---|---|"] + [f"| {t:.2f} s | {w} | {m} | {nm} | {p} |" for t, w, m, nm, p in rows]
lines += ["", "Beds (never drop out): " + "; ".join(f"{s:.1f}-{e:.1f} s {nm} ({w})" for s, e, nm, w in BEDS)]
open(os.path.join(HERE, "cue_sheet18.md"), "w").write("\n".join(lines) + "\n"); print(len(FX), "effects")
