"""Trace the Yangtze main channel through the AMS water mask (least-cost path, wide water preferred)."""
import sys, math, json, numpy as np, cv2
from skimage.graph import route_through_array
sys.path.insert(0, '.')
from geo import LON0, LAT0, KX, KY, YANGTZE
PX = 0.08; F = 3                      # work at 0.24 km/px
w = cv2.imread('mask_water.png', 0)
ws = cv2.resize(w, (w.shape[1] // F, w.shape[0] // F), interpolation=cv2.INTER_AREA) > 100
dist = cv2.distanceTransform(ws.astype(np.uint8), cv2.DIST_L2, 5)
cost = np.where(ws, 1.0 / (0.5 + dist) ** 2 + 0.02, 200.0)
# soft corridor around the current hand-drawn line so the path cannot wander off through big lakes
def kpx(lon, lat): return ((lon - LON0) * KX / (PX * F), (LAT0 - lat) * KY / (PX * F))
corr = np.zeros_like(ws, np.uint8)
pts = np.array([kpx(*p) for p in YANGTZE], np.int32)
cv2.polylines(corr, [pts], False, 1, thickness=int(2 * 15 / (PX * F)))   # +-15 km
cost = np.where(corr > 0, cost, 2000.0)
H, W = ws.shape
start = tuple(int(v) for v in pts[0][::-1]); end = tuple(int(v) for v in pts[-1][::-1])
start = (min(max(start[0], 0), H - 1), min(max(start[1], 0), W - 1)); end = (min(max(end[0], 0), H - 1), min(max(end[1], 0), W - 1))
WAY = [(113.9493, 30.2991), (113.9009, 30.2811), (113.8743, 30.2299), (113.8977, 30.193), (113.9316, 30.1922), (113.975, 30.2075)]   # around the Pai-chou loop
stops = [start] + [tuple(int(v) for v in kpx(*p)[::-1]) for p in WAY] + [end]
path = []
for i, (a, b) in enumerate(zip(stops, stops[1:])):
    if 1 <= i < len(WAY):          # inside the loop: straight joins between channel points
        seg = [a, b]
    else:
        seg, _ = route_through_array(cost, a, b, fully_connected=True, geometric=True)
    path += seg if not path else seg[1:]
path = np.array(path)[:, ::-1].astype(np.float32)          # x, y
ap = cv2.approxPolyDP(path.reshape(-1, 1, 2), 0.6 / (PX * F), False).reshape(-1, 2)   # 0.6 km tolerance
ll = [(round(float(LON0 + x * PX * F / KX), 3), round(float(LAT0 - y * PX * F / KY), 3)) for x, y in ap]
json.dump(ll, open('yangtze_ams.json', 'w'))
print(len(path), 'pts ->', len(ll)); print(ll)
# channel mask for later subtraction (river pixels near the traced path that are water)
chan = np.zeros_like(w)
cv2.polylines(chan, [(path * F).astype(np.int32)], False, 255, thickness=int(2 * 2.2 / PX))
cv2.imwrite('mask_yangtze.png', chan)
