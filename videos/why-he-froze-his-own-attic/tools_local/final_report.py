"""final_report.py: assembles final/final_report.md (step 10) from the tools' own outputs (no new looks)."""
import re
W = "/home/claude/p17/work"; P = "/home/claude/p17"
def rows(path, pat=r"^\|"):
    return [l.rstrip("\n") for l in open(path) if re.match(pat, l)]
def lines(path, pre=("|", "- ")):
    return [l.rstrip("\n") for l in open(path) if l.startswith(pre)]
out = ["# Why Beach Drivers Head for the Waves: final report (step 10 of 10)", ""]
out += [open(f"{P}/work/final_head.md").read().rstrip(), ""]
out += ["## previz_guard on the final shot code (every frame, run r78)", ""] + rows(f"{W}/guard_r78.md") + [""]
out += ["## rule_audit (every frame)", ""] + rows(f"{W}/audit_r78.md") + [""]
out += ["## v36 checks (O1 O2 P1 E1 C1)", ""] + rows(f"{W}/v36_r78.md") + [""]
out += ["## Say-see, line by line", ""] + rows(f"{W}/saytable_r78.md") + [""]
out += ["## The kit on the final (measure_like_rick.py, every row counts)", ""] + lines(f"{W}/kit_final.md") + [""]
out += ["## still_check on the final (one frame every 2 s, above the captions)", ""] + rows(f"{W}/still_final.md") + [""]
out += ["## mix_check on the final", ""] + rows(f"{W}/mix_check_final.md") + [""]
out += ["## Jump scan on the final (planned cuts and dissolves excluded)", "", open(f"{W}/jump_final.md").read().rstrip(), ""]
out += ["## Music and sound cue sheet", "", open(f"{P}/audio/cue_sheet17.md").read().rstrip(), ""]
out += [open(f"{P}/work/final_tail.md").read().rstrip(), ""]
open(f"{P}/final/final_report.md", "w").write("\n".join(out) + "\n"); print("written", len(out), "lines")
