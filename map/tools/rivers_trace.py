"""Trace each tributary through AMS blue linework, constrained to a corridor around the hand-drawn line."""
import sys, json, numpy as np, cv2
from skimage.graph import route_through_array
sys.path.insert(0, '.')
from geo import LON0, LAT0, KX, KY, RIVERS
PX = 0.08; F = 2                     # 0.16 km/px
m = cv2.imread('mosaic.png').astype(np.int16)
B, G, R = m[..., 0], m[..., 1], m[..., 2]
blue = ((B - R > 18) & (B - G > 4)).astype(np.uint8)
blue = cv2.resize(blue * 255, (blue.shape[1] // F, blue.shape[0] // F), interpolation=cv2.INTER_AREA) > 40
blue = cv2.dilate(blue.astype(np.uint8), np.ones((2, 2), np.uint8)) > 0
def kpx(lon, lat): return ((lon - LON0) * KX / (PX * F), (LAT0 - lat) * KY / (PX * F))
H, W = blue.shape
out = {}
for name, pts in RIVERS.items():
    corr = np.zeros((H, W), np.uint8)
    P = np.array([kpx(*p) for p in pts], np.int32)
    cv2.polylines(corr, [P], False, 1, thickness=int(2 * 7 / (PX * F)))
    # prefer staying near the old line a little, to avoid jumping to parallel streams
    near = np.zeros((H, W), np.uint8); cv2.polylines(near, [P], False, 1, thickness=int(2 * 3 / (PX * F)))
    cost = np.where(blue, 1.0, 25.0) * np.where(near > 0, 1.0, 1.6)
    cost = np.where(corr > 0, cost, 1e4)
    clip = lambda p: (min(max(int(p[1]), 0), H - 1), min(max(int(p[0]), 0), W - 1))
    path, c = route_through_array(cost, clip(P[0]), clip(P[-1]), fully_connected=True, geometric=True)
    path = np.array(path)[:, ::-1].astype(np.float32)
    onblue = blue[path[:, 1].astype(int), path[:, 0].astype(int)].mean()
    ap = cv2.approxPolyDP(path.reshape(-1, 1, 2), 0.8 / (PX * F), False).reshape(-1, 2)
    out[name] = [(round(float(LON0 + x * PX * F / KX), 3), round(float(LAT0 - y * PX * F / KY), 3)) for x, y in ap]
    print(f'{name}: {len(out[name])} pts, {onblue:.0%} on blue')
json.dump(out, open('rivers_ams.json', 'w'), ensure_ascii=False)
