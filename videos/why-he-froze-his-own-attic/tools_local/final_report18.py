"""final_report18.py: assembles final/final_report.md (step 10) for "Why He Froze His Own Attic" from the tools' own outputs."""
import re
P = "/home/claude/p18"; W = P + "/work"
def rows(path, pat=r"^\|"):
    return [l.rstrip("\n") for l in open(path) if re.match(pat, l)]
def txt(path):
    return open(path).read().rstrip()
head = """# Why He Froze His Own Attic: final report (step 10 of 10)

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

Delivery: "Why He Froze His Own Attic.mp4" (1080x1920, 30 fps, 62.67 s, 1880 frames, AAC 48 kHz) next to the voice "Why He Froze His Own Attic.mp3". Loudness -14.3 LUFS integrated, true peak -1.3 dBFS, LRA 2.2 LU. Cover: cover.jpg (frame 18, without captions: the hero on his ladder pushing the GALE FORCE 3000 into his gable vent at dusk). Budgets: vidIQ 60 of 60 credits; ElevenLabs 1 voice take and 0 of 16 effect generations (effects reused from earlier videos or synthesised)."""
out = [head, ""]
out += ["## previz_guard on the final shot code (every frame)", ""] + rows(f"{W}/guard_fin5.md") + [""]
out += ["## v37_checks", ""] + rows(f"{W}/v37_fin5.md") + [""]
out += ["## v36 checks (O1 O2 P1 E1 C1, with the captions the render uses)", ""] + rows(f"{W}/v36_fin5.md") + [""]
out += ["## rule_audit (every frame)", ""] + rows(f"{W}/audit_fin5.md") + [""]
out += ["## plan_check", ""] + rows(f"{W}/plancheck_fin4.md") + [""]
out += ["## Say-see, line by line", ""] + rows(f"{W}/saytable_fin5.md") + [""]
out += ["## rick_scan on the final (v38 camera measure)", "", "```", txt(f"{W}/rick_final.md"), "```", ""]
out += ["## The kit on the final (measure_like_rick.py, every row)", ""] + [l.rstrip("\n") for l in open(f"{W}/kit_final.md") if l.startswith(("|", "- "))] + [""]
out += ["## still_check on the final (one frame every 2 s)", ""] + rows(f"{W}/still_final.md") + [""]
out += ["## clean_scan on the final", "", "Raw (cuts and impacts excused):", ""] + rows(f"{W}/clean_final.md") + [""]
out += ["With the planned camera punches also excused (the snap at 9.2 s, the whips at 22.7, 26.3, 35.5 and 50.2 s, the crash at 62.0 s): every raw blip sits inside one, where the camera moves faster than the scan's +-24 px search. A strip of 22.8-23.0 s and 26.5-26.6 s was looked at: smooth motion, no pop.", ""] + rows(f"{W}/clean_final_x.md") + [""]
out += ["## Jump scan on the final (planned cuts and dissolves excluded)", "", txt(f"{W}/jump_final.md"), "",
        "Explained: 9.23-9.27 s is the planned snap zoom onto the hero; 26.63-26.67 s is inside the planned whip to the neighbour's house; 33.13 s is the neighbour's frown turning into a laugh through closed eyes (a planned face change).", ""]
out += ["## mix_check on the final", ""] + rows(f"{W}/mix_final.md") + [""]
out += ["## Sharpness", "", "```", txt(f"{W}/sharp_final.md"), "```", ""]
out += ["## Signature (mute test)", "",
        "- The loophole key (brass, on a red string) is on screen at 42.9-45.4 s, 46.3-46.9 s and 50.5-51.9 s (keytimes.py on the final shot code: 138 frames). It hangs from a nail under the neighbour's roof deck and turns at 43.0 s, on \"You see,\".",
        "- The unlock sting: 43.02 s, centre, the same lock-click stinger as every video (a key click at 43.00 s leads into it).",
        "- Mute test: yes. Muted, the key turning at the reveal and the dollhouse cutaways carry the story, and all 23 lines pass say-see (each line's who and object on screen for half the line or more).", ""]
out += ["## Music and sound cue sheet", "", txt(f"{P}/audio/cue_sheet18.md"), ""]
out += ["## Self-review (next to Rick's frames, area by area)", "",
        "- Script: the hook (0-3.7 s) is a finished absurd act racing a deadline (the night before the blizzard) and does not give the outcome away; the doubters (7.3 s, 24.5 s, 28.8 s) and the turn on \"You see,\" (43.0 s) are in place, and the ending is an event on the last words (62.1 s). Miss: delivery is a little slower than his (4.47 syllables/s) and the sentences are shorter (10.5 words against about 15).",
        "- Picture: 34 shots over two houses, two attics, the street and two dollhouse cutaways; a new picture every 0.5-2 s; clean after the fixes above (0 blank, 0 stutter, no blip outside a planned camera punch). Miss: at 44.5 s soft heat puffs drift across the neighbour's body in the cutaway and make him look see-through for a moment.",
        "- Characters: big readable heads in every speaking shot (O2, P1 and E1 pass); fast comic faces on the laughs (7.3 s, 24.5 s, 33.1 s).",
        "- World: invented names on what matters (GALE FORCE 3000, 30 ROLLS / DELIVERED: FROSTBITE LN, BIGHORN, the FROSTBITE water tower, the SNOWMAN sign); light tells time (dusk, 3 a.m. blue, morning sun, noon, night). Miss: the biggest gap to Rick: the world and people move less between camera moves (animation 3.0 against his 4.0-5.5).",
        "- Camera: real whips and dissolves of 5-6 frames; 3 hard cuts. Miss: overall slower than his middle half (median 1.78, p90 21, whips 6% of the runtime against his 8-12%).",
        "- Acting: the neighbour's lines are acted high (+100%, +58%). Miss: the hero's line at 9.4 s sounds like the narrator.",
        "- Sound: -14.3 LUFS, the bed never drops, effects on visible events with stereo placement, the sting on the turn, the final hit on 'pickup' with the music stopping dead (62.12 s).", ""]
open(f"{P}/final/final_report.md", "w").write("\n".join(out) + "\n"); print("written", len(out), "lines")
