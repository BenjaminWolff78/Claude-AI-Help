p='/home/claude/p16/app/src/videos/ice/shots.ts'; s=open(p).read()
blk=open('/home/claude/p16/work/p16_block.ts').read()
a=s.index('// ================================================= p15 BLOCK START\n'); b=s.index('// ================================================= p15 BLOCK END\n')
s=s[:a]+'// ================================================= p15 BLOCK START\n'+blk+s[b:]
if 'from "./sets/rail"' not in s:
    s=s.replace('import { CP } from "./sets/camp";', 'import { CP } from "./sets/camp";\nimport { RP } from "./sets/rail";\nimport { RAIL_Y } from "./sets/railkit";')
open(p,'w').write(s); print('spliced')
