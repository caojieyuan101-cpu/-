"""把第4步地图草图里的线条换成六角格数据，供规则引擎使用。
公路、铁路：从格中心走到格中心 → 相邻两格之间“有路”。
河流、长江：沿格边画 → 记下被河流隔开的那一对格。
城镇：第4步 geo.py 的经纬度 → 所在格。
用法：python3 mapgraph.py → map_graph.json"""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'map', 'tools'))
sys.path.insert(0, os.path.join(ROOT, 'prototype', 'paper', 'tools'))
import geo
import make_map as M

R = 10 / math.sqrt(3); D = 10; CW = 1.5 * R; NC, NR = 40, 42
S, OX, OY = 1.95, 40, 76


def center(c, r): return (R + c * CW, D / 2 + r * D + (D / 2 if c % 2 else 0))


def hex_at(x, y):
    c0 = round((x - R) / CW); best = None
    for c in range(c0 - 1, c0 + 2):
        if not 0 <= c < NC: continue
        r0 = round((y - D / 2 - (D / 2 if c % 2 else 0)) / D)
        for r in range(r0 - 1, r0 + 2):
            if not 0 <= r < NR: continue
            cx, cy = center(c, r); d = (cx - x) ** 2 + (cy - y) ** 2
            if best is None or d < best[0]: best = (d, c, r)
    return best[1], best[2]


def hid(c, r): return '%02d%02d' % (c + 1, r + 1)


def nbrs(c, r):
    d = [(0, -1), (0, 1), (-1, 0), (-1, 1), (1, 0), (1, 1)] if c % 2 else [(0, -1), (0, 1), (-1, -1), (-1, 0), (1, -1), (1, 0)]
    return [(c + a, r + b) for a, b in d if 0 <= c + a < NC and 0 <= r + b < NR]


def px2geo(x, y): return ((x - OX) / S, (y - OY) / S)


def paths(group):
    out = []
    for d in re.findall(r"d='([^']*)'", M.group(group)):
        nums = [float(v) for v in re.findall(r'-?\d+\.?\d*', d)]
        out.append([px2geo(nums[i], nums[i + 1]) for i in range(0, len(nums) - 1, 2)])
    return out


def centre_edges(group):
    """路线经过的格子序列 → 相邻格之间的边。"""
    edges, seqs = set(), []
    for pts in paths(group):
        seq = []
        for i in range(len(pts)):
            a = pts[i]; b = pts[i + 1] if i + 1 < len(pts) else a
            for k in range(6):
                t = k / 6
                h = hex_at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
                if not seq or seq[-1] != h: seq.append(h)
        seqs.append([hid(*h) for h in seq])
        for p, q in zip(seq, seq[1:]):
            if q in nbrs(*p): edges.add(tuple(sorted((hid(*p), hid(*q)))))
            else: print('不相邻', group, hid(*p), hid(*q))
    return edges, seqs


def side_edges(group):
    """沿格边画的线：每一小段的中点落在两格之间。返回边和沿线的顺序。"""
    edges, order = [], []
    for pts in paths(group):
        for a, b in zip(pts, pts[1:]):
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            c0 = round((mx - R) / CW); cands = []
            for c in range(c0 - 2, c0 + 3):
                for r in range(-1, NR + 1):
                    cx, cy = center(c, r); cands.append(((cx - mx) ** 2 + (cy - my) ** 2, c, r))
            cands.sort(); (_, c1, r1), (_, c2, r2) = cands[0], cands[1]
            ins = lambda c, r: 0 <= c < NC and 0 <= r < NR
            if ins(c1, r1) and ins(c2, r2):
                e = tuple(sorted((hid(c1, r1), hid(c2, r2))))
                if e not in edges: edges.append(e); order.append((mx, my))
    return edges, order


def build():
    T = M.T
    terr = {hid(c, r): T[c * NR + r] for c in range(NC) for r in range(NR)}
    roads, road_seqs = centre_edges('roads')
    rails, rail_seqs = centre_edges('rail')
    rivers, _ = side_edges('rivers')
    yz, yz_pts = side_edges('yangtze')
    towns = {}
    for name, (lon, lat, kind) in geo.TOWNS.items():
        x, y = (lon - geo.LON0) * geo.KX, (geo.LAT0 - lat) * geo.KY
        towns[hid(*hex_at(x, y))] = [name, kind]
    towns['0721'] = ['武昌', 'W']   # 第8步胜利地点表：武昌0721（旧城镇表把武昌、汉阳算进同一格）
    # 铁路命名：按经过的城镇
    rail_names = {}
    byname = {v[0]: k for k, v in towns.items()}
    for seq in rail_seqs:
        s = set(seq)
        nm = ('平汉' if byname['信阳'] in s or byname['孝感'] in s or byname['广水'] in s else
              '粤汉' if byname['咸宁'] in s or byname['蒲圻'] in s else
              '南浔' if byname['德安'] in s or byname['南昌'] in s or byname['永修'] in s else
              '淮南')
        for p, q in zip(seq, seq[1:]): rail_names[','.join(sorted((p, q)))] = nm
    # 长江分段：阻塞线位置（草图像素）→ 几何坐标，按沿江顺序切开
    blocks = [((584 + 577) / 2, (599 + 587) / 2, '马当'), (507.5, 632, '湖口'), ((346 + 353) / 2, (609 + 596) / 2, '田家镇'),
              ((256 + 263) / 2, (492 + 479) / 2, '黄鄂')]
    cut = []
    for x, y, nm in blocks:
        gx, gy = px2geo(x, y)
        i = min(range(len(yz_pts)), key=lambda k: (yz_pts[k][0] - gx) ** 2 + (yz_pts[k][1] - gy) ** 2)
        cut.append((i, nm))
    cut.sort()
    seg_of = {}
    for i, e in enumerate(yz):
        seg_of[','.join(e)] = 1 + sum(1 for k, _ in cut if i > k)
    bank = {}
    for i, e in enumerate(yz):
        s = seg_of[','.join(e)]
        for h in e:
            if terr[h] != 'w': bank.setdefault(h, set()).add(s)
    return dict(terr=terr, roads=sorted(','.join(e) for e in roads), rails=rail_names,
                rivers=sorted(','.join(e) for e in rivers), yangtze=seg_of,
                bank={h: sorted(v) for h, v in bank.items()}, towns=towns, cuts=[[i, n] for i, n in cut])


if __name__ == '__main__':
    g = build()
    json.dump(g, open(os.path.join(HERE, 'map_graph.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    from collections import Counter
    print('公路边', len(g['roads']), '铁路边', len(g['rails']), Counter(g['rails'].values()))
    print('河流边', len(g['rivers']), '长江边', len(g['yangtze']), Counter(g['yangtze'].values()), '切点', g['cuts'])
    print('城镇', len(g['towns']))
    for h in ['3721', '3226', '2829', '1927', '1928', '1322', '2530', '0619', '0620', '0721']:
        print(h, g['towns'].get(h), '岸边段', g['bank'].get(h))
