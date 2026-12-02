"""keytimes.py frames.jsonl : the loophole key's on-screen spans (in frame, in front of the camera, 1%+ of the width)."""
import json, math, sys
import numpy as np
def proj(cam, p):
    pos=np.array(cam['pos']); look=np.array(cam['look']); fw=look-pos; fw/=np.linalg.norm(fw)
    rt=np.cross(fw,[0,1,0.]); rt/=np.linalg.norm(rt); u=np.cross(rt,fw); v=np.array(p)-pos; z=v@fw
    t=math.tan(math.radians(cam['fov'])/2); a=9/16
    if z<=0.05: return None
    return ((v@rt)/(z*t*a)+1)/2, (1-(v@u)/(z*t))/2, z, t*a
on=[]
for l in open(sys.argv[1]):
    d=json.loads(l); hit=False
    for tg in d.get('tags',[]):
        if tg.get('name')=='key':
            r=proj(d['cam'],tg['pos'])
            if r and 0<=r[0]<=1 and 0<=r[1]<=1 and tg['size']/(2*r[2]*r[3])>=0.01: hit=True
    if hit: on.append(d['f'])
spans=[]; 
for f in on:
    if spans and f==spans[-1][1]+1: spans[-1][1]=f
    else: spans.append([f,f])
print('; '.join(f"{a/30:.1f}-{(b+1)/30:.1f} s" for a,b in spans if b-a>=5), '| frames', len(on))
