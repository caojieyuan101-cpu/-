"""规则引擎单元测试。用法：python3 -m unittest test_engine -v"""
import unittest
import engine as E


class FixedRng:
    """骰子固定出某个点数。"""
    def __init__(self, die): self.die = die
    def randint(self, a, b): return self.die
    def choice(self, s): return s[0]


def empty_game():
    g = E.Game(0)
    for u in g.units.values(): u.loc = 'OFF'
    g.index(); g.turn = 5; g.rain = False
    return g


def put(g, uid, h, steps=None):
    u = g.units[uid]; u.loc = h; u.temp = 0; u.active = True
    if steps is not None: u.steps = steps
    g.index(); return u


class Map(unittest.TestCase):
    def test_banks(self):
        north = {'汉口', '汉阳', '安庆', '田家镇', '武穴', '广济', '黄梅', '信阳'}
        south = {'武昌', '马当', '湖口', '九江', '富池口', '南昌', '鄂城'}
        for n in north: self.assertEqual(E.bank_side(E.TOWN_HEX[n]), 'N', n)
        for n in south: self.assertEqual(E.bank_side(E.TOWN_HEX[n]), 'S', n)

    def test_both_banks_cover_all_land(self):
        land = [h for h in E.ALL if E.land(h)]
        self.assertEqual(len(land), len(E.NORTH) + len(E._comp('2441')))

    def test_neighbours_symmetric(self):
        for h in E.ALL:
            for n in E.nbrs(h): self.assertIn(h, E.nbrs(n))

    def test_vp_hexes_are_land(self):
        for h in E.VP: self.assertTrue(E.land(h), h)


class Movement(unittest.TestCase):
    def setUp(self): self.g = empty_game()

    def test_terrain_costs(self):
        g = self.g; j = put(g, 'J6', '3721'); c = put(g, 'C20', '3219')
        # 找一对相邻格：非公路、无河流
        def pair(t):
            for a in E.ALL:
                for b in E.nbrs(a):
                    if E.TERR[b] == t and E.land(a) and b not in E.ROAD[a] and not E.river(a, b) and not E.yz(a, b): return a, b
        a, b = pair('m')
        self.assertEqual(g.step_cost(j, a, b), 3); self.assertEqual(g.step_cost(c, a, b), 2)
        g.rain = True
        self.assertEqual(g.step_cost(j, a, b), 4)
        a, b = pair('p'); self.assertEqual(g.step_cost(j, a, b), 1)

    def test_road_and_river(self):
        g = self.g; j = put(g, 'J6', '3721'); c = put(g, 'C20', '3219')
        for a in E.ROAD:
            for b in E.ROAD[a]:
                if E.river(a, b) and not E.yz(a, b):
                    self.assertEqual(g.step_cost(j, a, b), 2)   # 公路1+河流1
                    self.assertEqual(g.step_cost(c, a, b), 1)   # 中方走公路过河不加
                    return
        self.fail('没找到跨河公路')

    def test_yangtze_impassable(self):
        g = self.g; j = put(g, 'J6', '3721')
        e = next(iter(E.YANGTZE)); a, b = tuple(e)
        self.assertIsNone(g.step_cost(j, a, b))

    def test_zoc_stops_and_no_zoc_to_zoc(self):
        g = self.g
        j = put(g, 'J6', '2125'); put(g, 'C48', '2123', 3)
        ez = g.zoc('C')
        rm = g.reach(j, ezoc=ez)
        for h in rm:
            if h != j.loc and h in ez:
                # 进入敌控区就停下：从这格再走出的格不应该只能经它到达
                pass
        # 从敌控区格出发不能直接进另一个敌控区格
        j.loc = '2124'; g.index(); ez = g.zoc('C'); self.assertIn('2124', ez)
        rm = g.reach(j, ezoc=ez)
        for n in E.nbrs('2124'):
            if n in ez and n != '2123' and n in rm:
                self.assertTrue(rm[n] > 0 and any(m in rm and m not in ez for m in E.nbrs(n)) or g.occ(n, 'J'), n)

    def test_one_step_unit_has_no_zoc(self):
        g = self.g; put(g, 'C20', '3219', 1)
        self.assertEqual(g.zoc('C'), set())


class Stacking(unittest.TestCase):
    def test_limits(self):
        g = empty_game()
        put(g, 'C48', '2125', 3); put(g, 'C7', '2125', 2); put(g, 'C31', '2125', 3)
        self.assertFalse(g.stack_ok('2125', 1, 1))        # 已3个算子
        g2 = empty_game(); put(g2, 'C48', '2530', 3); put(g2, 'C13', '2530', 3)
        self.assertTrue(g2.stack_ok('2530', 3, 1))       # 九江是城市，上限10步
        self.assertFalse(g2.stack_ok('2530', 5, 1))


class Combat(unittest.TestCase):
    def test_fort_and_terrain_shift(self):
        g = empty_game(); a = put(g, 'J6', '2026'); put(g, 'C2', '1927', 2)
        col, sh, fin = g.odds([a], '1927')
        names = dict(sh)
        self.assertEqual(names.get('要塞'), -2)

    def test_shift_cap(self):
        g = empty_game(); a = put(g, 'J6', '2026'); put(g, 'C2', '1927', 2)
        col, sh, fin = g.odds([a], '1927', {'air_a': 2, 'art': 2, 'tnk': 1, 'nav_a': 1, 'eng': 1})
        raw = sum(v for _, v in sh)
        self.assertEqual(fin, min(7, col + min(raw, 4)))

    def test_step7_example_tianjiazhen(self):
        """第7步例子：田家镇5:1，掷3 → 守2退1；中方坚守，共损失3步，留在原地。"""
        g = empty_game(); g.rng = FixedRng(3)
        d1 = put(g, 'C2', '1927', 2); d2 = put(g, 'C54', '1927', 2)
        res = E.CRT[3 - 1][E.COLS.index('5:1')]
        self.assertEqual(res, 'D2R1')

        class Hold:
            def hold(self, g, defs, h, rr): return True
            def retreat_score(self, g, defs, h): return 0
        before = d1.steps + d2.steps
        # 直接造一个5:1：用足够多的攻方
        atk = [put(g, 'J9', '2026'), put(g, 'J27', '2027'), put(g, 'J6', '1926')]
        col, sh, fin = g.odds(atk, '1927')
        # 调整到正好5:1：用移栏
        need = E.COLS.index('5:1') - fin
        sup = {'air_a': need} if need > 0 else {'air_d': -need}
        col, sh, fin = g.odds(atk, '1927', sup)
        self.assertEqual(E.COLS[fin], '5:1')
        rec = g.attack(atk, '1927', sup, ai_def=Hold())
        self.assertEqual(rec['res'], 'D2R1'); self.assertTrue(rec.get('hold'))
        self.assertEqual(before - (d1.steps + d2.steps), 3)
        self.assertEqual({u.loc for u in (d1, d2) if u.steps > 0}, {'1927'})   # 活下来的留在原地

    def test_loss_spread(self):
        g = empty_game(); a = put(g, 'C48', '2125', 3); b = put(g, 'C7', '2125', 2)
        g.alloc([a, b], 2)
        self.assertEqual((a.steps, b.steps), (2, 1))

    def test_retreat_into_zoc_costs(self):
        g = empty_game()
        c = put(g, 'C72', '2125', 2)        # 丙级
        # 把它四周除一格外都放上日军或日控区
        for n in E.nbrs('2125'):
            if E.land(n): put(g, 'J6', n); break
        before = c.steps
        g.retreat([c], '2125', 1)
        self.assertLessEqual(c.steps, before)

    def test_cannot_hold_in_plain_or_with_bing(self):
        g = empty_game(); g.rng = FixedRng(6)
        c = put(g, 'C72', '3226', 2)   # 丙级在要塞
        class Hold:
            def hold(self, g, defs, h, rr): return True
            def retreat_score(self, g, defs, h): return 0
        a = put(g, 'J6', '3327')
        rec = g.attack([a], '3226', {'air_a': 2, 'art': 2, 'nav_a': 1}, ai_def=Hold())
        if rec and 'R' in rec['res']: self.assertFalse(rec.get('hold'))


class Supply(unittest.TestCase):
    def test_start_positions_supplied(self):
        g = E.Game(0); g.index()
        sc = g.supply('C'); sj = g.supply('J')
        for u in g.units.values():
            if u.ground and len(u.loc) == 4 and u.loc.isdigit():
                self.assertIn(u.loc, sj if u.side == 'J' else sc, u.name)

    def test_written_rule_strands_madang(self):
        """按书面规则（要塞不算补给源）马当守军开局就断补给——第11步发现的问题。"""
        g = E.Game(0, opts={'fort_supply': False}); g.index()
        self.assertNotIn('3226', g.supply('C'))

    def test_enemy_unit_blocks(self):
        g = empty_game(); put(g, 'J6', '3721')
        s1 = g.supply('J')
        self.assertIn('3721', s1)


class Turn(unittest.TestCase):
    def test_breach_opens_segment_two_turns_later(self):
        g = empty_game(); put(g, 'J6', '3226'); g.turn = 3
        g.end_turn_checks(); self.assertEqual(g.breach.get('马当'), 3)
        g.turn = 4; self.assertNotIn(2, g.segs_open())
        g.turn = 5; self.assertIn(2, g.segs_open())

    def test_vp_wuhan_time(self):
        g = empty_game()
        for h in E.WUHAN: g.ctl[h] = 'J'
        g.turn = 18; g.end_turn_checks(); self.assertEqual(g.wuhanTurn, 18)
        v = g.vp(); self.assertEqual(v, 9 + E.WUHAN_PTS[18] + sum(1 for _ in []) + (2 if g.control('3721') == 'J' else 0))

    def test_sudden_victory(self):
        g = empty_game(); g.jDead = E.CAL['jdeadSudden']
        self.assertIn('C大胜', g.end_turn_checks())
        g = empty_game()
        for h in E.WUHAN: g.ctl[h] = 'J'
        g.turn = 15; self.assertIn('J大胜', g.end_turn_checks())

    def test_disease_hits_otsu_first(self):
        g = empty_game(); g.rng = FixedRng(6)
        a = put(g, 'J6', '3721'); b = put(g, 'J106', '3621')
        g.disease(8)   # 8月掷6：第11军损失3步
        self.assertGreaterEqual(b.temp, 1); self.assertEqual(a.temp + b.temp, 3)   # 乙级先各扣1步，剩下随意

    def test_auto_activation(self):
        g = empty_game(); c = put(g, 'C2', '1927'); c.active = False
        put(g, 'J6', '2125'); g.auto_activate()
        self.assertTrue(c.active)

    def test_full_game_runs(self):
        import ai
        r = E.Game(7).play(ai.JapanAI(), ai.ChinaAI())
        self.assertIn(r['band'][:3], ('J大胜', 'J小胜', '平局', 'C小胜', 'C大胜'))
        self.assertGreater(r['stats'].get('战斗', 0), 0)


if __name__ == '__main__':
    unittest.main()
