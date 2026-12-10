"""Trace railways through AMS black linework between given stations (corridor-constrained least-cost path)."""
import sys, json, numpy as np, cv2
from skimage.graph import route_through_array
sys.path.insert(0, '.')
from geo import LON0, LAT0, KX, KY
PX = 0.08
m = cv2.imread('mosaic.png').astype(np.int16)
B, G, R = m[..., 0], m[..., 1], m[..., 2]
I = (B + G + R) // 3
bI = cv2.medianBlur(I.astype(np.uint8), 31).astype(np.int16)
black = (I < bI - 70) & (np.abs(R - G) < 30) & (np.abs(G - B) < 30)
black = cv2.dilate(black.astype(np.uint8), np.ones((2, 2), np.uint8)) > 0
H, W = black.shape
def kpx(lon, lat): return ((lon - LON0) * KX / PX, (LAT0 - lat) * KY / PX)
clip = lambda p: (min(max(int(round(p[1])), 0), H - 1), min(max(int(round(p[0])), 0), W - 1))
spec = json.loads(open(sys.argv[1]).read())
out = {}
for name, pts in spec.items():
    full = []; legs = []
    for a, b in zip(pts, pts[1:]):
        A, Bp = np.array(kpx(*a)), np.array(kpx(*b))
        x0, y0 = np.minimum(A, Bp) - 6 / PX; x1, y1 = np.maximum(A, Bp) + 6 / PX
        x0, y0 = int(max(x0, 0)), int(max(y0, 0)); x1, y1 = int(min(x1, W)), int(min(y1, H))
        sub = black[y0:y1, x0:x1]
        corr = np.zeros(sub.shape, np.uint8)
        cv2.line(corr, tuple((A - [x0, y0]).astype(int)), tuple((Bp - [x0, y0]).astype(int)), 1, thickness=int(2 * 5 / PX))
        cost = np.where(sub, 1.0, 10.0); cost = np.where(corr > 0, cost, 1e4)
        a_ = clip(A - [x0, y0]); b_ = clip(Bp - [x0, y0])
        a_ = (min(a_[0], sub.shape[0] - 1), min(a_[1], sub.shape[1] - 1)); b_ = (min(b_[0], sub.shape[0] - 1), min(b_[1], sub.shape[1] - 1))
        path, _ = route_through_array(cost, a_, b_, fully_connected=True, geometric=True)
        path = np.array(path) + [y0, x0]
        legs.append(round(float(black[path[:, 0], path[:, 1]].mean()), 2))
        full += [tuple(p) for p in path] if not full else [tuple(p) for p in path[1:]]
    fp = np.array(full)[:, ::-1].astype(np.float32)
    ap = cv2.approxPolyDP(fp.reshape(-1, 1, 2), 0.6 / PX, False).reshape(-1, 2)
    out[name] = dict(legs=legs, line=[(round(float(LON0 + x * PX / KX), 3), round(float(LAT0 - y * PX / KY), 3)) for x, y in ap])
    print(name, legs)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
