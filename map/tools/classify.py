"""Per-hex statistics from the AMS mosaic: contour-line density (relief) and water fraction."""
import sys, math, pickle, numpy as np, cv2
sys.path.insert(0, '.')
from geo import LON0, LAT0, KX, KY, COLS, ROWS, D
PX = 0.08
R = D / math.sqrt(3); CW = 1.5 * R
m = cv2.imread('mosaic.png').astype(np.int16)
B, G, Rr = m[..., 0], m[..., 1], m[..., 2]
H, W = B.shape
I = (B + G + Rr) // 3

# --- brown contour lines: brownish hue, darker than local background, thin
brown = (Rr - B > 30) & (Rr - G > 12) & (Rr - G < 75) & (G - B > 4) & (I < 205)
bg = cv2.medianBlur(I.astype(np.uint8), 15).astype(np.int16)
dark = (bg - I) > 18
cont = (brown & dark).astype(np.uint8)
# drop big solid blobs (red/brown text fills are small; shading blobs large): keep thin structures
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
solid = cv2.morphologyEx(cont, cv2.MORPH_OPEN, k)
cont = cont & (1 - solid)

# --- water: blue fills (lakes, wide rivers)
blue = (B - Rr > 22) & (B - G > 6)
blue = blue.astype(np.uint8)
# lakes are drawn with a dot/line screen: close it, then keep areas (drop thin river lines)
bl = cv2.morphologyEx(blue, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
bl = cv2.morphologyEx(bl, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))

# --- green woods
green = ((G - Rr > 8) & (G - B > 4)).astype(np.uint8)

cv2.imwrite('mask_cont.png', cont * 255)
cv2.imwrite('mask_water.png', bl * 255)

def center(c, r):
    return (R + c * CW, D / 2 + r * D + (D / 2 if c % 2 else 0))
yy, xx = np.mgrid[0:H, 0:W]
# hex membership via nearest centre (compute per column band)
stats = {}
for c in range(COLS):
    for r in range(ROWS):
        cx, cy = center(c, r)
        x0, x1 = int((cx - R) / PX), int((cx + R) / PX) + 1
        y0, y1 = int((cy - D / 2) / PX), int((cy + D / 2) / PX) + 1
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
        X = (xx[y0:y1, x0:x1] + 0.5) * PX - cx; Y = (yy[y0:y1, x0:x1] + 0.5) * PX - cy
        # flat-top hex test
        ax, ay = np.abs(X), np.abs(Y)
        inside = (ay <= D / 2) & (ax * math.sqrt(3) / 2 + ay / 2 <= D / 2)
        n = inside.sum()
        stats[(c, r)] = dict(
            cont=float(cont[y0:y1, x0:x1][inside].mean()),
            water=float(bl[y0:y1, x0:x1][inside].mean()),
            green=float(green[y0:y1, x0:x1][inside].mean()),
            lon=LON0 + cx / KX, lat=LAT0 - cy / KY)
pickle.dump(stats, open('hexstats.pkl', 'wb'))
cs = np.array([s['cont'] for s in stats.values()]); ws = np.array([s['water'] for s in stats.values()])
print('cont pct', np.percentile(cs, [10, 25, 50, 75, 90, 97]).round(4))
print('water>0.5', (ws > 0.5).sum(), 'water>0.3', (ws > 0.3).sum())
