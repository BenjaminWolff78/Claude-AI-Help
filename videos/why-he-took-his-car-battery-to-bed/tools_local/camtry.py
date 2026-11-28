import json, sys, importlib.util
spec = importlib.util.spec_from_file_location("pg", "/home/claude/p15/kit/previz_guard.py"); pg = importlib.util.module_from_spec(spec); spec.loader.exec_module(pg)
cams = json.loads(sys.argv[1]); pts = json.loads(sys.argv[2])
for c in cams:
    B = pg.basis({"pos": c[0], "look": c[1], "fov": c[2]})
    print("cam", c)
    for n, p in pts.items():
        q = pg.project(B, p); print("   ", n, q and [round(v, 3) for v in q])
