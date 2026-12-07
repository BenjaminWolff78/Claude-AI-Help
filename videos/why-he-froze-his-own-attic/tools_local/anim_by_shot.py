import sys, json, statistics as st
sys.path.insert(0, sys.argv[1])
import rickcore as R
d = R.measure(sys.argv[2]); rows = R.rows_from(d)
cuts = [0,30,61,88,110,176,214,275,314,346,388,442,490,538,589,643,733,790,860,930,1021,1065,1119,1196,1244,1288,1382,1480,1558,1612,1651,1710,1765,1800,1846,1880]
ids = [1,2,3,35,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34]
res = [r[10] for r in rows]
print('overall median', st.median(res), 'share>=4.5', round(sum(1 for x in res if x >= 4.5) / len(res), 2))
for i, sid in enumerate(ids):
    seg = res[cuts[i]:cuts[i + 1]]
    if seg: print(f"S{sid} {cuts[i]}-{cuts[i+1]} med {st.median(seg):.1f}")
