"""The sound cue sheet for "Why Beach Drivers Head for the Waves": writes cues17.json (for mix.py) and cue_sheet17.md
(time, what happens, music, effect, pan). Times are output seconds (frame / 30)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
BEDS = [(0.00, 14.20, "amb_beach", "the beach: surf, wind, gulls"), (14.20, 17.60, "amb_dune", "the crowd on the dune"),
        (17.60, 22.00, "amb_surf_big", "the big wave builds"), (22.00, 23.10, "amb_cab", "inside his cab under the foam"),
        (23.10, 42.10, "amb_beach", "the beach, the sinking, the ramp"), (42.10, 50.50, "amb_macro", "the sand close-ups"),
        (50.50, 58.50, "amb_beach", "the kid's castles, the ranger"), (58.50, 60.70, "amb_high", "high over the flooded beach"),
        (60.70, 65.60, "amb_surf_big", "the king tide over the chrome roof")]
FX = [  # (t, sfx, pan, gain_db, what happens, music)
    (0.00, "engine_old", 0.15, -2, "the old truck already rolling down the soft sand straight at the sea", "ukulele groove from frame 1 (120 BPM, G major), bass, shaker"),
    (1.10, "wave_swell", -0.30, -3, "a big wave rears up ahead of him", ""),
    (5.87, "door_slap", -0.35, -3, "the big guy slaps his door twice, laughing", ""),
    (7.40, "engines_rev", 0.35, -1, "the convoy guns it up the beach toward the dunes", ""),
    (10.20, "key_jingle", 0.15, -4, "the old man pats the brass key on its string", ""),
    (14.40, "laugh_crowd", 0.20, -2, "the whole beach on the dune laughs: 'the Submarine'", "the glock mocks a falling 'sub-ma-rine'"),
    (19.90, "wave_rise", -0.30, -1, "a wave twice as tall as the truck rises over it", "drops to a low tremolo in E minor (the fake-out)"),
    (21.40, "wave_crash", 0.00, 2, "the wave crashes down and buries the truck in foam", ""),
    (22.10, "wipers", 0.10, -3, "inside, he flicks the wipers on", ""),
    (23.80, "water_pour", -0.20, -3, "the foam slides back, water pouring out of his doors", "a bright strum kicks the groove back in at 23.16"),
    (26.40, "engine_gun", -0.20, 0, "the big guy floors it", ""),
    (27.70, "tire_spin", 0.25, 0, "the giant tires spin; a rooster tail of sand buries the umbrella and the castle", "the bass walks down by semitones, a clock ticks"),
    (30.40, "sink_squelch", -0.10, -2, "it sinks to the rims", ""),
    (32.55, "dig_scrape", 0.30, -4, "his buddies dig with a frisbee and a cooler lid", ""),
    (34.20, "sink_squelch", 0.00, -1, "it sinks to its belly", ""),
    (38.80, "ramp_boards", 0.20, -3, "the teal truck rolls onto the wooden exit ramp", "lifts to C with the glock tune at 37.64"),
    (40.80, "wave_wash", -0.30, -3, "a wave washes over the last strip of sand behind his rear tires", ""),
    (44.30, "grains_roll", 0.00, -4, "dry grains roll out from under the tread like ball bearings", "thins to ukulele and glock after 'You see,'"),
    (55.40, "brick_knock", 0.10, -2, "knock knock: the wet tower clonks like a brick", ""),
    (56.45, "sign_tap", -0.10, -4, "the ranger taps his sign with his megaphone", "the full groove again"),
    (60.80, "wave_rise", -0.30, 0, "a big wave rears up behind the chrome truck", "a snare roll speeds up, the bass climbs"),
    (61.20, "leap_catch", 0.10, -1, "he leaps off his roof into his buddies' arms", ""),
    (64.38, "final_hit", 0.00, 9, "FINAL HIT on 'submarine': the wave rolls over the chrome roof and bursts", "the music stops dead on the hit"),
]
STING = (42.02, "stinger")
cues = []
for s, e, bed, _ in BEDS: cues.append({"t": s, "sfx": bed, "amb": True, "dur": round(e - s + (0.3 if e < 65.5 else 0), 2), "gain_db": 0})
for t, nm, pan, g, *_ in FX: cues.append({"t": t, "sfx": nm, "pan": pan, "gain_db": g})
cues.append({"t": STING[0], "sfx": STING[1], "gain_db": 0})
cues.sort(key=lambda c: c["t"])
json.dump(cues, open(os.path.join(HERE, "cues17.json"), "w"), indent=0)
rows = [(t, w, m, nm, f"{pan:+.2f}") for t, nm, pan, g, w, m in FX] + [(STING[0], "'You see,': the explanation turns", "the unlock stinger", "stinger", "centre")]
rows.sort(key=lambda r: r[0])
lines = ["| time | what happens | music | effect | pan |", "|---|---|---|---|---|"] + [f"| {t:.2f} s | {w} | {m} | {nm} | {p} |" for t, w, m, nm, p in rows]
lines += ["", "Beds (never drop out): " + "; ".join(f"{s:.1f}-{e:.1f} s {nm} ({w})" for s, e, nm, w in BEDS)]
open(os.path.join(HERE, "cue_sheet17.md"), "w").write("\n".join(lines) + "\n"); print("\n".join(lines))
