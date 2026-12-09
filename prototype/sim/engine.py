"""武汉会战兵棋规则引擎（第6至9步规则，供第11步自动测试）。

只做规则：地图、移动、控制区、堆叠、补给、战斗、撤退、反应、调令、增援、天气、疾病、
补充、阻塞线、胜利点。怎么下由 ai.py 决定。
规则里没写清、引擎不得不选一种读法的地方，都用 RULING 注释标出，并记进 Game.rulings。
"""
import heapq, json, os, random, sys
from collections import defaultdict, Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'paper', 'tools'))
from units import JAPAN, CHINA, VALUES  # noqa: E402

with open(os.path.join(HERE, 'map_graph.json'), encoding='utf-8') as _f: G = json.load(_f)
with open(os.path.join(HERE, '..', 'digital', 'data.json'), encoding='utf-8') as _f: PLACE = json.load(_f)['units']
NC, NR = 40, 42
TERR = G['terr']
ALL = sorted(TERR)
ROAD = defaultdict(set)
for e in G['roads']:
    a, b = e.split(','); ROAD[a].add(b); ROAD[b].add(a)
RAIL = defaultdict(set); RAILNAME = {}
for e, n in G['rails'].items():
    a, b = e.split(',')
    if n in ('平汉', '粤汉'):          # 南浔、淮南已破坏（第6步）
        RAIL[a].add(b); RAIL[b].add(a)
RAIL['0619'].add('0721'); RAIL['0721'].add('0619')   # 武汉轮渡
RIVER = set(frozenset(e.split(',')) for e in G['rivers'])
YANGTZE = {frozenset(e.split(',')): s for e, s in G['yangtze'].items()}
BANK = {h: set(v) for h, v in G['bank'].items()}
TOWNS = {h: v[0] for h, v in G['towns'].items()}
TOWN_HEX = {v: h for h, v in TOWNS.items()}

VP = {'0619': 4, '0721': 3, '0620': 2, '0402': 3, '2441': 3, '2530': 2, '1927': 2, '3721': 2, '3226': 1, '2829': 1}
WUHAN = ['0619', '0620', '0721']
FORT = {'3226': '马当', '2829': '湖口', '1927': '田家镇', '1928': '富池口', '1322': '黄鄂'}
CITY = {'0619', '0620', '0721', '2530', '2441', '0402', '3721', '3906'}
BLOCKS = [('马当', ['3226']), ('湖口', ['2829']), ('田家镇', ['1927', '1928']), ('黄鄂', ['1322'])]
JCTRL0 = {'3906', '3610', '3614', '3721', '4005', '4006'}
RAIN_MAX = {6: 3, 7: 2, 8: 1, 9: 1, 10: 2}
MONTH = [6] * 3 + [7] * 5 + [8] * 4 + [9] * 4 + [10] * 5
CRT = [['A2', 'A2', 'A1', 'A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1'],
       ['A2', 'A1', 'A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1'],
       ['A1', 'A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2'],
       ['A1', 'A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2', 'D2R2'],
       ['A1D1', 'A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2', 'D2R2', 'D3R2'],
       ['A1D1', 'A1D1R1', 'D1R1', 'D2R1', 'D2R2', 'D2R2', 'D3R2', 'D3R2']]
COLS = ['1:2', '1:1', '3:2', '2:1', '3:1', '4:1', '5:1', '6:1']
COLV = [0.5, 1, 1.5, 2, 3, 4, 5, 6]
DISEASE = {'11军': {6: [0, 0, 0, 0, 1, 1], 7: [0, 0, 0, 0, 1, 1], 8: [1, 1, 2, 2, 2, 3], 9: [1, 1, 2, 2, 2, 3], 10: [1, 1, 1, 2, 2, 2]},
           '2军': {6: [0, 0, 0, 0, 0, 1], 7: [0, 0, 0, 0, 0, 1], 8: [0, 0, 0, 1, 1, 2], 9: [0, 0, 0, 1, 1, 2], 10: [0, 0, 0, 0, 1, 1]}}
WUHAN_PTS = {16: 4, 17: 3, 18: 2, 19: 1, 20: 0, 21: -1}
EAST_EDGE = {'%02d%02d' % (40, r) for r in range(1, 14)} | {'3906'}       # C框接口
CN_EDGE = ({'%02d%02d' % (1, r) for r in range(1, 43)} | {'%02d%02d' % (c, 42) for c in range(1, 30)})  # E、F、G框接口
SOUTH_ENTRY = ['%02d42' % c for c in range(5, 9)]


def cr(h): return int(h[:2]) - 1, int(h[2:]) - 1
def hid(c, r): return '%02d%02d' % (c + 1, r + 1)


_NB = {}
def nbrs(h):
    if h in _NB: return _NB[h]
    c, r = cr(h)
    d = [(0, -1), (0, 1), (-1, 0), (-1, 1), (1, 0), (1, 1)] if c % 2 else [(0, -1), (0, 1), (-1, -1), (-1, 0), (1, -1), (1, 0)]
    _NB[h] = [hid(c + a, r + b) for a, b in d if 0 <= c + a < NC and 0 <= r + b < NR]
    return _NB[h]


def cube(h):
    c, r = cr(h); z = r - (c - (c & 1)) // 2; return c, -c - z, z


def dist(a, b):
    p, q = cube(a), cube(b); return max(abs(p[0] - q[0]), abs(p[1] - q[1]), abs(p[2] - q[2]))


def yz(a, b): return frozenset((a, b)) in YANGTZE
def river(a, b): return frozenset((a, b)) in RIVER
def land(h): return TERR[h] != 'w'


ROAD_DIST = {}
def _comp(start):
    seen = {start}; st = [start]
    while st:
        x = st.pop()
        for y in nbrs(x):
            if y not in seen and land(y) and not yz(x, y): seen.add(y); st.append(y)
    return seen


NORTH = _comp('0402')
_LD = {}
def land_dist(a, b):
    """不穿过水域和长江的步行格数（不看部队）。"""
    if b not in _LD:
        d = {b: 0}; q = [b]
        while q:
            nq = []
            for x in q:
                for y in nbrs(x):
                    if y not in d and land(y) and not yz(x, y): d[y] = d[x] + 1; nq.append(y)
            q = nq
        _LD[b] = d
    return _LD[b].get(a, 99)
def bank_side(h): return 'N' if h in NORTH else 'S'


def road_dist(h):
    """到最近公路格的格数（万家岭规则用）。"""
    if not ROAD_DIST:
        q = [r for r in ROAD]; d = {r: 0 for r in q}
        while q:
            nq = []
            for x in q:
                for y in nbrs(x):
                    if y not in d: d[y] = d[x] + 1; nq.append(y)
            q = nq
        ROAD_DIST.update(d)
    return ROAD_DIST.get(h, 99)



# 第12步校准（与网页版 rules.json 的 cal 相同）；第11步的值：jloss 2、jdeadSudden 2、resCost 2/5/4、bands 21/15/7/1、波田2步
CAL = dict(jloss=1, jdeadSudden=3, resCost=dict(r116=1, r18=3, r15=3), bands=[20, 14, 12, 5], hata=3)

class Unit:
    __slots__ = ('id', 'side', 'name', 'q', 'a', 'd', 'm', 'steps', 'max', 'temp', 'loc', 'active', 'army', 'fac', 'group',
                 'kind', 'turn', 'entry', 'moved', 'fought', 'reacted', 'oos', 'oos_turns', 'landed', 'used', 'repl', 'axis', 'follow')

    def __init__(self, **k):
        for s in self.__slots__: setattr(self, s, k.get(s))
        self.temp = self.temp or 0; self.repl = 0; self.oos_turns = 0
        self.moved = self.fought = self.reacted = self.oos = self.landed = False

    @property
    def eff(self): return max(0, self.steps - self.temp)
    @property
    def ground(self): return self.kind == 'unit'
    def __repr__(self): return '%s(%s %d/%d @%s)' % (self.name, self.q, self.eff, self.max, self.loc)


class Game:
    def __init__(self, seed=0, opts=None, ai=None):
        self.rng = random.Random(seed); self.seed = seed
        self.opts = dict(reserves='auto', jair_blockade=0, beach_supply=True, fort_supply=True)
        self.opts.update(opts or {})
        self.units = {}; self.turn = 0; self.phase = ''; self.rain = False
        self.ctl = {}; self.breach = {}; self.lossJ = 0; self.lossC = 0; self.jDead = 0; self.wuhanTurn = 0
        self.res = {'r116': False, 'r18': False, 'r15': False}
        self.events = {}; self.log = []; self.stats = Counter(); self.rulings = Counter(); self.problems = []
        self.combats = []; self.fleet_seg = [1, 1]
        self.ai = ai
        self._setup()

    # ---------------- 开局 ----------------
    def _setup(self):
        place = PLACE
        loc0 = {u['name']: u['loc'] for u in place}
        for n, s, q, army, entry in JAPAN:
            if n == '波田支队': s = CAL['hata']
            a, d, m = VALUES[('日', q)]
            uid = 'J' + (n.replace('第', '').replace('师团', '').split('/')[0] if '师团' in n else 'HATA')
            t = 0; loc = '3721'
            if not entry.startswith('开局'):
                import re
                t = int(re.search(r'第(\d+)', entry).group(1))
                loc = 'RES' if army == '预备' else 'REIN'
            self.units[uid] = Unit(id=uid, side='J', name=n, q=q, a=a, d=d, m=m, steps=s, max=s, loc=loc, active=True,
                                   army='11军' if army in ('11军', '预备') else '2军', kind='unit', turn=t, entry=entry, fac='日')
        for n, s, q, fac, g in CHINA:
            a, d, m = VALUES[('中', q)]
            uid = 'C' + n.replace('第', '').replace('军', '').replace('师', '').split('/')[0]
            loc = loc0[n] if g else 'REIN'
            t = 13 if n == '第56军' else 17 if n == '第58军' else 0
            self.units[uid] = Unit(id=uid, side='C', name=n, q=q, a=a, d=d, m=m, steps=s, max=s, loc=loc,
                                   active=g in (0, 1, 2, 4), fac=fac, group=g, kind='unit', turn=t, army='中')
        sup = [('ART', '重炮', [(0, '3721'), (7, 'D'), (9, 'D'), (11, 'C')]), ('TNK', '战车', [(9, 'D'), (11, 'C')]),
               ('ENG', '工兵', [(0, '3721'), (11, 'C')])]
        for k, nm, lst in sup:
            for i, (t, w) in enumerate(lst):
                uid = 'S%s%d' % (k, i + 1)
                self.units[uid] = Unit(id=uid, side='J', name=nm, kind=k, loc=w if t == 0 else 'REIN', turn=t, entry=w,
                                       steps=0, max=0, q='', a=0, d=0, m=6 if k != 'ENG' else 8, active=True, army='11军' if w != 'C' else '2军')
        for h in JCTRL0: self.ctl[h] = 'J'

    # ---------------- 查询 ----------------
    def at(self, h): return [u for u in self.units.values() if u.loc == h]
    def gat(self, h, side=None): return [u for u in self.units.values() if u.loc == h and u.ground and (side is None or u.side == side)]

    def index(self):
        """每次调用前重建：格 → 地面单位。"""
        idx = defaultdict(list)
        for u in self.units.values():
            if u.ground and len(u.loc) == 4 and u.loc.isdigit(): idx[u.loc].append(u)
        self._idx = idx; return idx

    def occ(self, h, side=None):
        lst = self._idx.get(h, [])
        return [u for u in lst if side is None or u.side == side]

    def control(self, h):
        o = self._idx.get(h, [])
        if o: return o[0].side
        return self.ctl.get(h, 'C')

    def zoc(self, side):
        """side 方单位形成的控制区。不越过长江和水域。"""
        z = set()
        for h, lst in self._idx.items():
            if not lst or lst[0].side != side: continue
            if not any(u.eff >= 2 for u in lst): continue      # RULING: “2步以上的算子”按现存有效步数
            for n in nbrs(h):
                if land(n) and not yz(h, n): z.add(n)
        return z

    def cap(self, h): return 10 if (h in CITY or h in FORT) else 8

    def stack_ok(self, h, extra_steps=0, extra_cnt=0, side=None):
        lst = self.occ(h)
        return len(lst) + extra_cnt <= 3 and sum(u.steps for u in lst) + extra_steps <= self.cap(h)

    def segs_open(self):
        o = {1}
        for i, (nm, _) in enumerate(BLOCKS):
            t = self.breach.get(nm)
            if t is not None and self.turn >= t + 2: o.add(i + 2)
        return o

    # ---------------- 移动 ----------------
    def step_cost(self, u, a, b):
        if not land(b) or yz(a, b): return None
        on_road = b in ROAD[a]
        if on_road: c = 1
        else:
            t = TERR[b]
            c = {'p': 1, 'h': 2, 'm': 3 if u.side == 'J' else 2, 's': 2}[t]
            if self.rain and t in 'hm': c += 1
        if river(a, b) and not (u.side == 'C' and on_road): c += 1
        return c

    def reach(self, u, mp=None, react=False, ezoc=None, enemy=None):
        """可到达的格和最小消耗。规则：进入敌方控制区停下；开始时在敌控区，第一格+2；
        不能从敌控区格直接进另一敌控区格（那格有己方单位时可以）。"""
        mp = u.m if mp is None else mp
        side = u.side; foe = 'C' if side == 'J' else 'J'
        if ezoc is None: ezoc = self.zoc(foe)
        start = u.loc; best = {start: 0}; pq = [(0, start)]
        start_in = start in ezoc
        while pq:
            c, h = heapq.heappop(pq)
            if c > best.get(h, 99): continue
            if h != start and h in ezoc: continue   # 进入敌控区停下
            for n in nbrs(h):
                sc = self.step_cost(u, h, n)
                if sc is None: continue
                if self.occ(n, foe): continue
                if h == start and start_in: sc += 2
                if h in ezoc and n in ezoc and not self.occ(n, side): continue
                if react and n in ezoc and not self.occ(n, side): continue   # 反应只能进入已有中方单位的敌控区格
                nc = c + sc
                if nc <= mp and nc < best.get(n, 99):
                    best[n] = nc; heapq.heappush(pq, (nc, n))
        return best

    def path_to(self, u, dest, reach_map=None):
        return dest   # 控制按终点格计（RULING，见 move）

    def move(self, u, dest, how='move'):
        if u.loc == dest: return
        frm = u.loc; u.loc = dest; self.index()
        if how != 'retreat': u.moved = True
        if len(dest) == 4 and dest.isdigit():
            # RULING: 控制只按停下的格计；途经格不改控制（测试桌也是这样做的）
            if not self.occ(dest, 'C' if u.side == 'J' else 'J'): self.ctl[dest] = u.side
        for s in self.units.values():   # 支援标记跟随
            if s.follow == u.id and s.loc == frm: s.loc = dest
        if u.side == 'J': self.auto_activate()
        self.check_events()

    def auto_activate(self):
        jh = [h for h, l in self._idx.items() if l and l[0].side == 'J']
        if not jh: return
        for u in self.units.values():
            if u.side == 'C' and not u.active and u.ground and len(u.loc) == 4:
                if any(dist(u.loc, h) <= 3 for h in jh):
                    u.active = True; self.stats['自动激活'] += 1
        if any(dist(w, h) <= 5 for w in WUHAN for h in jh):
            for u in self.units.values():
                if u.side == 'C' and u.group == 9 and not u.active:
                    u.active = True; self.stats['武汉卫戍自动激活'] += 1

    # ---------------- 补给 ----------------
    def supply(self, side):
        foe = 'C' if side == 'J' else 'J'
        ez = self.zoc(foe)
        def ok(h): return land(h) and not self.occ(h, foe) and (h not in ez or self.occ(h, side))
        if side == 'J':
            src = {h for h in EAST_EDGE if ok(h)}
            opened = self.segs_open()
            for h, segs in BANK.items():
                if not (segs & opened) or self.control(h) != 'J': continue
                if h in TOWNS: src.add(h)
                elif self.opts.get('beach_supply', True) and self.occ(h, 'J'):
                    src.add(h)   # RULING（测试用修正）：已打通江段上有日方单位的沿江格算滩头补给源
            if self.control('0402') == 'J': src.add('0402')
            netw, rng = ROAD, 6
        else:
            src = {h for h in WUHAN if self.control(h) == 'C'} | {h for h in CN_EDGE if ok(h) and self.control(h) == 'C'}
            if self.opts.get('fort_supply', True):
                # RULING（测试用修正）：中方控制的要塞格自身算补给源；否则马当、湖口、彭泽那段公路不连任何补给源
                src |= {h for h in FORT if self.control(h) == 'C'}
            netw = {h: ROAD[h] | RAIL[h] for h in set(ROAD) | set(RAIL)}; rng = 4
        # 沿公路（中方加铁路）从补给源连出去
        conn = set(h for h in src if ok(h)); st = list(conn)
        while st:
            x = st.pop()
            for y in netw.get(x, ()):
                if y not in conn and ok(y) and not yz(x, y): conn.add(y); st.append(y)
        if side == 'C':   # 城镇也是补给线的落脚点（与武汉相连的城镇）
            pass
        # 再从连通的公路格往外不超过 rng 格
        sup = {h: 0 for h in conn}; q = list(conn); end = set()
        for d in range(1, rng + 1):
            nq = []
            for x in q:
                for y in nbrs(x):
                    if y in sup or yz(x, y) or not land(y) or self.occ(y, foe): continue
                    if ok(y): sup[y] = d; nq.append(y)
                    else: end.add(y)   # 敌控区格可以是补给线的终点（单位自己所在格），但不能穿过
            q = nq
        # 公路网上紧挨着的敌控区格也可作终点
        for x in conn:
            for y in nbrs(x):
                if land(y) and not yz(x, y) and not self.occ(y, foe): end.add(y)
        return set(sup) | end

    def update_supply(self):
        self.index()
        for side in 'JC':
            s = self.supply(side)
            for u in self.units.values():
                if u.side != side or not u.ground: continue
                if len(u.loc) == 4 and u.loc.isdigit():
                    u.oos = u.loc not in s
                else: u.oos = False
                if u.oos:
                    u.oos_turns += 1; self.stats['%s断补给次数' % side] += 1
                    if u.oos_turns >= 2:
                        self.lose(u, 1, perm=True, why='连续断补给'); self.stats['%s连续断补给损失' % side] += 1
                else: u.oos_turns = 0

    # ---------------- 损失 ----------------
    def lose(self, u, n, perm=True, why=''):
        for _ in range(n):
            if u.steps <= 0: break
            if perm:
                self.stats['%s损失:%s' % (u.side, why)] += 1
                u.steps -= 1; u.temp = min(u.temp, max(0, u.steps - 1))   # RULING: 永久损失先扣健康步，活着的单位至少1个有效步
                if u.side == 'J': self.lossJ += 1
                else: self.lossC += 1
            else:
                if u.eff <= 0: break
                u.temp += 1
        if u.steps <= 0:
            if u.side == 'J':
                u.loc = 'DEAD'
                if '师团' in u.name: self.jDead += 1
                self.stats['日方师团被消灭'] += 1
                for s in self.units.values():
                    if s.follow == u.id: s.follow = None
            else:
                u.loc = 'REBUILD'; self.stats['中方军被消灭'] += 1
            self.index()

    # ---------------- 战斗 ----------------
    def odds(self, attackers, target, sup=None, side_note=None):
        """返回 (原始栏, 移栏明细, 最终栏)；不能进攻时最终栏 -1。"""
        sup = sup or {}
        defs = self.occ(target)
        if not defs or not attackers: return -1, [], -1
        A = sum(u.a * u.eff for u in attackers); Dv = sum(u.d * u.eff for u in defs)
        if Dv == 0: return 7, [], 7
        r = A / Dv; col = -1
        for i, v in enumerate(COLV):
            if r >= v - 1e-9: col = i
        sh = []
        t = TERR[target]
        if t in 'hs': sh.append(('地形', -1))
        if t == 'm': sh.append(('山地', -2))
        if target in CITY: sh.append(('城市', -1))
        dside = defs[0].side; aside = attackers[0].side
        if target in FORT and dside == 'C': sh.append(('要塞', -2))
        across = all(river(u.loc, target) for u in attackers)
        if across and not sup.get('eng'): sh.append(('隔河', -1))
        if any(u.landed for u in attackers): sh.append(('登陆', -1))
        hexes = {u.loc for u in attackers}
        if len(hexes) >= 3 or self.surrounded(target, aside): sh.append(('3格以上或包围', 1))
        if any(u.oos for u in attackers): sh.append(('攻方断补给', -2))
        if all(u.oos for u in defs): sh.append(('守方断补给', 2))
        if aside == 'J' and any(TERR[u.loc] == 'm' and road_dist(u.loc) > 3 for u in attackers): sh.append(('万家岭', -1))
        if aside == 'C' and len({u.fac for u in attackers}) > 1 and len({u.group for u in attackers}) > 1: sh.append(('派系', -1))
        for k, nm in (('air_a', '航空(攻)'), ('art', '重炮'), ('tnk', '战车'), ('nav_a', '舰炮(攻)')):
            if sup.get(k): sh.append((nm, sup[k]))
        if sup.get('eng') and target in FORT and dside == 'C': sh.append(('工兵打要塞', 1))
        for k, nm in (('air_d', '航空(守)'), ('nav_d', '舰炮(守)')):
            if sup.get(k): sh.append((nm, -sup[k]))
        raw = sum(v for _, v in sh); net = min(raw, 4)
        if raw > 4: self.stats['移栏封顶'] += 1
        fin = col + net if col >= 0 else -1
        if fin < 0: fin = -1
        return col, sh, min(fin, 7)

    def surrounded(self, h, aside):
        dside = 'C' if aside == 'J' else 'J'
        z = self.zoc(aside)
        for n in nbrs(h):
            if not land(n) or yz(h, n): continue
            if self.occ(n, aside): continue
            if n in z and not self.occ(n, dside): continue
            return False
        return True

    def attack(self, attackers, target, sup=None, ai_def=None, ai_att=None):
        sup = sup or {}
        col, sh, fin = self.odds(attackers, target, sup)
        if fin < 0: return None
        defs = self.occ(target)
        die = self.rng.randint(1, 6); res = CRT[die - 1][fin]
        snap = [dict(id=u.id, side=u.side, loc=u.loc, steps=u.steps, temp=u.temp, a=u.a, d=u.d, q=u.q,
                     aff=u.fac if u.side == 'C' else u.army, group=u.group) for u in attackers + defs]
        rec = dict(snap=snap, sup={k: v for k, v in sup.items() if not k.startswith('_')}, turn=self.turn, phase=self.phase, target=target, aside=attackers[0].side, A=[u.id for u in attackers],
                   D=[u.id for u in defs], col=col, fin=fin, die=die, res=res, shifts=sh, terr=TERR[target])
        self.combats.append(rec); self.stats['战斗'] += 1
        a = int(res[res.index('A') + 1]) if 'A' in res else 0
        d = int(res[res.index('D') + 1]) if 'D' in res else 0
        rr = int(res[res.index('R') + 1]) if 'R' in res else 0
        for u in attackers: u.fought = True
        for u in defs: u.fought = True
        self.alloc(attackers, a, '进攻结果'); self.alloc(defs, d, '防守结果')
        defs = [u for u in defs if u.loc == target]
        if rr and defs:
            hold = ai_def.hold(self, defs, target, rr) if ai_def else False
            can_hold = (target in CITY or target in FORT or TERR[target] in 'hm') and all(u.q != '丙' for u in defs)
            if hold and can_hold:
                self.alloc(defs, rr, '坚守'); self.stats['坚守'] += 1; rec['hold'] = True
            else:
                self.retreat(defs, target, rr, ai_def)
        defs = [u for u in self.occ(target)]
        rec['vacated'] = not defs
        if not defs:
            if target in FORT or target in VP: pass
            adv = ai_att.advance(self, [u for u in attackers if u.loc not in ('DEAD', 'REBUILD')], target) if ai_att else []
            for u in adv:
                if u.oos: continue
                if self.stack_ok(target, u.steps, 1):
                    self.move(u, target, how='advance'); self.stats['推进'] += 1
        self.index(); self.check_events()
        return rec

    def alloc(self, units, n, why='战斗'):
        """每个参战单位先各损1步，才能有单位损第2步（第6步）。"""
        units = [u for u in units if u.steps > 0]
        while n > 0 and units:
            for u in sorted(units, key=lambda x: -x.eff):
                if n <= 0: break
                self.lose(u, 1, perm=True, why=why); n -= 1
            units = [u for u in units if u.steps > 0 and len(u.loc) == 4]

    def retreat(self, defs, frm, n, ai=None):
        side = defs[0].side; foe = 'C' if side == 'J' else 'J'
        ez = self.zoc(foe); self.index()
        cur = frm; extra = 0
        for i in range(n):
            opts = []
            for h in nbrs(cur):
                if not land(h) or yz(cur, h) or self.occ(h, foe): continue
                if dist(h, frm) <= dist(cur, frm): continue
                score = (h in ez) * 10 + (0 if self.stack_ok(h, sum(u.steps for u in defs), len(defs)) else 5)
                if ai: score += ai.retreat_score(self, defs, h)
                opts.append((score, h))
            if not opts:
                extra += n - i; self.stats['无路可退'] += 1; break
            opts.sort(); h = opts[0][1]
            if h in ez:
                for u in defs:
                    self.lose(u, 2 if u.q == '丙' else 1, perm=True, why='退入敌控区')
                self.stats['退入敌控区'] += 1
            defs = [u for u in defs if u.steps > 0]
            for u in defs: self.move(u, h, how='retreat')
            cur = h
            if not defs: return
        if extra:
            for u in defs: self.lose(u, extra, perm=True, why='无路可退')
        live = [u for u in defs if u.steps > 0]
        if live and not self.stack_ok(cur):
            self.stats['撤退后超堆叠'] += 1; self.rulings['撤退后超过堆叠上限：规则没写怎么办，引擎允许'] += 1

    # ---------------- 事件与胜负 ----------------
    def check_events(self):
        for nm, h in (('马当', '3226'), ('湖口', '2829'), ('九江', '2530'), ('田家镇', '1927'), ('富池口', '1928'), ('信阳', '0402'),
                      ('黄鄂', '1322'), ('南昌', '2441'), ('汉口', '0619'), ('武昌', '0721'), ('汉阳', '0620'), ('德安', '2334'),
                      ('麻城', '1413'), ('六安', '3107'), ('潜山', '3219'), ('太湖', '2821'), ('广济', '2125'), ('瑞昌', '2230')):
            if nm not in self.events and self.control(h) == 'J': self.events[nm] = self.turn

    def end_turn_checks(self):
        self.index()
        for nm, hexes in BLOCKS:
            if nm not in self.breach and all(self.control(h) == 'J' for h in hexes):
                self.breach[nm] = self.turn
        if not self.wuhanTurn and all(self.control(h) == 'J' for h in WUHAN): self.wuhanTurn = self.turn
        if self.jDead >= CAL['jdeadSudden']: return 'C大胜（突然胜利）'
        if self.wuhanTurn and self.wuhanTurn <= 15: return 'J大胜（突然胜利）'
        return None

    def vp(self):
        self.index()
        loc = sum(v for h, v in VP.items() if self.control(h) == 'J')
        rc = CAL['resCost']; res = rc['r116'] * self.res['r116'] + rc['r18'] * self.res['r18'] + rc['r15'] * self.res['r15']
        w = WUHAN_PTS.get(self.wuhanTurn, 0) if self.wuhanTurn else 0
        return loc + self.lossC // 3 - CAL['jloss'] * self.lossJ - res + w

    @staticmethod
    def band(v):
        b = CAL['bands']; return 'J大胜' if v >= b[0] else 'J小胜' if v >= b[1] else '平局' if v >= b[2] else 'C小胜' if v >= b[3] else 'C大胜'

    # ---------------- 回合 ----------------
    def play(self, ai_j, ai_c, turns=21):
        self.aiJ, self.aiC = ai_j, ai_c
        self.index()
        ai_c.setup(self); ai_j.setup(self)
        result = None
        for t in range(1, turns + 1):
            self.turn = t
            result = self.play_turn()
            if result: break
        v = self.vp()
        return dict(seed=self.seed, turn=self.turn, vp=v, band=result or self.band(v), sudden=bool(result),
                    lossJ=self.lossJ, lossC=self.lossC, jDead=self.jDead, wuhan=self.wuhanTurn, events=dict(self.events),
                    breach=dict(self.breach), stats=dict(self.stats), res=dict(self.res), rulings=dict(self.rulings),
                    problems=self.problems[:20])

    def play_turn(self):
        t = self.turn; m = MONTH[t - 1]
        for u in self.units.values():
            u.moved = u.fought = u.reacted = u.landed = False; u.used = False
        # 1 天气
        self.rain = self.rng.randint(1, 6) <= RAIN_MAX[m]
        if self.rain: self.stats['雨天回合'] += 1
        # 2 江段打通（由 breach 和回合推算）  3 补给
        self.update_supply()
        # 4 疾病
        self.disease(m)
        # 5 增援、调令
        self.reinforce()
        self.aiJ.reserves(self)
        self.aiC.activate(self, 2 if t <= 4 else 3)
        # 6 支援分配
        jair = (3 if t <= 8 else 4); cair = 1 if t <= 8 else (1 if t % 2 else 0)
        if self.rain: jair //= 2; cair //= 2
        self.air = {'J': jair, 'C': cair}
        blk = min(self.opts['jair_blockade'], self.air['J']); self.air['J'] -= blk; self.rail_cap = max(0, 6 - 2 * blk)
        self.river_cap = 8
        # 日方两个军阶段
        armies = ['11军'] + (['2军'] if any(u.army == '2军' and u.ground and (u.loc == 'C' or (len(u.loc) == 4 and u.loc.isdigit()))
                                           for u in self.units.values() if u.side == 'J') else [])
        for army in self.aiJ.army_order(self, armies):
            self.phase = 'J-' + army; self.fleets_free = 2
            self.aiJ.move(self, army); self.index()
            self.phase = 'C-react'
            self.aiC.react(self); self.index()
            self.phase = 'J-' + army + '-combat'
            self.aiJ.combat(self, army); self.index()
        # 中方阶段
        self.phase = 'C'
        self.aiC.move(self); self.index()
        self.aiC.combat(self); self.index()
        # 回合结束
        self.phase = 'end'
        self.recover(); self.replace()
        u146 = self.units.get('C146')
        if t == 3 and u146 and len(u146.loc) == 4: u146.loc = 'WITHDRAWN'; self.index()
        return self.end_turn_checks()

    def disease(self, m):
        for army in ('11军', '2军'):
            us = [u for u in self.units.values() if u.side == 'J' and u.ground and u.army == army and len(u.loc) == 4 and u.loc.isdigit()]
            if not us: continue
            n = DISEASE[army][m][self.rng.randint(1, 6) - 1]
            self.stats['日方疾病临时损失'] += n
            order = [u for u in us if u.q == '乙'] + [u for u in us if u.q == '甲']
            for u in order:
                if n <= 0: break
                if u.eff > 1: self.lose(u, 1, perm=False); n -= 1
            k = 0
            while n > 0 and k < 20:
                u = max(us, key=lambda x: x.eff); k += 1
                if u.eff > 1: self.lose(u, 1, perm=False); n -= 1
                else: break
        if self.rng.randint(1, 6) == 6:
            us = [u for u in self.units.values() if u.side == 'C' and u.ground and len(u.loc) == 4 and u.loc not in TOWNS and u.eff > 1]
            if us: self.lose(self.rng.choice(us), 1, perm=False); self.stats['中方疾病'] += 1

    def reinforce(self):
        t = self.turn
        for u in self.units.values():
            if u.loc != 'REIN' or u.turn != t: continue
            if u.side == 'J':
                if u.id == 'J116': u.loc = '3721'
                elif u.kind != 'unit': u.loc = u.entry
                else: u.loc = 'C' if '2军' in u.army else 'D'
            else:
                if u.id == 'C56': u.loc = '0628'
                else:
                    self.index()
                    for h in SOUTH_ENTRY:
                        if land(h) and not self.occ(h, 'J') and self.stack_ok(h, u.steps, 1): u.loc = h; break
                    else: u.loc = SOUTH_ENTRY[0]
                u.active = True
        self.index()

    def recover(self):
        self.index(); ez = {'J': self.zoc('C'), 'C': self.zoc('J')}
        for u in self.units.values():
            if not u.ground or not u.temp or len(u.loc) != 4: continue
            if u.oos or u.loc in ez[u.side] or u.moved or u.fought or u.reacted: continue
            k = 2 if (u.loc in TOWNS and u.loc in ROAD) else 1
            u.temp = max(0, u.temp - k); self.stats['恢复临时步'] += k

    def replace(self):
        self.index(); ez = self.zoc('J')
        pts = 2
        # 重建
        reb = [u for u in self.units.values() if u.side == 'C' and u.loc == 'REBUILD' and u.used != 'new']
        for u in reb:
            if pts < 2: break
            wh = [h for h in WUHAN if self.control(h) == 'C' and self.stack_ok(h, 1, 1)]
            if not wh: break
            u.steps = 1; u.temp = 0; u.loc = wh[0]; u.q = {'甲': '乙', '乙': '丙', '丙': '丙'}[u.q]
            u.a, u.d, u.m = VALUES[('中', u.q)]; pts -= 2; self.stats['中方重建'] += 1
        cand = [u for u in self.units.values() if u.side == 'C' and u.ground and len(u.loc) == 4 and u.loc.isdigit()
                and u.steps < u.max and not u.oos and (u.loc in TOWNS or any(n in TOWNS for n in nbrs(u.loc)))]
        cand.sort(key=lambda u: (u.steps - u.max, u.id))
        for u in cand:
            if pts <= 0: break
            if not self.stack_ok(u.loc, 1, 0): continue
            u.steps += 1; u.repl += 1; pts -= 1; self.stats['中方补充'] += 1
            if u.q == '甲' and u.repl >= u.max:
                u.q = '乙'; u.a, u.d, u.m = VALUES[('中', '乙')]; self.stats['甲级降乙'] += 1
        self.stats['中方补充浪费'] += pts
        if self.turn % 2 == 0:
            ezc = self.zoc('C')
            for army in ('11军', '2军'):
                us = [u for u in self.units.values() if u.side == 'J' and u.ground and u.army == army and len(u.loc) == 4
                      and u.steps < u.max and not u.oos and u.loc not in ezc]
                if us:
                    u = min(us, key=lambda x: x.steps - x.max); u.steps += 1; self.stats['日方补充'] += 1
                elif any(x.side == 'J' and x.army == army and len(x.loc) == 4 for x in self.units.values()):
                    self.stats['日方补充浪费'] += 1
