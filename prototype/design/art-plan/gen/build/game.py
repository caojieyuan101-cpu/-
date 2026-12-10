import math, random
import numpy as np
import contourpy
from matplotlib.path import Path as MPath
from common import *

P = 'gm'
MW, MH = 1220, 844
Z, OX, OY = 1.15, 190, 45
R = 44.0
HH = R * math.sqrt(3)  # 76.21


def hc(c, r):
    return (c * 66 + 30, r * HH + 34 + (HH / 2 if c % 2 else 0))


def hex_pts(x, y, rr=R):
    return [(x + rr * math.cos(math.radians(a)), y + rr * math.sin(math.radians(a))) for a in range(0, 360, 60)]


def poly(pts):
    return 'M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in pts) + 'Z'


def cube(c, r):
    x = c
    z = r - (c - (c & 1)) // 2
    return x, -x - z, z


def hdist(a, b):
    ax, ay, az = cube(*a); bx, by, bz = cube(*b)
    return max(abs(ax - bx), abs(ay - by), abs(az - bz))


def neighbors(c, r):
    if c % 2:
        d = [(0, -1), (0, 1), (-1, 0), (-1, 1), (1, 0), (1, 1)]
    else:
        d = [(0, -1), (0, 1), (-1, -1), (-1, 0), (1, -1), (1, 0)]
    return [(c + a, r + b) for a, b in d]


def catmull(pts, closed=False, t=0.5):
    if closed:
        P_ = [pts[-1]] + pts + [pts[0], pts[1]]
    else:
        P_ = [pts[0]] + pts + [pts[-1]]
    d = f'M{P_[1][0]:.1f} {P_[1][1]:.1f}'
    for i in range(1, len(P_) - 2):
        p0, p1, p2, p3 = P_[i - 1], P_[i], P_[i + 1], P_[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6 * t * 2, p1[1] + (p2[1] - p0[1]) / 6 * t * 2)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6 * t * 2, p2[1] - (p3[1] - p1[1]) / 6 * t * 2)
        d += f'C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    if closed:
        d += 'Z'
    return d


def sample_spline(pts, n=12):
    out = []
    Pp = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(Pp) - 2):
        p0, p1, p2, p3 = map(np.array, (Pp[i - 1], Pp[i], Pp[i + 1], Pp[i + 2]))
        for s in range(n):
            u = s / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    out.append(np.array(pts[-1]))
    return np.array(out)


# ------------------------------------------------------------------ geography
YANGTZE = [(-30, 200), (60, 206), (120, 218), (170, 233), (230, 248), (300, 262), (370, 272), (440, 280),
           (500, 286), (560, 292), (620, 291), (670, 288), (700, 290), (760, 286), (830, 272), (900, 258),
           (970, 250), (1040, 248), (1100, 244), (1160, 236), (1250, 226)]
POYANG = [(672, 286), (680, 340), (690, 392), (700, 442), (712, 492), (722, 540), (718, 590), (734, 642),
          (758, 700), (786, 760), (800, 870), (1250, 870), (1250, 650), (1130, 662), (1060, 652), (990, 632),
          (925, 604), (862, 572), (806, 530), (768, 482), (746, 432), (736, 382), (729, 332), (724, 286)]
LONGGAN = [(790, 140), (815, 116), (860, 108), (905, 120), (950, 112), (985, 130), (978, 160), (940, 182),
           (900, 190), (850, 186), (810, 176), (786, 160)]
TAIBAI = [(372, 98), (386, 78), (418, 72), (448, 84), (455, 106), (434, 124), (402, 128), (378, 116)]
CHIHU = [(395, 324), (420, 312), (455, 316), (476, 330), (466, 351), (430, 357), (402, 346)]
LAKES = [POYANG, LONGGAN, TAIBAI, CHIHU]

RIVERS = [  # (points, width)
    ([(-10, 765), (100, 748), (200, 772), (300, 752), (400, 772), (500, 764), (600, 792), (690, 776), (745, 752)], 3.0),
    ([(330, 700), (400, 706), (470, 704), (520, 698), (600, 684), (680, 660), (732, 646)], 1.8),
    ([(220, 560), (262, 500), (300, 452), (330, 380), (352, 320), (382, 284)], 1.6),
    ([(530, 600), (538, 520), (548, 470), (566, 400), (592, 334), (604, 296)], 1.3),
    ([(395, 20), (402, 50), (410, 74)], 1.1),
    ([(1010, 40), (980, 80), (962, 122)], 1.1),
    ([(130, 20), (150, 90), (180, 150), (190, 222)], 1.2),
]

RAIL = [(558, 339), (556, 378), (552, 415), (528, 466), (492, 529), (488, 600), (492, 682), (502, 760), (522, 860)]
ROADS = [
    [(558, 339), (480, 368), (400, 388), (294, 415)],
    [(294, 415), (330, 505), (360, 606)],
    [(552, 415), (600, 482), (650, 532), (690, 567)],
    [(228, 72), (400, 96), (558, 110), (700, 82), (880, 78), (1020, 148)],
    [(228, 72), (260, 130), (294, 186), (230, 196), (162, 186)],
    [(492, 682), (420, 640), (360, 606), (250, 640), (96, 682)],
    [(756, 377), (860, 360), (1020, 300), (1152, 300)],
]

# cities: name, hex, kind ('vp'|'town'|'fort'), vp, label offset (dx,dy,anchor)
CITIES = [
    ('九江', (8, 4), 'vp', 2, (0, 46, 'middle')),
    ('德安', (7, 8), 'vp', 1, (0, 46, 'middle')),
    ('田家镇', (2, 2), 'vpfort', 1, (0, 46, 'middle')),
    ('马当', (17, 3), 'fort', 0, (0, 22, 'middle')),
    ('瑞昌', (4, 5), 'town', 0, (0, 46, 'middle')),
    ('马回岭', (7, 6), 'town', 0, (0, 46, 'middle')),
    ('沙河', (8, 5), 'town', 0, (10, 4, 'start')),
    ('湖口', (11, 4), 'town', 0, (10, 4, 'start')),
    ('星子', (10, 7), 'town', 0, (-10, 4, 'end')),
    ('万家岭', (5, 7), 'town', 0, (0, 46, 'middle')),
    ('武穴', (4, 2), 'town', 0, (10, 4, 'start')),
    ('广济', (3, 0), 'town', 0, (10, 4, 'start')),
    ('黄梅', (8, 1), 'town', 0, (10, 4, 'start')),
    ('彭泽', (15, 3), 'town', 0, (-10, 4, 'end')),
    ('武宁', (1, 8), 'town', 0, (10, 4, 'start')),
]


def in_any_lake(x, y):
    for L in LAKES:
        if MPath(sample_spline(L + [L[0]], 6)).contains_point((x, y)):
            return True
    return False


# ------------------------------------------------------------------ terrain height field
def heightfield():
    g = 5
    xs = np.arange(-10, MW + 12, g)
    ys = np.arange(-10, MH + 12, g)
    X, Y = np.meshgrid(xs, ys)
    Z = np.zeros_like(X, dtype=float)
    rngw = np.random.default_rng(3)
    WX = np.zeros_like(Z); WY = np.zeros_like(Z)
    for i in range(14):
        f = rngw.uniform(0.006, 0.03); a = rngw.uniform(0, math.pi); ph = rngw.uniform(0, 6.28)
        WX += np.sin((X * math.cos(a) + Y * math.sin(a)) * f + ph) * 7
        a = rngw.uniform(0, math.pi); ph = rngw.uniform(0, 6.28)
        WY += np.sin((X * math.cos(a) + Y * math.sin(a)) * f + ph) * 7
    XW, YW = X + WX, Y + WY

    def blob(cx, cy, sx, sy, h, ang=0):
        a = math.radians(ang)
        dx, dy = XW - cx, YW - cy
        u = dx * math.cos(a) + dy * math.sin(a)
        v = -dx * math.sin(a) + dy * math.cos(a)
        return h * np.exp(-(u * u / (2 * sx * sx) + v * v / (2 * sy * sy)))
    Z += blob(636, 450, 40, 90, 1.25, 20)       # Lushan
    Z += blob(605, 395, 25, 30, 0.45)
    Z += blob(660, 520, 30, 40, 0.6, 10)
    Z += blob(120, 640, 210, 130, 0.95, -15)    # Mufu foothills
    Z += blob(60, 470, 90, 90, 0.55)
    Z += blob(330, 440, 70, 55, 0.55, 30)       # Ruichang hills
    Z += blob(400, 600, 75, 55, 0.6, -20)       # Wanjialing
    Z += blob(470, 520, 35, 28, 0.32)           # Mahuiling hills
    Z += blob(250, 20, 200, 70, 0.75)           # Dabie foothills
    Z += blob(560, 10, 130, 45, 0.45)
    Z += blob(1100, 40, 140, 60, 0.45)
    Z += blob(1140, 360, 90, 70, 0.55)          # Pengze hills
    Z += blob(1000, 420, 80, 60, 0.4)
    Z += blob(940, 340, 60, 40, 0.3)
    Z += blob(270, 330, 45, 40, 0.3)
    for (cx, cy, ang, h) in [(600, 470, 60, .35), (680, 400, -30, .3), (160, 560, 40, .35), (220, 700, -50, .3), (360, 560, 70, .25),
                             (1080, 330, 20, .25), (1180, 400, -40, .3), (300, 60, 10, .3), (90, 380, 60, .25), (430, 470, -20, .2)]:
        Z += blob(cx, cy, 60, 12, h, ang)
    # organic noise: sum of random sinusoids
    rng = np.random.default_rng(11)
    N = np.zeros_like(Z)
    for i in range(26):
        f = rng.uniform(0.008, 0.05)
        a = rng.uniform(0, math.pi)
        ph = rng.uniform(0, 6.28)
        N += np.sin((XW * math.cos(a) + YW * math.sin(a)) * f + ph) / (1 + f * 25)
    N /= np.abs(N).max()
    Z = Z * (1 + 0.6 * N) + 0.08 * N * np.clip(Z * 6, 0, 1)
    # suppress over water
    pts = np.c_[X.ravel(), Y.ravel()]
    mask = np.zeros(len(pts), bool)
    for L in LAKES:
        mask |= MPath(sample_spline(L + [L[0]], 6)).contains_points(pts, radius=-30)
    riv = sample_spline(YANGTZE, 10)
    dmin = np.full(len(pts), 1e9)
    for q in riv[::2]:
        dmin = np.minimum(dmin, np.hypot(pts[:, 0] - q[0], pts[:, 1] - q[1]))
    fac = np.clip((dmin - 14) / 40, 0, 1)
    fac[mask] = 0
    Z = Z * fac.reshape(Z.shape)
    return X, Y, Z


def contour_svg():
    X, Y, Z = heightfield()
    cg = contourpy.contour_generator(X, Y, Z, line_type='Separate', fill_type='OuterOffset')
    out = []
    # hypsometric tint
    tints = [(0.17, '#C9AE82', 0.22), (0.45, '#C9AE82', 0.26), (0.80, '#A7835A', 0.2), (1.15, '#A7835A', 0.22)]
    for lv, col, op in tints:
        polys, offs = cg.filled(lv, 9)
        for pp, oo in zip(polys, offs):
            d = ''
            for i in range(len(oo) - 1):
                seg = pp[oo[i]:oo[i + 1]]
                d += 'M' + 'L'.join(f'{a:.0f} {b:.0f}' for a, b in seg[::2]) + 'Z'
            out.append(f'<path d="{d}" fill="{col}" fill-opacity="{op}" fill-rule="evenodd"></path>')
    levels = np.arange(0.10, 1.9, 0.08)
    for i, lv in enumerate(levels):
        bold = (i % 5 == 4)
        for seg in cg.lines(lv):
            if len(seg) < 6:
                continue
            seg = seg[::2] if len(seg) > 12 else seg
            d = 'M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in seg)
            out.append(f'<path d="{d}"{" class=\"cb\"" if bold else ""}></path>')
    tint = [o for o in out if 'fill=' in o]
    lines = [o for o in out if 'fill=' not in o]
    return (''.join(tint),
            '<g fill="none" stroke="#8E6038" stroke-width="0.6" stroke-opacity="0.62" stroke-linejoin="round">'
            + ''.join(lines).replace('class="cb"', 'stroke-width="1.15"') + '</g>', (X, Y, Z))


def forest_svg(XYZ):
    X, Y, Z = XYZ
    rng = random.Random(5)
    pts = []
    zones = [(150, 560, 170, 110), (400, 590, 70, 50), (330, 440, 60, 45), (640, 470, 40, 75), (250, 40, 150, 40),
             (1120, 360, 70, 50), (1000, 430, 60, 40), (60, 470, 60, 60), (560, 30, 90, 30)]
    for cx, cy, rx, ry in zones:
        n = int(rx * ry / 55)
        for _ in range(n):
            a = rng.uniform(0, 6.283); rr = math.sqrt(rng.random())
            x = cx + math.cos(a) * rx * rr; y = cy + math.sin(a) * ry * rr
            if 20 < x < MW - 20 and 20 < y < MH - 20 and not in_any_lake(x, y):
                if all((x - u) ** 2 + (y - v) ** 2 > 64 for u, v in pts[-40:]):
                    pts.append((x, y))
    return ''.join(f'<use href="#{P}-tree" x="{x:.0f}" y="{y:.0f}"></use>' for x, y in pts)


def marsh_svg():
    rng = random.Random(9)
    out = []
    spots = [(745, 560), (760, 600), (790, 680), (730, 470), (820, 560), (870, 600), (980, 650), (1060, 670),
             (775, 200), (1000, 175), (470, 190), (355, 190), (930, 205)]
    for sx, sy in spots:
        for _ in range(5):
            x = sx + rng.uniform(-22, 22); y = sy + rng.uniform(-10, 10)
            if not in_any_lake(x, y):
                out.append(f'<use href="#{P}-marsh" x="{x:.0f}" y="{y:.0f}"></use>')
    return ''.join(out)


def lakes_svg():
    clips, body = '', ''
    for i, L in enumerate(LAKES):
        d = catmull(L, closed=True)
        clips += f'<clipPath id="{P}-lk{i}"><path d="{d}"></path></clipPath>'
        body += f'<path d="{d}" fill="#AFC3C6"></path>'
        g = f'<g clip-path="url(#{P}-lk{i})" fill="none">'
        for off, op in ((5, 0.7), (10, 0.45), (16, 0.28)):
            g += (f'<path d="{d}" stroke="#5E87A0" stroke-width="{off*2+0.7}" stroke-opacity="{op}"></path>'
                  f'<path d="{d}" stroke="#AFC3C6" stroke-width="{off*2-0.7}"></path>')
        g += '</g>'
        body += g + f'<path d="{d}" fill="none" stroke="#3C6684" stroke-width="1.1"></path>'
    return clips, body


def yangtze_svg():
    d = catmull(YANGTZE)
    return (f'<path d="{d}" fill="none" stroke="#5E87A0" stroke-width="35" stroke-opacity="0.55"></path>'
            f'<path d="{d}" fill="none" stroke="#E9DFC4" stroke-width="33.4"></path>'
            f'<path d="{d}" fill="none" stroke="#5E87A0" stroke-width="28.6" stroke-opacity="0.8"></path>'
            f'<path d="{d}" fill="none" stroke="#E9DFC4" stroke-width="27"></path>'
            f'<path d="{d}" fill="none" stroke="#3C6684" stroke-width="22"></path>'
            f'<path d="{d}" fill="none" stroke="#5E87A0" stroke-width="12" stroke-opacity="0.55"></path>'
            f'<path d="{d}" fill="none" stroke="#AFC3C6" stroke-width="0.8" stroke-opacity="0.6" stroke-dasharray="14 9"></path>')


def rivers_svg():
    out = ''
    for pts, w in RIVERS:
        S = sample_spline(pts, 6)
        n = len(S)
        # taper: draw in 3 pieces of growing width
        for k in range(3):
            a = int(n * k / 3); b = min(n, int(n * (k + 1) / 3) + 1)
            seg = S[a:b]
            ww = w * (0.55 + 0.45 * (k + 1) / 3)
            out += ('<path d="M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in seg) +
                    f'" fill="none" stroke="#3C6684" stroke-width="{ww:.2f}" stroke-linecap="round" stroke-linejoin="round"></path>')
    return out


def rail_svg():
    d = catmull(RAIL)
    return (f'<path d="{d}" fill="none" stroke="#24201A" stroke-width="4.2"></path>'
            f'<path d="{d}" fill="none" stroke="#F4EEDD" stroke-width="2.2" stroke-dasharray="8 8"></path>')


def roads_svg():
    return ''.join(f'<path d="{catmull(r)}" fill="none" stroke="#8E6038" stroke-width="1.3" stroke-opacity="0.9"></path>' for r in ROADS)


def hexgrid_svg():
    d = ''
    for c in range(-1, 20):
        for r in range(-1, 12):
            x, y = hc(c, r)
            pts = hex_pts(x, y)
            # only draw 3 edges per hex to avoid double strokes
            d += f'M{pts[3][0]:.1f} {pts[3][1]:.1f}L{pts[4][0]:.1f} {pts[4][1]:.1f}L{pts[5][0]:.1f} {pts[5][1]:.1f}L{pts[0][0]:.1f} {pts[0][1]:.1f}'
    return f'<path d="{d}" fill="none" stroke="#24201A" stroke-width="0.45" stroke-opacity="0.26"></path>'


def cities_svg():
    out = ''
    for name, h, kind, vp, (dx, dy, anc) in CITIES:
        x, y = hc(*h)
        mx, my = x, y
        lab_col = '#24201A'
        weight, size = 700, 12
        if kind in ('vp', 'vpfort'):
            out += (f'<circle cx="{mx:.1f}" cy="{my:.1f}" r="8.5" fill="none" stroke="#A8352A" stroke-width="1.5"></circle>'
                    f'<circle cx="{mx:.1f}" cy="{my:.1f}" r="5" fill="none" stroke="#A8352A" stroke-width="1.1"></circle>'
                    f'<circle cx="{mx:.1f}" cy="{my:.1f}" r="1.8" fill="#A8352A"></circle>')
            lab_col = '#A8352A'; size = 13
        if kind in ('fort', 'vpfort'):
            fx, fy = (mx + 22, my - 18) if kind == 'vpfort' else (mx, my)
            pts = []
            for i in range(10):
                rr = 7.5 if i % 2 == 0 else 3.2
                a = math.radians(-90 + i * 36)
                pts.append((fx + rr * math.cos(a), fy + rr * math.sin(a)))
            out += f'<path d="{poly(pts)}" fill="#24201A"></path>'
        if kind == 'town':
            out += f'<rect x="{mx-3:.1f}" y="{my-3:.1f}" width="6" height="6" fill="#24201A"></rect>'
            weight, size = 500, 11.5
        size = size / Z; dx, dy = dx / Z, dy / Z
        out += (f'<text x="{x+dx:.1f}" y="{y+dy:.1f}" text-anchor="{anc}" class="fs" font-weight="{weight}" '
                f'font-size="{size:.1f}" letter-spacing="1" fill="{lab_col}" stroke="#E9DFC4" stroke-width="3" '
                f'stroke-opacity="0.85" paint-order="stroke" stroke-linejoin="round">{name}</text>')
        if vp:
            tx = x + dx + (len(name) * (size + 1)) / 2 + 3
            out += (f'<g transform="translate({tx:.1f} {y+dy-9:.1f}) rotate(-6) scale({1/Z:.3f})">'
                    f'<rect x="0" y="0" width="12" height="12" rx="1" fill="#A8352A"></rect>'
                    f'<rect x="1.4" y="1.4" width="9.2" height="9.2" fill="none" stroke="#F4EEDD" stroke-width="0.5"></rect>'
                    f'<text x="6" y="10" text-anchor="middle" class="fb" font-weight="700" font-size="10.5" fill="#F4EEDD">{vp}</text></g>')
    return out


def water_labels():
    s = ('<text x="{x}" y="{y}" class="fs" font-weight="500" font-size="{f}" letter-spacing="{ls}" fill="#3C6684" '
         'transform="rotate({r} {x} {y})" font-style="italic">{t}</text>')
    t = ''
    t += s.format(x=360, y=279, f=12, ls='0.9em', r=7, t='长　江').replace('fill="#3C6684"', 'fill="#E9DFC4" fill-opacity="0.85"')
    t += s.format(x=905, y=262, f=12, ls='0.9em', r=-8, t='长　江').replace('fill="#3C6684"', 'fill="#E9DFC4" fill-opacity="0.85"')
    t += s.format(x=905, y=720, f=19, ls='0.7em', r=-12, t='鄱阳湖')
    t += s.format(x=846, y=154, f=11, ls='0.4em', r=-3, t='龙感湖')
    t += s.format(x=394, y=104, f=10, ls='0.2em', r=0, t='太白湖')
    t += s.format(x=250, y=770, f=10, ls='0.3em', r=-3, t='修水')
    m = ('<text x="{x}" y="{y}" class="fs" font-weight="700" font-size="{f}" letter-spacing="{ls}" fill="#8E6038" '
         'fill-opacity="0.9" transform="rotate({r} {x} {y})">{t}</text>')
    t += m.format(x=614, y=640, f=14, ls='0.6em', r=0, t='庐　山').replace('x="614"', 'x="604"')
    t += m.format(x=60, y=600, f=13, ls='0.5em', r=-12, t='幕阜山')
    t += m.format(x=680, y=80, f=11, ls='0.4em', r=0, t='大别山余脉')
    return t


def frame_svg():
    # graduated neatline border
    o = ''
    o += f'<rect x="5" y="5" width="{MW-10}" height="{MH-10}" fill="none" stroke="#24201A" stroke-width="1.6"></rect>'
    o += f'<rect x="9" y="9" width="{MW-18}" height="{MH-18}" fill="none" stroke="#24201A" stroke-width="0.6"></rect>'
    o += f'<rect x="15" y="15" width="{MW-30}" height="{MH-30}" fill="none" stroke="#24201A" stroke-width="0.6"></rect>'
    segs = ''
    step = 48.5
    i = 0; x = 15.0
    while x < MW - 15:
        x2 = min(x + step, MW - 15)
        if i % 2 == 0:
            segs += f'M{x:.1f} 9H{x2:.1f}V15H{x:.1f}Z M{x:.1f} {MH-15}H{x2:.1f}V{MH-9}H{x:.1f}Z '
        x = x2; i += 1
    i = 0; y = 15.0
    while y < MH - 15:
        y2 = min(y + step, MH - 15)
        if i % 2 == 0:
            segs += f'M9 {y:.1f}H15V{y2:.1f}H9Z M{MW-15} {y:.1f}H{MW-9}V{y2:.1f}H{MW-15}Z '
        y = y2; i += 1
    o += f'<path d="{segs}" fill="#24201A" fill-opacity="0.82"></path>'
    # lon / lat labels
    lab = ''
    for x, t in ((170, '115°40′'), (558, '116°00′'), (946, '116°20′')):
        lab += f'<path d="M{x} 15v7M{x} {MH-15}v-7" stroke="#24201A" stroke-width="0.8"></path>'
        lab += f'<text x="{x+4}" y="25" class="fm" font-size="8.5" fill="#5C5446">{t}</text>'
    for y, t in ((130, '29°50′'), (430, '29°40′'), (730, '29°30′')):
        lab += f'<path d="M15 {y}h7M{MW-15} {y}h-7" stroke="#24201A" stroke-width="0.8"></path>'
        lab += f'<text x="{MW-24}" y="{y-4}" text-anchor="end" class="fm" font-size="8.5" fill="#5C5446">{t}</text>'
    return o + lab


def arrow_pts(s0, c0, e0):
    (sx, sy), (mx, my), (ex0, ey0) = s0, c0, e0
    return _arrow(sx, sy, mx, my, ex0, ey0)


def arrow_svg(a, b, bend=0.12, seed=1):
    (x1, y1), (x2, y2) = a, b
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy)
    ux, uy = dx / L, dy / L
    sx, sy = x1 + ux * 4, y1 + uy * 4
    ex, ey = x2 - ux * 30, y2 - uy * 30
    mx, my = (sx + ex) / 2 - uy * L * bend, (sy + ey) / 2 + ux * L * bend
    return _arrow(sx, sy, mx, my, ex, ey)


def _arrow(sx, sy, mx, my, tipx, tipy):
    tx, ty = tipx - mx, tipy - my
    tl = math.hypot(tx, ty); tx, ty = tx / tl, ty / tl
    ex, ey = tipx - tx * 15, tipy - ty * 15
    tx, ty = ex - mx, ey - my
    tl = math.hypot(tx, ty); tx, ty = tx / tl, ty / tl
    hx, hy = ex + tx * 15, ey + ty * 15
    nx, ny = -ty, tx
    head = (f'M{ex+nx*10.5:.1f} {ey+ny*10.5:.1f}L{hx:.1f} {hy:.1f}L{ex-nx*10:.1f} {ey-ny*10:.1f}'
            f'Q{ex+tx*3:.1f} {ey+ty*3:.1f} {ex+nx*10.5:.1f} {ey+ny*10.5:.1f}Z')
    d = f'M{sx:.1f} {sy:.1f}Q{mx:.1f} {my:.1f} {ex+tx*2:.1f} {ey+ty*2:.1f}'
    d2 = f'M{sx+nx*1.6:.1f} {sy+ny*1.6:.1f}Q{mx+nx*2.4:.1f} {my+ny*2.4:.1f} {ex+nx*1.2:.1f} {ey+ny*1.2:.1f}'
    return (f'<g filter="url(#{P}-pencil)" opacity="0.82">'
            f'<path d="{d}" fill="none" stroke="#A8352A" stroke-width="7" stroke-linecap="round"></path>'
            f'<path d="{d2}" fill="none" stroke="#7E2620" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.7"></path>'
            f'<path d="{head}" fill="#A8352A" stroke="#A8352A" stroke-width="1.5" stroke-linejoin="round"></path></g>')


def map_svg():
    tint, contours, XYZ = contour_svg()
    clips, lakes = lakes_svg()
    # units
    JPU = {
        (7, 5): [dict(side='jp', level='X', corps='11军', quality='甲', name='波田支队', stats='2-2-6', steps='ff'),
                 dict(side='jp', level='XX', corps='11军', quality='甲', name='106师团', stats='5-4-5', steps='fft')],
        (6, 6): [dict(side='jp', level='XX', corps='11军', quality='甲', name='9师团', stats='5-4-5', steps='fff')],
        (5, 4): [dict(side='jp', level='XX', corps='11军', quality='乙', name='27师团', stats='4-4-5', steps='ffe')],
        (9, 4): [dict(side='jp', level='XX', corps='11军', quality='乙', name='101师团', stats='4-3-5', steps='ff')],
        (7, 1): [dict(side='jp', level='XX', corps='11军', quality='甲', name='6师团', stats='5-4-5', steps='fff')],
    }
    CNU = {
        (7, 6): [dict(side='cn', level='XXX', corps='粤', quality='乙', name='64军', stats='2-4-6', steps='ffe', band='#5A3A4A')],
        (7, 8): [dict(side='cn', level='XXX', corps='中央', quality='甲', name='74军', stats='3-4-6', steps='fff')],
        (4, 5): [dict(side='cn', level='XXX', corps='中央', quality='乙', name='18军', stats='2-3-6', steps='ff')],
        (5, 7): [dict(side='cn', level='XXX', corps='粤', quality='丙', name='66军', stats='1-3-6', steps='fe', band='#5A3A4A', inactive=True)],
        (6, 2): [dict(side='cn', level='XXX', corps='桂', quality='甲', name='31军', stats='3-3-7', steps='fff', band='#4A5A3A')],
    }
    occupied = set(JPU) | set(CNU)
    sel = (7, 5)
    target = (7, 6)
    zoc = set()
    for h in [(7, 6)]:
        for n in neighbors(*h):
            if n not in CNU:
                zoc.add(n)
    rng_hexes = set()
    for c in range(0, 19):
        for r in range(0, 11):
            if hdist((c, r), sel) <= 2 and (c, r) != sel and (c, r) not in occupied and (c, r) not in zoc:
                x, y = hc(c, r)
                rv = sample_spline(YANGTZE, 8)
                if not in_any_lake(x, y) and np.min(np.hypot(rv[:, 0] - x, rv[:, 1] - y)) > 36:
                    rng_hexes.add((c, r))
    rng_hexes.add(sel)
    # movement range fill + outline
    mv = ''
    edges = {}
    for h in rng_hexes:
        x, y = hc(*h)
        pts = hex_pts(x, y)
        if h != sel:
            mv += f'<path d="{poly(pts)}" fill="#B8913A" fill-opacity="0.2"></path>'
        for i in range(6):
            a = (round(pts[i][0], 1), round(pts[i][1], 1)); b = (round(pts[(i + 1) % 6][0], 1), round(pts[(i + 1) % 6][1], 1))
            key = tuple(sorted([a, b]))
            edges[key] = edges.get(key, 0) + 1
    od = ''.join(f'M{a[0]} {a[1]}L{b[0]} {b[1]}' for (a, b), n in edges.items() if n == 1)
    mv += f'<path d="{od}" fill="none" stroke="#B8913A" stroke-width="1.8" stroke-dasharray="6 4" stroke-linecap="round"></path>'
    # zoc
    zz = ''
    for h in zoc:
        x, y = hc(*h)
        zz += f'<path d="{poly(hex_pts(x, y, R-1))}" fill="url(#{P}-hatch)"></path>'
    zz += ''.join(f'<path d="{poly(hex_pts(*hc(*h), R-1))}" fill="none" stroke="#A8352A" stroke-width="0.7" stroke-opacity="0.45"></path>' for h in zoc)
    # target hex
    tx, ty = hc(*target)
    tgt = (f'<path d="{poly(hex_pts(tx, ty, R-2))}" fill="#A8352A" fill-opacity="0.08" stroke="#A8352A" stroke-width="1.6" stroke-dasharray="2 3"></path>')
    # selected hex
    sx_, sy_ = hc(*sel)
    selhex = (f'<path d="{poly(hex_pts(sx_, sy_, R-1))}" fill="#D8B865" fill-opacity="0.14" stroke="#B8913A" stroke-width="2.4"></path>'
              f'<path d="{poly(hex_pts(sx_, sy_, R-6))}" fill="none" stroke="#B8913A" stroke-width="1"></path>')
    # counters
    cs = ''
    S = 56 / Z
    allu = list(JPU.items()) + list(CNU.items())
    for h, stack in allu:
        x, y = hc(*h)
        n = len(stack)
        for i, u in enumerate(stack):
            off = (n - 1 - i) * 5
            u = dict(u)
            cs += counter(P, x - S / 2 - 1 + off, y - S / 2 - 1 - off, S, u.pop('side'), u.pop('level'), u.pop('corps'),
                          u.pop('quality'), u.pop('name'), u.pop('stats'), list(u.pop('steps')), **u)
    # stack count tag on selected
    cs += (f'<g transform="translate({sx_+19} {sy_-33}) scale({1/Z:.3f})"><rect x="0" y="0" width="15" height="13" rx="1.5" fill="#171A18" stroke="#B8913A" stroke-width="0.8"></rect>'
           f'<text x="7.5" y="10.5" text-anchor="middle" class="fb" font-weight="700" font-size="11" fill="#D8B865">2</text></g>')
    ax, ay = hc(7, 5); bx, by = hc(6, 6); k_ = 1 / Z
    arrows = (arrow_pts((ax + 31 * k_, ay - 6 * k_), (tx + 66 * k_, ty - 46 * k_), (tx + 30 * k_, ty - 8 * k_)) +
              arrow_pts((bx + 8 * k_, by + 32 * k_), (bx + 26 * k_, ty + 62 * k_), (tx - 25 * k_, ty + 27 * k_)))
    sup = support_marker(tx + 47, ty - 4, '航空', 'air', 16 / Z)

    defs = f"""<defs>
{defs_counter(P)}
<pattern id="{P}-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#A8352A" stroke-width="1.3" stroke-opacity="0.5"></line></pattern>
<filter id="{P}-pencil" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="8" result="n"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"></feDisplacementMap><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="2" result="g"></feTurbulence><feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.45" result="ga"></feColorMatrix><feComposite in="d" in2="ga" operator="in"></feComposite></filter>
<filter id="{P}-paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" seed="21"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.18  0 0 0 0.55 -0.12"></feColorMatrix></filter>
<filter id="{P}-mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.006" numOctaves="3" seed="5"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0.9 -0.3"></feColorMatrix></filter>
<g id="{P}-tree"><circle cx="0" cy="0" r="2.1" fill="#B8B88A" stroke="#6E7748" stroke-width="0.7"></circle><path d="M0 2.1v1.6" stroke="#6E7748" stroke-width="0.7"></path></g>
<g id="{P}-marsh" stroke="#5E87A0" stroke-width="0.7" fill="none" stroke-linecap="round"><path d="M-5 0h10M-3 -2.5v2M0 -3.5v3M3 -2.5v2"></path></g>
<clipPath id="{P}-inner"><rect x="15" y="15" width="{MW-30}" height="{MH-30}"></rect></clipPath>
{clips}
</defs>"""
    return f"""<svg width="{MW}" height="{MH}" viewBox="0 0 {MW} {MH}" style="position:absolute;left:0;top:0;display:block">
{defs}
<rect width="{MW}" height="{MH}" fill="#E9DFC4"></rect>
<rect width="{MW}" height="{MH}" filter="url(#{P}-mottle)" opacity="0.35"></rect>
<g clip-path="url(#{P}-inner)"><g transform="scale({Z}) translate({-OX} {-OY})">
{tint}
{contours}
{forest_svg(XYZ)}
{marsh_svg()}
{roads_svg()}
{rivers_svg()}
{lakes}
{yangtze_svg()}
{rail_svg()}
{water_labels()}
{hexgrid_svg()}
{mv}
{zz}
{tgt}
{selhex}
{cities_svg()}
{cs}
{arrows}
{sup}
</g></g>
<rect width="{MW}" height="{MH}" filter="url(#{P}-paper)" opacity="0.5" style="mix-blend-mode:multiply"></rect>
{frame_svg()}
</svg>"""


# ------------------------------------------------------------------ HTML chrome
INK, INK2, INK3 = '#24201A', '#5C5446', '#8C8270'
CARD, MAPP, KRAFT = '#F4EEDD', '#E9DFC4', '#D6C7A1'
RB, RD, RL, RT, RT2 = '#171A18', '#1F2420', '#343B35', '#E8E1CC', '#A7A08C'
RED, BRASS, BRASS2 = '#A8352A', '#B8913A', '#D8B865'


def date_of(n):
    import datetime
    d = datetime.date(1938, 6, 12) + datetime.timedelta(days=7 * (n - 1))
    return f'{d.month}/{d.day}'


def topbar():
    tags = ''
    for n in range(1, 22):
        dt = date_of(n)
        if n < 8:
            tags += (f'<div style="position:relative;width:38px;height:24px;display:flex;align-items:center;justify-content:center;'
                     f'border:1px solid {RL};color:#6E6A5C;font-size:12px;font-weight:600" class="fb">{dt}'
                     f'<svg width="38" height="24" style="position:absolute;left:-1px;top:-1px"><line x1="5" y1="19" x2="33" y2="5" stroke="#6E6A5C" stroke-width="1"></line></svg></div>')
        elif n == 8:
            tags += (f'<div style="position:relative;width:50px;height:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;'
                     f'background:{BRASS};color:{RB};box-shadow:inset 0 0 0 1px {BRASS2},inset 0 0 0 3px {BRASS},inset 0 0 0 3.6px rgba(23,26,24,.45)" class="fb">'
                     f'<span style="font-size:15px;font-weight:700;line-height:15px">{dt}</span>'
                     f'<span style="font-size:8.5px;font-weight:600;letter-spacing:.12em;line-height:9px;margin-top:1px">TURN 08</span></div>')
        else:
            tags += (f'<div style="width:38px;height:24px;display:flex;align-items:center;justify-content:center;'
                     f'border:1px solid {RL};color:{RT2};font-size:12px;font-weight:600" class="fb">{dt}</div>')

    def ibtn(name, title=''):
        return (f'<div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;'
                f'border:1px solid {RL};background:{RD};box-shadow:inset 0 1px 0 rgba(232,225,204,.05)">{icon(name, 20, RT)}</div>')
    seal = f"""<svg width="38" height="38" viewBox="0 0 38 38" style="transform:rotate(-3deg);flex:none">
<g filter="url(#tb-stamp)"><rect x="1" y="1" width="36" height="36" rx="2.5" fill="{RED}"></rect>
<rect x="3.6" y="3.6" width="30.8" height="30.8" rx="1" fill="none" stroke="{CARD}" stroke-width="0.9"></rect>
<text x="19" y="18.2" text-anchor="middle" class="fz" font-size="15.5" fill="{CARD}">武</text>
<text x="19" y="32.4" text-anchor="middle" class="fz" font-size="15.5" fill="{CARD}">汉</text></g></svg>"""
    return f"""<div style="position:absolute;left:0;top:0;width:1600px;height:56px;background:{RB};border-bottom:1px solid {RL};box-sizing:border-box;display:flex;align-items:center;padding:0 16px 0 14px;gap:0">
<svg width="0" height="0" style="position:absolute">{stamp_filter('tb-stamp', 4, -1.6, 1.85, 0.9)}</svg>
{seal}
<div style="margin-left:12px;display:flex;flex-direction:column;line-height:1">
<div class="fs" style="font-weight:700;font-size:19px;letter-spacing:.14em;color:{RT}">武汉会战<span class="fb" style="font-weight:600;font-size:20px;letter-spacing:.06em;color:{BRASS2};margin-left:6px">1938</span></div>
<div class="fm" style="font-size:9.5px;letter-spacing:.14em;color:{RT2};margin-top:5px">作战档案 · 第一号</div>
</div>
<div style="width:1px;height:30px;background:{RL};margin:0 18px 0 20px"></div>
<div style="display:flex;flex-direction:column;justify-content:center;margin-right:10px;line-height:1">
<div class="fn" style="font-size:11px;color:{RT2};letter-spacing:.1em">回合</div>
<div class="fb" style="font-size:20px;font-weight:700;color:{RT};margin-top:3px">08<span style="color:#6E6A5C;font-size:13px">/21</span></div>
</div>
<div style="display:flex;align-items:center;gap:3px">{tags}</div>
<div style="width:1px;height:30px;background:{RL};margin:0 14px"></div>
<div style="display:flex;align-items:center;gap:6px;color:{RT}">{icon('sun', 22, BRASS2)}<span class="fn" style="font-size:13px;color:{RT}">晴</span></div>
<div style="flex:1"></div>
<div style="display:flex;align-items:center;gap:8px">
{ibtn('undo')}
<div style="height:36px;display:flex;align-items:center;gap:7px;padding:0 14px 0 11px;background:{RED};color:{CARD};box-shadow:inset 0 0 0 1px #7E2620,inset 0 0 0 3px {RED},inset 0 0 0 3.7px rgba(244,238,221,.55);border-radius:2px">{icon('next', 16, CARD)}<span class="fn" style="font-size:14px;font-weight:500;letter-spacing:.1em">结束阶段</span></div>
{ibtn('sound')}
{ibtn('menu')}
</div>
</div>"""


def map_overlays():
    zoom = ''
    for i, n in enumerate(['zoomin', 'zoomout', 'fit', 'layers']):
        bt = f'border-top:1px solid {RL};' if i else ''
        zoom += f'<div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;{bt}">{icon(n, 19, RT)}</div>'
    note = f"""<div style="position:absolute;left:28px;top:26px;width:226px;transform:rotate(-1.6deg);transform-origin:left top">
<div style="position:relative;background:{CARD};padding:12px 14px 11px 14px;box-shadow:0 1px 1px rgba(0,0,0,.18),0 6px 14px -4px rgba(23,26,24,.45);border:1px solid rgba(36,32,26,.12)">
{grain_overlay('gm-ng', 0.08, 0.9)}
<svg width="18" height="40" viewBox="0 0 18 40" style="position:absolute;left:18px;top:-14px"><path d="M5 30V8a4 4 0 0 1 8 0v24a2.6 2.6 0 0 1-5.2 0V11" fill="none" stroke="#7A7466" stroke-width="1.4" stroke-linecap="round"></path></svg>
<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid rgba(36,32,26,.25);padding-bottom:5px;margin-left:22px">
<span class="fs" style="font-weight:700;font-size:12.5px;letter-spacing:.12em;color:{INK}">上一条战报</span>
<span class="fm" style="font-size:9.5px;color:{INK3}">No.0147 · 7/31</span></div>
<div class="fn" style="font-size:12px;line-height:18px;color:{INK};margin-top:6px">日方移动：<b style="font-weight:700">106师团</b>、<b style="font-weight:700">波田支队</b>沿南浔路南下，进抵马回岭以北。</div>
<div style="display:flex;justify-content:space-between;margin-top:6px"><span class="fn" style="font-size:11px;color:{INK2}">共 3 条新战报</span><span class="fn" style="font-size:11px;color:{RED};font-weight:500">查看记录 ›</span></div>
</div></div>"""
    tip = f"""<div style="position:absolute;left:28px;bottom:28px;display:flex;align-items:center;gap:10px;height:30px;padding:0 12px 0 10px;background:rgba(23,26,24,.86);border:1px solid {RL};box-shadow:0 4px 10px -4px rgba(0,0,0,.5)">
{icon('info', 16, BRASS2)}<span class="fn" style="font-size:12px;color:{RT};letter-spacing:.02em">滚轮缩放 · 拖动平移 · 点选部队查看可达范围</span>
<span style="width:1px;height:14px;background:{RL}"></span><span class="fm" style="font-size:10.5px;color:{RT2}">比例 100%</span></div>"""
    legend_rows = [
        ('<svg width="30" height="8"><path d="M1 4H29" stroke="#24201A" stroke-width="4.2"></path><path d="M1 4H29" stroke="#F4EEDD" stroke-width="2.2" stroke-dasharray="5 5"></path></svg>', '铁路'),
        ('<svg width="30" height="8"><path d="M1 4H29" stroke="#8E6038" stroke-width="1.3"></path></svg>', '公路'),
        ('<svg width="30" height="16"><circle cx="15" cy="8" r="6.5" fill="none" stroke="#A8352A" stroke-width="1.3"></circle><circle cx="15" cy="8" r="3.6" fill="none" stroke="#A8352A" stroke-width="1"></circle></svg>', '胜利点'),
        ('<svg width="30" height="16"><path d="M15 1.5l1.7 3.7 4 .4-3 2.8.8 4L15 10.4l-3.5 2 .8-4-3-2.8 4-.4z" fill="#24201A"></path></svg>', '要塞'),
        ('<svg width="30" height="16"><path d="M8 2h14l5 6-5 6H8L3 8z" fill="url(#lg-h)" stroke="#A8352A" stroke-width="0.7" stroke-opacity="0.6"></path><defs><pattern id="lg-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#A8352A" stroke-width="1.1" stroke-opacity="0.6"></line></pattern></defs></svg>', '敌控制区'),
        ('<svg width="30" height="16"><path d="M8 2h14l5 6-5 6H8L3 8z" fill="#B8913A" fill-opacity="0.22" stroke="#B8913A" stroke-width="1.2" stroke-dasharray="3 2"></path></svg>', '可移动'),
    ]
    lg = ''.join(f'<div style="display:flex;align-items:center;gap:6px;height:18px">{s}<span class="fn" style="font-size:11px;color:{INK}">{t}</span></div>' for s, t in legend_rows)
    legend = f"""<div style="position:absolute;right:26px;bottom:26px;width:196px;background:{CARD};border:1px solid {INK};box-shadow:0 0 0 2px {CARD},0 0 0 2.6px rgba(36,32,26,.6),0 6px 14px -6px rgba(0,0,0,.45);padding:9px 11px 9px 11px;box-sizing:border-box">
{grain_overlay('gm-lg', 0.07, 0.9)}
<div style="display:flex;justify-content:space-between;align-items:baseline" class="dbl"><span class="fs" style="font-weight:700;font-size:12px;letter-spacing:.3em;color:{INK};padding-bottom:3px">图例</span><span class="fm" style="font-size:9px;color:{INK3}">1:200,000</span></div>
<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:4px;margin-top:6px">{lg}</div>
<div style="margin-top:7px;display:flex;align-items:flex-end;gap:6px">
<svg width="118" height="16" viewBox="0 0 118 16"><rect x="1" y="7" width="116" height="4" fill="none" stroke="#24201A" stroke-width="0.8"></rect><rect x="1" y="7" width="29" height="4" fill="#24201A"></rect><rect x="59" y="7" width="29" height="4" fill="#24201A"></rect>
<text x="1" y="5" class="fb" font-size="8" font-weight="600" fill="#5C5446">0</text><text x="56" y="5" class="fb" font-size="8" font-weight="600" fill="#5C5446">10</text><text x="108" y="5" class="fb" font-size="8" font-weight="600" fill="#5C5446">20</text></svg>
<span class="fn" style="font-size:10px;color:{INK2};margin-bottom:2px">公里</span></div>
</div>"""
    return f"""<div style="position:absolute;right:26px;top:26px;width:36px;background:rgba(31,36,32,.94);border:1px solid {RL};box-shadow:0 6px 14px -6px rgba(0,0,0,.6)">{zoom}</div>
{note}{tip}{legend}"""


def panel():
    tabs = [('flag', '行动', True), ('hex', '格子', False), ('scale', '胜负', False), ('list', '记录', False)]
    th = ''
    for ic, t, on in tabs:
        if on:
            th += (f'<div style="position:relative;flex:1;height:38px;margin-top:0;display:flex;align-items:center;justify-content:center;gap:6px;'
                   f'background:{CARD};color:{INK};border:1px solid rgba(36,32,26,.35);border-bottom:none;border-radius:3px 3px 0 0;z-index:2">'
                   f'{icon(ic, 16, INK)}<span class="fs" style="font-weight:700;font-size:14px;letter-spacing:.12em">{t}</span>'
                   f'<span style="position:absolute;left:0;right:0;bottom:-1px;height:2px;background:{CARD}"></span></div>')
        else:
            th += (f'<div style="flex:1;height:32px;display:flex;align-items:center;justify-content:center;gap:6px;'
                   f'background:{KRAFT};color:{INK2};border:1px solid rgba(36,32,26,.28);border-bottom:none;border-radius:3px 3px 0 0;'
                   f'box-shadow:inset 0 -6px 8px -6px rgba(36,32,26,.25)">'
                   f'{icon(ic, 15, INK2)}<span class="fn" style="font-weight:500;font-size:13px;letter-spacing:.1em">{t}</span></div>')
    phases = ['开始', '预备', '调令', '支援', '11军移动', '反应', '战斗', '中方移动', '中方战斗', '结束']
    ph_rows = ''
    for row in (phases[:5], phases[5:]):
        cells = ''
        for i, p_ in enumerate(row):
            idx = phases.index(p_)
            if idx < 6:
                st = f'color:{INK3};text-decoration:line-through;text-decoration-color:rgba(36,32,26,.55);text-decoration-thickness:1px'
                bg = 'transparent'
            elif idx == 6:
                st = f'color:{CARD};font-weight:700'
                bg = INK
            else:
                st = f'color:{INK}'
                bg = 'transparent'
            num = f'<span class="fb" style="font-size:10px;font-weight:600;margin-right:3px;opacity:.7">{idx+1:02d}</span>'
            bl = f'border-left:1px solid rgba(36,32,26,.25);' if i else ''
            grow = '1.45' if len(p_) > 2 else '1'
            cells += f'<div class="fn" style="flex:{grow};height:26px;display:flex;align-items:center;justify-content:center;font-size:12px;{bl}background:{bg};{st}">{num}{p_}</div>'
        ph_rows += f'<div style="display:flex;border:1px solid rgba(36,32,26,.45)">{cells}</div>'
    # ratio strip
    ratios = ['1:2', '1:1', '2:1', '3:1', '4:1', '5:1']
    rs = ''
    for r_ in ratios:
        if r_ == '2:1':
            rs += f'<div class="fb" style="flex:1;height:26px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;background:{BRASS};color:{INK};box-shadow:inset 0 0 0 1px #8A6E2E">{r_}</div>'
        elif r_ == '3:1':
            rs += f'<div class="fb" style="flex:1;height:26px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;color:{INK3};text-decoration:line-through;outline:1px dashed rgba(36,32,26,.45);outline-offset:-3px">{r_}</div>'
        else:
            rs += f'<div class="fb" style="flex:1;height:26px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;color:{INK2}">{r_}</div>'
    results = [('攻损', RED), ('攻退', RED), ('交换', INK), ('守退', INK), ('守退', INK), ('守损', INK)]
    crt = ''
    for i, (r_, col) in enumerate(results):
        bl = 'border-left:1px solid rgba(36,32,26,.22);' if i else ''
        crt += (f'<div style="flex:1;{bl}display:flex;flex-direction:column;align-items:center">'
                f'<div class="fb" style="width:100%;height:20px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:{INK2};border-bottom:1px solid rgba(36,32,26,.22)">{i+1}</div>'
                f'<div class="fn" style="height:30px;display:flex;align-items:center;font-size:12.5px;font-weight:500;color:{col}">{r_}</div></div>')

    def unit_line(name, val, sub):
        return (f'<div style="display:flex;align-items:baseline;gap:4px;font-size:12px;line-height:19px" class="fn">'
                f'<span style="color:{INK}">{name}</span><span style="flex:1;border-bottom:1px dotted rgba(36,32,26,.4);transform:translateY(-3px)"></span>'
                f'<span class="fb" style="font-size:14px;font-weight:700;color:{INK}">{val}</span></div>')

    kv = [('航空点', '日方 2 · 中方 0'), ('江段控制', '已打通至九江'), ('江上运输', '剩余 6 步 · 舰炮 1 次')]
    kvh = ''.join(f'<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(36,32,26,.14)" class="fn"><span style="font-size:12px;color:{INK2}">{a}</span><span style="font-size:12px;color:{INK}">{b}</span></div>' for a, b in kv)

    return f"""<div style="position:absolute;left:1220px;top:56px;width:380px;height:844px;background:{RB};box-sizing:border-box;padding:10px 10px 0 8px">
<div style="display:flex;align-items:flex-end;gap:3px;height:40px;padding:0 6px 0 6px">{th}</div>
<div style="position:relative;margin-top:-1px;height:794px;background:{CARD};border:1px solid rgba(36,32,26,.35);border-bottom:none;box-shadow:0 0 0 1px rgba(0,0,0,.4),-6px 0 18px -8px rgba(0,0,0,.6);box-sizing:border-box;padding:16px 18px 0 18px;overflow:hidden">
{grain_overlay('gm-pg', 0.07, 0.85)}
<div style="position:absolute;right:0;top:0;bottom:0;width:6px;background:linear-gradient(90deg,rgba(214,199,161,0),rgba(214,199,161,.6))"></div>

<div style="position:relative;border:1px solid rgba(36,32,26,.5);box-shadow:inset 0 0 0 2px {CARD},inset 0 0 0 2.6px rgba(36,32,26,.3);padding:12px 14px 12px 14px;background:#F7F2E4">
<div class="fm" style="font-size:9.5px;letter-spacing:.14em;color:{INK3}">第08回合 · 1938年7月31日 · 晴</div>
<div class="fs" style="font-weight:900;font-size:24px;letter-spacing:.14em;color:{INK};margin-top:6px">日方 · 战斗</div>
<div class="fn" style="font-size:12px;color:{INK2};margin-top:5px;line-height:18px">选择进攻部队与目标格，确认后掷骰结算。</div>
<div style="position:absolute;right:10px;top:12px">{stamp('日方行动', RED, 92, 34, -9, 'pn-stamp', 14.5)}</div>
</div>

<div style="margin-top:14px;display:flex;flex-direction:column;gap:4px">{ph_rows}</div>

<div style="margin-top:18px;display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:5px" class="dbl">
<span class="fs" style="font-weight:700;font-size:15px;letter-spacing:.14em;color:{INK}">战斗预览</span>
<span class="fn" style="font-size:11.5px;color:{INK2}">目标 马回岭 · 丘陵</span></div>

<div style="display:flex;align-items:stretch;margin-top:10px;gap:0">
<div style="flex:1">
<div class="fn" style="font-size:11px;letter-spacing:.14em;color:{INK2}">进攻力</div>
<div class="fb" style="font-size:44px;font-weight:700;line-height:44px;color:{INK};margin-top:2px">12</div>
<div style="margin-top:4px">{unit_line('106师团', 5, '')}{unit_line('波田支队', 2, '')}{unit_line('9师团', 5, '')}</div>
</div>
<div style="width:46px;display:flex;flex-direction:column;align-items:center;padding-top:20px">
<span class="fs" style="font-weight:700;font-size:14px;color:{INK3};font-style:italic">对</span>
<div style="flex:1;width:1px;background:rgba(36,32,26,.25);margin-top:6px"></div></div>
<div style="flex:1">
<div class="fn" style="font-size:11px;letter-spacing:.14em;color:{INK2}">防御力</div>
<div class="fb" style="font-size:44px;font-weight:700;line-height:44px;color:{RED};margin-top:2px">4</div>
<div style="margin-top:4px">{unit_line('64军', 4, '')}
<div class="fn" style="font-size:11px;color:{INK3};line-height:18px;margin-top:1px">粤军 · 乙等 · 补给正常</div></div>
</div></div>

<div style="margin-top:12px;display:flex;align-items:center;gap:8px;background:rgba(214,199,161,.35);border:1px solid rgba(36,32,26,.18);padding:8px 10px">
<div style="text-align:center"><div class="fn" style="font-size:10px;color:{INK2}">原始比例</div><div class="fb" style="font-size:22px;font-weight:700;color:{INK2};line-height:24px">3:1</div></div>
<svg width="22" height="12" viewBox="0 0 22 12"><path d="M1 6h18M15 2l4 4-4 4" fill="none" stroke="#5C5446" stroke-width="1.2"></path></svg>
<div style="flex:1;text-align:center"><div class="fn" style="font-size:10px;color:{INK2}">地形修正</div><div class="fn" style="font-size:12.5px;font-weight:500;color:{INK};line-height:24px">丘陵 · 左移 1 栏</div></div>
<svg width="22" height="12" viewBox="0 0 22 12"><path d="M1 6h18M15 2l4 4-4 4" fill="none" stroke="#5C5446" stroke-width="1.2"></path></svg>
<div style="text-align:center;padding:2px 10px;background:{INK};box-shadow:inset 0 0 0 1px {BRASS}"><div class="fn" style="font-size:10px;color:{BRASS2}">最终</div><div class="fb" style="font-size:22px;font-weight:700;color:{CARD};line-height:24px">2:1</div></div>
</div>

<div style="margin-top:12px;display:flex;justify-content:space-between;align-items:baseline"><span class="fn" style="font-size:11.5px;color:{INK2};letter-spacing:.06em">战斗结果表</span><span class="fm" style="font-size:9.5px;color:{INK3}">CRT · 2:1 栏</span></div>
<div style="margin-top:5px;display:flex;border:1px solid rgba(36,32,26,.45);border-bottom:none">{rs}</div>
<div style="display:flex;border:1px solid rgba(36,32,26,.45);background:#F8F4E8">
<div class="fn" style="width:34px;display:flex;flex-direction:column;border-right:1px solid rgba(36,32,26,.3)"><div style="height:20px;font-size:10px;color:{INK3};display:flex;align-items:center;justify-content:center;border-bottom:1px solid rgba(36,32,26,.22)">骰点</div><div style="height:30px;font-size:10px;color:{INK3};display:flex;align-items:center;justify-content:center">结果</div></div>
{crt}</div>

<div style="margin-top:16px;display:flex;gap:10px">
<div style="flex:1.6;height:42px;display:flex;align-items:center;justify-content:center;gap:8px;background:{RED};color:{CARD};border-radius:2px;box-shadow:inset 0 0 0 1px #7E2620,inset 0 0 0 3px {RED},inset 0 0 0 3.7px rgba(244,238,221,.55),0 2px 0 #6E221B">{icon('dice', 19, CARD)}<span class="fn" style="font-size:15px;font-weight:700;letter-spacing:.3em">掷骰</span></div>
<div style="flex:1;height:42px;display:flex;align-items:center;justify-content:center;border:1px solid {INK};border-radius:2px;color:{INK}"><span class="fn" style="font-size:14px;font-weight:500;letter-spacing:.3em">取消</span></div>
</div>

<div style="margin-top:20px;padding-bottom:5px" class="dbl"><span class="fs" style="font-weight:700;font-size:15px;letter-spacing:.14em;color:{INK}">本回合</span></div>
<div style="margin-top:2px">{kvh}</div>
<svg width="0" height="0" style="position:absolute">{stamp_filter('pn-stamp', 3)}</svg>
</div></div>"""


def build():
    body = f"""<div style="position:relative;width:1600px;height:900px;overflow:hidden;background:{RB};font-family:'Noto Sans SC',sans-serif">
{topbar()}
<div style="position:absolute;left:0;top:56px;width:1220px;height:844px;overflow:hidden">
{map_svg()}
{map_overlays()}
</div>
{panel()}
</div>"""
    return page('对局主界面', 1600, 900, body)


if __name__ == '__main__':
    open('/home/user/design/project/Game.dc.html', 'w').write(build())
    print('ok')
