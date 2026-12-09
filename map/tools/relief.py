"""Relief index per hex: fraction of brown contour ink (relative to local paper colour), text blobs removed."""
import sys, math, pickle, numpy as np, cv2
sys.path.insert(0, '.')
from geo import LON0, LAT0, KX, KY, COLS, ROWS, D
PX = 0.08
R = D / math.sqrt(3); CW = 1.5 * R
m = cv2.imread('mosaic.png').astype(np.int16)
B, G, Rr = m[..., 0], m[..., 1], m[..., 2]
bg = np.stack([cv2.medianBlur(m[..., i].astype(np.uint8), 31) for i in range(3)], -1).astype(np.int16)
bB, bG, bR = bg[..., 0], bg[..., 1], bg[..., 2]
c1 = (Rr - G) - (bR - bG); c2 = (G - B) - (bG - bB)
I = (Rr + G + B) // 3; bI = (bR + bG + bB) // 3
strict = (c1 > 6) & (c2 > 0) & (Rr - G < 70) & (I < bI - 8)
relax = (c1 > 3) & (c2 > -4) & (Rr - G < 70) & (I < bI - 10) & (I > bI - 95) & (Rr - B > 8)
greenbg = (bG - bR > 6)
mask = ((strict | relax) & ~greenbg).astype(np.uint8)
gmask = (greenbg & (I < bI - 12) & (I > bI - 90) & ~(B - Rr > 15)).astype(np.uint8)
# remove red text: dilate saturated-red seeds and drop mask pixels near them
red = ((Rr - G > 45) & (Rr - B > 35)).astype(np.uint8)
red = cv2.dilate(red, np.ones((5, 5), np.uint8))
mask &= (1 - red)
# remove compact components (text glyphs): extent < 12 px
n, lab, st, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
keep = np.maximum(st[:, 2], st[:, 3]) >= 12; keep[0] = False
mask = keep[lab].astype(np.uint8)
gmask &= (1 - red)
cv2.imwrite('mask_relief.png', np.maximum(mask, gmask) * 255)
WG = 0.4                                   # contour pickup over green woods is ~2.5x denser than on paper
comb = mask.astype(np.float32) + WG * gmask.astype(np.float32)
water = cv2.imread('mask_water.png', 0) > 0
yz = cv2.imread('mask_yangtze.png', 0) > 0
lake = water & ~yz

def center(c, r):
    return (R + c * CW, D / 2 + r * D + (D / 2 if c % 2 else 0))
H, W = I.shape
out = {}
for c in range(COLS):
    for r in range(ROWS):
        cx, cy = center(c, r)
        x0, x1 = max(int((cx - R) / PX), 0), min(int((cx + R) / PX) + 1, W)
        y0, y1 = max(int((cy - D / 2) / PX), 0), min(int((cy + D / 2) / PX) + 1, H)
        yy, xx = np.mgrid[y0:y1, x0:x1]
        X = np.abs((xx + 0.5) * PX - cx); Y = np.abs((yy + 0.5) * PX - cy)
        inside = (Y <= D / 2) & (X * math.sqrt(3) / 2 + Y / 2 <= D / 2)
        land = inside & ~water[y0:y1, x0:x1]
        out[(c, r)] = dict(relief=float(comb[y0:y1, x0:x1][land].mean()) if land.sum() > 50 else 0.0,
                           green=float(greenbg[y0:y1, x0:x1][inside].mean()),
                           water=float(water[y0:y1, x0:x1][inside].mean()),
                           lake=float(lake[y0:y1, x0:x1][inside].mean()))
pickle.dump(out, open('relief.pkl', 'wb'))
v = np.array([o['relief'] for o in out.values()])
print('relief pct', np.percentile(v, [10, 25, 50, 75, 90, 97]).round(3))
