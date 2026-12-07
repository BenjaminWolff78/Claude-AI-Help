#!/usr/bin/env python3
"""v38: G1 allows 60 px/frame outside and 140 px/frame inside the plan's "punches" windows and planned whips (Rick, 33 Shorts:
p90 25-36, p99 54-79, whips 40-135 px/frame with motion blur); G1j is silent inside punches (0c.6, 5.1).
v37: G1 allowed 80 px/frame and G1j was silent inside the plan's "punches" windows (0c.6).
previz_guard.py — finds continuity and framing errors in seconds from a render-free scene dump, BEFORE any still or
render. It exists because almost every error in our finished videos sat at a seam the eye never re-checked:
the camera jumping where a shot hands over to the next, depth of field snapping, a character teleporting when a new
shot re-seeds the life layer, a door leaf sweeping across the lens, a dessert covering the critic's face, a head
sliced by the frame edge.

Usage:  python3 previz_guard.py frames.jsonl plan.json [--solids solids.json] [--out guard.md]

frames.jsonl — one line per frame (EVERY frame: seams are only visible frame to frame):
  {"f": 120, "shot": "S4",
   "cam": {"pos": [x,y,z], "look": [x,y,z], "fov": 50, "focus": 3.2, "blur": 0.6},      # focus distance m; blur 0-1 (DOF strength)
   "subj": "hero",                                                                   # optional: this frame's subject (the act's subj)
   "cast": [{"who": "hero", "head": [x,y,z], "headW": 0.44, "pose": {"tilt": 0, "headTilt": 0, "look": 0, "expr": "calm"}}],  # every character this frame
   "tags": [{"name": "dessert", "pos": [x,y,z], "size": 0.45}],                        # story objects + anything that can cover a face
   "solids": [{"name": "door_leaf", "min": [x,y,z], "max": [x,y,z]}]}                  # MOVING solids (doors, carts, props in hands)
solids.json (optional) — static solids per place: {"kitchen": [{"name": "oven", "min": [...], "max": [...]}], ...}
plan.json — the shot plan (plan_check.py): shot ids, t0/t1, place, kind, subject, in.type, fast:[who].

Rows (all FAIL rows list frames; fix them in code, then dump and run again):
  G1 camera jumps (screen speed and sudden starts/stops inside shots and across move/whip seams)
  G2 depth of field snaps
  G3 characters teleporting, popping or vanishing on screen
  G3c props: story objects (tags) teleporting, popping in or vanishing on screen
  G3d feet skating: a person travelling with feet in frame in a mode that does not plant the feet, or a stride whose
      steps do not carry the distance travelled
  G3b pose snaps at non-cut seams (body tilt, head tilt, eye look jumping in one frame: a re-seeded life layer or two
      shots' hand-written values); needs "pose": {tilt, headTilt, look, expr} per cast member in the dump
  G4 lens clearance (anything closer than 0.5 m in frame, a head closer than 0.8 m, the camera inside a solid)
  G5 faces covered by props or other heads
  G12 lip-sync: a quoted line's speaker moving the mouth through open shapes while the quote plays
  G11 vehicles: a moving car/truck/boat tag ("vehicle": true) on screen with nobody inside
  G9 seats: a seated card's seat contact height against the seat top under it (solids.json "seats")
  G10 hands: an arm aimed at a held prop or a surface it cannot reach, or at a point far off the card's plane
  G8 say-see on the previz: each plan line's who + object (say) visible on screen for half the line
  G6 framing: the subject's head sliced by an edge, under the caption band, or two heads stacked
  G7 a readable face at least every 4 s (outside inserts, cutaways, aerials, POV and the payoff)
Exit code 1 on any FAIL.
"""
import json, math, sys
from collections import defaultdict
import numpy as np

W720 = 720.0
CAP_V = (0.60, 0.74)          # caption band (fraction of height) — keep faces above it

def basis(cam):
    p = np.array(cam['pos'], float); f = np.array(cam['look'], float) - p; f /= np.linalg.norm(f)
    up = np.array(cam.get('up', [0, 1, 0]), float)
    r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f)
    th = math.tan(math.radians(cam['fov']) / 2); tw = th * 9 / 16
    return p, f, r, u, th, tw

def project(B, q):
    p, f, r, u, th, tw = B; d = np.array(q, float) - p; z = float(d @ f)
    if z <= 0.02: return None
    return 0.5 + 0.5 * float(d @ r) / (z * tw), 0.5 - 0.5 * float(d @ u) / (z * th), z

def head_disc(B, c):
    q = project(B, c['head'])
    if q is None: return None
    x, y, z = q; tw = B[5]; rad = c.get('headW', 0.44) / 2 / (z * tw) * 0.5     # radius as a fraction of frame WIDTH
    return x, y, z, rad

def cam_speed_px(Ba, Bb, ca, cb):
    """approximate image speed (px per frame at 720 px wide) of the point the camera looks at, plus rotation"""
    fa, fb = Ba[1], Bb[1]
    ang = math.degrees(math.acos(max(-1.0, min(1.0, float(fa @ fb)))))
    hfov = math.degrees(2 * math.atan(Ba[5]))
    rot_px = ang / hfov * W720
    dist = max(0.3, float(np.linalg.norm(np.array(ca['look']) - np.array(ca['pos']))))
    dp = np.array(cb['pos'], float) - np.array(ca['pos'], float)
    lat = float(np.linalg.norm(dp - (dp @ fa) * fa))
    trans_px = lat / (2 * dist * Ba[5]) * W720
    zoom = abs(cb['fov'] - ca['fov']) / ca['fov'] * W720 / 2
    dolly = abs(float(dp @ fa)) / dist * W720 / 2
    return rot_px + trans_px + zoom + dolly

def box_near(B, cam, bx, near=0.5):
    p = B[0]; mn = np.array(bx['min'], float); mx = np.array(bx['max'], float)
    if np.all(p > mn) and np.all(p < mx): return 'inside'
    cp = np.clip(p, mn, mx); d = float(np.linalg.norm(cp - p))
    if d > near: return None
    q = project(B, cp)
    if q is None: return None
    x, y, z = q
    if -0.1 < x < 1.1 and -0.1 < y < 1.1: return f'{d:.2f} m'
    return None

def box_rect(B, bx):
    mn, mx = bx['min'], bx['max']; pts = []
    for X in (mn[0], mx[0]):
        for Y in (mn[1], mx[1]):
            for Z in (mn[2], mx[2]):
                q = project(B, (X, Y, Z))
                if q: pts.append(q)
    if not pts: return None
    xs = [a[0] for a in pts]; ys = [a[1] for a in pts]; zs = [a[2] for a in pts]
    return min(xs), min(ys), max(xs), max(ys), min(zs)

def runs(frames, fps, gap=2):
    out = []
    for f in sorted(frames):
        if out and f - out[-1][1] <= gap: out[-1][1] = f
        else: out.append([f, f])
    return ', '.join(f'{a / fps:.2f}' + (f'-{b / fps:.2f}' if b > a else '') + ' s' for a, b in out[:12]) + (' ...' if len(out) > 12 else '')

def main():
    if len(sys.argv) < 3: print(__doc__); sys.exit(2)
    R = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
    P = json.load(open(sys.argv[2])); fps = P.get('fps', 30)
    static = json.load(open(sys.argv[sys.argv.index('--solids') + 1])) if '--solids' in sys.argv else {}
    shots = {s['id']: s for s in P['shots']}
    PUN = [(q['f'], q['f'] + q['frames'] + 2) for q in P.get('punches', [])]   # v37 0c.6: planned whips, snap zooms, crash-ins
    in_punch = lambda fr: any(a0 <= fr <= b0 for a0, b0 in PUN)
    place_of = {s['id']: s['place'] for s in P['shots']}
    R.sort(key=lambda r: r['f'])
    step = R[1]['f'] - R[0]['f'] if len(R) > 1 else 1
    if step != 1: print(f'WARNING: frames are every {step} frames; seams (G1-G3) need every frame. Dump with step 1.\n')
    bad = defaultdict(list); notes = defaultdict(list)

    def seam_kind(a, b):
        if a['shot'] == b['shot']: return 'inside'
        t = shots.get(b['shot'], {}).get('in', {}).get('type', 'cut')
        return t

    prev_speed = None; cam_sp = {}; feet_sp = {}
    for a, b in zip(R, R[1:]):
        df = b['f'] - a['f']
        if df <= 0: continue
        k = seam_kind(a, b)
        Ba, Bb = basis(a['cam']), basis(b['cam'])
        if k in ('cut', 'dissolve', 'open'):
            prev_speed = None; continue
        sp = cam_speed_px(Ba, Bb, a['cam'], b['cam']) / df
        cam_sp[b['f']] = sp
        lim = 140 if (k == 'whip' or in_punch(b['f']) or shots.get(b['shot'], {}).get('in', {}).get('type') == 'whip' and b['f'] - shots_start(R, b['shot']) < 32) else 60
        if sp > lim: bad['G1'].append(b['f']); notes['G1'].append(f"{b['f'] / fps:.2f}s {sp:.0f}px/f ({a['shot']}->{b['shot']})" if a['shot'] != b['shot'] else f"{b['f'] / fps:.2f}s {sp:.0f}px/f")
        if prev_speed is not None and abs(sp - prev_speed) > 14 and df == 1 and not in_punch(b['f']) and not in_punch(b['f'] - 3):
            bad['G1j'].append(b['f'])
        prev_speed = sp
        # G2 DOF
        fa, fb = a['cam'].get('blur'), b['cam'].get('blur')
        if fa is not None and fb is not None and abs(fb - fa) / df > 0.08: bad['G2'].append(b['f'])
        foa, fob = a['cam'].get('focus'), b['cam'].get('focus')
        if foa and fob and abs(fob - foa) / max(0.3, foa) / df > 0.25 and (fa or 0) > 0.15: bad['G2'].append(b['f'])
        # G3 cast
        ca = {c['who']: c for c in a['cast']}; cb = {c['who']: c for c in b['cast']}
        fast = set(shots.get(b['shot'], {}).get('fast', []))
        for who in set(ca) & set(cb):
            j = float(np.linalg.norm(np.array(cb[who]['head']) - np.array(ca[who]['head']))) / df
            lim = 0.35 if who in fast else max(0.15, 0.6 * cb[who].get('headW', 0.44))
            if j > lim: bad['G3'].append(b['f']); notes['G3'].append(f"{b['f'] / fps:.2f}s {who} jumps {j:.2f} m/f")
        # G3b pose snaps: the life layer and the hand-written acting must continue through every non-cut frame
        for who in set(ca) & set(cb):
            pa, pb = ca[who].get('pose'), cb[who].get('pose')
            if not pa or not pb: continue
            hd = head_disc(Bb, cb[who])
            if not (hd and 0 < hd[0] < 1 and 0 < hd[1] < 1 and hd[3] > 0.02): continue
            d = {k: abs(pb.get(k, 0) - pa.get(k, 0)) / df for k in ('tilt', 'headTilt', 'look')}
            seam = a['shot'] != b['shot']
            lim = {'tilt': 2.5, 'headTilt': 3.0, 'look': 0.25} if seam else {'tilt': 5.0, 'headTilt': 5.0, 'look': 0.35}
            over = [f"{k} {d[k]:.2f}" for k in d if d[k] > lim[k]]
            if over: bad['G3b' if seam else 'G3w'].append(b['f']); notes['G3b' if seam else 'G3w'].append(f"{b['f'] / fps:.2f}s {who} {', '.join(over)}" + (f" ({a['shot']}->{b['shot']})" if seam else ''))
        for who in set(ca) & set(cb):
            if 'feet' in cb[who] and 'feet' in ca[who]: feet_sp[(b['f'], who)] = float(np.hypot(cb[who]['feet'][0] - ca[who]['feet'][0], cb[who]['feet'][2] - ca[who]['feet'][2])) / df
        # G3d feet: a person travelling on screen with visible feet must step with planted feet ("stride" mode, the card
        # moving strideM metres per phase unit); "walk" mode swings the legs in place, so any real travel skates
        for who in set(ca) & set(cb):
            pa, pb = ca[who].get('pose'), cb[who].get('pose')
            if not pa or not pb or 'feet' not in cb[who]: continue
            m = pb.get('mode', 'stand')
            v = float(np.hypot(cb[who]['feet'][0] - ca[who]['feet'][0], cb[who]['feet'][2] - ca[who]['feet'][2])) / df
            if v < 0.012 or m in ('sit', 'lie', 'carried', 'air', 'run') or who in fast: continue
            qf = project(Bb, cb[who]['feet']); hd = head_disc(Bb, cb[who])
            if not (qf and 0 < qf[0] < 1 and 0 < qf[1] < 0.98 and hd and hd[3] > 0.015): continue   # feet in frame, person not tiny
            if m == 'stride' and pb.get('strideM'):
                exp = abs(pb.get('phase', 0) - pa.get('phase', 0)) / df * pb['strideM']
                if abs(v - exp) > 0.3 * max(v, exp): bad['G3d'].append(b['f']); notes['G3d'].append(f"{b['f'] / fps:.2f}s {who} stride travels {v:.3f} m/f, the steps carry {exp:.3f}")
            elif m != 'stride':
                bad['G3d'].append(b['f']); notes['G3d'].append(f"{b['f'] / fps:.2f}s {who} moves {v:.3f} m/f in mode '{m}' (feet skate)")
        # G11 moving vehicles have a driver: a tag with "vehicle": true that moves on screen needs a person's head inside it
        ta = {t['name']: t for t in a.get('tags', [])}; tb = {t['name']: t for t in b.get('tags', [])}
        for nm in set(ta) & set(tb):
            t = tb[nm]
            if not t.get('vehicle'): continue
            mv = float(np.linalg.norm(np.array(t['pos']) - np.array(ta[nm]['pos']))) / df
            q = project(Bb, t['pos'])
            if mv < 0.02 or not (q and 0 < q[0] < 1 and 0 < q[1] < 1 and t.get('size', 4) / (q[2] * Bb[5]) * 0.5 > 0.03): continue
            if not any(np.hypot(c['head'][0] - t['pos'][0], c['head'][2] - t['pos'][2]) < 0.6 * t.get('size', 4) / 2 + 0.3 for c in b['cast']) and not t.get('driverless'):
                bad['G11'].append(b['f']); notes['G11'].append(f"{b['f'] / fps:.2f}s {nm} drives with nobody in it")
        # G3c story objects and props: no teleports or pops on screen (a prop jumping into a hand, a dessert reappearing)
        ta = {t['name']: t for t in a.get('tags', [])}; tb = {t['name']: t for t in b.get('tags', [])}
        for nm in set(ta) & set(tb):
            j = float(np.linalg.norm(np.array(tb[nm]['pos']) - np.array(ta[nm]['pos']))) / df
            q = project(Bb, tb[nm]['pos'])
            if q and 0 < q[0] < 1 and 0 < q[1] < 1 and j > max(0.25, 0.6 * tb[nm].get('size', 0.3)) and nm not in fast:
                bad['G3c'].append(b['f']); notes['G3c'].append(f"{b['f'] / fps:.2f}s {nm} jumps {j:.2f} m/f")
        for nm in set(ta) ^ set(tb):
            src = ta.get(nm) or tb.get(nm)
            if src.get('fx'): continue                                     # flames, smoke, splashes start and end by nature
            if any(pp['tag'] == nm and abs(pp['f'] - b['f']) <= 3 for pp in P.get('pops', [])) or any(pp['tag'] == nm and abs(pp['f'] + 30 - b['f']) <= 8 for pp in P.get('pops', [])): continue   # v37: planned pop-ins / pop-outs (0c.5)
            q = project(Ba if nm in ta else Bb, src['pos'])
            if q and 0.02 < q[0] < 0.98 and 0.02 < q[1] < 0.98 and src.get('size', 0.3) / 2 / (q[2] * (Ba if nm in ta else Bb)[5]) > 0.02:
                bad['G3c'].append(b['f']); notes['G3c'].append(f"{b['f'] / fps:.2f}s {nm} {'vanishes' if nm in ta else 'pops in'} on screen")
        for who in set(ca) ^ set(cb):
            src = ca.get(who) or cb.get(who)
            hd = head_disc(Ba if who in ca else Bb, src)
            if hd and 0 < hd[0] < 1 and 0 < hd[1] < 1 and hd[3] > 0.02:
                bad['G3'].append(b['f']); notes['G3'].append(f"{b['f'] / fps:.2f}s {who} {'vanishes' if who in ca else 'pops in'} on screen")

    # per-frame checks
    face_frames = []; frames = [r['f'] for r in R]
    unresolved = defaultdict(int)
    for r in R:
        sh = shots.get(r['shot'], {}); B = basis(r['cam']); f = r['f']
        solids = list(r.get('solids', [])) + list(static.get(place_of.get(r['shot'], ''), []))
        for bx in solids:
            n = box_near(B, r['cam'], bx)
            if n: bad['G4'].append(f); notes['G4'].append(f"{f / fps:.2f}s {bx['name']} {n}")
        discs = {c['who']: head_disc(B, c) for c in r['cast']}
        for who, d in discs.items():
            if d and d[2] < 0.8 and -0.05 < d[0] < 1.05 and -0.05 < d[1] < 1.05: bad['G4'].append(f); notes['G4'].append(f"{f / fps:.2f}s head of {who} {d[2]:.2f} m from lens")
        # faces that matter: the shot's subject and anyone in the plan's cast list for the shot (plan names resolved to the
        # dump's keys: exact, else the same character without the "#n" suffix; names found nowhere are reported in G0)
        def resolve(nm):
            if not nm or nm in discs: return nm
            base = [w for w in discs if w.split('#')[0] == nm.split('#')[0]]
            if len(base) == 1: return base[0]
            if nm not in discs: unresolved[(r['shot'], nm)] += 1
            return nm
        important = set([resolve(sh.get('subject'))]) | set(resolve(n) for n in sh.get('cast', []))
        readable = False
        for who, d in discs.items():
            if not d: continue
            x, y, z, rad = d
            inside = rad - 0.02 < x < 1 - rad + 0.02 and rad * 9 / 16 * 0.9 - 0.02 < y < 1.0
            if inside and rad * 2 >= 0.05: readable = True
            if who not in important or not inside: continue
            # G5 occlusion by tags, solids and other heads nearer the lens
            hx0, hx1, hy0, hy1 = x - rad, x + rad, y - rad * 9 / 16, y + rad * 9 / 16   # rad is a fraction of the frame WIDTH: x 9/16 for height (v6.1 fix: was x 16/9, a face box 3.2x too tall)
            area = (hx1 - hx0) * (hy1 - hy0)
            occl = []
            for t in r.get('tags', []):
                if t.get('glass'): continue                                  # v37: glass and car bodies seen through (a driver behind his windshield)
                q = project(B, t['pos'])
                if not q or q[2] >= z - 0.05: continue
                tr = t['size'] / 2 / (q[2] * B[5]) * 0.5
                ox = max(0, min(hx1, q[0] + tr) - max(hx0, q[0] - tr)); oy = max(0, min(hy1, q[1] + tr * 9 / 16) - max(hy0, q[1] - tr * 9 / 16))
                if ox * oy > 0.35 * area: occl.append(t['name'])
            for bx in solids:
                rc = box_rect(B, bx)
                if not rc or rc[4] >= z - 0.05: continue
                ox = max(0, min(hx1, rc[2]) - max(hx0, rc[0])); oy = max(0, min(hy1, rc[3]) - max(hy0, rc[1]))
                if ox * oy > 0.35 * area: occl.append(bx['name'])
            for w2, d2 in discs.items():
                if w2 == who or not d2 or d2[2] >= z - 0.05: continue
                ox = max(0, min(hx1, d2[0] + d2[3]) - max(hx0, d2[0] - d2[3])); oy = max(0, min(hy1, d2[1] + d2[3] * 9 / 16) - max(hy0, d2[1] - d2[3] * 9 / 16))
                if ox * oy > 0.35 * area and sh.get('kind') != 'story' or (ox * oy > 0.5 * area): occl.append(w2)
            if occl and sh.get('kind') not in ('pov',): bad['G5'].append(f); notes['G5'].append(f"{f / fps:.2f}s {who}'s face covered by {', '.join(sorted(set(occl)))}")
        # G9 seated people sit ON a seat: the seat contact (pose.seatH, from the rig's sitLeg) within 6 cm of a seat top whose
        # footprint (expanded 0.3 m) holds the card's feet; seats come from the frame ("seats") or solids.json {"seats": {place: [...]}}
        seats = list(r.get('seats', [])) + list((static.get('seats') or {}).get(place_of.get(r['shot'], ''), []))
        for c in r['cast']:
            ps = c.get('pose') or {}
            if ps.get('mode') != 'sit' or ps.get('seatH') is None or 'feet' not in c: continue
            d = discs.get(c['who'])
            if not (d and 0 < d[0] < 1 and 0 < d[1] < 1 and d[3] > 0.015): continue
            fx, fz = c['feet'][0], c['feet'][2]
            under = [st for st in seats if st['min'][0] - 0.3 <= fx <= st['max'][0] + 0.3 and st['min'][1] - 0.3 <= fz <= st['max'][1] + 0.3]
            if not under: bad['G9'].append(f); notes['G9'].append(f"{f / fps:.2f}s {c['who']} sits on nothing (no seat listed under it)"); continue
            top = min(under, key=lambda st: abs(st['top'] - ps['seatH']))['top']
            if abs(ps['seatH'] - top) > 0.06: bad['G9'].append(f); notes['G9'].append(f"{f / fps:.2f}s {c['who']} sits {abs(ps['seatH'] - top) * 100:.0f} cm {'below' if ps['seatH'] < top else 'above'} the seat (set sitLeg = seatTop / HHm - 0.25)")
        # G10 hands reach what they hold or touch: the act logs every arm aimed at a target it cannot reach (pose.reach.gap,
        # metres short) or a target far off the card's plane (pose.reach.depth, metres toward + / away from - the camera)
        for c in r['cast']:
            rc = (c.get('pose') or {}).get('reach')
            if not rc: continue
            d = discs.get(c['who'])
            if not (d and 0 < d[0] < 1 and 0 < d[1] < 1 and d[3] > 0.015): continue
            if (rc.get('gap') is None or rc.get('depth') is None): bad['G10'].append(f); notes['G10'].append(f"{f / fps:.2f}s {c['who']} arm aimed at an invalid point (NaN)"); continue
            if rc.get('gap', 0) > 0.06: bad['G10'].append(f); notes['G10'].append(f"{f / fps:.2f}s {c['who']} hand {rc['gap'] * 100:.0f} cm short of what it holds")
            elif abs(rc.get('depth', 0)) > 0.3: bad['G10w'].append(f); notes['G10w'].append(f"{f / fps:.2f}s {c['who']} holds a point {rc['depth']:+.2f} m off its plane")
        # G6b any other BIG face cut by the frame edge (half a face at the edge reads as a mistake unless the plan marks the
        # shot "ots" for a back-of-head foreground)
        for c in r['cast']:
            d = discs.get(c['who'])
            if not d or c['who'] == resolve(r.get('subj') or sh.get('subject')) or d[3] < 0.08 or sh.get('ots') or cam_sp.get(f, 0) > 8 or feet_sp.get((f, c['who']), 0) > 0.012: continue   # walking in/out is allowed (5.6)
            x, y, z, rad = d
            if not (x + rad > 0 and x - rad < 1): continue
            out = max(0.0, -(x - rad)) + max(0.0, (x + rad) - 1)
            if out > 0.25 * 2 * rad: bad['G6b'].append(f); notes['G6b'].append(f"{f / fps:.2f}s {c['who']} half-cut by the frame edge")
        # G6 framing of the subject
        # the subject of THIS frame: the dump's per-frame "subj" (the act's own subject, which can change inside a shot)
        # wins over the plan's one subject per shot
        subj = resolve(r.get('subj') or sh.get('subject'))
        if subj in discs and discs[subj] and sh.get('kind') in (None, 'story', 'reaction', 'payoff'):
            x, y, z, rad = discs[subj]
            # sliced = the head crosses an edge by more than 10% of its width (a head wholly outside is not "sliced":
            # the camera is between subjects; G7 watches for frames with no face)
            out = max(0.0, -(x - rad)) + max(0.0, (x + rad) - 1) if (x + rad > 0 and x - rad < 1) else 0.0
            outy = max(0.0, -(y - rad * 9 / 16)) * (16 / 9) if (y + rad * 9 / 16 > 0) else 0.0   # v6.1 fix: the head's height is rad x 9/16 of the frame height (was x 16/9: heads in the top half were called sliced)
            sliced = (out + outy) > 0.1 * 2 * rad
            moving_in = cam_sp.get(f, 0) > 8 or feet_sp.get((f, subj), 0) > 0.012   # master prompt 5.6: a head may cross the edge while the camera carries the eye to it, or while the person walks in or out
            if sliced and not moving_in and sh.get('size') not in ('ECU',) and not sh.get('ots'): bad['G6'].append(f); notes['G6'].append(f'{f / fps:.2f}s {subj} head sliced by the frame edge')
            if CAP_V[0] < y < CAP_V[1] and rad > 0.04 and x + rad > 0 and x - rad < 1: bad['G6c'].append(f)   # v37: only a head that is on screen can sit behind the captions
        if readable: face_frames.append(f)

    # G7 faces every 4 s
    allowed = [(s['t0'], s['t1']) for s in P['shots'] if s.get('kind') in ('insert', 'cutaway', 'aerial', 'pov', 'payoff')]
    fs = set(face_frames); holes = []; a = None
    for f in frames:
        t = f / fps
        ok = f in fs or any(x <= t <= y for x, y in allowed)
        if not ok and a is None: a = f
        if ok and a is not None:
            if (f - a) / fps > 4.0: holes.append((a, f))
            a = None
    if a is not None and (frames[-1] - a) / fps > 4.0: holes.append((a, frames[-1]))

    # G8 SAY-SEE ON THE PREVIZ: for each plan line, the frames under it must show its WHO (a readable head, or a tag) and
    # its OBJECT (a tag of that name, or a person) on screen for at least half of the line
    say_miss = []; say_n = 0
    byf = {r['f']: r for r in R}
    for l in P.get('lines', []):
        say = l.get('say') or {}
        who, obj = say.get('who'), say.get('object')
        fr = [byf[f] for f in range(int(l['t0'] * fps), int(l['t1'] * fps) + 1) if f in byf]
        if not fr or (not who and not obj): continue
        def seen(nm, r):
            if not nm or nm == 'narrator': return None
            B = basis(r['cam'])
            for c in r['cast']:
                if c['who'] == nm or c['who'].split('#')[0] == nm.split('#')[0]:
                    d = head_disc(B, c); return bool(d and 0 < d[0] < 1 and 0 < d[1] < 1 and d[3] * 2 >= 0.04)
            for t in r.get('tags', []):
                if t['name'] == nm:
                    q = project(B, t['pos']); return bool(q and 0 < q[0] < 1 and 0 < q[1] < 1 and t.get('size', 0.3) / (q[2] * B[5]) * 0.5 >= 0.03)
            return None                                                   # not in the dump at all: reported once below
        known = [nm for nm in (who, obj) if nm and nm != 'narrator' and any(seen(nm, r) is not None for r in fr[:1] + fr[len(fr) // 2:len(fr) // 2 + 1] + fr[-1:])]
        if not known: continue
        say_n += 1
        ok = sum(1 for r in fr if all(seen(nm, r) for nm in known)) / len(fr)
        if ok < 0.5: say_miss.append(f"{l['t0']:.1f}s '{l['text'][:28]}': {'+'.join(known)} on screen {ok * 100:.0f}% of the line")
    # G12 LIP-SYNC: during each quoted line the speaker is on screen with a moving mouth (2+ shape changes per second, an open
    # shape in at least a quarter of the frames); the narration is never lip-synced (no one's mouth flaps outside quotes)
    lip_miss = []; nq = 0
    have_mouth = any((c.get('pose') or {}).get('mouth') is not None and 'mouth' in (c.get('pose') or {}) for r in R[:50] for c in r['cast'])
    for l in P.get('lines', []):
        if l.get('kind') != 'quote' or not l.get('speaker') or not have_mouth: continue
        fr = [byf[f] for f in range(int(l['t0'] * fps), int(l['t1'] * fps) + 1) if f in byf]
        if not fr: continue
        nq += 1; sp = l['speaker'].split('#')[0]
        ms = [next(((c.get('pose') or {}).get('mouth') for c in r['cast'] if c['who'].split('#')[0] == sp), None) for r in fr]
        ch = sum(1 for x, y in zip(ms, ms[1:]) if x != y) / max(0.3, len(fr) / fps)
        opn = sum(1 for m in ms if m and m not in ('tClosed', 'closed', 'tSmile', '')) / max(1, len(ms))
        if ch < 2 or opn < 0.2: lip_miss.append(f"{l['t0']:.1f}s {sp}: {ch:.1f} mouth changes/s, open {opn * 100:.0f}%")
    rows_extra = [('G12', 'Quoted lines are lip-synced', 'NO DATA' if not have_mouth else f'{len(lip_miss)} of {nq} quotes', 'the speaker\'s mouth changes 2+ times per second with open shapes in a fifth of the frames or more during the quote (needs pose.mouth and plan lines kind "quote" with speaker)', 'WARN' if not have_mouth else ('FAIL' if lip_miss else 'PASS'), '; '.join(lip_miss[:2000]) if have_mouth else 'no pose.mouth in the dump')]
    rows_extra += [('G8', 'Say-see on the previz', f'{len(say_miss)} of {say_n} checkable lines short', "each line's who and object (plan say, matched to dump cast keys and tag names) on screen, readable, for half the line or more", 'FAIL' if say_miss else 'PASS', '; '.join(say_miss[:2000]))]
    # G0: every plan subject / cast name must be found in the dump for most of its shot, or the face checks silently pass
    nfr = defaultdict(int)
    for r in R: nfr[r['shot']] += 1
    lost = sorted({f"{sid}:{nm}" for (sid, nm), n in unresolved.items() if n > 0.5 * nfr[sid]})
    # a dump that stopped early (an exception in the act code) must never read as a clean pass
    want = int(round(P.get('length_s', 0) * fps)) if P.get('length_s') else max(int(round(sh['t1'] * fps)) for sh in P['shots']) if P.get('shots') and 't1' in P['shots'][0] else 0
    if want and R[-1]['f'] < want - 3: lost.append(f"DUMP STOPS AT FRAME {R[-1]['f']} of {want}: the dump crashed or was cut; fix it and re-run")
    rows = [
        ('G0', 'Plan names found in the dump, dump complete', f'{len(lost)} problems', "every shot's subject and cast name matches a dump key (exactly, or the same who without '#n'); a missing name turns G5-G7 off for it", 'FAIL' if lost else 'PASS', ', '.join(lost[:10])),
        ('G1', 'Camera never jumps', f"{len(bad['G1'])} frames over 60 px/frame (140 inside a planned whip or punch)", 'Rick (33 Shorts, v38): p90 25-36, p99 54-79 px/frame at 720 wide, whips to 135 with motion blur; never a seam jump', 'FAIL' if bad['G1'] else 'PASS', '; '.join(notes['G1'][:2000])),
        ('G1j', 'Camera starts and stops eased', f"{len(bad['G1j'])} frames where speed changes by 14+ px/frame in one frame", 'moves ease in and out over 4-8 frames', 'WARN' if bad['G1j'] else 'PASS', runs(bad['G1j'], fps)),
        ('G2', 'Depth of field eases', f"{len(set(bad['G2']))} frames with a blur/focus snap", 'blur changes at most 0.08 per frame outside a cut/dissolve (ease over 12-18 frames)', 'FAIL' if bad['G2'] else 'PASS', runs(set(bad['G2']), fps)),
        ('G3', 'Nobody teleports, pops or vanishes', f"{len(set(bad['G3']))} frames", 'heads move under 0.15 m/frame (0.35 if the plan marks them fast); nobody appears/disappears while on screen', 'FAIL' if bad['G3'] else 'PASS', '; '.join(list(dict.fromkeys(notes['G3']))[:2000])),
        ('G3b', 'No pose snaps at shot changes', f"{len(set(bad['G3b']))} seam frames; {len(set(bad['G3w']))} frames inside shots", 'at a non-cut seam a person on screen changes body tilt under 2.5 deg, head tilt under 3 deg, eye look under 0.25 in one frame (inside shots 5 / 5 / 0.35); needs the dump\'s "pose"', 'FAIL' if bad['G3b'] else ('WARN' if bad['G3w'] else 'PASS'), '; '.join(list(dict.fromkeys(notes['G3b'] + notes['G3w']))[:2000])),
        ('G3d', 'Feet never skate', f"{len(set(bad['G3d']))} frames", 'a person moving over 0.012 m/frame with feet in frame uses mode "stride" and travels strideM per phase unit (within 30%); "walk" swings the legs in place (needs "feet" and pose.mode/phase/strideM in the dump)', 'FAIL' if bad['G3d'] else 'PASS', '; '.join(runs_by_who(notes['G3d']))),
        ('G9', 'Seated people sit on the seat', f"{len(set(bad['G9']))} frames", 'mode "sit": the seat contact height (pose.seatH) within 6 cm of the top of a listed seat under the card; a card in a profile view sits over the seat on its camera side', 'FAIL' if bad['G9'] else 'PASS', '; '.join(runs_by_who(notes['G9']))),
        ('G10', 'Hands reach what they hold', f"{len(set(bad['G10']))} frames short; {len(set(bad['G10w']))} frames off-plane", 'a held or touched point is within the arm\'s reach (no gap over 6 cm) and within 0.3 m of the card\'s plane (needs pose.reach from the act\'s arm helper)', 'FAIL' if bad['G10'] else ('WARN' if bad['G10w'] else 'PASS'), '; '.join(runs_by_who(notes['G10'] + notes['G10w']))),
        ('G11', 'Moving vehicles have a driver', f"{len(set(bad['G11']))} frames", 'a tag marked "vehicle": true that moves on screen has a person\'s head inside it ("driverless": true only when the story says so)', 'FAIL' if bad['G11'] else 'PASS', '; '.join(runs_by_who(notes['G11']))),
        ('G3c', 'Props never teleport or pop', f"{len(set(bad['G3c']))} frames", 'story objects and props (the dump\'s tags) move under max(0.25 m, 0.6 x size) per frame and never appear/disappear on screen (fast lifts it for a thrown thing)', 'FAIL' if bad['G3c'] else 'PASS', '; '.join(list(dict.fromkeys(notes['G3c']))[:2000])),
        ('G4', 'Lens clearance', f"{len(set(bad['G4']))} frames", 'nothing within 0.5 m in frame, no head within 0.8 m, the camera never inside a solid', 'FAIL' if bad['G4'] else 'PASS', '; '.join(list(dict.fromkeys(notes['G4']))[:2000])),
        ('G5', 'Faces never covered', f"{len(set(bad['G5']))} frames", 'no prop, solid or head nearer the lens covers 35%+ of an important face', 'FAIL' if bad['G5'] else 'PASS', '; '.join(list(dict.fromkeys(notes['G5']))[:2000])),
        ('G6', 'Subject framing', f"{len(set(bad['G6']))} frames sliced; {len(set(bad['G6c']))} frames with the face in the caption band", 'the subject head whole inside the frame; faces above the captions (y < 60%)', 'FAIL' if bad['G6'] else ('WARN' if bad['G6c'] else 'PASS'), '; '.join(list(dict.fromkeys(notes['G6']))[:2000]) + (' | caption band: ' + runs(set(bad['G6c']), fps) if bad['G6c'] else '')),
        ('G6b', 'No big half-cut faces', f"{len(set(bad['G6b']))} frames", 'a face wider than 16% of the frame that is not the subject is not cut by the edge by more than a quarter (a planned over-the-shoulder shot sets "ots": true)', 'WARN' if bad['G6b'] else 'PASS', '; '.join(runs_by_who(notes['G6b']))),
        ('G7', 'A readable face at least every 4 s', f'{len(holes)} stretches', 'outside inserts, cutaways, aerials, POV and the payoff', 'FAIL' if holes else 'PASS', ', '.join(f'{a / fps:.1f}-{b / fps:.1f} s' for a, b in holes)),
    ]
    rows += rows_extra
    # data coverage: a row whose fields the dump never wrote must not read as a clean PASS
    poses = [c.get('pose') for r in R for c in r['cast']]
    has = lambda k: any(p_ and p_.get(k) is not None for p_ in poses)
    sitting = any(p_ and p_.get('mode') == 'sit' for p_ in poses)
    need = {'G3b': has('tilt'), 'G3d': has('mode') and any('feet' in c for r in R for c in r['cast']), 'G10': any(p_ and 'reach' in p_ and p_['reach'] is not None for p_ in poses) or not any(p_ and 'reach' in p_ for p_ in poses) and False,
            'G9': (not sitting) or has('seatH')}
    need['G10'] = any(p_ and p_.get('reach') is not None for p_ in poses)
    miss_note = {'G3b': 'no pose in the dump', 'G3d': 'no pose.mode/feet in the dump', 'G10': 'no pose.reach in the dump (add the reach log: templates/sit_hold.ts)', 'G9': 'people sit but no pose.seatH in the dump (templates/sit_hold.ts)'}
    rows = [(r_[0], r_[1], r_[2] if need.get(r_[0], True) else 'NO DATA', r_[3], r_[4] if need.get(r_[0], True) else 'WARN', r_[5] if need.get(r_[0], True) else miss_note[r_[0]]) for r_ in rows]
    out = ['| # | Check | Value | Target | Verdict | Where |', '|---|---|---|---|---|---|'] + ['| ' + ' | '.join(str(x).replace('|', '/') for x in r) + ' |' for r in rows]
    nf = sum(1 for r in rows if r[4] == 'FAIL')
    txt = '# previz_guard\n\n' + '\n'.join(out) + f'\n\n{nf} FAIL, {sum(1 for r in rows if r[4] == "WARN")} WARN\n'
    print(txt)
    if '--out' in sys.argv: open(sys.argv[sys.argv.index('--out') + 1], 'w').write(txt)
    if '--out' in sys.argv: json.dump({k: sorted(set(v)) for k, v in bad.items()}, open(sys.argv[sys.argv.index('--out') + 1] + '.bad.json', 'w'))
    sys.exit(1 if nf else 0)

def runs_by_who(ns):
    # "12.17s kid moves ..." -> one entry per person per run of frames
    out = []; last = {}
    for n in ns:
        t, who = n.split('s ', 1)[0], n.split(' ')[1]
        if who in last and float(t) - last[who][1] < 0.2: last[who][1] = float(t); continue
        if who in last: out.append(f"{who} {last[who][0]:.2f}-{last[who][1]:.2f}s ({last[who][2]})")
        last[who] = [float(t), float(t), n.split(' ', 2)[2][:60]]
    out += [f"{w} {a:.2f}-{b:.2f}s ({m})" for w, (a, b, m) in last.items()]
    return out[:10]

_starts = {}
def shots_start(R, sid):
    if sid not in _starts: _starts[sid] = min(r['f'] for r in R if r['shot'] == sid)
    return _starts[sid]

if __name__ == '__main__':
    main()
