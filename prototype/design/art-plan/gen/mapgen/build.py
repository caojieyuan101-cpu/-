import math, ast
D = ast.literal_eval(open('/tmp/mapgen/data.py').read())
OUT = '/home/user/design/project/Map.dc.html'
MX, MY, W, H = 60, 78, 1100, 860

def f(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith('.0') else s

INK = '#24201A'; INK2 = '#5C5446'; INK3 = '#8C8270'
PAPER = '#E9DFC4'; CARD = '#F4EEDD'; DARKP = '#D6C7A1'
RED = '#A8352A'; BRASS = '#B8913A'; BRASS2 = '#D8B865'
WATER = '#3C6684'; SHALLOW = '#AFC3C6'; WLINE = '#5E87A0'
CONT = '#8E6038'; HILL = '#C9AE82'; HILLD = '#A7835A'; FOR = '#6E7748'; FORL = '#B8B88A'

FONTS = '<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&family=Noto+Sans+SC:wght@400;500;700&family=ZCOOL+XiaoWei&family=Barlow+Condensed:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">'

# ---------- symbols ----------
def fort(x, y, r=5.2, n=10, sc=1.0):
    r *= sc
    pts = []
    for i in range(n * 2):
        a = math.pi * 2 * i / (n * 2) - math.pi / 2
        rr = r + (3.2 * sc if i % 2 == 0 else 0.6 * sc)
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    d = 'M' + 'L'.join(f"{f(a)} {f(b)}" for a, b in pts) + 'Z'
    return (f'<path d="{d}" fill="{INK}"></path>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r - 0.2)}" fill="{PAPER}" stroke="{INK}" stroke-width="{f(1.3 * sc)}"></circle>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(1.6 * sc)}" fill="{INK}"></circle>')

def county(x, y, s=6.0):
    return f'<rect x="{f(x - s / 2)}" y="{f(y - s / 2)}" width="{f(s)}" height="{f(s)}" fill="{INK}" stroke="{PAPER}" stroke-width="1"></rect>'

def town(x, y, r=2.7):
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{PAPER}" stroke="{INK}" stroke-width="1.3"></circle>'

def vp(x, y, sc=1.0):
    return (f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(12.5 * sc)}" fill="none" stroke="{RED}" stroke-width="{f(1.6 * sc)}"></circle>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(16.5 * sc)}" fill="none" stroke="{RED}" stroke-width="{f(0.9 * sc)}"></circle>')

def counter(cid, side, level, aff, name, stats, steps, band, lost=0, temp=0):
    if side == 'jp':
        base, side_c, txt = '#CDAE62', '#8A6E2E', INK
    else:
        base, side_c, txt = '#6F8AA3', '#3A5368', CARD
    g = f'<g id="{cid}">'
    g += f'<rect x="2" y="2" width="64" height="64" rx="3" fill="{side_c}" filter="url(#map-cshadow)"></rect>'
    g += f'<rect x="0" y="0" width="64" height="64" rx="3" fill="{base}"></rect>'
    g += f'<rect x="0" y="0" width="64" height="64" rx="3" fill="#000" filter="url(#map-grain)" opacity="0.06"></rect>'
    g += f'<path d="M0 3Q0 0 3 0H61Q64 0 64 3V11.5H0Z" fill="{band}"></path>'
    g += f'<text x="4" y="9.3" class="bc" font-weight="700" font-size="9" fill="{CARD}" letter-spacing="0.5">{level}</text>'
    g += f'<text x="60" y="9" class="ss" font-weight="700" font-size="7" fill="{CARD}" text-anchor="end">{aff}</text>'
    # NATO infantry
    bx, by, bw, bh = 15, 17, 26, 16
    g += f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" fill="none" stroke="{txt}" stroke-width="1.5"></rect>'
    g += f'<path d="M{bx} {by}L{bx + bw} {by + bh}M{bx + bw} {by}L{bx} {by + bh}" stroke="{txt}" stroke-width="1.2"></path>'
    # steps
    for i in range(steps):
        yy = 17 + i * 5.2
        if i < steps - lost - temp:
            g += f'<rect x="47" y="{f(yy)}" width="3.8" height="3.8" fill="{txt}"></rect>'
        elif i < steps - lost:
            g += f'<rect x="47" y="{f(yy)}" width="3.8" height="3.8" fill="{RED}"></rect>'
        else:
            g += f'<rect x="47.4" y="{f(yy + 0.4)}" width="3" height="3" fill="none" stroke="{txt}" stroke-width="0.8"></rect>'
    g += f'<text x="32" y="45" class="ss" font-weight="700" font-size="10" fill="{txt}" text-anchor="middle">{name}</text>'
    g += f'<text x="32" y="60" class="bc" font-weight="700" font-size="15" fill="{txt}" text-anchor="middle" letter-spacing="0.6">{stats}</text>'
    g += '</g>'
    return g

COUNTERS = [
    ('map-c-jp111', 'jp', 'X', '106师', '111旅团', '5-4-6', 3, '#5B2A1E', 0, 0),
    ('map-c-jp136', 'jp', 'X', '106师', '136旅团', '5-4-6', 3, '#5B2A1E', 0, 1),
    ('map-c-hata', 'jp', 'X', '11军', '波田支队', '4-3-6', 3, '#5B2A1E', 0, 0),
    ('map-c-cn8', 'cn', 'XXX', '中央', '8军', '4-5-4', 4, '#22324A', 1, 0),
    ('map-c-cn4', 'cn', 'XXX', '粤', '4军', '4-5-4', 4, '#5A3A4A', 0, 0),
]
UMAP = {'map-c-jp111': 'jp111', 'map-c-jp136': 'jp136', 'map-c-hata': 'hata', 'map-c-cn8': 'cn8', 'map-c-cn4': 'cn4'}
CS = 0.75

HEXNUM_DEF = f'<g id="map-hexnum" class="bc" font-size="8.5" font-weight="600" fill="{INK3}" text-anchor="middle">{D["hexnum"]}</g>'
# ---------- defs ----------
defs = f'''<defs>
<filter id="map-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0 0.09  0 0 0 1.6 -0.5"></feColorMatrix><feComposite in2="SourceGraphic" operator="in"></feComposite></filter>
<filter id="map-paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.6 0.75" numOctaves="3" seed="9"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.14  0 0 0 0.9 -0.32"></feColorMatrix></filter>
<filter id="map-blot" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004" numOctaves="3" seed="21"></feTurbulence><feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.22  0 0 0 0.6 -0.22"></feColorMatrix></filter>
<filter id="map-cshadow" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity="0.35"></feDropShadow></filter>
<filter id="map-sheet" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#000" flood-opacity="0.55"></feDropShadow></filter>
<filter id="map-pencil" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d"></feDisplacementMap><feTurbulence type="fractalNoise" baseFrequency="1.6 0.25" numOctaves="1" seed="8" result="s"></feTurbulence><feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.0" result="sa"></feColorMatrix><feComposite in="d" in2="sa" operator="in"></feComposite></filter>
<pattern id="map-forest" width="9" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.15" fill="{FOR}"></circle><circle cx="6.5" cy="6" r="1.15" fill="{FOR}"></circle><path d="M2 3.2V4.4M6.5 7.2V8" stroke="{FOR}" stroke-width="0.5"></path></pattern>
<pattern id="map-marsh" width="16" height="7" patternUnits="userSpaceOnUse"><path d="M1 2H6M10 5.5H15M3.5 0.8V2M12.5 4.3V5.5" stroke="{WLINE}" stroke-width="0.7" fill="none"></path></pattern>
<pattern id="map-unact" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" stroke="{INK}" stroke-width="0.8" opacity="0.35"></path></pattern>
<pattern id="map-cityhatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V3" stroke="{INK}" stroke-width="1.1"></path></pattern>
<clipPath id="map-clip"><rect x="0" y="0" width="{W}" height="{H}"></rect></clipPath>
'''
for i, lp in enumerate(D['lakes']):
    defs += f'<clipPath id="map-lk{i}"><path d="{lp}"></path></clipPath>'
defs += ''.join(counter(*c) for c in COUNTERS) + HEXNUM_DEF
defs += '</defs>'

# ---------- terrain ----------
T = '<g id="map-terrain">'
T += f'<rect x="-40" y="-40" width="{W + 140}" height="{H + 80}" fill="{PAPER}"></rect>'
T += f'<rect x="-40" y="-40" width="{W + 80}" height="{H + 80}" filter="url(#map-blot)" opacity="0.28"></rect>'
T += f'<path d="{D["marsh_p"]}" fill="url(#map-marsh)" opacity="0.8"></path>'
for i, t in enumerate(D['tints']):
    T += f'<path d="{t}" fill="{HILL}" opacity="{[0.30, 0.22, 0.2, 0.2, 0.2][i]}"></path>'
for i, s in enumerate(D['shadow_p']):
    T += f'<path d="{s}" fill="{HILLD}" opacity="{[0.10, 0.11, 0.13][i]}"></path>'
T += f'<path d="{D["light_p"]}" fill="{CARD}" opacity="0.38"></path>'
T += f'<path d="{D["forest_p"]}" fill="{FORL}" opacity="0.30"></path>'
T += f'<path d="{D["forest_p"]}" fill="url(#map-forest)" opacity="0.62"></path>'
T += f'<path d="{D["forest_p"]}" fill="none" stroke="{FOR}" stroke-width="0.6" stroke-dasharray="0.8 2.2" stroke-linecap="round" opacity="0.7"></path>'
T += f'<path d="{D["cont_thin"]}" fill="none" stroke="{CONT}" stroke-width="0.6" opacity="0.85"></path>'
T += f'<path d="{D["cont_bold"]}" fill="none" stroke="{CONT}" stroke-width="1.15" opacity="0.95"></path>'
# streams
for s in D['streams']:
    T += f'<path d="{s}" fill="none" stroke="{WLINE}" stroke-width="1.1" stroke-linecap="round"></path>'
# lakes
for i, lp in enumerate(D['lakes']):
    T += f'<path d="{lp}" fill="{SHALLOW}"></path>'
    T += f'<g clip-path="url(#map-lk{i})" fill="none" stroke-linejoin="round">'
    for d in (13, 8.5, 4.5):
        T += f'<path d="{lp}" stroke="{WLINE}" stroke-width="{f(2 * d + 0.8)}" opacity="{0.55 if d > 10 else 0.8}"></path><path d="{lp}" stroke="{SHALLOW}" stroke-width="{f(2 * d - 0.6)}"></path>'
    T += '</g>'
    T += f'<path d="{lp}" fill="none" stroke="{WATER}" stroke-width="1.1"></path>'
# Yangtze
rv = D['river']
T += f'<g fill="none" stroke-linecap="butt" stroke-linejoin="round"><path d="{rv}" stroke="{WATER}" stroke-width="36"></path><path d="{rv}" stroke="{PAPER}" stroke-width="34.2"></path><path d="{rv}" stroke="{WATER}" stroke-width="29"></path><path d="{rv}" stroke="#7FA0B4" stroke-width="26"></path><path d="{rv}" stroke="#8DABBC" stroke-width="12" opacity="0.6"></path><path d="{rv}" stroke="{CARD}" stroke-width="0.6" stroke-dasharray="14 22" opacity="0.6"></path></g>'
# re-draw lake necks over river edge (merge Poyang into river)
T += f'<path d="M641 404L677 404L671 386L646 393Z" fill="#7FA0B4"></path>'
# roads & rail
for r in D['roads']:
    T += f'<path d="{r}" fill="none" stroke="{PAPER}" stroke-width="3.2" stroke-linecap="round" opacity="0.8"></path><path d="{r}" fill="none" stroke="{CONT}" stroke-width="1.3" stroke-linecap="round"></path>'
T += f'<path d="{D["rail"]}" fill="none" stroke="{INK}" stroke-width="3.6"></path><path d="{D["rail"]}" fill="none" stroke="{CARD}" stroke-width="2" stroke-dasharray="7 7"></path>'
T += '</g>'

# ---------- grid ----------
GRID = f'<g id="map-grid"><path d="{D["grid_p"]}" fill="none" stroke="{INK}" stroke-width="0.6" opacity="0.22"></path></g>'
HEXNUM = f'<g id="map-hexnum" class="bc" font-size="8.5" font-weight="600" fill="{INK3}" text-anchor="middle" opacity="0.9">{D["hexnum"]}</g>'

# ---------- places ----------
P = '<g id="map-places">'
for nm, (x, y, kind, dx, dy, anc) in D['towns'].items():
    P += county(x, y) if kind == 'county' else town(x, y)
# Jiujiang walled city
P += f'<path d="M494 421L512 419L516 425L514 434L498 436L492 430Z" fill="url(#map-cityhatch)" stroke="{INK}" stroke-width="1.2"></path>'
P += vp(504, 428)
P += fort(698, 426)
P += fort(1010, 192)
P += '</g>'

halo = 'class="sr halo"'
LM = '<g id="map-lab-major">'
LM += f'<text x="527" y="434" {halo} font-size="18" font-weight="700" fill="{RED}" letter-spacing="2">九江</text>'
LM += f'<g transform="translate(569 419)"><rect x="0" y="0" width="13" height="13" fill="{RED}"></rect><text x="6.5" y="10.6" class="bc" font-size="12" font-weight="700" fill="{CARD}" text-anchor="middle">2</text></g>'
LM += f'<text x="712" y="446" {halo} font-size="15" font-weight="700" fill="{INK}" letter-spacing="1">湖口</text>'
LM += f'<text x="998" y="212" {halo} font-size="15" font-weight="700" fill="{INK}" letter-spacing="1" text-anchor="end">马当</text>'
LM += '</g>'

LN = '<g id="map-lab-minor">'
for nm, (x, y, kind, dx, dy, anc) in D['towns'].items():
    fs = 13 if kind == 'county' else 11.5
    fw = 700 if kind == 'county' else 500
    LN += f'<text x="{x + dx}" y="{y + dy}" {halo} font-size="{fs}" font-weight="{fw}" fill="{INK}" text-anchor="{anc}">{nm}</text>'
def spaced(txt, x, y, rot, fs, fill, gap, weight=500, cls='sr halo'):
    s = f'<g transform="translate({x} {y}) rotate({rot})">'
    n = len(txt)
    for i, ch in enumerate(txt):
        s += f'<text x="{f((i - (n - 1) / 2) * gap)}" y="0" class="{cls}" font-size="{fs}" font-weight="{weight}" fill="{fill}" text-anchor="middle">{ch}</text>'
    return s + '</g>'
LN += spaced('长江', 300, 378, 17, 17, WATER, 46, 700, 'sr')
LN += spaced('长江', 862, 268, -36, 17, WATER, 46, 700, 'sr')
for i, ch in enumerate('鄱阳湖'):
    LN += f'<text x="{[608, 592, 586][i]}" y="{560 + i * 52 + 20}" class="sr" font-size="17" font-weight="700" fill="{WATER}" text-anchor="middle">{ch}</text>'
LN += f'<text x="274" y="424" class="sr" font-size="11" font-weight="500" fill="{WATER}" text-anchor="middle" letter-spacing="2">赤湖</text>'
LN += f'<text x="353" y="442" class="sr" font-size="10" font-weight="500" fill="{WATER}" text-anchor="middle" letter-spacing="1">赛城湖</text>'
LN += f'<text x="392" y="472" {halo} font-size="9.5" font-weight="500" fill="{WATER}" text-anchor="middle">八里湖</text>'
LN += spaced('龙感湖', 680, 135, -22, 14, WATER, 22, 700, 'sr')
LN += f'<text x="300" y="183" class="sr" font-size="10" font-weight="500" fill="{WATER}" text-anchor="middle">太白湖</text>'
LN += spaced('庐山', 470, 625, -48, 21, '#6E4A2A', 36, 900)
LN += f'<path d="M478 588L482.5 580L487 588Z" fill="{INK}"></path><text x="491" y="589" class="bc halo" font-size="11" font-weight="600" fill="{INK2}">1474</text>'
LN += spaced('幕阜山余脉', 150, 730, -14, 13, '#6E4A2A', 20, 700)
LN += f'<text x="365" y="560" {halo} font-size="10" font-weight="500" fill="{INK2}" transform="rotate(-62 365 560)" letter-spacing="2">南浔铁路</text>'
LN += f'<text x="800" y="355" {halo} font-size="9.5" font-weight="500" fill="{INK2}" transform="rotate(-38 800 355)" letter-spacing="1">湖彭公路</text>'
LN += f'<text x="110" y="62" class="sr halo" font-size="11" font-weight="500" fill="{INK2}" letter-spacing="3">湖　北</text>'
LN += f'<text x="200" y="255" class="sr halo" font-size="12" font-weight="700" fill="{INK3}" letter-spacing="10">湖北省</text>'
LN += f'<text x="800" y="470" class="sr halo" font-size="12" font-weight="700" fill="{INK3}" letter-spacing="10">江西省</text>'
LN += f'<text x="900" y="90" class="sr halo" font-size="12" font-weight="700" fill="{INK3}" letter-spacing="10">安徽省</text>'
LN += '</g>'
LN = LN.replace(f'<text x="110" y="62" class="sr halo" font-size="11" font-weight="500" fill="{INK2}" letter-spacing="3">湖　北</text>', '')

# ---------- overlay & units ----------
sx, sy = D['sel']
OV = '<g id="map-overlay">'
OV += f'<path d="{D["range_fill"]}" fill="{BRASS}" opacity="0.2"></path>'
OV += f'<path d="{D["range_edge"]}" fill="none" stroke="{BRASS}" stroke-width="1.8" stroke-dasharray="5 3.5" stroke-linecap="round"></path>'
OV += f'<path d="{D["selpoly"]}" fill="{BRASS2}" fill-opacity="0.18" stroke="{BRASS}" stroke-width="2.2"></path>'
OV += f'<path d="{D["selpoly2"]}" fill="none" stroke="{BRASS}" stroke-width="1"></path>'
OV += '</g>'
UN = '<g id="map-units">'
for cid, *_ in COUNTERS:
    x, y = D['units'][UMAP[cid]]
    UN += f'<use href="#{cid}" transform="translate({f(x - 32 * CS)} {f(y - 32 * CS)}) scale({CS})"></use>'
UN += '</g>'
AR = f'<g id="map-arrow"><g filter="url(#map-pencil)"><path d="{D["arrow_d"]}" fill="{RED}" fill-opacity="0.42" stroke="{RED}" stroke-width="1.3" stroke-linejoin="round" opacity="0.9"></path><path d="{D["arrow_mid"]}" fill="none" stroke="{RED}" stroke-width="0.8" opacity="0.5"></path></g></g>'

# ---------- frame & graticule ----------
def lonx(mins):  # minutes past 115deg25
    return mins * 13.75
def laty(mins):  # minutes below 30deg10
    return mins * 15.8
FR = '<g id="map-frame">'
# band
segs = ''
for m in range(0, 81):
    x0 = lonx(m); x1 = min(lonx(m + 1), W)
    if x0 >= W: break
    if m % 2 == 0:
        segs += f'M{f(x0)} -9H{f(x1)}V-4H{f(x0)}ZM{f(x0)} {H + 4}H{f(x1)}V{H + 9}H{f(x0)}Z'
for m in range(0, 56):
    y0 = laty(m); y1 = min(laty(m + 1), H)
    if y0 >= H: break
    if m % 2 == 0:
        segs += f'M-9 {f(y0)}H-4V{f(y1)}H-9ZM{W + 4} {f(y0)}H{W + 9}V{f(y1)}H{W + 4}Z'
FR += f'<path d="{segs}" fill="{INK}"></path>'
FR += f'<rect x="-9" y="-9" width="{W + 18}" height="{H + 18}" fill="none" stroke="{INK}" stroke-width="0.6"></rect>'
FR += f'<rect x="-4" y="-4" width="{W + 8}" height="{H + 8}" fill="none" stroke="{INK}" stroke-width="0.6"></rect>'
FR += f'<rect x="0" y="0" width="{W}" height="{H}" fill="none" stroke="{INK}" stroke-width="0.9"></rect>'
FR += f'<rect x="-15" y="-15" width="{W + 30}" height="{H + 30}" fill="none" stroke="{INK}" stroke-width="2.4"></rect>'
lab = f'class="bc" font-size="11" font-weight="600" fill="{INK2}"'
for m in range(5, 81, 10):
    x = lonx(m); deg = 115 + (25 + m) // 60; mi = (25 + m) % 60
    FR += f'<path d="M{f(x)} -15V-21M{f(x)} {H + 15}V{H + 21}" stroke="{INK}" stroke-width="0.8"></path>'
    FR += f'<text x="{f(x)}" y="-24" {lab} text-anchor="middle">{deg}°{mi:02d}′</text>'
    FR += f'<text x="{f(x)}" y="{H + 32}" {lab} text-anchor="middle">{deg}°{mi:02d}′</text>'
for m in range(0, 56, 10):
    y = laty(m); tot = 30 * 60 + 10 - m; deg = tot // 60; mi = tot % 60
    if m > 0:
        FR += f'<path d="M-15 {f(y)}H-21M{W + 15} {f(y)}H{W + 21}" stroke="{INK}" stroke-width="0.8"></path>'
        FR += f'<text x="-26" y="{f(y)}" {lab} text-anchor="middle" transform="rotate(-90 -26 {f(y)})">{deg}°{mi:02d}′</text>'
# graticule crosses inside
cr = ''
for m in range(5, 81, 10):
    for n in range(10, 56, 10):
        x = lonx(m); y = laty(n)
        if x < W and y < H:
            cr += f'M{f(x - 5)} {f(y)}H{f(x + 5)}M{f(x)} {f(y - 5)}V{f(y + 5)}'
FR += f'<path d="{cr}" stroke="{INK}" stroke-width="0.6" opacity="0.5"></path>'
FR += '</g>'

# north arrow (inside map, top right)
NA = f'<g transform="translate(1062 60)"><path d="M0 -26L7 8L0 3L-7 8Z" fill="{PAPER}" stroke="{INK}" stroke-width="0.9"></path><path d="M0 -26L0 3L-7 8Z" fill="{INK}"></path><text x="0" y="24" class="sr" font-size="12" font-weight="700" fill="{INK}" text-anchor="middle">北</text></g>'

# lens (zoom on Ruichang selected unit)
LX, LY, LR, LZ = 118, 762, 84, 1.45
FX, FY = 236, 512
lens = f'<clipPath id="map-lensclip"><circle cx="{LX}" cy="{LY}" r="{LR}"></circle></clipPath>'
lens += f'<circle cx="{FX}" cy="{FY}" r="{f(LR / LZ)}" fill="none" stroke="{INK}" stroke-width="0.9" stroke-dasharray="2 2"></circle>'
# leader tangents
lens += f'<path d="M{f(FX - LR / LZ * 0.95)} {f(FY + LR / LZ * 0.3)}L{f(LX - LR * 0.62)} {f(LY - LR * 0.78)}M{f(FX + LR / LZ * 0.95)} {f(FY + LR / LZ * 0.3)}L{f(LX + LR * 0.82)} {f(LY - LR * 0.56)}" stroke="{INK}" stroke-width="0.6" opacity="0.7"></path>'
lens += f'<circle cx="{LX}" cy="{LY}" r="{LR + 3}" fill="{PAPER}" filter="url(#map-cshadow)"></circle>'
lens += f'<g clip-path="url(#map-lensclip)"><g transform="translate({LX} {LY}) scale({LZ}) translate({-FX} {-FY})"><use href="#map-terrain"></use><use href="#map-overlay"></use><use href="#map-grid"></use><use href="#map-hexnum"></use><use href="#map-places"></use><use href="#map-lab-minor"></use><use href="#map-units"></use></g></g>'
lens += f'<circle cx="{LX}" cy="{LY}" r="{LR}" fill="none" stroke="{INK}" stroke-width="1.6"></circle><circle cx="{LX}" cy="{LY}" r="{LR + 3}" fill="none" stroke="{INK}" stroke-width="0.6"></circle>'
lens += f'<g transform="translate({LX} {LY + LR + 3})"><rect x="-42" y="-9" width="84" height="17" fill="{PAPER}" stroke="{INK}" stroke-width="0.8"></rect><text x="0" y="3.6" class="ss" font-size="10" font-weight="500" fill="{INK}" text-anchor="middle">放大 · 显示格号</text></g>'

MAP = f'<g transform="translate({MX} {MY})">'
MAP += f'<g clip-path="url(#map-clip)">{T}{GRID}{OV}{P}{LN}{LM}{UN}{AR}{NA}{lens}</g>{FR}</g>'

# ---------- right panel ----------
PX = 1206; PW = 350
RP = f'<g id="map-panel">'
RP += f'<text x="{PX}" y="96" class="sr" font-size="21" font-weight="900" fill="{INK}" letter-spacing="3">九江 · 马当 地区</text>'
RP += f'<text x="{PX}" y="116" class="mo" font-size="10" fill="{INK2}" letter-spacing="0.5">一九三八年六月 · 作战地图 · 新风格样稿</text>'
RP += f'<path d="M{PX} 126H{PX + PW}M{PX} 129H{PX + PW}" stroke="{INK}" stroke-width="0.7"></path>'
def head(t, y):
    return (f'<text x="{PX}" y="{y}" class="sr" font-size="14" font-weight="700" fill="{INK}" letter-spacing="4">{t}</text>'
            f'<path d="M{PX} {y + 7}H{PX + PW}M{PX} {y + 9.5}H{PX + PW}" stroke="{INK}" stroke-width="0.5"></path>')
RP += head('图例', 156)
# legend items
items = []
def sw_plain(x, y): return f'<rect x="{x}" y="{y}" width="34" height="18" fill="{PAPER}" stroke="{INK3}" stroke-width="0.6"></rect>'
def sw_hill(x, y):
    s = f'<rect x="{x}" y="{y}" width="34" height="18" fill="{PAPER}" stroke="{INK3}" stroke-width="0.6"></rect>'
    s += f'<ellipse cx="{x + 17}" cy="{y + 9}" rx="15" ry="8" fill="{HILL}" opacity="0.5"></ellipse>'
    for i, (rx, ry) in enumerate([(14, 7.5), (10.5, 5.6), (7, 3.8), (3.5, 1.9)]):
        s += f'<ellipse cx="{x + 17 + i * 0.6}" cy="{y + 9 - i * 0.3}" rx="{rx}" ry="{ry}" fill="none" stroke="{CONT}" stroke-width="{1.1 if i == 1 else 0.6}"></ellipse>'
    return s
def sw_forest(x, y): return f'<rect x="{x}" y="{y}" width="34" height="18" fill="{PAPER}" stroke="{INK3}" stroke-width="0.6"></rect><rect x="{x + 1}" y="{y + 1}" width="32" height="16" fill="{FORL}" opacity="0.35"></rect><rect x="{x + 1}" y="{y + 1}" width="32" height="16" fill="url(#map-forest)" opacity="0.7"></rect>'
def sw_lake(x, y):
    s = f'<rect x="{x}" y="{y}" width="34" height="18" fill="{SHALLOW}" stroke="{WATER}" stroke-width="1"></rect>'
    for d in (3, 6):
        s += f'<rect x="{x + d}" y="{y + d * 0.8}" width="{34 - 2 * d}" height="{18 - 1.6 * d}" fill="none" stroke="{WLINE}" stroke-width="0.6"></rect>'
    return s
def sw_river(x, y): return f'<rect x="{x}" y="{y + 2}" width="34" height="14" fill="#7FA0B4"></rect><path d="M{x} {y + 2}H{x + 34}M{x} {y + 16}H{x + 34}" stroke="{WATER}" stroke-width="1.4"></path><path d="M{x} {y}H{x + 34}M{x} {y + 18}H{x + 34}" stroke="{WATER}" stroke-width="0.6"></path>'
def sw_stream(x, y): return f'<path d="M{x} {y + 13}Q{x + 10} {y + 3} {x + 18} {y + 9}T{x + 34} {y + 6}" fill="none" stroke="{WLINE}" stroke-width="1.2"></path>'
def sw_county(x, y): return county(x + 9, y + 9) + town(x + 25, y + 9)
def sw_vp(x, y): return vp(x + 17, y + 9, 0.55) + f'<rect x="{x + 13}" y="{y + 6}" width="8" height="6" fill="url(#map-cityhatch)" stroke="{INK}" stroke-width="0.8"></rect>'
def sw_fort(x, y): return fort(x + 17, y + 9)
def sw_rail(x, y): return f'<path d="M{x} {y + 9}H{x + 34}" stroke="{INK}" stroke-width="3.6"></path><path d="M{x} {y + 9}H{x + 34}" stroke="{CARD}" stroke-width="2" stroke-dasharray="7 7"></path>'
def sw_road(x, y): return f'<path d="M{x} {y + 9}H{x + 34}" stroke="{CONT}" stroke-width="1.3"></path>'
def sw_hex(x, y):
    s = ''
    for cx in (x + 7, x + 27):
        pts = [(cx + 9 * math.cos(math.radians(a)), y + 9 + 9 * math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]
        s += '<path d="M' + 'L'.join(f"{f(a)} {f(b)}" for a, b in pts) + f'Z" fill="none" stroke="{INK}" stroke-width="0.6" opacity="0.45"></path>'
    return s
def sw_sel(x, y):
    cx = x + 17; cy = y + 9
    p = lambda r: 'M' + 'L'.join(f"{f(cx + r * math.cos(math.radians(a)))} {f(cy + r * math.sin(math.radians(a)))}" for a in (-90, -30, 30, 90, 150, 210)) + 'Z'
    return f'<path d="{p(10)}" fill="{BRASS2}" fill-opacity="0.2" stroke="{BRASS}" stroke-width="1.8"></path><path d="{p(7.5)}" fill="none" stroke="{BRASS}" stroke-width="0.8"></path>'
def sw_range(x, y): return f'<rect x="{x}" y="{y + 1}" width="34" height="16" fill="{BRASS}" opacity="0.2"></rect><rect x="{x}" y="{y + 1}" width="34" height="16" fill="none" stroke="{BRASS}" stroke-width="1.4" stroke-dasharray="4 3"></rect>'
def sw_arrow(x, y): return f'<g filter="url(#map-pencil)"><path d="M{x} {y + 11}L{x + 22} {y + 8}L{x + 22} {y + 3}L{x + 34} {y + 9}L{x + 22} {y + 15}L{x + 22} {y + 12}L{x} {y + 13}Z" fill="{RED}" fill-opacity="0.45" stroke="{RED}" stroke-width="1"></path></g>'
legend = [
    (sw_plain, '平原', '纸底，不涂色'), (sw_hill, '丘陵山地', '等高线 五线一粗'),
    (sw_forest, '林地', ''), (sw_lake, '湖泊', '沿岸水波纹'),
    (sw_river, '长江江段', '可江上运输'), (sw_stream, '河流', ''),
    (sw_county, '县城 · 集镇', ''), (sw_vp, '胜利点城市', ''),
    (sw_fort, '要塞', '马当 · 湖口'), (sw_rail, '铁路', '南浔线'),
    (sw_road, '公路', ''), (sw_hex, '六角格', '叠印 22%'),
    (sw_sel, '选中格', ''), (sw_range, '可移动范围', ''),
    (sw_arrow, '进攻方向', '红铅笔'), (None, None, None),
]
for i, (fn, t, sub) in enumerate(legend):
    if fn is None: continue
    col = i % 2; row = i // 2
    x = PX + col * 178; y = 176 + row * 27
    RP += fn(x, y)
    RP += f'<text x="{x + 44}" y="{y + 13}" class="ss" font-size="12" font-weight="500" fill="{INK}">{t}</text>'
    if sub:
        RP += f'<text x="{x + 44 + len(t) * 12.5 + 6}" y="{y + 13}" class="ss" font-size="9.5" fill="{INK3}">{sub}</text>'
# 7.5 rows -> next y
y0 = 176 + 8 * 27 + 4
RP += head('比例尺', y0 + 6)
# scale: 1 lat-minute = 15.8 px = 1.852 km -> 8.53 px/km
pk = 15.8 / 1.852
bx = PX + 4; by = y0 + 34
sc = ''
for i in range(4):
    x0 = bx + i * 5 * pk
    sc += f'<rect x="{f(x0)}" y="{by}" width="{f(5 * pk)}" height="5" fill="{INK if i % 2 == 0 else PAPER}" stroke="{INK}" stroke-width="0.7"></rect>'
for i in range(5):
    sc += f'<rect x="{f(bx - 5 * pk + i * pk)}" y="{by}" width="{f(pk)}" height="5" fill="{INK if i % 2 == 1 else PAPER}" stroke="{INK}" stroke-width="0.7"></rect>'
for v in (-5, 0, 5, 10, 20):
    xx = bx + v * pk if v <= 20 else 0
    if v == 20: xx = bx + 4 * 5 * pk
    sc += f'<text x="{f(xx)}" y="{by - 4}" class="bc" font-size="11" font-weight="600" fill="{INK}" text-anchor="middle">{abs(v)}</text>'
RP += f'<g transform="translate({f(5 * pk)} 0)">{sc}<text x="{f(bx + 20 * pk + 8)}" y="{by + 6}" class="ss" font-size="10" fill="{INK2}">公里</text></g>'
RP += f'<text x="{PX + PW}" y="{by + 26}" class="ss" font-size="10.5" fill="{INK2}" text-anchor="end">每格对边约 8 公里</text>'
# zoom samples
zy = y0 + 92
RP += head('三档缩放', zy)
SW_, SH_ = 350, 128
def sample(y, vb, inner, cap, sub):
    s = f'<text x="{PX}" y="{y + 15}" class="sr" font-size="12.5" font-weight="700" fill="{INK}">{cap}</text>'
    s += f'<text x="{PX + PW}" y="{y + 15}" class="ss" font-size="10" fill="{INK2}" text-anchor="end">{sub}</text>'
    s += f'<rect x="{PX - 1}" y="{y + 22}" width="{SW_ + 2}" height="{SH_ + 2}" fill="{INK}"></rect>'
    s += f'<svg x="{PX}" y="{y + 23}" width="{SW_}" height="{SH_}" viewBox="{vb}" preserveAspectRatio="xMidYMid slice">{inner}</svg>'
    return s
# far: hex blocks + unit blocks
far = f'<rect x="-50" y="-50" width="1200" height="960" fill="{PAPER}"></rect>{D["far_hex"]}'
far += f'<path d="{D["grid_p"]}" fill="none" stroke="{INK}" stroke-width="1" opacity="0.25"></path>'
far += vp(504, 428, 1.6)
for cid, side, lvl, aff, nm, st, steps, band, lost, temp in COUNTERS:
    x, y = D['units'][UMAP[cid]]
    col = '#CDAE62' if side == 'jp' else '#6F8AA3'; tc = INK if side == 'jp' else CARD
    far += f'<rect x="{f(x - 22)}" y="{f(y - 22)}" width="44" height="44" rx="3" fill="{col}" stroke="{band}" stroke-width="3"></rect>'
    far += f'<text x="{f(x)}" y="{f(y + 13)}" class="bc" font-size="38" font-weight="700" fill="{tc}" text-anchor="middle">{steps - lost}</text>'
mid = '<use href="#map-terrain"></use><use href="#map-grid"></use>'
mid += f'<path d="M494 421L512 419L516 425L514 434L498 436L492 430Z" fill="url(#map-cityhatch)" stroke="{INK}" stroke-width="1.2"></path>' + vp(504, 428, 1.3) + fort(698, 426, sc=1.4) + fort(1010, 192, sc=1.4)
mid += '<use href="#map-units"></use>'
mid += f'<text x="530" y="440" class="sr halo" font-size="26" font-weight="700" fill="{RED}">九江</text>'
mid += f'<text x="716" y="460" class="sr halo" font-size="22" font-weight="700" fill="{INK}">湖口</text>'
mid += f'<text x="990" y="222" class="sr halo" font-size="22" font-weight="700" fill="{INK}" text-anchor="end">马当</text>'
near = '<use href="#map-terrain"></use><use href="#map-overlay"></use><use href="#map-grid"></use><use href="#map-hexnum"></use><use href="#map-places"></use><use href="#map-lab-minor"></use><use href="#map-lab-major"></use><use href="#map-units"></use>'
RP += sample(zy + 18, '20 140 1000 366', far, '远景', '每格一色块 · 算子显示总步数')
RP += sample(zy + 18 + 160, '300 182 856 313', mid, '中景', '只显示胜利点与要塞名')
RP += sample(zy + 18 + 320, '352 378 300 110', near, '近景', '全部地名与格号')
RP += '</g>'

# ---------- assemble ----------
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" style="position:absolute;left:0;top:0;display:block">'
svg += defs
svg += f'<rect x="24" y="34" width="1552" height="948" fill="{PAPER}" filter="url(#map-sheet)"></rect>'
svg += f'<rect x="24" y="34" width="1552" height="948" filter="url(#map-blot)" opacity="0.6"></rect>'
svg += MAP + RP
svg += f'<rect x="24" y="34" width="1552" height="948" filter="url(#map-paper)" opacity="0.5" style="pointer-events:none"></rect>'
svg += f'<path d="M1188 70V950" stroke="{INK}" stroke-width="0.5" opacity="0.35"></path>'
svg += '</svg>'

html = f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>地图样稿 · 九江马当</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONTS}
<style>
body{{margin:0}}
.sr{{font-family:'Noto Serif SC',serif}}
.ss{{font-family:'Noto Sans SC',sans-serif}}
.bc{{font-family:'Barlow Condensed',sans-serif}}
.mo{{font-family:'IBM Plex Mono',monospace}}
.halo{{paint-order:stroke;stroke:#E9DFC4;stroke-width:3px;stroke-linejoin:round}}
</style>
</helmet>
<div style="width: 1600px; height: 1000px; position: relative; overflow: hidden; background: #1F2420;">
<div style="position: absolute; left: 26px; top: 9px; font-family: 'Noto Sans SC', sans-serif; font-size: 12px; color: #A7A08C; letter-spacing: 0.04em;">地图样稿 · 新风格：连续地形（等高线、晕渲、林地、湖岸水波纹）＋淡叠印六角格；右侧为图例、比例尺与三档缩放。九江—湖口—马当一带，1938 年 6—7 月态势示意。</div>
{svg}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1600,"height":1000}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open(OUT, 'w').write(html)
import os
print('size', os.path.getsize(OUT))
