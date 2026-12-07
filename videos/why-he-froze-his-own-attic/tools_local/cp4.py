"""cp4.py: assembles checkpoint 4 (step 6, previz) from the run's tables into checkpoints/checkpoint4_previz.md."""
import os, re, sys
W = "/home/claude/p17/work"; run = sys.argv[1]; kit = sys.argv[2]; jump = sys.argv[3]; extra = sys.argv[4] if len(sys.argv) > 4 else ""
def rows(path, pat=r"^\|"):
    return [l.rstrip("\n") for l in open(path) if re.match(pat, l)]
out = ["# Checkpoint 4: the previz (step 6 of 10)", "",
       "Why Beach Drivers Head for the Waves. Draft previz: 270 x 480, no depth of field, bloom or soft shadows, captions on, the "
       "shots and acting as they will render. All gates below are run on the full per-frame dump of the shot code and on the draft "
       "render.", ""]
if extra: out += [open(extra).read().rstrip(), ""]
out += ["## previz_guard (every frame)", ""] + rows(f"{W}/guard_{run}.md") + [""]
out += ["## rule_audit (every frame)", ""] + rows(f"{W}/audit_{run}.md") + [""]
out += ["## v36 checks (O1 O2 P1 E1 C1; captions placed by cap_place.py)", ""] + rows(f"{W}/v36_{run}.md") + [""]
out += ["## Say-see, line by line (dump: who and object on screen and readable; verdict from the dump and the contact sheet)", ""] + rows(f"{W}/saytable_{run}.md") + [""]
out += ["## The previz kit table (measure_like_rick.py on the draft; on the draft only the camera, shot-change, calm-stretch, caption and animation rows count)", ""]
out += [l.rstrip("\n") for l in open(kit) if l.startswith("|") or l.startswith("- ")] + [""]
out += ["## Jump scan (design/jump_scan.py on the draft, planned cuts and dissolves excluded)", "", open(jump).read().rstrip(), ""]
os.makedirs("/home/claude/p17/checkpoints", exist_ok=True)
open("/home/claude/p17/checkpoints/checkpoint4_previz.md", "w").write("\n".join(out) + "\n"); print("written", len(out), "lines")
