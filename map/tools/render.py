import math, pickle, sys, re
sys.path.insert(0, '.')
from geo import *
(res, vxy) = pickle.load(open('grid.pkl', 'rb'))
R = D / math.sqrt(3); CW = 1.5 * R
S, OX, OY = 1.95, 40, 76
def center(c, r): return (R + c * CW, D / 2 + r * D + (D / 2 if c % 2 else 0))
def P(x, y): return (OX + S * x, OY + S * y)
def hc(h): return P(*center(*h))
def f(v): return str(int(round(v))) if abs(v - round(v)) < 0.26 or True else ''
def path_xy(pts): return 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in pts)
def vpath(vs): return path_xy([P(*vxy[v]) for v in vs])
def hpath(hs):
    # smooth curve through hexside midpoints, bending at hex centres
    p = [hc(h) for h in hs]
    if len(p) < 3: return path_xy(p)
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    d = f'M{f(p[0][0])} {f(p[0][1])}L' + '{} {}'.format(*map(f, mid(p[0], p[1])))
    for i in range(1, len(p) - 1):
        m = mid(p[i], p[i + 1])
        d += f'Q{f(p[i][0])} {f(p[i][1])} {f(m[0])} {f(m[1])}'
    return d + f'L{f(p[-1][0])} {f(p[-1][1])}'

terr = res['terr']
T = ''.join(terr[(c, r)] for c in range(COLS) for r in range(ROWS))
MAP_W = S * (2 * R + CW * (COLS - 1)); MAP_H = S * (D * ROWS + D / 2)
print('map px', MAP_W, MAP_H, 'bottom', OY + MAP_H)

towns = res['towns']
def tp(name): return hc(towns[name][0])

# ---------- label placement
labels = {}   # name -> (x, y, anchor, size, weight)
BIG = {'信阳', '九江', '安庆', '合肥', '南昌'}
WUHAN = {'汉口', '武昌', '汉阳'}
manual = {'合肥': (-8, 12.5/3, 'end'), '德安': (11, 11/3, 'start'), '瑞昌': (-7, 11/3, 'end'), '武穴': (7, 12, 'start'), '田家镇': (8, 11/3, 'start'), '富池口': (-7, 11/3, 'end'), '鄂城': (-7, 11/3, 'end'), '南昌': (11, 12.5/3, 'start'), '马当': (-8, -6, 'end')}
placed = []
def box(x, y, w, h): return (x, y, x + w, y + h)
def overlap(a, b): return not (a[2] < b[0] or b[2] < a[0] or a[3] < b[1] or b[3] < a[1])
def width(txt, size): return len(txt) * size * 1.0
for name, (h, kind) in towns.items():
    x, y = hc(h)
    placed.append(box(x - 4, y - 4, 8, 8))
order = sorted(towns, key=lambda n: (n not in manual, n not in BIG, n))
for name in order:
    if name in WUHAN: continue
    h, kind = towns[name]; x, y = hc(h)
    size = 12.5 if name in BIG else 11
    w = width(name, size)
    cands = [(7, size / 3, 'start'), (-7, size / 3, 'end'), (0, -8, 'middle'), (0, size + 6, 'middle'),
             (7, -5, 'start'), (-7, -5, 'end'), (7, size, 'start'), (-7, size, 'end')]
    if name in manual:
        dx, dy, anc = manual[name]; lx = x + dx; ly = y + dy
        bx = lx if anc == 'start' else (lx - w if anc == 'end' else lx - w / 2)
        placed.append(box(bx - 1, ly - size * 0.85, w + 2, size * 1.05)); labels[name] = (lx, ly, anc, size); continue
    for dx, dy, anc in cands:
        lx = x + dx; ly = y + dy
        bx = lx if anc == 'start' else (lx - w if anc == 'end' else lx - w / 2)
        b = box(bx - 1, ly - size * 0.85, w + 2, size * 1.05)
        if b[0] < OX or b[2] > OX + MAP_W + 20 or b[1] < OY: continue
        if not any(overlap(b, p) for p in placed):
            placed.append(b); labels[name] = (lx, ly, anc, size); break
    else:
        labels[name] = (x + 7, y + size / 3, 'start', size); print('forced', name)
pickle.dump(labels, open('labels.pkl', 'wb'))

# ---------- emit
out = []   # JSX body pieces
def T_(id_, x, y, txt, size=11, fill='ink', anchor='start', weight=None, italic=False, extra=''):
    a = f" textAnchor='{anchor}'" if anchor != 'start' else ''
    w = f" fontWeight='{weight}'" if weight else ''
    it = " fontStyle='italic'" if italic else ''
    return f"<text data-claude-text-id='{id_}' x='{f(x)}' y='{f(y)}' fontSize='{size}'{a}{w}{it} fill={{{fill}}}{extra}>{txt}</text>"

def hexpts(h, shrink=0):
    cx, cy = hc(h); rr = S * R - shrink
    return ' '.join(f'{f(cx + rr * math.cos(math.radians(a)))},{f(cy + rr * math.sin(math.radians(a)))}' for a in range(0, 360, 60))

ids_used = set()
def nid(base):
    i = base; k = 2
    while i in ids_used: i = f'{base}-{k}'; k += 1
    ids_used.add(i); return i

W = 760
LEG_Y = OY + MAP_H + 34
pieces = []
pieces.append(T_('title', 24, 28, '日军四条进攻走廊被大别山、长江、庐山和鄱阳湖隔开', 15, 'ink', weight='600'))
pieces.append(T_('subtitle', 24, 48, '六角格地图草图：40列 × 42行，每格10公里。地形按格中心判定，位置为近似', 11.5, 'quiet'))
# hex numbers
g = ["<g data-claude-anchor='hex-numbers'>"]
for c in [0, 4, 9, 14, 19, 24, 29, 34, 39]:
    x, _ = hc((c, 0)); g.append(T_(nid(f'col-{c+1:02d}'), x, OY - 6, f'{c+1:02d}', 10.5, 'quiet', 'middle'))
for r in [0, 4, 9, 14, 19, 24, 29, 34, 39, 41]:
    _, y = hc((0, r)); g.append(T_(nid(f'row-{r+1:02d}'), OX - 6, y + 3.5, f'{r+1:02d}', 10.5, 'quiet', 'end'))
g.append('</g>'); pieces.append(''.join(g))
# hexes (loop in module)
pieces.append("<g data-claude-anchor='terrain'>{Array.from({length: 1680}, (_, i) => { const c = Math.floor(i / 42), r = i % 42, t = T.at(i); return <polygon key={i} points={hx(c, r)} fill={t === 'p' ? 'none' : (t === 'w' || t === 's' ? water : relief)} fillOpacity={t === 'w' ? 0.42 : t === 's' ? 0.16 : t === 'm' ? 0.34 : t === 'h' ? 0.13 : 0} stroke={grid} strokeWidth='0.5'/>; })}</g>")
# VP and Wuhan hexes
VP = ['信阳', '咸宁', '九江', '田家镇', '德安', '南昌']
vp = ["<g data-claude-anchor='vp-hexes' fill='none' stroke={ink} strokeWidth='1.6'>"]
for n in VP: vp.append(f"<polygon points='{hexpts(towns[n][0], 0.6)}'/>")
vp.append('</g>'); pieces.append(''.join(vp))
wh = ["<g data-claude-anchor='wuhan' fill={accent} fillOpacity='0.22' stroke={accent} strokeWidth='2'>"]
for n in ['汉口', '武昌', '汉阳']: wh.append(f"<polygon points='{hexpts(towns[n][0], 0.8)}'/>")
wh.append('</g>'); pieces.append(''.join(wh))
# rivers
rv = ["<g data-claude-anchor='rivers' fill='none' stroke={water} strokeWidth='1.4' strokeLinejoin='round'>"]
for k, vs in res['rivers'].items(): rv.append(f"<path d='{vpath(vs)}'/>")
rv.append('</g>'); pieces.append(''.join(rv))
pieces.append(f"<g data-claude-anchor='yangtze'><path d='{vpath(res['yangtze'])}' fill='none' stroke={{water}} strokeWidth='3.4' strokeLinejoin='round'/></g>")
# rails and roads
rl = ["<g data-claude-anchor='rail' fill='none' stroke={ink} strokeWidth='2' strokeLinejoin='round'>"]
for k, hs in res['rail'].items():
    dash = " strokeDasharray='5 3'" if k in ('南浔', '淮南') else ''
    rl.append(f"<path d='{hpath(hs)}'{dash}/>")
rl.append('</g>')
rd = ["<g data-claude-anchor='roads' fill='none' stroke={road} strokeWidth='1.6' strokeLinejoin='round'>"]
for k, hs in res['road'].items(): rd.append(f"<path d='{hpath(hs)}'/>")
rd.append('</g>')
pieces.append(''.join(rd)); pieces.append(''.join(rl))
# blocking lines across the Yangtze
def river_bar(lon, lat, name):
    import numpy as np
    x0, y0 = (lon - LON0) * KX, (LAT0 - lat) * KY
    vs = res['yangtze']; pts = [vxy[v] for v in vs]
    i = min(range(len(pts)), key=lambda j: (pts[j][0] - x0) ** 2 + (pts[j][1] - y0) ** 2)
    a = pts[max(i - 1, 0)]; b = pts[min(i + 1, len(pts) - 1)]
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    cx, cy = P(*pts[i]); h = 7
    return f"<line x1='{f(cx - nx * h)}' y1='{f(cy - ny * h)}' x2='{f(cx + nx * h)}' y2='{f(cy + ny * h)}'/>"
bars = [(116.66, 29.95, '马当'), (115.41, 29.91, '田家镇'), (114.90, 30.42, '黄鄂')]
pieces.append("<g data-claude-anchor='blocking-lines' stroke={ink} strokeWidth='3.2' strokeLinecap='round'>" + ''.join(river_bar(*b) for b in bars) + '</g>')
# towns
dots = ["<g data-claude-anchor='towns'>"]
for n, (h, kind) in towns.items():
    x, y = hc(h)
    if kind == 'F': dots.append(f"<rect x='{f(x-3.5)}' y='{f(y-3.5)}' width='7' height='7' fill={{ink}}/>")
    elif kind in ('P', 'X'): dots.append(f"<path d='M{f(x)} {f(y-4.5)}L{f(x+4.5)} {f(y+3.5)}L{f(x-4.5)} {f(y+3.5)}Z' fill={{ink}}/>")
    elif kind == 'W': dots.append(f"<circle cx='{f(x)}' cy='{f(y)}' r='3' fill={{ink}}/>")
    else: dots.append(f"<circle cx='{f(x)}' cy='{f(y)}' r='{4 if n in BIG else 2.6}' fill={{ink}}/>")
dots.append('</g>'); pieces.append(''.join(dots))
pickle.dump((pieces, ids_used), open('pieces.pkl', 'wb'))
print(len(''.join(pieces)))
