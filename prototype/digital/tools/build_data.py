"""电子测试桌的数据：从纸面原型脚本（第10步）取地图、部队、规则表，写成 data.json，并复制地图。
用法：python3 build_data.py  →  ../map.svg、../data.json"""
import json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
PAPER = os.path.abspath(os.path.join(HERE, '..', '..', 'paper', 'tools'))
sys.path.insert(0, PAPER)
import make_map as M
import make_aids as A
from units import JAPAN, CHINA, CHINA_REINF, VALUES, FACTION_COLOR, GROUPS, check

check()
OUT = os.path.abspath(os.path.join(HERE, '..'))
open(os.path.join(PAPER, '..', 'build', 'map.svg'), 'w', encoding='utf-8').write(M.build())  # 重新生成，保证与纸面版一致
shutil.copy(os.path.join(PAPER, '..', 'build', 'map.svg'), os.path.join(OUT, 'map.svg'))


def cube(code):
    c, r = int(code[:2]) - 1, int(code[2:]) - 1
    x = c; z = r - (c - (c & 1)) // 2
    return x, -x - z, z


def dist(a, b):
    a, b = cube(a), cube(b); return max(abs(a[i] - b[i]) for i in range(3))


def terr(h): return M.T[(int(h[:2]) - 1) * M.NR + int(h[2:]) - 1]


ALL = ['%02d%02d' % (c, r) for c in range(1, M.NC + 1) for r in range(1, M.NR + 1)]
JCTRL = ['3906', '3610', '3614', '3721', '4005', '4006']
CITY = set(M.CITY_STACK); FORT = set(M.FORTRESS)

# ---- 部队 ----
units = []
def jid(n): return 'J' + re.sub(r'\D', '', n.split('/')[0]) if re.search(r'\d', n) else 'J' + n
for n, s, q, army, entry in JAPAN:
    a, d, m = VALUES[('日', q)]
    t = re.search(r'第(\d+)', entry)
    loc = '3721' if entry.startswith('开局') else ('RES' if army == '预备' else 'REIN')
    units.append(dict(id=jid(n) if n != '波田支队' else 'JHATA', side='J', name=n, size='X' if '支队' in n else 'XX',
                      q=q, max=s, steps=s, a=a, d=d, m=m, aff=army, entry=entry,
                      turn=int(t.group(1)) if t and loc == 'REIN' else 0, loc=loc))
for n, s, q, fac, g in CHINA:
    a, d, m = VALUES[('中', q)]
    entry = CHINA_REINF.get(n, '')
    t = re.search(r'第(\d+)', entry)
    units.append(dict(id='C' + re.sub(r'\D', '', n.split('/')[0]), side='C', name=n, size='XXX' if '军' in n else 'XX',
                      q=q, max=s, steps=s, a=a, d=d, m=m, aff=fac, group=g, entry=entry,
                      turn=int(t.group(1)) if t else 0, loc='REIN' if g == 0 else '', active=g in (0, 1, 2, 4)))
# 支援标记（第6步、第9步）
SUP = [('重炮', 'ART', [(0, '3721'), (7, 'D'), (9, 'D'), (11, 'C')]), ('战车', 'TNK', [(9, 'D'), (11, 'C')]),
       ('工兵', 'ENG', [(0, '3721'), (11, 'C')]), ('舰队', 'FLT', [(0, 'D'), (0, 'D')])]
for name, k, lst in SUP:
    for i, (t, where) in enumerate(lst):
        units.append(dict(id='S%s%d' % (k, i + 1), side='J', kind='sup', name=name, steps=0, max=0,
                          turn=t, loc=where if t == 0 else 'REIN', where=where))

# ---- 中方开局自动摆放（第9步部署区内，可在部署阶段改） ----
PLACE = {'第20军': '3219', '146/147师': '3219',
         '第44军': '2821', '第67军': '2725', '第84军': '2526', '第48军': '2125', '第68军': '1825', '第86军': '1722',
         '第10军': '2821', '第31军': '2526', '第7军': '2125',
         '第2军': '1927', '第54军': '1928',
         '第72军': '3226', '第78军': '3128', '第12军': '2829', '第13军': '2530', '第98军': '2230',
         '第52军': '0628', '第92军': '0628',
         '第32军': '2632', '第18军': '2334', '第4军': '2632', '第8军': '2334', '第66军': '2337', '第64军': '2334',
         '第70军': '2337', '第25军': '2632', '第74军': '2337', '第29军': '2334',
         '第53军': '1628', '第60军': '0717',
         '第6军': '0619', '第16军': '0620', '第75军': '0721', '第94军': '0619', '第37军': '0721',
         '第30军': '3107', '第42军': '2406', '第26军': '1907', '第55军': '2202', '第87军': '2307', '第77军': '3107',
         '第51军': '1907', '第71军': '2307', '第59军': '2202', '第1军': '0402', '第45军': '0902'}
FIXED = {'第2军', '第54军', '第72军', '第12军', '第6军', '第16军', '第75军'}
occ = {}
for u in units:
    if u['side'] == 'J' and u.get('kind') != 'sup' and u['loc'] == '3721':
        occ.setdefault('3721', []).append(u['steps'])


def fits(h, s):
    lst = occ.get(h, []); cap = 10 if h in CITY or h in FORT else 8
    return len(lst) < 3 and sum(lst) + s <= cap


for u in units:
    if u['side'] != 'C' or u['group'] == 0: continue
    c0 = PLACE[u['name']]
    rad = 1 if u['group'] in (8, 9) else 2
    cands = [c0] if u['name'] in FIXED else sorted(
        [h for h in ALL if dist(h, c0) <= rad and terr(h) != 'w' and h not in JCTRL],
        key=lambda h: (dist(h, c0), h))
    for h in cands:
        if fits(h, u['steps']):
            u['loc'] = h; occ.setdefault(h, []).append(u['steps']); break
    else:
        raise SystemExit('放不下 ' + u['name'])

# 部署区（显示用）
ZONES = {1: (['3219'], 2), 2: (['2821', '2725', '2526', '2125', '1825', '1722'], 2), 3: (['1927', '1928'], 0),
         4: (['3128', '2829', '2530', '2230'], 2), 5: (['0628'], 2), 6: (['2334', '2337', '2632'], 2), 7: (['1628'], 2),
         8: (['0717'], 1), 9: (['0619', '0620', '0721'], 1), 10: (['3107', '2406', '1907', '2202', '2307', '0402', '0902', '1503'], 2)}
zones = {g: sorted({h for h in ALL for c in cs if dist(h, c) <= rad and terr(h) != 'w'}) for g, (cs, rad) in ZONES.items()}

# ---- 回合表 ----
turns = []
for t in range(1, 22):
    m = A.MONTH[t - 1]
    turns.append(dict(t=t, date=A.DATES[t - 1], month=m, rain=A.RAIN[m],
                      jair=3 if t <= 8 else 4, cair=1 if t <= 8 else (1 if t % 2 else 0),
                      orders=2 if t <= 4 else 3, jrein=A.JREIN.get(t, ''), crein=A.CREIN.get(t, ''),
                      jrep=t % 2 == 0, wuhan=A.WUHAN.get(t, '')))
RAIN_MAX = {6: 3, 7: 2, 8: 1, 9: 1, 10: 2}

PHASES = [
    ('回合开始', '天气：掷骰判定晴、雨'), ('回合开始', '江段打通：上回合扫雷满一回合的江段打通'),
    ('回合开始', '补给：判定每个单位；连续两回合断补给的永久损失1步'),
    ('回合开始', '疾病：日方第11军、第2军各掷一次，中方掷一次'),
    ('回合开始', '增援：放入增援；中方用调令激活部队，检查自动激活；日方可调用预备师团'),
    ('回合开始', '支援分配：日方分航空点（第11军／第2军／封锁铁路／防守），放舰队；中方分航空点'),
    ('日方第一军阶段', '选军：日方宣布第11军或第2军先动'),
    ('日方第一军阶段', '移动：该军单位和跟随的支援标记移动'),
    ('日方第一军阶段', '中方反应：最多2个算子，各3点移动力'),
    ('日方第一军阶段', '战斗：逐个宣布并解决'),
    ('日方第二军阶段', '移动：另一个军'), ('日方第二军阶段', '中方反应：同上'), ('日方第二军阶段', '战斗'),
    ('中方阶段', '铁路运输：运量6步减封锁'), ('中方阶段', '移动：含破路'), ('中方阶段', '战斗'),
    ('回合结束', '修路'), ('回合结束', '恢复临时步'), ('回合结束', '补充：中方2步；偶数回合日方每个军1步'),
    ('回合结束', '阻塞线：记下本回合突破的阻塞线'), ('回合结束', '收尾：作废未用航空点和调令，检查突然胜利，回合前进')]
PHASE_SIDE = ['B'] * 6 + ['J'] * 3 + ['J'] + ['J', 'C', 'J'] + ['C'] * 3 + ['B'] * 5
PHASE_SIDE[8] = 'C'

DISEASE = {'11军': {6: [0, 0, 0, 0, 1, 1], 7: [0, 0, 0, 0, 1, 1], 8: [1, 1, 2, 2, 2, 3], 9: [1, 1, 2, 2, 2, 3], 10: [1, 1, 1, 2, 2, 2]},
           '2军': {6: [0, 0, 0, 0, 0, 1], 7: [0, 0, 0, 0, 0, 1], 8: [0, 0, 0, 1, 1, 2], 9: [0, 0, 0, 1, 1, 2], 10: [0, 0, 0, 0, 1, 1]}}

data = dict(
    geo=dict(hex=M.HEX_MM, unit=M.UNIT, R=M.R, D=M.D, CW=M.CW, ml=M.MARGIN_L, mt=M.MARGIN_T, nc=M.NC, nr=M.NR,
             w=round(M.SHEET_W, 2), h=round(M.SHEET_H, 2), T=M.T),
    terrainName=M.TERRAIN_NAME, vp={k: list(v) for k, v in M.VP.items()}, fort=M.FORTRESS, city=M.CITY_STACK,
    blocks=[['马当', ['3226']], ['湖口', ['2829']], ['田家镇', ['1927', '1928']], ['黄鄂', ['1322']]],
    jctrl=JCTRL, units=units, factionColor=FACTION_COLOR,
    groups={g: list(v) for g, v in GROUPS.items()}, zones=zones,
    crt=A.CRT, cols=['1:2', '1:1', '3:2', '2:1', '3:1', '4:1', '5:1', '6:1'], colVal=[0.5, 1, 1.5, 2, 3, 4, 5, 6],
    turns=turns, rainMax=RAIN_MAX, phases=PHASES, phaseSide=PHASE_SIDE, disease=DISEASE,
    boxes=[['REIN', '未入场的增援'], ['RES', '华中派遣军预备'], ['C', 'C框 · 合肥以东'], ['D', 'D框 · 长江下游'],
           ['E', 'E框 · 南昌以南'], ['F', 'F框 · 粤汉线南段'], ['G', 'G框 · 汉水以西'],
           ['REBUILD', '中方重建区'], ['DEAD', '已消灭']])
json.dump(data, open(os.path.join(OUT, 'data.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('data.json', os.path.getsize(os.path.join(OUT, 'data.json')), 'units', len(units))
