"""检查第9步开局摆放能否在地图上摆出来。"""
import re
from make_map import T, NR
from units import CHINA

def cube(code):
    c, r = int(code[:2]) - 1, int(code[2:]) - 1
    x = c; z = r - (c - (c & 1)) // 2
    return x, -x - z, z
def dist(a, b):
    a, b = cube(a), cube(b); return max(abs(a[i] - b[i]) for i in range(3))
def terr(h): return T[(int(h[:2]) - 1) * NR + int(h[2:]) - 1]
ALL = ['%02d%02d' % (c, r) for c in range(1, 41) for r in range(1, 43)]
JCTRL = {'3906', '3610', '3614', '3721'}
CITY = {'0619', '0620', '0721', '2530', '2441', '0402', '3721', '3906'}
FORT = {'3226', '2829', '1927', '1928', '1322'}
zones = {1: (['3219'], 2), 2: (['2821', '2725', '2526', '2125', '1825', '1722'], 2), 4: (['3128', '2829', '2530', '2230'], 2),
         5: (['0628'], 2), 6: (['2334', '2337', '2632'], 2), 7: (['1628'], 2), 8: (['0717'], 1), 9: (['0619', '0620', '0721'], 1),
         10: (['3107', '2406', '1907', '2202', '2307', '0402', '0902', '1503'], 2)}
for g, (cs, rad) in zones.items():
    hexes = {h for h in ALL for c in cs if dist(h, c) <= rad and terr(h) != 'w'}
    bad = [c for c in cs if terr(c) == 'w']
    clash = hexes & JCTRL
    cap = sum(10 if h in CITY or h in FORT else 8 for h in hexes)
    need = sum(u[1] for u in CHINA if u[4] == g)
    print('组%-2d 中心%s 陆地格%3d 容量%4d步 需要%2d步 中心是水域:%s 与日方控制格重叠:%s' % (g, cs, len(hexes), cap, need, bad or '无', sorted(clash) or '无'))
print('田家镇1927地形', terr('1927'), '富池口1928', terr('1928'), '黄鄂1322', terr('1322'))
print('安庆到潜山距离', dist('3721', '3219'), '；安庆3721 3格内的中方部署区中心：', [c for g, (cs, _) in zones.items() for c in cs if dist(c, '3721') <= 3])
# 自动激活：开局时日方单位（安庆）3格内的未激活中方部署区
for g, (cs, rad) in zones.items():
    if g in (1, 2, 4): continue
    m = min(dist(c, '3721') for c in cs) - rad
    if m <= 3: print('注意：组%d 部分部署格在安庆3格内，开局就会自动激活' % g)
