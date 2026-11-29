"""The sound cue sheet for "Why He Kept His Tracks on Fire All Night": writes cues16.json (for mix.py) and prints the sheet
(time, what happens, music, effect, pan). Times are output seconds (frame / 30)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
BEDS = [(0.00, 6.50, "amb_burners", "his burner line at night"), (6.50, 9.60, "amb_yard_night", "the yard office window"),
        (9.60, 17.60, "amb_burners", "his line: the coffeepot, the hot dogs, the shed"), (17.60, 20.10, "amb_yard_night", "the freeze arrives"),
        (20.10, 22.00, "amb_office", "the boss between his heaters"), (22.00, 30.50, "amb_blizzard", "the boss's switch at 2, 4 and 6 a.m."),
        (30.50, 37.00, "amb_burners", "the gust, the party, the match"), (37.00, 51.30, "amb_dawn", "sunrise in the yard"),
        (51.30, 54.80, "amb_aerial", "high over the city junction"), (54.80, 64.90, "amb_dawn", "the plow's run")]
FX = [  # (t, sfx, pan, gain_db, what happens, music)
    (0.00, "fire_run", 0.10, 0, "his burner line catches and the flame races down the pipe", "quirky plucked strings in D minor start on frame 1 (118 BPM)"),
    (3.40, "brooms", -0.30, -5, "the row of sweepers brushes snow off the rails in step", ""),
    (5.70, "burner_pops", -0.30, -3, "the drip torch dips: the last burners pop alight", ""),
    (6.75, "window_bangs", 0.00, -2, "the boss hammers on his window", ""),
    (9.80, "pot_pat", 0.10, -4, "he pats his coffeepot; the lid rattles", ""),
    (11.90, "burner_pops", 0.20, -4, "every burner pops alight as he passes", ""),
    (13.45, "sizzle", 0.00, -4, "the hot dogs sizzle over the flames", ""),
    (15.35, "laugh_crowd", 0.20, -2, "the crew laughs: 'Hot Dog'", "a shaker joins"),
    (18.20, "freeze", 0.00, -2, "the red line plunges to -22 and icicles shoot down", "a held D minor and a ticking clock"),
    (30.90, "gust_out", 0.00, 0, "the gust runs down the line and the flames go out one by one", "drops to a pad (the fake-out)"),
    (32.95, "cheer", 0.00, -2, "the yard celebrates", "a mocking major oom-pah"),
    (34.67, "match_strike", 0.00, 0, "one match struck on the rail", "a hush, then a climb"),
    (35.45, "fire_run", 0.30, 0, "the fire races back down the whole line", ""),
    (39.80, "lever_slide", 0.00, -2, "one finger throws the lever; the points slide over like butter", "the lift: F major, a clarinet tune"),
    (43.50, "wheel_roll", 0.30, -3, "the commuter's wheel rolls over the points", ""),
    (47.70, "door_slam", 0.00, -1, "the boss slams his frozen truck door", ""),
    (50.10, "door_bounce", 0.00, 0, "it bounces right back", ""),
    (54.90, "plow_rumble", -0.40, 0, "the boss's snowplow locomotive charges in, horn blasting", "the payoff drive, ticks back in"),
    (59.40, "screech", 0.00, 0, "the front wheels go left, the back wheels right: a fan of sparks", ""),
    (63.50, "final_hit", 0.00, 9, "FINAL HIT on 'office': the plow's nose bursts the office wall", "the music stops dead on the hit"),
]
STING = (38.33, "stinger")
cues = []
for s, e, bed, _ in BEDS: cues.append({"t": s, "sfx": bed, "amb": True, "dur": round(e - s + (0.3 if e < 64.8 else 0), 2), "gain_db": 0})
for t, nm, pan, g, *_ in FX: cues.append({"t": t, "sfx": nm, "pan": pan, "gain_db": g})
cues.append({"t": STING[0], "sfx": STING[1], "gain_db": 0})
cues.sort(key=lambda c: c["t"])
json.dump(cues, open(os.path.join(HERE, "cues16.json"), "w"), indent=0)
print("| time | what happens | music | effect | pan |"); print("|---|---|---|---|---|")
rows = [(t, w, m, nm, f"{pan:+.2f}") for t, nm, pan, g, w, m in FX] + [(STING[0], "the brass key turns: the padlock pops", "the unlock stinger", "stinger", "centre")]
for s, e, bed, place in BEDS: rows.append((s, f"bed: {place} until {e:.2f} s", "", bed, "stereo"))
for r in sorted(rows, key=lambda r: r[0]): print(f"| {r[0]:.2f} | {r[1]} | {r[2]} | {r[3]} | {r[4]} |")
print(len(FX), "effects,", len(BEDS), "beds, 1 stinger")
