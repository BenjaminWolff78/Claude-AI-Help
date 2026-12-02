p='/home/claude/p17/app/src/videos/ice/shots.ts'; s=open(p).read()
blk=open('/home/claude/p17/work/p17_block.ts').read()
a=s.index('// ================================================= p15 BLOCK START\n'); b=s.index('// ================================================= p15 BLOCK END\n')
s=s[:a]+'// ================================================= p15 BLOCK START\n'+blk+s[b:]
if 'from "./sets/tidepath"' not in s:
    s=s.replace('import { RAIL_Y } from "./sets/railkit";', 'import { RAIL_Y } from "./sets/railkit";\nimport { TD } from "./sets/tide";\nimport { heroAt, chromeAt, convoyAt, tideL, truckPose, truckPt, heroGround, ROAD_Y, type TruckPose } from "./sets/tidepath";\nimport { TG } from "./sets/tidekit";')
open(p,'w').write(s); print('spliced')
