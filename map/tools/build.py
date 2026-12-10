import math, json, collections, sys
sys.path.insert(0, '.')
from geo import *

R = D / math.sqrt(3)          # circumradius, km
CW = 1.5 * R                  # column spacing, km

def km(lon, lat):
    return ((lon - LON0) * KX, (LAT0 - lat) * KY)

def center(c, r):
    return (R + c * CW, D / 2 + r * D + (D / 2 if c % 2 else 0))

def pip(x, y, poly):
    inside = False
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]; x2, y2 = poly[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside

def kpoly(poly):
    return [km(*p) for p in poly]

layers = [('w', [kpoly(p) for p in WATER]), ('s', [kpoly(p) for p in MARSH]),
          ('m', [kpoly(p) for p in MOUNTAIN]), ('h', [kpoly(p) for p in HILL])]

terr = {}
for c in range(COLS):
    for r in range(ROWS):
        x, y = center(c, r); t = 'p'
        for code, polys in layers:
            if any(pip(x, y, p) for p in polys):
                t = code; break
        terr[(c, r)] = t

# terrain classified from the AMS L500 sheets (cls.py) replaces the hand-drawn polygons
import os, pickle as _pk
if os.path.exists('cls.pkl'):
    terr = _pk.load(open('cls.pkl', 'rb'))

def hex_at(x, y):
    # nearest centre
    c0 = round((x - R) / CW)
    best = None
    for c in range(c0 - 1, c0 + 2):
        if not 0 <= c < COLS: continue
        r0 = round((y - D / 2 - (D / 2 if c % 2 else 0)) / D)
        for r in range(r0 - 1, r0 + 2):
            if not 0 <= r < ROWS: continue
            cx, cy = center(c, r); d = (cx - x) ** 2 + (cy - y) ** 2
            if best is None or d < best[0]: best = (d, c, r)
    return best[1], best[2]

# ---- cube coords for hex lines (odd columns shifted down = "odd-q")
def to_cube(c, r):
    q = c; z = r - (c - (c & 1)) // 2; return (q, -q - z, z)
def from_cube(q, y, z):
    c = q; r = z + (c - (c & 1)) // 2; return (c, r)
def cube_round(q, y, z):
    rq, ry, rz = round(q), round(y), round(z)
    dq, dy, dz = abs(rq - q), abs(ry - y), abs(rz - z)
    if dq > dy and dq > dz: rq = -ry - rz
    elif dy > dz: ry = -rq - rz
    else: rz = -rq - ry
    return rq, ry, rz
def hex_line(a, b):
    A, B = to_cube(*a), to_cube(*b)
    n = max(abs(A[i] - B[i]) for i in range(3))
    out = []
    for i in range(n + 1):
        t = i / n if n else 0
        out.append(from_cube(*cube_round(*(A[k] + (B[k] - A[k]) * t + 1e-6 * (k + 1) for k in range(3)))))
    return out

def sample(pts, step=1.0):
    kp = [km(*p) for p in pts]; out = []
    for (x1, y1), (x2, y2) in zip(kp, kp[1:]):
        n = max(1, int(math.hypot(x2 - x1, y2 - y1) / step))
        for i in range(n): out.append((x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n))
    out.append(kp[-1]); return out

def simplify(pts, tol):
    """Douglas-Peucker on (lon, lat) points with tolerance in km."""
    if len(pts) < 3: return list(pts)
    K = [km(*p) for p in pts]
    def rec(i, j):
        (x1, y1), (x2, y2) = K[i], K[j]; L = math.hypot(x2 - x1, y2 - y1) or 1e-9
        best, bi = 0, None
        for k in range(i + 1, j):
            d = abs((x2 - x1) * (y1 - K[k][1]) - (x1 - K[k][0]) * (y2 - y1)) / L
            if d > best: best, bi = d, k
        if best > tol: return rec(i, bi)[:-1] + rec(bi, j)
        return [i, j]
    return [pts[i] for i in rec(0, len(pts) - 1)]

def unloop(seq):
    out = []
    for h in seq:
        if h in out: out = out[:out.index(h) + 1]
        else: out.append(h)
    return out

def snap_centres(pts, tol=2.0):
    pts = simplify(pts, tol)
    seq = []
    for x, y in sample(pts):
        h = hex_at(x, y)
        if not seq or seq[-1] != h: seq.append(h)
    out = [seq[0]]
    for h in seq[1:]:
        out.extend(hex_line(out[-1], h)[1:])
    return unloop(out)

# ---- hexside graph for rivers
def verts(c, r):
    cx, cy = center(c, r)
    return [(round(cx + R * math.cos(math.radians(a)), 3), round(cy + R * math.sin(math.radians(a)), 3)) for a in range(0, 360, 60)]
vid = {}; vxy = []; adj = collections.defaultdict(set)
def key(p): return (round(p[0], 1), round(p[1], 1))
for c in range(COLS):
    for r in range(ROWS):
        vs = verts(c, r); ids = []
        for p in vs:
            k = key(p)
            if k not in vid: vid[k] = len(vxy); vxy.append(p)
            ids.append(vid[k])
        for i in range(6):
            a, b = ids[i], ids[(i + 1) % 6]; adj[a].add(b); adj[b].add(a)
import numpy as np
V = np.array(vxy)
def nearest_v(x, y):
    return int(np.argmin((V[:, 0] - x) ** 2 + (V[:, 1] - y) ** 2))
def bfs(a, b):
    prev = {a: None}; q = collections.deque([a])
    while q:
        u = q.popleft()
        if u == b: break
        for w in adj[u]:
            if w not in prev: prev[w] = u; q.append(w)
    path = []; u = b
    while u is not None: path.append(u); u = prev[u]
    return path[::-1]
def snap_sides(pts, tol=1.5):
    pts = simplify(pts, tol)
    seq = []
    for x, y in sample(pts, 0.5):
        v = nearest_v(x, y)
        if not seq or seq[-1] != v: seq.append(v)
    out = [seq[0]]
    for v in seq[1:]:
        p = bfs(out[-1], v)
        out.extend(p[1:])
    # remove immediate back-and-forth
    clean = []
    for v in out:
        if len(clean) >= 2 and clean[-2] == v: clean.pop()
        else: clean.append(v)
    return clean

def side_hexes(path):
    """hexes on each side of a vertex path -> list of hexside pairs"""
    pairs = []
    for a, b in zip(path, path[1:]):
        m = ((vxy[a][0] + vxy[b][0]) / 2, (vxy[a][1] + vxy[b][1]) / 2)
        hs = []
        for c in range(COLS):
            pass
        pairs.append(m)
    return pairs

result = {
    'terr': terr,
    'yangtze': snap_sides(YANGTZE, 0.8),
    'rivers': {k: snap_sides(v) for k, v in RIVERS.items()},
    'rail': {k: snap_centres(v) for k, v in RAIL.items()},
    'road': {k: snap_centres(v) for k, v in ROAD.items()},
    'towns': {k: (hex_at(*km(v[0], v[1])), v[2]) for k, v in TOWNS.items()},
}
# ---- keep every town on its real bank of the Yangtze as snapped to hexsides, and one town per hex
def north_poly(line_xy):
    W_ = R * 2 + CW * (COLS - 1); H_ = D * ROWS + D / 2
    pts = list(line_xy)
    if pts[0][0] < pts[-1][0]: pts = pts[::-1]          # run east -> west
    return pts + [(-50, -50), (W_ + 50, -50)]
NP_fine = north_poly([km(*p) for p in YANGTZE])
NP_hex = north_poly([vxy[v] for v in result['yangtze']])
def nb(x, y, poly): return pip(x, y, poly)
order = sorted(result['towns'], key=lambda k: 'WCFPXT'.index(result['towns'][k][1]))
taken = {}
moved = []
for k in order:
    lon, lat, kind = TOWNS[k]
    x, y = km(lon, lat); side = nb(x, y, NP_fine)
    cands = sorted(((cx - x) ** 2 + (cy - y) ** 2, (c, r)) for c in range(COLS) for r in range(ROWS)
                   for cx, cy in [center(c, r)] if (cx - x) ** 2 + (cy - y) ** 2 < 15 ** 2)
    best = None
    for d2, h in cands:
        if nb(*center(*h), NP_hex) != side or h in taken: continue
        if terr[h] == 'w' and kind in 'WC': continue
        best = h; break
    if best is None: best = result['towns'][k][0]
    if best != result['towns'][k][0]: moved.append((k, result['towns'][k][0], best))
    taken[best] = k; result['towns'][k] = (best, kind)
# town hexes are never open water; city hexes count as plain/urban
for k, (h, kind) in result['towns'].items():
    if terr[h] == 'w': terr[h] = 's'
    if kind in 'WC' and terr[h] == 's': terr[h] = 'p'
print('moved for bank/collision', [(k, f'{a[0]+1:02d}{a[1]+1:02d}', f'{b[0]+1:02d}{b[1]+1:02d}') for k, a, b in moved])
import pickle
pickle.dump((result, vxy), open('grid.pkl', 'wb'))
cnt = collections.Counter(terr.values())
print('hexes', len(terr), dict(cnt))
print('width km', R * 2 + CW * (COLS - 1), 'height km', D * ROWS + D / 2)
print('east lon', LON0 + (R * 2 + CW * (COLS - 1)) / KX, 'south lat', LAT0 - (D * ROWS + D / 2) / KY)
# town collisions
inv = collections.defaultdict(list)
for k, (h, kind) in result['towns'].items(): inv[h].append(k)
print('shared hexes', {f'{h[0]+1:02d}{h[1]+1:02d}': v for h, v in inv.items() if len(v) > 1})
for k, (h, kind) in sorted(result['towns'].items(), key=lambda t: t[1][0]):
    print(k, f'{h[0]+1:02d}{h[1]+1:02d}', terr[h], end='; ')
