# per shot: subject head x/y (0..1 of frame), head width (fraction of frame width) at start / middle / end, and the max
# camera speed (px/frame) inside the shot. usage: python3 frame_report.py frames.jsonl [shot ids]
import json, sys, importlib.util
spec = importlib.util.spec_from_file_location('pg', '/home/claude/p16/kit/previz_guard.py'); pg = importlib.util.module_from_spec(spec); spec.loader.exec_module(pg)
R = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
want = set(sys.argv[2:])
by = {}
for r in R: by.setdefault(r['shot'], []).append(r)
for sid, rs in by.items():
    if want and sid not in want: continue
    out = []
    for r in [rs[2], rs[len(rs) // 2], rs[-3]]:
        B = pg.basis(r['cam']); subj = r.get('subj')
        cs = [c for c in r['cast'] if c['who'].split('#')[0] == (subj or '').split('#')[0]] if subj else []
        txt = f"f{r['f']}"
        for c in (cs or r['cast'][:2]):
            d = pg.head_disc(B, c)
            if d: txt += f" {c['who']}: x{d[0]:.2f} y{d[1]:.2f} w{2 * d[3]:.2f} z{d[2]:.1f}"
        out.append(txt)
    sp = max((pg.cam_speed_px(pg.basis(a['cam']), pg.basis(b['cam']), a['cam'], b['cam']) for a, b in zip(rs, rs[1:])), default=0)
    print(sid, f"maxpx {sp:.0f} |", ' | '.join(out))
