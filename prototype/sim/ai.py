"""自动对局用的双方简易AI。

不求下得好，只求像一个按常理下棋的玩家：日方沿历史进攻轴线推进，够比例才打；
中方守下一个要点，能反应就补强受威胁的格，比例好才反击。
参数 style 用来做变体对比（积极/保守）。
"""
import engine as E
from engine import dist, nbrs, land, yz, TERR, CITY, FORT, VP, WUHAN, ROAD, RAIL, BANK, TOWNS

AXES = {
    '江北': ['3721', '3219', '2821', '2725', '2526', '2125', '1927', '1825', '1722', '1217', '0717', '0619'],
    '江南': ['3226', '3128', '2829', '2530', '2230', '1829', '1628', '1425', '1322', '0721'],
    '南浔': ['2530', '2333', '2334', '2337', '2441'],
    '北路': ['3906', '3107', '2406', '2307', '1907', '1710', '1413', '0717', '0619'],
    '信阳': ['2202', '1503', '0902', '0402', '0308', '0216', '0619'],
}
ASSIGN = {'JHATA': '江南', 'J6': '江北', 'J116': None, 'J106': '南浔', 'J101': '南浔', 'J9': '江南', 'J27': '江南',
          'J18': '江南', 'J15': '江北', 'J10': '北路', 'J13': '信阳', 'J16': '信阳', 'J3': '北路'}
ATT_MIN = 4      # 3:1
ATT_MIN_OBJ = 4  # 3:1（测试结果：2:1打要点得不偿失）


def on_map(u): return len(u.loc) == 4 and u.loc.isdigit()


class JapanAI:
    def __init__(self, style='normal', reserves='auto'):
        self.style = style; self.reserves_policy = reserves
        self.att_min = 3 if style == 'bold' else ATT_MIN
        self.att_obj = {'bold': 3}.get(style, ATT_MIN_OBJ)

    def setup(self, g):
        g.units['SART1'].follow = 'J6'; g.units['SENG1'].follow = 'JHATA'
        g.fleets = 2

    def army_order(self, g, armies): return armies

    # ---- 预备 ----
    def reserves(self, g):
        t = g.turn; p = self.reserves_policy
        def release(uid, key):
            u = g.units[uid]
            if u.loc == 'RES': u.loc = 'D'; g.res[key] = True; g.stats['调用' + u.name] += 1
        if p == 'all':
            if 9 <= t <= 14: release('J18', 'r18')
            if t >= 9: release('J15', 'r15')
            if t >= 5 and not g.res['r116']: g.res['r116'] = True
        elif p == 'auto':
            late = t >= 11 and '田家镇' not in g.breach
            if late and t <= 14: release('J18', 'r18')
            if late: release('J15', 'r15')

    def objective(self, g, u):
        ax = ASSIGN.get(u.id)
        if u.id == 'J116' and not g.res['r116']: return '3721'
        if ax is None: ax = '江北'
        for h in AXES[ax]:
            if g.control(h) != 'J' or g.occ(h, 'C'): return h
        # 本轴线打完：去最近的未拿下的三镇/胜利点
        left = [h for h in list(WUHAN) + list(VP) if g.control(h) != 'J']
        return min(left, key=lambda h: dist(u.loc, h)) if left else u.loc

    # ---- 移动 ----
    def move(self, g, army):
        g.index()
        sup = g.supply('J'); ez = g.zoc('C')
        units = [u for u in g.units.values() if u.side == 'J' and u.ground and u.army == army and not u.moved]
        # 地图外入场
        for u in units:
            if u.loc == 'C':
                for h in ['3906', '4005', '4006', '4007']:
                    if g.stack_ok(h, u.steps, 1) and not g.occ(h, 'C'): u.loc = h; break
            elif u.loc == 'D':
                self.river(g, u)
        g.index()
        for u in units:
            if on_map(u) and not u.moved and (u.id != 'J116' or g.res['r116']):
                obj = self.objective(g, u)
                if E.bank_side(obj) != E.bank_side(u.loc) and BANK.get(u.loc, set()) & g.segs_open():
                    self.river(g, u)
        g.index(); ez = g.zoc('C')
        units = [u for u in units if on_map(u) and not u.moved]
        units.sort(key=lambda u: dist(u.loc, self.objective(g, u)))
        self.targets = {}
        for u in units:
            if u.id == 'J116' and not g.res['r116']:
                continue
            obj = self.objective(g, u)
            rm = g.reach(u, ezoc=ez)
            tgt = self.target(g, u, obj, rm)
            self.targets[u.id] = tgt
            best, bs = u.loc, self.score(g, u, u.loc, tgt, sup)
            for h, c in rm.items():
                if h == u.loc or not g.stack_ok(h, u.steps, 1): continue
                s = self.score(g, u, h, tgt, sup) + c * 0.01
                if s < bs: best, bs = h, s
            if best != u.loc:
                g.move(u, best); ez = g.zoc('C')
        self.move_support(g, army)

    def target(self, g, u, obj, rm):
        """挡在通往目标路上、本回合能贴上去的中方格（含目标本身）；没有就是目标。"""
        d0 = dist(u.loc, obj); best = None
        for h, l in g._idx.items():
            if not l or l[0].side != 'C': continue
            dh = dist(u.loc, h)
            if dh > 5 or dist(h, obj) >= d0 and h != obj: continue
            if not any(n in rm and not yz(n, h) and g.stack_ok(n, u.steps, 1) for n in nbrs(h)) and h not in nbrs(u.loc): continue
            k = dh + dist(h, obj) + (0 if h == obj else 1)
            if best is None or k < best[0]: best = (k, h)
        return best[1] if best else obj

    def score(self, g, u, h, tgt, sup):
        s = E.land_dist(h, tgt) * 10
        if g.occ(tgt, 'C') and dist(h, tgt) == 1:
            s = 0 if not yz(h, tgt) else 15
            # 已有别的日军贴着同一个目标的格不如新开一格（凑3格以上右1）
            if not g.occ(h, 'J'): s -= 1
        if h not in sup: s += 25
        # 风险：中方能从相邻格以2:1以上打过来
        foes = sum(x.eff * x.a for n in nbrs(h) for x in g.occ(n, 'C') if not yz(h, n))
        mine = sum(x.eff * x.d for x in g.occ(h, 'J') if x is not u) + u.eff * u.d
        if foes >= 2 * mine: s += 12
        return s

    def river(self, g, u):
        if g.river_cap < u.steps: return
        opened = g.segs_open()
        obj = self.objective(g, u)
        cands = []
        side = E.bank_side(obj)
        for h, segs in BANK.items():
            if not (segs & opened) or g.occ(h, 'C') or not g.stack_ok(h, u.steps, 1): continue
            if E.bank_side(h) != side: continue
            ctl = g.control(h)
            if ctl != 'J' and g.fleets <= 0: continue
            cands.append((dist(h, obj) + (0 if ctl == 'J' else 1), h))
        if not cands: return
        cands.sort(); h = cands[0][1]
        landed = g.control(h) != 'J'
        frm = u.loc
        u.loc = h; g.index(); u.moved = True; u.landed = landed
        g.ctl[h] = 'J'; g.river_cap -= u.steps; g.stats['江上运输步'] += u.steps
        if landed: g.stats['登陆'] += 1
        for s in g.units.values():
            if s.side == 'J' and not s.ground and ((s.loc == 'D' and s.follow is None) or (s.follow == u.id and s.loc == frm)):
                s.loc = h; s.follow = u.id
        g.auto_activate(); g.check_events()

    def move_support(self, g, army):
        # 支援标记跟着本军最需要的师团（离目标最近的那一个）
        for s in g.units.values():
            if s.side != 'J' or s.ground or s.army != army or s.used: continue
            if s.loc == 'C':
                tgt = [u for u in g.units.values() if u.side == 'J' and u.ground and u.army == army and on_map(u)]
                if tgt:
                    u = min(tgt, key=lambda x: dist(x.loc, '3906')); s.loc = u.loc; s.follow = u.id
            f = g.units.get(s.follow) if s.follow else None
            if f is None or not on_map(f):
                cand = [u for u in g.units.values() if u.side == 'J' and u.ground and u.army == army and on_map(u)]
                if cand and on_map(s):
                    u = min(cand, key=lambda x: dist(x.loc, s.loc)); s.follow = u.id
                    if dist(u.loc, s.loc) <= 3: s.loc = u.loc
            elif s.loc != f.loc and on_map(s) and dist(s.loc, f.loc) <= 3:
                s.loc = f.loc

    # ---- 战斗 ----
    def combat(self, g, army):
        while True:
            g.index()
            mine = [u for u in g.units.values() if u.side == 'J' and u.ground and u.army == army and on_map(u) and not u.fought]
            if not mine: return
            tg = {}
            for u in mine:
                for n in nbrs(u.loc):
                    if g.occ(n, 'C') and not yz(u.loc, n): tg.setdefault(n, []).append(u)
            best = None
            for h, att in tg.items():
                sup = self.support(g, att, h, army)
                col, sh, fin = g.odds(att, h, sup)
                key = h in VP or h in FORT or any(h == self.objective(g, u) or h == getattr(self, 'targets', {}).get(u.id) for u in att)
                need = self.att_obj if key else self.att_min
                if fin >= need:
                    sc = fin + (2 if key else 0)
                    if best is None or sc > best[0]: best = (sc, h, att, sup)
            if not best: return
            _, h, att, sup = best
            self.spend(g, att, h, sup)
            sup['air_d'] = g.aiC.def_air(g, h)
            sup['nav_d'] = 0
            g.attack(att, h, sup, ai_def=g.aiC, ai_att=self)
            for u in att: u.fought = True

    def support(self, g, att, h, army):
        sup = {}
        mtn = TERR[h] == 'm'
        air = min(g.air['J'], 1 if mtn else 2)
        if air: sup['air_a'] = air
        locs = {u.loc for u in att}
        mk = [s for s in g.units.values() if s.side == 'J' and not s.ground and s.loc in locs and not s.used]
        art = [s for s in mk if s.kind == 'ART' and not (TERR[s.loc] == 'm' and not ROAD[s.loc])][:2]
        if art: sup['art'] = len(art)
        tnk = [s for s in mk if s.kind == 'TNK' and h not in CITY and ((TERR[h] == 'p' and TERR[s.loc] == 'p') or h in ROAD[s.loc])][:1]
        if tnk: sup['tnk'] = 1
        if any(s.kind == 'ENG' for s in mk): sup['eng'] = 1
        if h in BANK and BANK[h] & g.segs_open() and g.fleets_free > 0: sup['nav_a'] = 1
        sup['_mk'] = art + tnk + [s for s in mk if s.kind == 'ENG'][:1]
        return sup

    def spend(self, g, att, h, sup):
        g.air['J'] -= sup.get('air_a', 0)
        if sup.get('nav_a'): g.fleets_free -= 1
        for s in sup.pop('_mk', []): s.used = True

    def advance(self, g, att, h):
        att = [u for u in att if not u.oos]
        att.sort(key=lambda u: -u.eff)
        return att[:1] if not (h in VP or h in FORT) else att[:2]

    def hold(self, g, defs, h, rr): return False

    def retreat_score(self, g, defs, h):
        return min(dist(h, s) for s in ('3721', '3906')) * 0.1

    def def_air(self, g, h):
        a = min(g.air['J'], 1 if TERR[h] == 'm' else 2)
        g.air['J'] -= a; return a


class ChinaAI:
    def __init__(self, style='normal'):
        self.style = style
        self.att_min = {'bold': 2, 'cautious': 4, 'nocounter': 99}.get(style, 3)
        self.reach_d = 10

    def setup(self, g): pass

    def threats(self, g):
        """日方各轴线前方的下两个中方要点，加上受威胁的胜利点。"""
        pts = {}
        jh = [h for h, l in g._idx.items() if l and l[0].side == 'J']
        for ax, lst in AXES.items():
            k = 0
            for h in lst:
                if g.control(h) == 'J' and not g.occ(h, 'C'): continue
                if not jh or min(dist(h, j) for j in jh) > 10: break
                w = 3 if (h in FORT or h in VP) else 1
                pts[h] = max(pts.get(h, 0), w * (2 - k)); k += 1
                if k == 2: break
        for h in list(VP):
            if g.control(h) == 'C' and jh and min(dist(h, j) for j in jh) <= 6:
                pts[h] = max(pts.get(h, 0), VP[h])
        return pts

    def activate(self, g, n):
        g.index()
        jh = [h for h, l in g._idx.items() if l and l[0].side == 'J']
        cand = [u for u in g.units.values() if u.side == 'C' and u.ground and not u.active and on_map(u)]
        cand.sort(key=lambda u: min((dist(u.loc, j) for j in jh), default=99))
        used = 0
        for u in cand:
            c = 2 if u.group in (3, 9) else 1
            if used + c > n: continue
            u.active = True; used += c; g.stats['调令使用'] += c
        g.stats['调令浪费'] += n - used

    def react(self, g):
        if self.style == 'static': return
        g.index(); ez = g.zoc('J')
        thr = self.threats(g)
        hot = []
        for h, l in g._idx.items():
            if l and l[0].side == 'C' and any(g.occ(n, 'J') for n in nbrs(h) if not yz(h, n)):
                w = thr.get(h, 0) + (3 if h in FORT or h in VP else 0)
                hot.append((-w, sum(u.steps for u in l), h))
        hot.sort()
        sup = g.supply('C')
        avail = [u for u in g.units.values() if u.side == 'C' and u.ground and u.active and on_map(u) and not u.reacted
                 and not u.moved and u.loc not in ez and u.loc in sup and u.eff >= 1]
        n = 0
        for _, _, h in hot:
            if n >= 2: break
            for u in sorted(avail, key=lambda x: dist(x.loc, h)):
                if u.reacted or dist(u.loc, h) > 3: continue
                if not g.stack_ok(h, u.steps, 1): break
                rm = g.reach(u, mp=3, react=True, ezoc=ez)
                if h in rm:
                    g.move(u, h, how='react'); u.reacted = True; n += 1; g.stats['反应'] += 1
                    break
            ez = g.zoc('J')

    def move(self, g):
        if self.style == 'static': return
        g.index()
        thr = self.threats(g)
        ez = g.zoc('J'); sup = g.supply('C')
        jh = [h for h, l in g._idx.items() if l and l[0].side == 'J']
        units = [u for u in g.units.values() if u.side == 'C' and u.ground and u.active and on_map(u)
                 and not u.reacted and not u.moved]
        def need(h):
            return max(0, (8 if h not in CITY and h not in FORT else 10) - sum(x.steps for x in g.occ(h, 'C'))) * thr.get(h, 0)
        # 已在要点或贴着日军的单位留下
        free = []
        for u in units:
            if u.loc in thr: continue
            if u.loc in ez: continue
            free.append(u)
        free.sort(key=lambda u: min((dist(u.loc, j) for j in jh), default=99))
        rail_left = g.rail_cap
        for u in free:
            if not thr: break
            near = [h for h in thr if dist(u.loc, h) <= self.reach_d]
            if not near: continue
            pts = sorted(near, key=lambda h: -need(h) / (1 + dist(u.loc, h)))
            tgt = pts[0]
            if need(tgt) <= 0: continue
            rm = g.reach(u, ezoc=ez)
            if tgt in rm and g.stack_ok(tgt, u.steps, 1):
                g.move(u, tgt); ez = g.zoc('J'); continue
            # 铁路
            if rail_left >= u.steps and u.loc in RAIL:
                r = self.rail_reach(g, u, ez)
                good = [h for h in r if g.stack_ok(h, u.steps, 1)]
                if good:
                    h = min(good, key=lambda x: dist(x, tgt))
                    if dist(h, tgt) + 2 < dist(u.loc, tgt):
                        g.move(u, h, how='rail'); rail_left -= u.steps; g.stats['铁路运输步'] += u.steps; continue
            opts = [(E.land_dist(h, tgt) * 10 + (0 if h in sup else 30) + c * 0.01, h) for h, c in rm.items() if g.stack_ok(h, u.steps, 1)]
            if opts:
                h = min(opts)[1]
                if h != u.loc: g.move(u, h); ez = g.zoc('J')

    def rail_reach(self, g, u, ez):
        seen = {u.loc}; st = [u.loc]
        while st:
            x = st.pop()
            for y in RAIL[x]:
                if y in seen or g.occ(y, 'J') or y in ez: continue
                seen.add(y); st.append(y)
        seen.discard(u.loc); return seen

    def combat(self, g):
        if self.style == 'static': return
        while True:
            g.index()
            mine = [u for u in g.units.values() if u.side == 'C' and u.ground and u.active and on_map(u)
                    and not u.fought and not u.reacted]
            tg = {}
            for u in mine:
                for n in nbrs(u.loc):
                    if g.occ(n, 'J') and not yz(u.loc, n): tg.setdefault(n, []).append(u)
            best = None
            for h, att in tg.items():
                sup = {'air_a': min(g.air['C'], 1 if TERR[h] == 'm' else 2)}
                col, sh, fin = g.odds(att, h, sup)
                if fin >= self.att_min:
                    if best is None or fin > best[0]: best = (fin, h, att, sup)
            if not best: return
            _, h, att, sup = best
            g.air['C'] -= sup['air_a']
            sup['air_d'] = g.aiJ.def_air(g, h)
            g.attack(att, h, sup, ai_def=g.aiJ, ai_att=self)
            g.stats['中方进攻'] += 1

    def def_air(self, g, h):
        if h in FORT or h in VP or h in WUHAN:
            a = min(g.air['C'], 1 if TERR[h] == 'm' else 2); g.air['C'] -= a; return a
        return 0

    def hold(self, g, defs, h, rr):
        if not (h in FORT or h in VP): return False
        return sum(u.steps for u in defs) > rr + 1

    def advance(self, g, att, h):
        return []   # 中方守势，不推进

    def retreat_score(self, g, defs, h):
        s = dist(h, '0619') * 0.1
        if g.occ(h, 'C'): s -= 1
        return s
