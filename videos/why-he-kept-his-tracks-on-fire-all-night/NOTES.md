# p16: Why He Kept His Tracks on Fire All Night (master prompt v35, Nov 28)
- Started Nov 28 15:24 ET from the p15 battery code (newest, all v34 fixes); kit v6 from p15/kit; boards v34 viewed (CA1-CA4).
- node_modules -> /home/claude/proj/app/node_modules; public -> /home/claude/p10/app/public.
- Skill: v35 proposed as an improvement (21 edits = the user's v35 file + 4 newer gotchas kept).
- Step 1: topic railroad switch heaters (gate 5/5). Dropped ice picks (another chat's frozen-lake "Lie Flat"), avalanche
  (M60 tank Short 2 days old). vidIQ 45 credits (2713 -> 2668). Title: Why He Kept His Tracks on Fire All Night (90).
- Step 2: script 207 words (v6, reworded for syllable density), script_check 0 FAIL / 1 WARN (nickname).
- Step 3: ElevenLabs flow bosYOOyWJUTT5y0r6CpJ. Take 1 (1257 credits, 211-word script) 63.3 s at 3.92 syl/s = pace FAIL.
  Take 2 (1331 credits, user-approved after a permission block) 67.8 s at 4.26 = FAIL. User chose take 2 with one R3 tempo
  1.06 (v35 bans speed-up; user approved): trim.py 1.06 tB 0.06 0.10 -> audio/voice_final.wav 64.1 s, 4.53 syl/s,
  voice_cuts 0, 0 word diffs. words.json / words_vc.json (map_words: twentytwo->22, coffeepot->coffee pot).
- Step 4: plan/make_plan.py -> plan.json: 26 lines (each with an exaggeration), 32 shots, 4 hard cuts (S18 match, S26 door,
  S30 boss window, S31 wheels), home base = switch 46%. plan_check 0 FAIL 0 WARN. Checkpoint 2 sent.
- Step 5 look-dev: sets/rail.ts + railkit.ts (rail yard: hero's switch, yard office in/out, boss's switch, plow loco, commuter),
  lights railNight/railOffice/railDawn with grades fitted by grade_fit (look/t2/raw_*); still_check 0 FAIL (median detail 15.7).
  Head v2 in toon.ts/fig.ts (head_v2_check 0 FAIL), railcap hat, hivis vest, beltKey, walkie prop; cast rhero/rboss/rcrew1-4/
  rdriver/rengineer in casts.ts. cast-sheet.mjs now deletes its bundle. Checkpoint 3 sent.
- Step 6 previz: camdump/dump16.ts + tools_local/guard_full.py iterated from 12 FAIL to 0 (run16.sh N = splice, tsc, dump,
  guard). Changes: long things tagged at the segment point nearest the frame centre (pipe, burners, tracks, flames, points);
  office window tagged at its sill; office front walls are per-frame solids until the crash; plow body tag + "snowplow cab"
  vehicle tag. Plan: line 2 split at "and" (crew / hero), S29 recast as the boss's view out of his window (pov, place
  office), S32 ends with the boss blown out of his window onto his own plow's hood (seat listed). Gust reversed (runs away
  from the S16 lens, gustDir -1 only in S16). S9 painter uses a long-pole paint roller (new fig prop "roller"), the sign
  paint follows the roller. S20 key clipped back on the belt (tagged hand -> belt). Cameras reframed with frameOn and
  slowed under 40 px/f (S14 half dolly half zoom; S17 whip from the S16 end; S32 starts on the S31 end framing).
  previz_guard 0 FAIL (G1j, G3b WARN); rule_audit 0 FAIL (config work/audit_config.json, payoff 1770-1947).
  Previz v1 kit: shot changes 3.85/10 s, calm p90 5.02 s, animation 4.0 = ACTION FLOOR FAIL; 5-frame dissolves counted as
  hard cuts (odd lengths jump 25% on frame 1). Fixes: every dissolve 6 frames (even steps), 12 key-word punches (0.026, 12 f)
  in F cameras, S16 F-based, 9000 bigger snowflakes (x2.4), light flurries at dawn, caption merge threshold 0.2 s.
- Step 7 sound: audio/sfx_make16.py (19 original effects + 6 beds; stinger + cheer copied from p15), compose16.py (118 BPM
  D minor plucked strings, ticking clock under the countdown, lift to F at sunrise, stops dead at 63.50), cues16.py ->
  cues16.json + cue_sheet16.md (20 effects, 10 beds, sting 38.33), mix.py (MUSIC_CUT 63.50, side x0.85) -> mix16.wav:
  -14.31 LUFS, TP -1.25. mix_check on the previz mux: 0 FAIL (side/mid -23.2, final impact +14.6 dB low band at 63.5 s;
  WARN "Coffee's on." pitch -1% vs narration, a deadpan line). No ElevenLabs effect credits used.
- Previz v3-v5: key-word quick pans (PAN helper, 5 deg over 8 frames) instead of zoom punches (the kit's tracker loses fast zooms);
  the snow mesh had been commented out by a bad edit (fixed); near-camera snow layers (x1.3) + global (x2.0); breath puffs; the S24
  drift dug out; S23 pulled back; S31/S32 high and south (the plow re-routed: nose into the office's east end, body slanting away from
  the window; poles near the office and one lamp removed); impact dust cloud; boss lands on the hood (seat listed). Action floor PASS.
- Step 8: scripts/render_chunks16.mjs (bundle deleted on exit, progress file per chunk), 25 chunks, ~11.5 frames/min, 2 h 50 min.
  First chunk sharpness 0.731.
- Step 9: final saturation +6% (ffmpeg eq), still_check 0 FAIL, mix_check 0 FAIL / 1 WARN, sharpness 0.747, kit rows in
  final/final_checks.md. Cover at 1.72 s ("fire").
