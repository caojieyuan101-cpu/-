"""把地形画成写实手绘风格的底图（栅格），再由 make_map.py 叠上格网、河流、道路、地名等矢量图层。

风格：浅黄绿的平原、靠水处偏青；丘陵、山地按格子画成一圈圈等高线台地，深色描边、西北受光；
林地画成点状树丛；平原上有淡淡的田块；湖沼画草丛符号；水面浅蓝、岸线加深。
数据全部来自已有地图：地形（第4步地形字符串）决定等高线的位置，丘陵/山地边界与规则地形完全一致；
山地内部再分高低两三层（按第4步统计的等高线密度），林地按第4步统计的美国陆军地图绿色比例。
这两项只是美术，不影响规则。

用法：python3 paint_terrain.py  →  ../build/terrain.jpg（地图区，每毫米 PPM 个像素）
"""
import json, math, os
import numpy as np
import cv2
import make_map as M

PPM = 6                                   # 每毫米像素
HERE = os.path.dirname(os.path.abspath(__file__))
# STYLE=staff：电子版用的“作战参谋地图”风格（纸色更暖、饱和度更低、树林改淡色底纹加稀疏墨点、长江加宽）
STAFF = os.environ.get('STYLE') == 'staff'
OUT = os.path.join(HERE, '..', 'build', 'terrain_staff.jpg' if STAFF else 'terrain.jpg')
REL = json.load(open(os.path.join(M.ROOT, 'map', 'data', 'hex_relief.json'), encoding='utf-8'))['hex']
NC, NR, R, D, CW, U = M.NC, M.NR, M.R, M.D, M.CW, M.UNIT
W = int(math.ceil(M.MAP_W * PPM)); H = int(math.ceil(M.MAP_H * PPM))
HEX = D * U * PPM                         # 一格对边距离（像素）
rng = np.random.default_rng(1938)


def hexc(c, r):  # 地图区内像素坐标
    return ((R + c * CW) * U * PPM, (D / 2 + r * D + (D / 2 if c % 2 else 0)) * U * PPM)


def hexpoly(c, r, grow=0.8):
    x, y = hexc(c, r); rr = R * U * PPM + grow
    return np.array([[x + rr * math.cos(math.radians(a)), y + rr * math.sin(math.radians(a))] for a in range(0, 360, 60)], np.int32)


def hexes_mask(pred):
    m = np.zeros((H, W), np.uint8)
    for c in range(NC):
        for r in range(NR):
            if pred(c, r): cv2.fillPoly(m, [hexpoly(c, r)], 1)
    return m.astype(np.float32)


def blur(a, s):
    k = int(s * 3) * 2 + 1
    return cv2.GaussianBlur(a, (k, k), s)


def smooth(mask, s):  # 格子形状圆角化，阈值0.5保证边界仍在格边上
    return blur(mask, s)


def edge(soft, w=1.2):  # 软边缘 → 0..1 覆盖率
    return np.clip((soft - 0.5) * (1.0 / max(w * 0.02, 1e-3)) + 0.5, 0, 1)


def noise(scale, octaves=3, seed=0):
    g = np.random.default_rng(seed); out = np.zeros((H, W), np.float32); amp = 1.0; tot = 0
    for o in range(octaves):
        s = scale / (2 ** o)
        sw, sh = max(2, int(W / s) + 2), max(2, int(H / s) + 2)
        out += amp * cv2.resize(g.random((sh, sw)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
        tot += amp; amp *= 0.5
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def col(hx): return np.array([int(hx[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def widget_paths(anchor):
    import re
    out = []
    for d in re.findall(r"d='([^']*)'", M.group(anchor)):
        nums = [float(v) for v in re.findall(r'-?\d+\.?\d*', d)]
        out.append(np.array([[(nums[i] - M.WOX) * M.K * PPM, (nums[i + 1] - M.WOY) * M.K * PPM] for i in range(0, len(nums) - 1, 2)], np.int32))
    return out


def main():
    T = M.T
    terr = lambda c, r: T[c * NR + r]
    rel = lambda c, r: REL['%02d%02d' % (c + 1, r + 1)]['relief']
    grn = lambda c, r: REL['%02d%02d' % (c + 1, r + 1)]['green']

    def level(c, r):
        t = terr(c, r)
        if t == 'h': return 1
        if t == 'm': return 2 + (rel(c, r) > 0.088) + (rel(c, r) > 0.115)
        return 0
    LV = {(c, r): level(c, r) for c in range(NC) for r in range(NR)}

    s0 = HEX * 0.085
    soft = {}
    for L in (1, 2, 3, 4):
        m = hexes_mask(lambda c, r: LV[(c, r)] >= L)
        if L >= 3:   # 山地内部的高层只是美术：向内收一点，看起来是一圈圈台地
            m = cv2.erode(m, np.ones((int(HEX * 0.16 * (L - 2)) | 1,) * 2, np.uint8))
        soft[L] = smooth(m, s0 * (1 + 0.25 * (L - 1)))
    water_soft = smooth(hexes_mask(lambda c, r: terr(c, r) == 'w'), s0)
    marsh_soft = smooth(hexes_mask(lambda c, r: terr(c, r) == 's'), s0 * 1.4)

    # 长江、河流也画进底图（矢量线条另外叠在上面）
    lines = np.zeros((H, W), np.uint8)
    for p in widget_paths('yangtze'): cv2.polylines(lines, [p], False, 255, int(PPM * (3.4 if STAFF else 2.6)), cv2.LINE_AA)
    for p in widget_paths('rivers'): cv2.polylines(lines, [p], False, 160, int(PPM * 0.9), cv2.LINE_AA)
    linef = lines.astype(np.float32) / 255
    wet_src = np.maximum(edge(water_soft), linef)
    dist = cv2.distanceTransform((wet_src < 0.3).astype(np.uint8), cv2.DIST_L2, 5)
    wet = np.exp(-dist / (HEX * 0.7))

    n1, n2, n3 = noise(HEX * 4, 4, 1), noise(HEX * 0.9, 3, 2), noise(HEX * 0.18, 2, 3)

    # ---- 平原底色：干处浅黄绿，近水青绿
    dry, wetc = (col('#e6dcb6'), col('#cdd6b0')) if STAFF else (col('#cfe0a4'), col('#9fcbb2'))
    t = np.clip(wet * 0.85 + (n1 - 0.5) * 0.45, 0, 1)[..., None]
    img = dry * (1 - t) + wetc * t
    # 田块：平原上大小不一的淡色块
    small = (W // 4, H // 4)
    seeds = rng.random((2600, 2)) * np.array(small)
    from scipy.spatial import cKDTree
    yy, xx = np.mgrid[0:small[1], 0:small[0]]
    _, lab = cKDTree(seeds).query(np.c_[xx.ravel(), yy.ravel()])
    lab = lab.reshape(small[1], small[0])
    tint = rng.random(len(seeds)).astype(np.float32)
    f = cv2.resize(tint[lab].astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST)
    fields = (f > 0.55).astype(np.float32) * (0.5 + 0.5 * (f - 0.55) / 0.45)
    fields *= (1 - wet * 0.6)
    img = img * (1 - 0.3 * fields[..., None]) + col('#efe7c8' if STAFF else '#eef0c4') * (0.3 * fields[..., None])

    # ---- 林地底色（按每格绿色比例，连成片）
    dens = np.zeros((H, W), np.float32)
    for c in range(NC):
        for r in range(NR):
            g = grn(c, r)
            if g > 0.06 and terr(c, r) != 'w': cv2.fillPoly(dens, [hexpoly(c, r)], float(min(1, (g - 0.06) / 0.35)))
    dens = blur(dens, HEX * 0.45) * (0.55 + 0.9 * n2)
    dens = np.clip(dens, 0, 1)

    # ---- 等高线台地
    LC = {1: col('#ddd09c'), 2: col('#cfb07a'), 3: col('#b98e5c'), 4: col('#9a6c45')} if STAFF else {1: col('#e3e2aa'), 2: col('#dcc088'), 3: col('#c99a65'), 4: col('#ab7148')}
    for L in (1, 2, 3, 4):
        a = edge(soft[L])[..., None]
        base = LC[L] * (0.92 + 0.16 * n1[..., None])
        img = img * (1 - a) + base * a
    # 林地压暗成绿
    fc = col('#93a57c' if STAFF else '#7fa86e'); fa = 0.42 if STAFF else 0.55
    img = img * (1 - fa * dens[..., None]) + fc * (fa * dens[..., None])

    # ---- 湖沼
    am = edge(marsh_soft)[..., None]
    img = img * (1 - 0.75 * am) + col('#b3c4a6' if STAFF else '#9fc7b0') * (0.75 * am)

    # ---- 受光：大尺度起伏 + 台地边缘的斜面
    hgt = sum(edge(soft[L]) for L in (1, 2, 3, 4)) - 0.6 * edge(water_soft)
    shade = np.zeros((H, W), np.float32)
    for s, k in ((HEX * 0.5, 0.22), (HEX * 0.05, 0.42)):
        hb = blur(hgt, s)
        gx = cv2.Sobel(hb, cv2.CV_32F, 1, 0, ksize=3); gy = cv2.Sobel(hb, cv2.CV_32F, 0, 1, ksize=3)
        shade += k * (-(gx + gy) / math.sqrt(2)) * (s / 2)
    shade = np.clip(shade, -0.22, 0.18)
    img = img * (1 + shade[..., None])

    # ---- 等高线描边（丘陵、山地边界加重，正好是规则地形的边界）
    for L, (cc, w, al) in {1: ('#6f5f3a', 1.8, 0.8), 2: ('#6a4a2b', 2.2, 0.85), 3: ('#5b3b22', 1.6, 0.7), 4: ('#4d2f1b', 1.6, 0.75)}.items():
        b = (edge(soft[L]) > 0.5).astype(np.uint8)
        ln = cv2.morphologyEx(b, cv2.MORPH_GRADIENT, np.ones((int(w * PPM / 3) | 1,) * 2, np.uint8)).astype(np.float32)
        ln = blur(ln, 0.7) * al
        img = img * (1 - ln[..., None]) + col(cc) * ln[..., None]
    # 台地内侧一圈浅色细线（西北受光一侧更亮）
    for L in (1, 2, 3, 4):
        b = (edge(soft[L]) > 0.5).astype(np.uint8)
        inner = cv2.erode(b, np.ones((int(PPM * 1.3) | 1,) * 2, np.uint8))
        ln = cv2.morphologyEx(inner, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32)
        ln = blur(ln, 0.6) * 0.45
        img = img * (1 - ln[..., None]) + col('#fbf5d8') * ln[..., None]
    # 台地内侧东南边的阴影带（像晕渲）
    for L in (1, 2, 3, 4):
        b = (edge(soft[L]) > 0.5).astype(np.uint8)
        d = cv2.distanceTransform(b, cv2.DIST_L2, 5)
        rim = np.exp(-d / (HEX * 0.05)) * b
        dirm = np.clip(blur(-(cv2.Sobel(blur(b.astype(np.float32), 3), cv2.CV_32F, 1, 0) + cv2.Sobel(blur(b.astype(np.float32), 3), cv2.CV_32F, 0, 1)), 4) * 4, -1, 1)
        img = img * (1 - 0.18 * (rim * np.clip(-dirm, 0, 1))[..., None])

    # ---- 水面
    aw = np.maximum(edge(water_soft), linef)
    dw = cv2.distanceTransform((aw > 0.5).astype(np.uint8), cv2.DIST_L2, 5)
    deep = np.clip(dw / (HEX * 0.6), 0, 1)[..., None]
    wcol = (col('#a9c3cc') * (1 - deep) + col('#6f97ad') * deep) if STAFF else (col('#9fcbe0') * (1 - deep) + col('#6fa8cb') * deep)
    img = img * (1 - aw[..., None]) + wcol * aw[..., None]
    shore = cv2.morphologyEx((aw > 0.5).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32)
    shore = blur(shore, 0.8) * 0.8
    img = img * (1 - shore[..., None]) + col('#2e5e8c' if STAFF else '#3f78a3') * shore[..., None]

    # 纸面颗粒
    img *= (0.97 + 0.06 * n3[..., None])
    if STAFF:   # 旧纸：更粗的纸纹和一点点泛黄斑
        n4 = noise(HEX * 0.05, 2, 11); n5 = noise(HEX * 6, 3, 12)
        img *= (0.96 + 0.07 * n4[..., None]); img = img * (1 - 0.06 * n5[..., None]) + col('#d9c79a') * (0.06 * n5[..., None])
    out = np.clip(img * 255, 0, 255).astype(np.uint8)[..., ::-1].copy()   # BGR

    # ---- 树丛（点状）
    nb = noise(HEX * 0.35, 2, 7)
    water_b = aw > 0.3
    pts = []
    tree_d = np.clip(dens * 1.25, 0, 1)
    N = int(W * H / (PPM * PPM * 1.15))          # 候选点：约每1.15平方毫米一个
    xs = rng.random(N) * (W - 1); ys = rng.random(N) * (H - 1)
    xi, yi = xs.astype(int), ys.astype(int)
    td = tree_d[yi, xi]; cl = nb[yi, xi]
    keep = (td > 0.08) & (cl > 0.7 - 0.45 * td) & (rng.random(N) < td * (0.55 if STAFF else 1.4)) & ~water_b[yi, xi]
    pts = list(zip(xs[keep], ys[keep]))
    pts.sort(key=lambda q: q[1])
    for x, y in pts:
        rad = rng.uniform(2.6, 4.2) * PPM / 6
        cx, cy = int(x * 4), int(y * 4)
        if STAFF:   # 墨点小树：一个小圆圈加短竖线
            r4 = int(4 * rad * 0.55)
            cv2.circle(out, (cx, cy), r4, (70, 98, 74), max(1, int(PPM / 3)), cv2.LINE_AA, 2)
            cv2.line(out, (cx, cy + r4), (cx, cy + int(r4 * 1.9)), (60, 80, 62), max(1, int(PPM / 3)), cv2.LINE_AA, 2)
            continue
        cv2.circle(out, (cx + int(4 * rad * 0.6), cy + int(4 * rad * 0.6)), int(4 * rad), (40, 62, 38), -1, cv2.LINE_AA, 2)
        cv2.circle(out, (cx, cy), int(4 * rad), (46, 96, 58), -1, cv2.LINE_AA, 2)
        cv2.circle(out, (cx - int(4 * rad * 0.35), cy - int(4 * rad * 0.35)), int(4 * rad * 0.45), (80, 150, 108), -1, cv2.LINE_AA, 2)

    # ---- 湖沼草丛
    for c in range(NC):
        for r in range(NR):
            if terr(c, r) != 's': continue
            x0, y0 = hexc(c, r)
            for i in range(9):
                x = x0 + rng.uniform(-0.4, 0.4) * HEX; y = y0 + rng.uniform(-0.38, 0.38) * HEX
                xi, yi = int(x), int(y)
                if not (0 <= xi < W and 0 <= yi < H) or water_b[yi, xi]: continue
                s = PPM * 0.9
                cv2.line(out, (int(x - s), int(y)), (int(x + s), int(y)), (128, 143, 93), 1, cv2.LINE_AA)
                for dx in (-0.6, 0, 0.6):
                    cv2.line(out, (int(x + dx * s), int(y)), (int(x + dx * s * 1.4), int(y - s * (1.1 if dx == 0 else 0.8))), (110, 130, 80), 1, cv2.LINE_AA)

    # ---- 城镇：街区小方块
    towns = json.load(open(os.path.join(M.ROOT, 'prototype', 'sim', 'map_graph.json'), encoding='utf-8'))['towns']
    for h, (name, kind) in towns.items():
        c, r = int(h[:2]) - 1, int(h[2:]) - 1
        x0, y0 = hexc(c, r)
        big = kind in 'WC'
        n = 26 if big else 7; spread = HEX * (0.22 if big else 0.1)
        for i in range(n):
            x = x0 + rng.normal(0, spread * 0.6); y = y0 + rng.normal(0, spread * 0.6)
            if water_b[min(H - 1, max(0, int(y))), min(W - 1, max(0, int(x)))]: continue
            s = rng.uniform(1.6, 2.8) * PPM / 2
            cv2.rectangle(out, (int(x - s), int(y - s * 0.7)), (int(x + s), int(y + s * 0.7)), (60, 66, 80) if STAFF else (96, 112, 128), -1, cv2.LINE_AA)
            cv2.rectangle(out, (int(x - s + 1), int(y - s * 0.7 + 1)), (int(x + s - 1), int(y + s * 0.7 - 1)), (118, 128, 150) if STAFF else (150, 168, 186), -1)

    cv2.imwrite(OUT, out, [cv2.IMWRITE_JPEG_QUALITY, 86])
    print('terrain.jpg', W, 'x', H, os.path.getsize(OUT) // 1024, 'KB')


if __name__ == '__main__':
    main()
