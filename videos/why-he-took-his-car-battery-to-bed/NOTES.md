# p15: new video (master prompt v34, Nov 28 revision)
- Started Nov 28 ~07:20 ET from the p14 beer code (newest: ice-cream v34 zip + beer fixes), kit v6 copied from p14/kit.
- node_modules -> /home/claude/proj/app/node_modules; public -> /home/claude/p10/app/public (shared asset store).
- Boards v34 unzipped at /home/claude/untrusted/boards34/Rick_boards_v34 (view copies in /home/claude/boardview34).
- Step 1 done: 45/60 vidIQ credits (2833 -> 2788). Pick: car battery taken to bed at a logging camp (cold-weather car trick,
  sibling of the dripping tap). Title: Why He Took His Car Battery to Bed (96). Checkpoint 1 sent.
- Step 2 done: script.txt 225 words, script_check 0/0.
- Step 3 done: ElevenLabs flow GoRBLcvnslnPlk4eMSa9 (1 take, 1325 credits), raw 75.36 s (3.97 syl/s) with [excited][quickly];
  trim.py 1.05 tA 0.08 0.11 (29 pauses -> 0.08 s) + one R3 tempo 1.05 -> audio/voice_final.wav 64.5 s, 4.64 syl/s,
  voice_cuts 0 hits, 0 word diffs. words.json / words_vc.json from the final file (map_words.py, NUM 40, jumpstarted).
  Quote pitch: foreman mock +14% (WARN, kept), "got cables?" -33%.
- Step 5 done (look-dev): sets/camp.ts (lot / bunkhouse x~100 / mess x~200), battkit.ts, pickup+cabincar hood/engine bay,
  trapper + pombeanie hats, cast hero/foreman/crew1-5/cook, lights campNight/campDay/campDawn/bunkNight/messMorn with grades
  fitted by kit/grade_fit.py; still_check 0 FAIL (detail 15.0, flat 11%, bright 115, dark 9.1%, white 3.0%, sat 0.36).
  Checkpoint 3 sent (look/g1 sheet + cast sheet).
- Step 6 (previz): shots.ts p15 block (26 shots, CTL15 story state, NEW_SCENE {16,19,20} for relocating cuts); plan changes:
  S15/S17/S24 dissolves with time_jump, S16/S20 cuts (4 cuts, P3 WARN "S20 not on a punch"), line 13.78 says battery-gets-blanket,
  CAMP 9 on the bunkhouse roof, thermometer on the LEFT porch post. camdump/dump_v3.ts + solids15.json:
  previz_guard 0 FAIL (5 WARN: G1j, G3b, G10 off-plane, G6 caption band, G6b), rule_audit A-F all PASS (payoff peak 40%).
- Step 7 sound: audio/sfx_make15.py (43 original synthesized effects + beds, the p14 stinger copied), compose15.py (G-major
  folk-rag, music15.wav), cues15.py -> cues15.json, mix.py -> mix15.wav: -14.31 LUFS, TP -1.25, music -15/-18 LU,
  mix_check OK (WARN: quote 1 pitch +19%).
- Step 8 render (Nov 28 ~10:01-12:00): 25 chunks, blank scan 0 bad, sharpness 0.661, seam check: c_1600 FAIL (foreman facing snap).
- Step 9 review round 1 (1-fps sheets + pop scan, work/review1, work/popscan.py): fixed
  S6 camera inside the foreman's bunk (mattress filled 0.5 s, hero tiny) -> hand-set c6a, one kneel beat, slow push (chalk walk dropped);
  S8 lying hero stood upright (mode lie needs roll +90) -> rolled card on the floor in the bag (bag moved in camp.ts), zoom-out pan;
  S20 headlamp hid the battery cutaway -> new car "nose" cutaway (cabincar.ts nose, camp.ts carNose) + camera above the bumper;
  S21 cook stood inside the counter -> CP.COOK in front of it, explicit camera, turn blended; S22 too close (hero cut) -> wider,
  foreman waits off-screen; S23 facing snap at 1600 blended. Dump made roll-aware (camdump/dump_v3.ts headPt).
  Gates after: previz_guard 0 FAIL 5 WARN (guard21), rule_audit 7 PASS (audit21). Re-render 8 chunks (old in out/chunks15_v1).
- Step 9 (cont.): S22 lens DOF_FS (2 more chunks), chalk SFX cue removed (mix15 differs only 13.2-13.5 s); final mux 1965 frames,
  -14.3 LUFS / TP -1.2; still_check final 0 FAIL; mix_check final 0 FAIL (1 WARN quote pitch); sharpness final 0.639 (chunk 0 0.661).
- Step 10: delivered (final/final_checks.md, cover at 1.6 s). Old chunks kept in app/out/chunks15_v1, _v2.
