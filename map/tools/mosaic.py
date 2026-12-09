import os
"""Georeference the AMS L500 sheets and resample them into the hex map's km frame."""
import json, math, sys, numpy as np, cv2
sys.path.insert(0, '.')
from geo import LON0, LAT0, KX, KY, COLS, ROWS, D

AMS = os.environ.get('AMS_DIR', 'ams/')  # 美军 L500 地形图扫描件所在的文件夹
PX = 0.08                                  # km per mosaic pixel
R = D / math.sqrt(3); CW = 1.5 * R
WKM = 2 * R + CW * (COLS - 1); HKM = D * ROWS + D / 2
MW, MH = int(math.ceil(WKM / PX)), int(math.ceil(HKM / PX))

corners = json.load(open(AMS + 'corners.json'))
# ni50-15: the left edge locked onto an inner line; rebuild it from the typical sheet width
widths = sorted(k['tr'][0] - k['tl'][0] for n, k in corners.items() if n != 'ni50-15')
wmed = widths[len(widths) // 2]
k = corners['ni50-15']
k['tl'] = [k['tr'][0] - wmed, k['tl'][1]]; k['bl'] = [k['br'][0] - wmed, k['bl'][1]]

def bounds(name):
    zone, n = name[:4], int(name.split('-')[1])
    row, col = (n - 1) // 4, (n - 1) % 4
    lat_top = {'nh': 32, 'ni': 36}[zone[:2]] - row
    lon_w = {'49': 108, '50': 114}[zone[2:]] + 1.5 * col
    return lon_w, lat_top

mosaic = np.full((MH, MW, 3), 255, np.uint8)
covered = np.zeros((MH, MW), bool)
xs = (np.arange(MW) + 0.5) * PX; ys = (np.arange(MH) + 0.5) * PX
LON = LON0 + xs / KX; LAT = LAT0 - ys / KY
for name, k in sorted(corners.items()):
    lon_w, lat_t = bounds(name)
    cx = np.where((LON >= lon_w) & (LON < lon_w + 1.5))[0]
    cy = np.where((LAT <= lat_t) & (LAT > lat_t - 1))[0]
    if not len(cx) or not len(cy): continue
    u = (LON[cx] - lon_w) / 1.5; v = (lat_t - LAT[cy]) / 1.0
    U, V = np.meshgrid(u, v)
    tl, tr, bl, br = (np.array(k[c], float) for c in ('tl', 'tr', 'bl', 'br'))
    P = ((1 - U) * (1 - V))[..., None] * tl + (U * (1 - V))[..., None] * tr + \
        ((1 - U) * V)[..., None] * bl + (U * V)[..., None] * br
    img = cv2.imread(AMS + name + '.jpg')
    out = cv2.remap(img, P[..., 0].astype(np.float32), P[..., 1].astype(np.float32), cv2.INTER_AREA if False else cv2.INTER_LINEAR)
    mosaic[cy[0]:cy[-1] + 1, cx[0]:cx[-1] + 1] = out
    covered[cy[0]:cy[-1] + 1, cx[0]:cx[-1] + 1] = True
    print(name, 'cols', cx[0], cx[-1], 'rows', cy[0], cy[-1])
print('mosaic', MW, MH, 'uncovered px', (~covered).sum())
cv2.imwrite('mosaic.png', mosaic)
cv2.imwrite('mosaic_small.jpg', cv2.resize(mosaic, (MW // 4, MH // 4), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 85])
