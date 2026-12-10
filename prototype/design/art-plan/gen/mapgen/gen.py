import numpy as np, math, contourpy
from matplotlib.path import Path as MPath

W, H = 1100, 860          # map area (local coords)
MX, MY = 60, 78           # map origin on artboard
G = 4
OUT = '/home/user/design/project/Map.dc.html'

def f(v):
    s = f"{v:.1f}"
    if s.endswith('.0'): s = s[:-2]
    if s == '-0': s = '0'
    return s

xs = np.arange(-2, W // G + 3) * G
ys = np.arange(-2, H // G + 3) * G
X, Y = np.meshgrid(xs.astype(float), ys.astype(float))

def vnoise(scale, seed, XX=None, YY=None):
    XX = X if XX is None else XX; YY = Y if YY is None else YY
    r = np.random.default_rng(seed)
    gx = int((W + 400) / scale) + 4; gy = int((H + 400) / scale) + 4
    grid = r.random((gy, gx))
    fx = (XX + 200) / scale; fy = (YY + 200) / scale
    fx = np.clip(fx, 0, gx - 2.001); fy = np.clip(fy, 0, gy - 2.001)
    ix = fx.astype(int); iy = fy.astype(int)
    tx = fx - ix; ty = fy - iy
    sx = tx * tx * (3 - 2 * tx); sy = ty * ty * (3 - 2 * ty)
    a = grid[iy, ix]; b = grid[iy, ix + 1]; c = grid[iy + 1, ix]; d = grid[iy + 1, ix + 1]
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy

def fbm(scale, seed, octaves=4, XX=None, YY=None):
    t = 0; amp = 1; tot = 0
    for i in range(octaves):
        t = t + amp * vnoise(scale / (2 ** i), seed + i * 17, XX, YY); tot += amp; amp *= 0.5
    return t / tot

# ---------------- geography ----------------
river_c = [(-20, 298), (60, 310), (150, 326), (240, 352), (330, 382), (420, 403), (500, 411), (580, 409),
           (650, 401), (705, 383), (765, 343), (830, 298), (895, 254), (948, 210), (998, 166), (1050, 136), (1120, 116)]

def catmull(pts, n=10, closed=False):
    P = list(pts)
    if closed: P = [P[-1]] + P + [P[0], P[1]]
    else: P = [P[0]] + P + [P[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = map(np.array, (P[i - 1], P[i], P[i + 1], P[i + 2]))
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed: out.append(np.array(P[-2]))
    return np.array(out)

def jitter_poly(pts, amp, seed, step=7, closed=True):
    c = catmull(pts, 14, closed)
    # resample
    seg = np.sqrt(((np.diff(np.vstack([c, c[:1]]) if closed else c, axis=0)) ** 2).sum(1))
    L = seg.sum(); n = max(8, int(L / step))
    cum = np.concatenate([[0], np.cumsum(seg)])
    cc = np.vstack([c, c[:1]]) if closed else c
    t = np.linspace(0, L, n, endpoint=not closed)
    px = np.interp(t, cum, cc[:, 0]); py = np.interp(t, cum, cc[:, 1])
    r = np.random.default_rng(seed)
    # 1D noise along perimeter
    k = max(4, n // 6); base = r.normal(0, 1, k + 3)
    u = np.linspace(0, k, n)
    i0 = u.astype(int); tt = u - i0; tt = tt * tt * (3 - 2 * tt)
    nz = base[i0] * (1 - tt) + base[i0 + 1] * tt
    k2 = max(8, n // 2); b2 = r.normal(0, 1, k2 + 3); u2 = np.linspace(0, k2, n); j0 = u2.astype(int); t2 = u2 - j0
    nz = nz + 0.45 * (b2[j0] * (1 - t2) + b2[j0 + 1] * t2)
    if closed:
        nz = nz - (nz[-1] - nz[0]) * np.linspace(0, 1, n)  # close
    dx = np.gradient(px); dy = np.gradient(py)
    ln = np.hypot(dx, dy) + 1e-9
    nxv = dy / ln; nyv = -dx / ln
    return np.column_stack([px + nxv * nz * amp, py + nyv * nz * amp])

poyang = jitter_poly([(642, 402), (628, 455), (600, 520), (562, 585), (533, 640), (520, 700), (527, 770), (518, 830), (500, 900),
                      (800, 900), (720, 850), (664, 812), (641, 760), (645, 690), (664, 615), (685, 548), (692, 475), (676, 402), (660, 396)], 5, 3)
chihu = jitter_poly([(245, 400), (282, 392), (312, 404), (310, 428), (286, 438), (262, 446), (240, 436), (234, 416)], 3, 11)
saicheng = jitter_poly([(328, 426), (356, 418), (380, 428), (376, 450), (350, 458), (330, 450)], 2.5, 12)
bali = jitter_poly([(398, 436), (418, 431), (430, 441), (424, 458), (404, 458)], 2, 13)
longgan = jitter_poly([(540, 120), (600, 96), (650, 112), (700, 92), (760, 70), (810, 84), (800, 130), (742, 150), (690, 178),
                       (650, 222), (610, 236), (585, 205), (548, 180), (528, 150)], 6, 14)
taibai = jitter_poly([(268, 168), (305, 156), (334, 172), (318, 196), (282, 200)], 2.5, 15)
lakes = [poyang, chihu, saicheng, bali, longgan, taibai]

rc = catmull(river_c, 12)
def river_y(x):
    return np.interp(x, rc[:, 0], rc[:, 1])

# river polygon (for masking)
def offset_line(c, d):
    dx = np.gradient(c[:, 0]); dy = np.gradient(c[:, 1]); ln = np.hypot(dx, dy) + 1e-9
    return np.column_stack([c[:, 0] + dy / ln * d, c[:, 1] - dx / ln * d])
river_poly = np.vstack([offset_line(rc, 14), offset_line(rc, -14)[::-1]])

pts = np.column_stack([X.ravel(), Y.ravel()])
water = np.zeros(X.size, bool)
for poly in lakes + [river_poly]:
    water |= MPath(poly).contains_points(pts)
water = water.reshape(X.shape)

def blur(a, r, it=3):
    a = a.astype(float)
    k = np.ones(2 * r + 1) / (2 * r + 1)
    for _ in range(it):
        a = np.apply_along_axis(lambda m: np.convolve(np.pad(m, r, mode='edge'), k, 'valid'), 1, a)
        a = np.apply_along_axis(lambda m: np.convolve(np.pad(m, r, mode='edge'), k, 'valid'), 0, a)
    return a

wprox = blur(water, 3, 3)

# ---------------- height field ----------------
wx = X + 55 * (fbm(180, 101, 3) - 0.5)
wy = Y + 55 * (fbm(180, 202, 3) - 0.5)
def ridge(p0, p1, A, sig):
    p0 = np.array(p0, float); p1 = np.array(p1, float); d = p1 - p0; L2 = (d ** 2).sum()
    t = np.clip(((wx - p0[0]) * d[0] + (wy - p0[1]) * d[1]) / L2, 0, 1)
    qx = p0[0] + t * d[0]; qy = p0[1] + t * d[1]
    dd = np.hypot(wx - qx, wy - qy)
    return A * np.exp(-(dd / sig) ** 2)

h = np.zeros_like(X)
R = [  # Lushan
    ((395, 665), (520, 520), 12.5, 40), ((440, 610), (470, 575), 3.5, 20), ((520, 520), (548, 470), 4.5, 26),
    ((360, 690), (300, 740), 4.0, 40),
    # Ruichang / Mufu foothills SW
    ((20, 560), (210, 615), 7.5, 50), ((80, 700), (280, 760), 8.5, 55), ((10, 820), (180, 850), 6.5, 45), ((230, 840), (360, 870), 4.5, 40),
    ((120, 470), (150, 440), 3.0, 30), ((300, 520), (360, 540), 3.4, 34),
    # east of lake / Pengze-Madang hills
    ((780, 520), (860, 430), 5.5, 42), ((900, 360), (1010, 300), 6.0, 44), ((960, 470), (1090, 420), 7.5, 50),
    ((850, 600), (980, 560), 5.0, 48), ((1000, 200), (1060, 190), 3.2, 24), ((760, 680), (900, 720), 3.5, 45),
    ((1060, 640), (1100, 560), 6, 50),
    # north bank hills
    ((0, 60), (140, 20), 5.0, 55), ((250, 30), (430, 10), 4.5, 48), ((880, 20), (1100, 30), 4.0, 50),
    # small knolls
    ((690, 428), (700, 436), 1.6, 12),
]
for p0, p1, A, s in R:
    h += ridge(p0, p1, A, s)
h *= (0.72 + 0.56 * fbm(110, 303, 4))
h += 0.9 * (fbm(46, 404, 3) - 0.5) * np.clip(h / 2, 0, 1)
h *= np.clip(1 - wprox * 2.4, 0, 1)
h = blur(h, 1, 1)

# ---------------- path helpers ----------------
def rdp(P, eps):
    if len(P) < 3: return P
    a = P[0]; b = P[-1]; ab = b - a; L = np.hypot(*ab)
    if L < 1e-9: d = np.hypot(*(P - a).T)
    else: d = np.abs(ab[0] * (P[:, 1] - a[1]) - ab[1] * (P[:, 0] - a[0])) / L
    i = int(np.argmax(d))
    if d[i] > eps:
        l = rdp(P[:i + 1], eps); r = rdp(P[i:], eps)
        return np.vstack([l[:-1], r])
    return np.vstack([a, b])

def qpath(P, closed, eps=0.7):
    P = np.asarray(P, float)
    if closed and np.hypot(*(P[0] - P[-1])) < 0.01: P = P[:-1]
    if closed:
        # rdp on closed: split at farthest point
        P2 = rdp(np.vstack([P, P[:1]]), eps)[:-1]
    else:
        P2 = rdp(P, eps)
    n = len(P2)
    if n < 3:
        return 'M' + ' '.join(f"{f(x)} {f(y)}" for x, y in P2)
    if closed:
        m = (P2 + np.roll(P2, -1, 0)) / 2
        s = f"M{f(m[-1][0])} {f(m[-1][1])}"
        for i in range(n):
            s += f"Q{f(P2[i][0])} {f(P2[i][1])} {f(m[i][0])} {f(m[i][1])}"
        return s + 'Z'
    m = (P2[:-1] + P2[1:]) / 2
    s = f"M{f(P2[0][0])} {f(P2[0][1])}L{f(m[0][0])} {f(m[0][1])}"
    for i in range(1, n - 1):
        s += f"Q{f(P2[i][0])} {f(P2[i][1])} {f(m[i][0])} {f(m[i][1])}"
    s += f"L{f(P2[-1][0])} {f(P2[-1][1])}"
    return s

cg = contourpy.contour_generator(X, Y, h)

def lines_at(level, minlen=5):
    out = []
    for ln in cg.lines(level):
        if len(ln) < minlen: continue
        closed = np.hypot(*(ln[0] - ln[-1])) < 0.5
        out.append(qpath(ln, closed))
    return ''.join(out)

def filled(gen, lo, hi=1e9, eps=0.9):
    polys, offs = gen.filled(lo, hi)
    s = ''
    for pp, oo in zip(polys, offs):
        for i in range(len(oo) - 1):
            ring = pp[oo[i]:oo[i + 1]]
            if len(ring) < 4: continue
            s += qpath(ring, True, eps)
    return s

# contour lines
levels = 0.8 + np.arange(0, 16) * 0.9
cont_thin = ''; cont_bold = ''
for li, lv in enumerate(levels):
    p = lines_at(lv)
    if (li + 1) % 5 == 0: cont_bold += p
    else: cont_thin += p

# elevation tints
tints = [filled(cg, lv) for lv in (0.8, 2.6, 4.4, 6.2, 8.9)]

# hillshade
k = 9.0
gy_, gx_ = np.gradient(blur(h, 1, 1), G)
nx_ = -gx_ * k; ny_ = -gy_ * k; nz_ = np.ones_like(h)
nl = np.sqrt(nx_ ** 2 + ny_ ** 2 + 1)
L = np.array([-1, -1, 1.3]); L = L / np.linalg.norm(L)
shade = (nx_ * L[0] + ny_ * L[1] + nz_ * L[2]) / nl
flat = L[2]
shadow = blur(np.clip(flat - shade, 0, None), 1, 1)
light = blur(np.clip(shade - flat, 0, None), 1, 1)
sg = contourpy.contour_generator(X, Y, shadow)
lg = contourpy.contour_generator(X, Y, light)
shadow_p = [filled(sg, t, eps=1.2) for t in (0.06, 0.16, 0.28)]
light_p = filled(lg, 0.07, eps=1.2)

# forest
fv = fbm(70, 505, 4) + 0.22 * np.clip(h / 3, 0, 1) - 0.25 * np.clip(h / 9 - 0.6, 0, 1) * 2 - wprox * 1.5
fv = blur(fv, 1, 1)
fg = contourpy.contour_generator(X, Y, fv)
forest_p = filled(fg, 0.66, eps=1.0)

# marsh near poyang & longgan
mv = blur(water, 4, 2) * 1.0 + 0.5 * fbm(40, 606, 3) - water * 2 - np.clip(h, 0, 1)
mg = contourpy.contour_generator(X, Y, mv)
marsh_p = filled(mg, 0.62, eps=1.0)

# ---------------- hex grid ----------------
S = 38.0
HW = math.sqrt(3) * S
X0, Y0 = 6.0, 4.0
def hc(c, r):
    return X0 + c * HW + (r & 1) * HW / 2, Y0 + r * 1.5 * S
def hverts(cx, cy, s=S):
    return [(cx + s * math.cos(math.radians(a)), cy + s * math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]
hexes = {}
for r in range(-1, 17):
    for c in range(-1, 18):
        hexes[(c, r)] = hc(c, r)
def hex_at(x, y):
    return min(hexes, key=lambda k: (hexes[k][0] - x) ** 2 + (hexes[k][1] - y) ** 2)
def cube(c, r):
    q = c - (r - (r & 1)) // 2
    return q, r
def hdist(a, b):
    q1, r1 = cube(*a); q2, r2 = cube(*b)
    return (abs(q1 - q2) + abs(r1 - r2) + abs(q1 + r1 - q2 - r2)) // 2

grid_p = ''
seen = set()
for (c, r), (cx, cy) in hexes.items():
    v = hverts(cx, cy)
    for i in range(6):
        a = v[i]; b = v[(i + 1) % 6]
        key = tuple(sorted([(round(a[0]), round(a[1])), (round(b[0]), round(b[1]))]))
        if key in seen: continue
        seen.add(key)
        grid_p += f"M{f(a[0])} {f(a[1])}L{f(b[0])} {f(b[1])}"

hexnum = ''
for (c, r), (cx, cy) in hexes.items():
    if -20 < cx < W + 20 and -20 < cy < H + 20 and c >= 0 and r >= 0:
        hexnum += f'<text x="{f(cx)}" y="{f(cy - S + 11)}">{c + 1:02d}{r + 1:02d}</text>'

def in_water(x, y):
    for poly in lakes:
        if MPath(poly).contains_point((x, y)): return True
    return abs(y - river_y(x)) < 16

# ---------------- places ----------------
towns = {  # name: (x, y, kind, label dx, dy, anchor)
    '瑞昌': (206, 461, 'county', 9, 15, 'start'),
    '彭泽': (944, 262, 'county', 9, 16, 'start'),
    '德安': (289, 790, 'county', 9, 5, 'start'),
    '星子': (509, 690, 'county', -9, 5, 'end'),
    '都昌': (694, 822, 'county', 9, 5, 'start'),
    '黄梅': (440, 92, 'county', 9, 5, 'start'),
    '码头镇': (160, 348, 'town', -7, 4, 'end'),
    '沙河街': (443, 518, 'town', 8, 4, 'start'),
    '马回岭': (399, 651, 'town', -8, 4, 'end'),
    '姑塘': (566, 470, 'town', 8, 4, 'start'),
    '小池口': (468, 384, 'town', -7, -5, 'end'),
}

roads = [
    [(503, 428), (440, 444), (380, 458), (320, 474), (262, 468), (206, 461)],
    [(206, 461), (190, 420), (175, 380), (160, 348)],
    [(503, 428), (520, 452), (566, 470), (572, 520), (556, 580), (530, 640), (509, 690)],
    [(509, 690), (450, 720), (380, 760), (289, 790)],
    [(206, 461), (230, 560), (250, 680), (289, 790)],
    [(468, 384), (460, 300), (452, 200), (440, 92)],
    [(696, 420), (760, 395), (830, 330), (900, 290), (944, 262), (980, 225), (1012, 192)],
    [(696, 420), (712, 500), (712, 580), (690, 660), (676, 740), (694, 822)],
    [(289, 790), (270, 870)],
    [(944, 262), (1000, 330), (1110, 360)],
    [(440, 92), (300, 70), (150, 60), (-10, 70)],
]
rail = [(503, 428), (468, 470), (446, 515), (428, 580), (402, 648), (356, 718), (290, 788), (262, 870)]

streams = [
    [(120, 590), (160, 540), (196, 500), (236, 430), (262, 392)],
    [(410, 575), (390, 520), (378, 480), (372, 462)],
    [(250, 700), (300, 760), (380, 790), (460, 780), (522, 772)],
    [(890, 520), (820, 500), (760, 486), (700, 488)],
    [(380, 230), (440, 210), (500, 190), (548, 168)],
    [(860, 640), (780, 640), (700, 650), (658, 660)],
    [(560, 560), (590, 560), (600, 545)],
    [(980, 420), (980, 330), (960, 270), (952, 236)],
]

def poly_path(pts, closed=False):
    c = catmull(pts, 8, closed)
    return qpath(c, closed, 0.4)

# ---------------- units ----------------
U = {}
def place(name, x, y):
    U[name] = hex_at(x, y)
place('jp111', 175, 395)
place('jp136', 120, 470)
place('hata', 1060, 200)
place('cn8', 470, 470)
place('cn4', 470, 600)
print({k: (v, hexes[v]) for k, v in U.items()})
sel = U['jp111']

rng_set = set()
for k in hexes:
    cx, cy = hexes[k]
    if hdist(k, sel) <= 2 and not in_water(cx, cy) and cy > river_y(cx) + 10 and k not in (U['jp136'],) and -40 < cx < W + 40:
        rng_set.add(k)
rng_set.discard(sel)
rng_set_all = rng_set | {sel}
def boundary(setk):
    s = ''
    for k in setk:
        cx, cy = hexes[k]; v = hverts(cx, cy)
        for i in range(6):
            a = v[i]; b = v[(i + 1) % 6]
            mx = (a[0] + b[0]) / 2; my = (a[1] + b[1]) / 2
            nb = hex_at(cx + 2 * (mx - cx), cy + 2 * (my - cy))
            if nb not in setk:
                s += f"M{f(a[0])} {f(a[1])}L{f(b[0])} {f(b[1])}"
    return s
def hexpoly(k, s=S):
    cx, cy = hexes[k]
    return 'M' + 'L'.join(f"{f(x)} {f(y)}" for x, y in hverts(cx, cy, s)) + 'Z'
range_fill = ''.join(hexpoly(k) for k in rng_set)
range_edge = boundary(rng_set_all)

# attack arrow (pencil) from jp111 to cn8
def arrow_shape(p0, p1, p2, w0=3.5, w1=8.5, head=24, headw=12, n=60):
    t = np.linspace(0, 1, n)
    P = np.outer((1 - t) ** 2, p0) + np.outer(2 * (1 - t) * t, p1) + np.outer(t ** 2, p2)
    seg = np.sqrt((np.diff(P, axis=0) ** 2).sum(1)); cum = np.concatenate([[0], np.cumsum(seg)]); Ltot = cum[-1]
    keep = cum <= Ltot - head
    Q = P[keep]; tt = cum[keep] / (Ltot - head)
    dx = np.gradient(Q[:, 0]); dy = np.gradient(Q[:, 1]); ln = np.hypot(dx, dy)
    nxv = -dy / ln; nyv = dx / ln
    w = w0 + (w1 - w0) * tt
    left = np.column_stack([Q[:, 0] + nxv * w / 2, Q[:, 1] + nyv * w / 2])
    right = np.column_stack([Q[:, 0] - nxv * w / 2, Q[:, 1] - nyv * w / 2])
    end = Q[-1]; dirv = (P[-1] - end) / np.hypot(*(P[-1] - end)); nv = np.array([-dirv[1], dirv[0]])
    tip = P[-1]
    hl = end + nv * headw; hr = end - nv * headw
    pts = list(left) + [hl, tip, hr] + list(right[::-1])
    return 'M' + 'L'.join(f"{f(x)} {f(y)}" for x, y in pts) + 'Z', Q
a0 = np.array(hexes[U['jp111']]) + np.array([28, 18])
a2 = np.array(hexes[U['cn8']]) + np.array([-29, 8])
a1 = (a0 + a2) / 2 + np.array([0, 75])
arrow_d, arrow_c = arrow_shape(a0, a1, a2)
arrow_mid = 'M' + 'L'.join(f"{f(x)} {f(y)}" for x, y in arrow_c[::3])

# far-view hex blocks
def terrain_of(cx, cy):
    if in_water(cx, cy) or abs(cy - river_y(cx)) < 30:
        return '#7F9FB3' if abs(cy - river_y(cx)) < 34 else '#AFC3C6'
    ix = int(round((cx + 8) / G)); iy = int(round((cy + 8) / G))
    ix = min(max(ix, 0), X.shape[1] - 1); iy = min(max(iy, 0), X.shape[0] - 1)
    hh = h[iy, ix]
    if hh > 4.5: return '#B79A6C'
    if hh > 1.6: return '#CDB68C'
    if fv[iy, ix] > 0.66: return '#BDBD93'
    return '#E4D9BC'
far_hex = ''
for k, (cx, cy) in hexes.items():
    far_hex += f'<path d="{hexpoly(k, S - 0.8)}" fill="{terrain_of(cx, cy)}"></path>'

open('/tmp/mapgen/data.py', 'w').write(repr(dict(
    cont_thin=cont_thin, cont_bold=cont_bold, tints=tints, shadow_p=shadow_p, light_p=light_p, forest_p=forest_p,
    marsh_p=marsh_p, grid_p=grid_p, hexnum=hexnum, range_fill=range_fill, range_edge=range_edge, arrow_d=arrow_d,
    arrow_mid=arrow_mid, far_hex=far_hex,
    lakes=[qpath(l, True, 0.5) for l in lakes], river=qpath(rc, False, 0.4),
    roads=[poly_path(r) for r in roads], rail=poly_path(rail), streams=[qpath(jitter_poly(s, 2.2, 40 + i, step=5, closed=False), False, 0.4) for i, s in enumerate(streams)],
    towns=towns, units={k: hexes[v] for k, v in U.items()}, sel=hexes[sel], selpoly=hexpoly(sel), selpoly2=hexpoly(sel, S - 4),
    hexes_jj=None,
)))
for k in ['cont_thin', 'cont_bold', 'forest_p', 'grid_p', 'hexnum', 'far_hex', 'marsh_p']:
    print(k, len(locals()[k]))
print('tints', sum(len(t) for t in tints), 'shadow', sum(len(t) for t in shadow_p), 'light', len(light_p))
