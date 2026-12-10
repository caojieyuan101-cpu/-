import math, sys
sys.path.insert(0, '/tmp/gen')
from common import *

P = 'mo'
INK='#24201A'; INK2='#5C5446'; INK3='#8C8270'; RED='#A8352A'; BR='#B8913A'; BR2='#D8B865'
CARD='#F4EEDD'; MAP='#E9DFC4'; CREASE='#D6C7A1'; ROOM='#171A18'

R = 18
def C(i, j):
    y = 18 + 27 * j
    x = (15.588 + 31.177 * i) if j % 2 == 0 else 31.177 * i
    return (x, y)

def ctr(kind, x, y, s=30, extra=''):
    return f'<use href="#mo-{kind}" x="{f(x-s/2)}" y="{f(y-s/2)}" width="{f(s)}" height="{f(s)}" filter="url(#mo-sh)" {extra}/>'

def hexpoly(c, attrs, r=R):
    return f'<polygon points="{hexpts(c[0], c[1], r)}" {attrs}/>'

def brass_sel(c):
    return hexpoly(c, f'fill="none" stroke="{BR}" stroke-width="1.3"') + hexpoly(c, f'fill="none" stroke="{BR}" stroke-width="0.7"', 15.2)

def union_edges(cells):
    edges = {}
    for c in cells:
        pts = [tuple(round(v, 1) for v in p) for p in [(c[0] + R*math.cos(math.radians(-90+60*k)), c[1] + R*math.sin(math.radians(-90+60*k))) for k in range(6)]]
        for k in range(6):
            a, b = pts[k], pts[(k+1) % 6]
            key = tuple(sorted([a, b]))
            edges[key] = edges.get(key, 0) + 1
    d = ''
    for (a, b), n in edges.items():
        if n == 1:
            d += f'M{f(a[0])},{f(a[1])} L{f(b[0])},{f(b[1])} '
    return d

def chip(x, y, text, w=None):
    w = w or (16 + len(text) * 7.2)
    return f'''<g transform="translate({f(x)},{f(y)})"><rect x="0" y="0" width="{f(w)}" height="13" fill="{CARD}" stroke="{INK}" stroke-width="0.6"/>
<path d="M4,5 H6 L9,2.5 V10.5 L6,8 H4 Z" fill="{INK}"/><path d="M10.6,4.4 Q12,6.5 10.6,8.6 M12.2,3 Q14.6,6.5 12.2,10" fill="none" stroke="{INK}" stroke-width="0.8"/>
<text x="16.5" y="9.6" font-family="{SANS}" font-weight="500" font-size="7.5" fill="{INK}">{text}</text></g>'''

def tag(n):
    return f'<rect x="0" y="0" width="13" height="12" fill="{INK}"/><text x="6.5" y="9.4" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="9" fill="{CARD}">{n}</text>'

def frame(n, inner):
    return f'<svg width="160" height="106" viewBox="0 0 160 106" style="display:block"><use href="#mo-bg" x="0" y="0" width="160" height="106"/>{inner}{tag(n)}</svg>'

def die(cx, cy, rot, n, s=13):
    pip = {1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],4:[(-1,-1),(1,-1),(-1,1),(1,1)],5:[(-1,-1),(1,-1),(0,0),(-1,1),(1,1)],6:[(-1,-1),(1,-1),(-1,0),(1,0),(-1,1),(1,1)]}[n]
    col = RED if n in (1, 4) else INK
    pr = 1.9 if n == 1 else 1.25
    p = ''.join(f'<circle cx="{f(a*s*0.27)}" cy="{f(b*s*0.27)}" r="{pr}" fill="{col}"/>' for a, b in pip)
    h = s/2
    return f'<g transform="translate({f(cx)},{f(cy)}) rotate({rot})"><rect x="{f(-h+1.2)}" y="{f(-h+1.2)}" width="{s}" height="{s}" rx="2.6" fill="#B9AA86"/><rect x="{f(-h)}" y="{f(-h)}" width="{s}" height="{s}" rx="2.6" fill="#EFE6CF" stroke="#8C8270" stroke-width="0.6"/>{p}</g>'

def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u**3*a + 3*u*u*t*b + 3*u*t*t*c + t**3*d for a, b, c, d in zip(p0, p1, p2, p3))

# ---------- group 1: move ----------
s1 = C(1,1); path = [C(1,1), C(1,2), C(2,2), C(3,2), C(4,1)]
reach = [C(1,0), C(2,0), C(3,0), C(0,1), C(2,1), C(3,1), C(4,1), C(0,2), C(1,2), C(2,2), C(3,2), C(1,3), C(2,3), C(3,3), C(1,1)]
reach_fill = ''.join(hexpoly(c, f'fill="{BR}" fill-opacity="0.2"') for c in reach if c != s1)
reach_edge = f'<path d="{union_edges(reach)}" fill="none" stroke="{BR}" stroke-width="1.1" stroke-dasharray="3 2"/>'
g1 = []
g1.append(frame(1, reach_fill + reach_edge + brass_sel(s1) + ctr('cj', *s1)))
lift = f'<g transform="translate({f(s1[0])},{f(s1[1]-2.5)}) scale(1.06)"><use href="#mo-cj" x="-15" y="-15" width="30" height="30" filter="url(#mo-sh2)"/></g>'
g1.append(frame(2, reach_fill + reach_edge + brass_sel(s1) + lift +
  f'<path d="M52,24 L60,16 M60,16 H55 M60,16 V21" fill="none" stroke="{INK}" stroke-width="0.8"/><text x="62" y="16" font-family="{BAR}" font-weight="700" font-size="10" fill="{INK}">×1.06</text>'
  f'<text x="62" y="26" font-family="{MONO}" font-size="7" fill="{INK2}">shadow 2→6</text>'))
pd = 'M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in path)
dots = ''.join(f'<circle cx="{f(x)}" cy="{f(y)}" r="1.6" fill="{BR}"/>' for x, y in path)
mid = (88, 72)
ghost = f'<use href="#mo-cj" x="{f(70-15)}" y="{f(72-15)}" width="30" height="30" opacity="0.18"/><use href="#mo-cj" x="{f(58-15)}" y="{f(69-15)}" width="30" height="30" opacity="0.08"/>'
lift2 = f'<g transform="translate({mid[0]},{mid[1]-2.5}) scale(1.06)"><use href="#mo-cj" x="-15" y="-15" width="30" height="30" filter="url(#mo-sh2)"/></g>'
g1.append(frame(3, f'<path d="{pd}" fill="none" stroke="{BR}" stroke-width="1.4" stroke-dasharray="1 3" stroke-linecap="round"/>' + dots + hexpoly(path[-1], f'fill="none" stroke="{BR}" stroke-width="1.1" stroke-dasharray="3 2"') + ghost + lift2 +
  f'<text x="80" y="22" font-family="{BAR}" font-weight="700" font-size="10" fill="{INK}">90ms / 格</text><path d="M80,26 H118" stroke="{INK}" stroke-width="0.6"/>'))
e = path[-1]
ticks = ''.join(f'<path d="M{f(e[0]+dx*19)},{f(e[1]+dy*19)} L{f(e[0]+dx*24)},{f(e[1]+dy*24)}" stroke="{INK}" stroke-width="1" stroke-linecap="round"/>' for dx, dy in [(-0.75,-0.66),(0.75,-0.66),(-0.75,0.66),(0.75,0.66),(-1,0),(1,0)])
g1.append(frame(4, brass_sel(e) + ticks + ctr('cj', *e) + chip(8, 86, '啪 · 纸板落桌')))

# ---------- group 2: attack ----------
A = C(1,1); T = C(3,2)
ap = ((45,43), (63,33), (86,44), (95,59))
apd = f'M{ap[0][0]},{ap[0][1]} C{ap[1][0]},{ap[1][1]} {ap[2][0]},{ap[2][1]} {ap[3][0]},{ap[3][1]}'
ang = math.degrees(math.atan2(ap[3][1]-ap[2][1], ap[3][0]-ap[2][0]))
def arrow(frac=1.0, op=0.85, head=True):
    da = f'pathLength="100" stroke-dasharray="{frac*100} 200"' if frac < 1 else ''
    out = f'<path d="{apd}" {da} fill="none" stroke="{RED}" stroke-opacity="{op}" stroke-width="4.2" stroke-linecap="round"/>'
    out += f'<path d="{apd}" {da} transform="translate(0.8,0.6)" fill="none" stroke="{RED}" stroke-opacity="{op*0.5}" stroke-width="1.2" stroke-linecap="round"/>'
    if head:
        out += f'<g transform="translate({ap[3][0]},{ap[3][1]}) rotate({f(ang)})"><path d="M-9,-6.5 L1,0 L-9,6.5" fill="none" stroke="{RED}" stroke-opacity="{op}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>'
    return out
base2 = ctr('cj', *A) + ctr('cc', *T)
tgt_dash = hexpoly(T, f'fill="none" stroke="{RED}" stroke-width="1.1" stroke-dasharray="3 2"')
cursor = f'<g transform="translate(124,86)"><path d="M0,0 L0,12 L3.2,9 L5.6,14 L7.6,13 L5.3,8.2 L9.4,8.2 Z" fill="{CARD}" stroke="{INK}" stroke-width="0.9" stroke-linejoin="round"/></g>'
g2 = []
g2.append(frame(1, brass_sel(A) + tgt_dash + base2 + cursor))
tip = bez(*ap, 0.55)
g2.append(frame(2, brass_sel(A) + tgt_dash + base2 + arrow(0.55, head=False) +
  f'<g transform="translate({f(tip[0])},{f(tip[1])}) rotate(-35)"><rect x="-1.6" y="-22" width="3.2" height="18" fill="{BR}" stroke="{INK}" stroke-width="0.5"/><path d="M-1.6,-4 L0,0 L1.6,-4 Z" fill="{RED}"/></g>'))
g2.append(frame(3, brass_sel(A) + tgt_dash + base2 + arrow(1.0)))
g2.append(frame(4, brass_sel(A) + base2.replace('', '') + hexpoly(T, f'fill="url(#mo-hatch)" stroke="{RED}" stroke-width="1.2"') + ctr('cc', *T, extra='opacity="0.92"') + arrow(1.0, op=0.45) +
  f'<text x="132" y="98" font-family="{BAR}" font-weight="700" font-size="11" fill="{RED}">×2</text>' + chip(8, 86, '沙沙 · 铅笔')))

# ---------- group 3: combat ----------
J3 = C(1,1); Z3 = C(1,2)
def card(x, op=1, dice=None, stamp=False):
    s = f'<g transform="translate({f(x)},8)" opacity="{op}"><rect x="1.5" y="1.5" width="66" height="90" fill="#000" opacity="0.18"/><rect x="0" y="0" width="66" height="90" fill="{CARD}" stroke="{INK}" stroke-width="0.6"/>'
    s += f'<text x="6" y="12" font-family="{SERIF}" font-weight="700" font-size="8" fill="{INK}">战斗结算</text><path d="M6,15.5 H60 M6,17.3 H60" stroke="{INK}" stroke-width="0.5"/>'
    s += f'<text x="6" y="28" font-family="{SANS}" font-size="6.5" fill="{INK2}">攻 12　防 4</text>'
    s += f'<text x="33" y="48" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="20" fill="{INK}">3:1</text>'
    s += f'<rect x="12" y="55" width="17" height="17" fill="none" stroke="{CREASE}" stroke-width="0.8"/><rect x="37" y="55" width="17" height="17" fill="none" stroke="{CREASE}" stroke-width="0.8"/>'
    if dice:
        s += die(20.5, 63.5, -4, dice[0]) + die(45.5, 63.5, 3, dice[1])
    s += f'<path d="M6,78 H60" stroke="{CREASE}" stroke-width="0.6"/><text x="6" y="86" font-family="{SANS}" font-size="6" fill="{INK3}">结果</text>'
    if stamp:
        s += f'<g transform="translate(36,81) rotate(-7) scale(0.92)"><rect x="-26" y="-9.5" width="52" height="19" fill="none" stroke="{RED}" stroke-width="5" opacity="0.18" filter="url(#mo-bleed)"/><rect x="-25" y="-9" width="50" height="18" fill="none" stroke="{RED}" stroke-width="1.6"/><rect x="-22.5" y="-6.5" width="45" height="13" fill="none" stroke="{RED}" stroke-width="0.6"/><text x="0" y="3.4" text-anchor="middle" font-family="{SERIF}" font-weight="900" font-size="9.5" letter-spacing="1" fill="{RED}">守方退却</text></g>'
        s += f'<g transform="translate(36,81) rotate(-7) scale(1.2)"><rect x="-25" y="-9" width="50" height="18" fill="none" stroke="{RED}" stroke-width="0.6" stroke-dasharray="2 2" opacity="0.6"/></g>'
    return s + '</g>'
pair3 = ctr('cj', *J3) + ctr('cc', *Z3)
mlines = ''.join(f'<path d="M{108+i*3},{20+i*16} H{128+i*2}" stroke="{INK}" stroke-width="0.7" opacity="{0.55-i*0.08}"/>' for i in range(5))
g3 = []
g3.append(frame(1, pair3 + mlines + card(118) + f'<path d="M150,99 L140,99 M144,96 L140,99 L144,102" fill="none" stroke="{INK}" stroke-width="0.8"/>'))
arc = f'<path d="M150,30 Q120,10 100,40 Q92,52 98,62" fill="none" stroke="{INK}" stroke-width="0.6" stroke-dasharray="1.5 2"/><path d="M152,52 Q132,36 116,58 Q110,68 120,78" fill="none" stroke="{INK}" stroke-width="0.6" stroke-dasharray="1.5 2"/>'
g3.append(frame(2, pair3 + card(88) + arc + die(102, 62, 28, 5) + die(121, 77, -22, 3) + f'<path d="M96,70 l-3,3 M108,56 l3,-3 M115,86 l-3,3" stroke="{INK}" stroke-width="0.7"/>' + chip(6, 86, '骨骰滚动')))
g3.append(frame(3, pair3 + card(88, dice=(4, 2), stamp=True) + chip(6, 86, '嗵 · 橡皮章')))
flip = f'<g transform="translate({f(Z3[0])},{f(Z3[1])}) scale(0.38,1)"><use href="#mo-cc2" x="-15" y="-15" width="30" height="30" filter="url(#mo-sh)"/></g>'
dest = C(2,3)
ret = f'<path d="M{f(Z3[0]+6)},{f(Z3[1]+10)} Q{f(Z3[0]+12)},{f(dest[1]-2)} {f(dest[0]-8)},{f(dest[1]-4)}" fill="none" stroke="{INK}" stroke-width="1" stroke-dasharray="2.5 2"/><path d="M{f(dest[0]-12)},{f(dest[1]-8)} L{f(dest[0]-7)},{f(dest[1]-4)} L{f(dest[0]-12)},{f(dest[1]-0.5)}" fill="none" stroke="{INK}" stroke-width="1"/>'
g3.append(frame(4, ctr('cj', *J3) + hexpoly(dest, f'fill="none" stroke="{INK}" stroke-width="0.8" stroke-dasharray="2 2"') + flip +
   f'<path d="M{f(Z3[0]-13)},{f(Z3[1]-18)} Q{f(Z3[0])},{f(Z3[1]-24)} {f(Z3[0]+13)},{f(Z3[1]-18)}" fill="none" stroke="{INK}" stroke-width="0.7"/><path d="M{f(Z3[0]+10)},{f(Z3[1]-21)} L{f(Z3[0]+13)},{f(Z3[1]-18)} L{f(Z3[0]+9)},{f(Z3[1]-16.5)}" fill="none" stroke="{INK}" stroke-width="0.7"/>' + ret + card(108, op=0.35)))

# ---------- group 4: phase telegram ----------
def topbar():
    s = f'<rect x="0" y="0" width="160" height="14" fill="{ROOM}"/>'
    for i in range(10):
        c = BR if i == 7 else '#343B35'
        s += f'<rect x="{38+i*9}" y="4" width="7" height="6" fill="none" stroke="{c}" stroke-width="0.7"/>'
    s += f'<rect x="20" y="3" width="8" height="8" fill="{RED}"/>'
    return s
def strip(y, text, op=1, caret=False):
    s = f'<g transform="translate(18,{f(y)})" opacity="{op}"><rect x="1.2" y="1.5" width="124" height="24" fill="#000" opacity="0.2"/><rect x="0" y="0" width="124" height="24" fill="{CARD}" stroke="{CREASE}" stroke-width="0.6"/>'
    s += ''.join(f'<circle cx="{4+i*6}" cy="2.6" r="0.7" fill="{CREASE}"/>' for i in range(21))
    s += f'<text x="5" y="11" font-family="{MONO}" font-size="5.5" fill="{INK3}">TELEGRAM 08</text><rect x="110" y="6" width="9" height="9" fill="none" stroke="{RED}" stroke-width="0.8"/><text x="114.5" y="13.3" text-anchor="middle" font-family="{SERIF}" font-weight="900" font-size="6.5" fill="{RED}">急</text>'
    s += f'<text x="5" y="20.5" font-family="{SERIF}" font-weight="700" font-size="9.5" letter-spacing="0.5" fill="{INK}">{text}</text>'
    if caret:
        cx = 5 + len(text) * 10.0
        s += f'<rect x="{f(cx)}" y="12" width="1" height="10" fill="{RED}"/>'
    return s + '</g>'
dim = f'<rect x="0" y="14" width="160" height="92" fill="{ROOM}" opacity="0.06"/>'
g4 = []
g4.append(frame(1, dim + strip(-8, '') + topbar() + ''.join(f'<path d="M{30+i*24},{26} V{34}" stroke="{INK}" stroke-width="0.6" opacity="0.5"/>' for i in range(5))))
g4.append(frame(2, dim + strip(18, '日方 · 战', caret=True) + topbar() + chip(8, 86, '嗒嗒 · 打字机')))
g4.append(frame(3, dim + strip(18, '日方 · 战斗阶段') + topbar() +
  f'<path d="M18,48 H142" stroke="{CREASE}" stroke-width="1.6"/><path d="M18,48 H92" stroke="{BR}" stroke-width="1.6"/><text x="142" y="58" text-anchor="end" font-family="{BAR}" font-weight="700" font-size="10" fill="{INK}">900ms</text>'))
g4.append(frame(4, strip(2, '日方 · 战斗阶段', op=0.55) + topbar() + f'<path d="M80,52 V36 M75,41 L80,36 L85,41" fill="none" stroke="{INK}" stroke-width="0.9"/>'))

# ---------- group 5: new turn calendar ----------
def calpage(month, big, turn, shade=False):
    fill = CARD
    return (f'<rect x="0" y="0" width="58" height="66" fill="{fill}" stroke="{INK}" stroke-width="0.6"/>'
            f'<text x="29" y="14" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="8" fill="{INK2}">{month}</text>'
            f'<text x="29" y="44" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="30" fill="{INK}">{big}</text>'
            f'<path d="M6,50 H52" stroke="{INK}" stroke-width="0.5"/>'
            f'<text x="29" y="60" text-anchor="middle" font-family="{SANS}" font-weight="700" font-size="7" fill="{RED}">{turn}</text>')
def calendar(x, y, page, flipping=None, scale=1):
    s = f'<g transform="translate({f(x)},{f(y)}) scale({scale})"><rect x="2" y="9" width="58" height="66" fill="#000" opacity="0.2"/><g transform="translate(0,8)">{page}</g>'
    if flipping:
        s += flipping
    s += f'<rect x="-2" y="2" width="62" height="8" fill="{INK}"/><circle cx="14" cy="6" r="2.4" fill="none" stroke="{BR2}" stroke-width="1.2"/><circle cx="44" cy="6" r="2.4" fill="none" stroke="{BR2}" stroke-width="1.2"/></g>'
    return s
old = calpage('7月', '7', '第7回合')
new = calpage('1938 · 7月', '31', '第8回合')
g5 = []
g5.append(frame(1, calendar(51, 14, old) + f'<text x="116" y="96" font-family="{MONO}" font-size="6.5" fill="{INK2}">回合结束</text>'))
flp = f'<path d="M0,10 L58,10 L62,34 L-4,34 Z" fill="{CREASE}" stroke="{INK}" stroke-width="0.6"/><path d="M4,18 H54 M2,24 H56 M1,29 H57" stroke="{INK3}" stroke-width="0.4"/><path d="M-4,34 L62,34" stroke="{INK}" stroke-width="0.8"/>'
g5.append(frame(2, calendar(51, 14, new, flipping=flp) + f'<path d="M122,58 Q130,34 118,18" fill="none" stroke="{INK}" stroke-width="0.8"/><path d="M114,21 L118,18 L121,22" fill="none" stroke="{INK}" stroke-width="0.8"/>'))
g5.append(frame(3, calendar(51, 14, new)))
rain = f'<rect x="0" y="0" width="160" height="106" fill="url(#mo-rain)"/>'
cloud = f'<g transform="translate(118,10)" fill="none" stroke="{INK}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><rect x="-6" y="-4" width="40" height="34" fill="{CARD}" stroke="{INK}" stroke-width="0.6"/><path d="M6,14 H22 A5,5 0 0 0 21,4 A7,7 0 0 0 8,6 A4,4 0 0 0 6,14 Z"/><path d="M9,18 L7,23 M15,18 L13,23 M21,18 L19,23"/></g>'
g5.append(frame(4, rain + calendar(14, 18, new, scale=0.8) + cloud + chip(76, 86, '雨声 · 环境层')))

# ---------- group 6: VP ----------
city = C(2,1)
def citymark(red=False, op=1):
    c = RED if red else INK
    return (f'<g opacity="{op}"><circle cx="{f(city[0])}" cy="{f(city[1])}" r="10" fill="none" stroke="{c}" stroke-width="1.2"/><circle cx="{f(city[0])}" cy="{f(city[1])}" r="7.2" fill="none" stroke="{c}" stroke-width="0.7"/>'
            f'<rect x="{f(city[0]-2.5)}" y="{f(city[1]-2.5)}" width="5" height="5" fill="{INK}"/></g>')
def cityname(red=False):
    c = RED if red else INK
    return f'<text x="{f(city[0])}" y="{f(city[1]+23)}" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="10" fill="{c}">九江</text>'
RV='M0,86 C30,80 60,94 90,88 S140,76 160,82'
river = f'<path d="{RV}" fill="none" stroke="#3C6684" stroke-width="7"/><path d="{RV}" fill="none" stroke="#AFC3C6" stroke-width="4.8"/><path d="{RV}" fill="none" stroke="#5E87A0" stroke-width="0.5" transform="translate(0,7)" opacity="0.6"/>'
jc = C(1,1)
g6 = []
g6.append(frame(1, river + citymark(op=0.55) + cityname() + f'<use href="#mo-cj" x="{f(jc[0]-15-14)}" y="{f(jc[1]-15+6)}" width="30" height="30" opacity="0.15"/>' + ctr('cj', city[0]-24, city[1]-10, extra='') ))
blot = f'<circle cx="{f(city[0])}" cy="{f(city[1])}" r="11" fill="none" stroke="{RED}" stroke-width="4" opacity="0.16" filter="url(#mo-bleed)"/>'
ghostc = f'<circle cx="{f(city[0])}" cy="{f(city[1])}" r="13" fill="none" stroke="{RED}" stroke-width="0.7" stroke-dasharray="2 2"/>'
seal = f'<g transform="translate({f(city[0]+13)},{f(city[1]+14.5)})"><rect x="0" y="0" width="22" height="11" fill="{RED}"/><text x="11" y="8.6" text-anchor="middle" font-family="{SERIF}" font-weight="900" font-size="7.5" fill="{CARD}">易手</text></g>'
cnt6 = ctr('cj', city[0]-24, city[1]-10)
g6.append(frame(2, river + cnt6 + blot + ghostc + citymark(red=True) + f'<text x="{f(city[0])}" y="{f(city[1]+23)}" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="10" fill="{RED}">九江</text>' + seal))
def vp(roll):
    s = f'<g transform="translate(92,16)"><rect x="0" y="0" width="64" height="36" fill="{ROOM}"/><rect x="2" y="2" width="60" height="32" fill="none" stroke="{BR}" stroke-width="0.5"/>'
    s += f'<text x="7" y="12" font-family="{SANS}" font-weight="500" font-size="6.5" fill="#A7A08C">胜利点 · 日方</text>'
    s += f'<rect x="20" y="15" width="12" height="17" fill="#1F2420"/><rect x="34" y="15" width="12" height="17" fill="#1F2420"/>'
    s += f'<text x="26" y="29.5" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="15" fill="#E8E1CC">1</text>'
    if roll:
        s += f'<svg x="34" y="15" width="12" height="17" viewBox="0 0 12 17"><text x="6" y="7" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="15" fill="#E8E1CC" opacity="0.45">4</text><text x="6" y="24" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="15" fill="{BR2}">5</text></svg><path d="M50,28 V18 M48,20 L50,18 L52,20" fill="none" stroke="{BR}" stroke-width="0.7"/>'
    else:
        s += f'<text x="40" y="29.5" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="15" fill="{BR2}">5</text>'
    return s + '</g>'
done6 = river + cnt6 + citymark(red=True) + f'<text x="{f(city[0])}" y="{f(city[1]+23)}" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="10" fill="{RED}">九江</text>' + seal
g6.append(frame(3, done6 + vp(True)))
waves = ''.join(f'<path d="M{150-i*0},{10} m0,0" />' for i in range(1))
arcs = ''.join(f'<circle cx="168" cy="96" r="{14+i*12}" fill="none" stroke="{INK}" stroke-width="{1.1-i*0.2}" opacity="{0.6-i*0.12}" stroke-dasharray="{6-i} 3"/>' for i in range(4))
shake = f'<g transform="translate(1.2,-0.8)" opacity="0.25">{citymark(red=True)}</g>'
g6.append(frame(4, done6 + shake + vp(False) + arcs + chip(6, 86, '远炮 · 低频闷响')))

# ---------- captions ----------
G = [
 ('01', '算子移动', '拿起 → 滑行 → 落下', '80 + 90×格数 + 120ms', g1, [
   ('选中', '0ms', '黄铜双线框 · 可达范围淡入'),
   ('拿起', '80ms', 'ease-out · 放大 1.06 · 投影加深'),
   ('滑行', '90ms/格', 'ease-in-out · 沿格心路径'),
   ('落下', '120ms', '回弹 1.06→0.98→1 · 纸板声')]),
 ('02', '进攻宣告', '红铅笔箭头 → 目标斜线', '约 500ms', g2, [
   ('选定', '0ms', '目标格朱红虚线 · 光标悬停'),
   ('描边中', '0–130ms', 'ease-in-out · 铅笔头随笔迹'),
   ('箭头完成', '260ms', '描边结束后箭头一次落笔'),
   ('斜线闪', '2×120ms', '透明度 0→0.8→0 · 两次')]),
 ('03', '战斗结算', '战斗卡 → 掷骰 → 盖章 → 损失', '约 1.4s（关键事件）', g3, [
   ('卡片滑入', '220ms', 'ease-out · 自右侧卷宗边缘'),
   ('骨骰滚动', '600ms', '减速 · 碰撞 3 次后落位'),
   ('结果盖章', '140+200ms', '缩放 1.3→1 · 墨色晕开'),
   ('翻面撤退', '240+180ms', '水平翻面 · 沿虚线退 1 格')]),
 ('04', '换阶段', '电报纸条 · 打字机', '200 + 30×字数 + 900 + 160ms', g4, [
   ('纸条滑下', '200ms', 'ease-out · 自顶栏下方'),
   ('逐字打出', '30ms/字', '线性 · 每字一声打字机'),
   ('停留', '900ms', '黄铜细线计时 · 可点击跳过'),
   ('收起', '160ms', 'ease-in · 上移并淡出')]),
 ('05', '新回合', '日历翻页 · 天气', '约 620ms', g5, [
   ('旧页', '0ms', '回合结束 · 日历卡落位'),
   ('翻页', '320ms', 'ease-in-out · 绕装订线上翻'),
   ('新页', '—', '7月31日 · 第8回合'),
   ('天气淡入', '300ms', 'ease-out · 雨线透明度 8%')]),
 ('06', '胜利点易手', '盖章 · 数字滚动 · 远炮', '约 740ms + 炮声尾音', g6, [
   ('占领', '120ms', '算子落下（同 01）'),
   ('双圈盖章', '140+200ms', '缩放 1.3→1 · 地名转朱红'),
   ('数字滚动', '400ms', 'ease-out · 逐位上滚'),
   ('远炮', '音频 1.2s', '画面轻震 1px×2 · 低频闷响')]),
]

def group(g):
    num, name, sub, total, frames, caps = g
    fr = ''
    for i, (fs, (cn, ct, ce)) in enumerate(zip(frames, caps)):
        fr += f'''<div style="width:160px">
<div style="border:1px solid {INK};width:158px;height:104px;overflow:hidden">{fs.replace('width="160" height="106"', 'width="158" height="104"')}</div>
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:5px"><span style="font:700 11.5px {SANS};color:{INK}">{cn}</span><span style="font:700 12.5px {BAR};color:{RED};letter-spacing:0.02em">{ct}</span></div>
<div style="font:400 9.5px {SANS};color:{INK2};margin-top:1px;white-space:nowrap">{ce}</div>
</div>'''
    return f'''<div style="width:664px">
<div style="display:flex;align-items:baseline;gap:8px;border-bottom:1px solid {INK};padding-bottom:4px;margin-bottom:7px">
<span style="font:700 17px {BAR};color:{RED}">{num}</span><span style="font:700 15px {SERIF};color:{INK};letter-spacing:0.06em">{name}</span><span style="font:400 11px {SANS};color:{INK2}">{sub}</span>
<span style="margin-left:auto;font:400 10px {MONO};color:{INK2}">总长 {total}</span></div>
<div style="display:flex;gap:8px">{fr}</div>
</div>'''

# ---------- sound table ----------
rows = [
 ('算子落下', '纸板落桌：短促发干的“啪”，带一点木桌共鸣', 'L2', 4, '−12', '免版税采样（实录灰板落木桌），音高随机 ±3%'),
 ('进攻宣告', '铅笔划线：石墨擦过纸面的沙沙声，长度跟随描边', 'L3', 3, '−18', '免版税采样，截取 260ms'),
 ('掷骰', '骨骰滚动：两枚骨骰在硬卷宗上翻滚、碰撞 3–4 下', 'L2', 4, '−12', '免版税采样，备 3 组随机轮换'),
 ('结果盖章', '橡皮章：闷实的“嗵”，略带纸面摩擦', 'L1', 5, '−9', '免版税采样'),
 ('换阶段', '打字机：每字一击，末尾一声回车铃', 'L3', 3, '−18', '采样切片，6 种击键轮换'),
 ('纸条出现', '电报滴答：两三声短促的发报音', 'L3', 3, '−20', '程序合成（800Hz 正弦短脉冲）'),
 ('胜利点易手', '远炮：远处闷雷般的低频炮声，长尾回响', 'L1', 5, '−10', '免版税采样 + 低通滤波'),
 ('雨天回合', '雨声：细密的雨打瓦檐，循环', 'L4', 2, '−28', '免版税采样循环'),
 ('全程', '留声机底噪 + 背景音乐：黑胶沙沙声垫底', 'L4', 2, '−26', '底噪程序合成；音乐免版税或委托'),
]
tierlbl = {'L1': '关键', 'L2': '反馈', 'L3': '提示', 'L4': '环境'}
trs = ''
for i, (ev, desc, t, n, db, src) in enumerate(rows):
    meter = ''.join(f'<span style="display:inline-block;width:6px;height:9px;margin-right:2px;background:{(RED if t=="L1" else INK) if k < n else "transparent"};border:1px solid {INK if k < n else CREASE};box-sizing:border-box"></span>' for k in range(5))
    trs += f'''<tr style="border-bottom:1px solid {CREASE}">
<td style="padding:2px 8px 2px 0;line-height:17px;font:700 11px {SANS};color:{INK};white-space:nowrap">{ev}</td>
<td style="padding:2px 8px;line-height:17px;font:400 11px {SANS};color:{INK}">{desc}</td>
<td style="padding:2px 8px;line-height:17px;white-space:nowrap">{meter}<span style="font:600 9px {SANS};color:{INK2};margin-left:4px">{t} {tierlbl[t]}</span></td>
<td style="padding:2px 8px;line-height:17px;font:600 12px {BAR};color:{INK};text-align:right;white-space:nowrap">{db} dB</td>
<td style="padding:2px 0 2px 8px;line-height:17px;font:400 10.5px {SANS};color:{INK2}">{src}</td></tr>'''
th = f'style="text-align:left;padding:0 8px 5px 0;font:700 10px {SANS};color:{INK2};letter-spacing:0.1em;font-weight:500"'
table = f'''<div style="width:830px">
<div style="display:flex;align-items:baseline;gap:10px;border-bottom:1px solid {INK};padding-bottom:4px"><span style="font:700 15px {SERIF};color:{INK};letter-spacing:0.06em">音效清单</span><span style="font:400 11px {SANS};color:{INK2}">全部声音为“桌面实物”质感：纸、木、石墨、橡皮、金属</span><span style="margin-left:auto;font:400 10px {MONO};color:{INK2}">峰值以主输出 0 dBFS 计</span></div>
<div style="border-top:1px solid {INK};margin-top:2px"></div>
<table style="width:100%;border-collapse:collapse;margin-top:6px">
<tr style="border-bottom:1px solid {INK}"><th {th}>事件</th><th {th.replace('0 8px 5px 0','0 8px 5px')}>声音描述</th><th {th.replace('0 8px 5px 0','0 8px 5px')}>音量层级</th><th {th.replace('0 8px 5px 0','0 8px 5px').replace('text-align:left','text-align:right')}>电平</th><th {th.replace('0 8px 5px 0','0 0 5px 8px')}>来源建议</th></tr>
{trs}
</table>
<div style="display:flex;gap:14px;align-items:center;margin-top:7px;padding:6px 10px;background:{MAP};border:1px solid {CREASE}">
<svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="{INK}"/><circle cx="20" cy="20" r="15" fill="none" stroke="#5C5446" stroke-width="0.5"/><circle cx="20" cy="20" r="12" fill="none" stroke="#5C5446" stroke-width="0.5"/><circle cx="20" cy="20" r="9" fill="none" stroke="#5C5446" stroke-width="0.5"/><circle cx="20" cy="20" r="5" fill="{RED}"/><circle cx="20" cy="20" r="1.2" fill="{CARD}"/><path d="M34,4 L24,17" stroke="{BR}" stroke-width="1.6" stroke-linecap="round"/></svg>
<div><div style="font:700 12.5px {SERIF};color:{INK};letter-spacing:0.06em">音乐方向 · 1930 年代留声机质感</div>
<div style="font:400 11px {SANS};color:{INK};margin-top:2px;line-height:1.45">低音弦乐（大提琴、低音提琴）长音铺底 + 军鼓轻刷，慢速、无高潮，2–3 分钟无缝循环；音量最低一层，关键事件时自动避让。</div></div>
</div>
</div>'''

# ---------- principles + curves ----------
def curve(title, sub, d, col=INK, extra=''):
    return f'''<div style="width:150px">
<svg width="150" height="72" viewBox="0 0 150 72" style="display:block">
<rect x="10" y="3" width="130" height="61" fill="{MAP}"/>
<path d="M10,41 H140 M36,3 V64 M62,3 V64 M88,3 V64 M114,3 V64" stroke="{CREASE}" stroke-width="0.6"/>
<path d="M10,18 H140" stroke="{INK3}" stroke-width="0.6" stroke-dasharray="2 2"/>
<path d="M10,3 V64 H140" fill="none" stroke="{INK}" stroke-width="0.8"/>
<path d="{d}" fill="none" stroke="{col}" stroke-width="1.8" stroke-linecap="round"/>
{extra}
<text x="6" y="21" text-anchor="end" font-family="{BAR}" font-weight="600" font-size="8" fill="{INK2}">1</text>
<text x="6" y="67" text-anchor="end" font-family="{BAR}" font-weight="600" font-size="8" fill="{INK2}">0</text>
</svg>
<div style="font:700 11.5px {SANS};color:{INK};margin-top:2px;padding-left:10px">{title}</div>
<div style="font:400 9px {MONO};color:{INK2};padding-left:10px;white-space:nowrap">{sub}</div>
</div>'''
def bz(x1, y1, x2, y2):
    X = lambda v: 10 + v * 130
    Y = lambda v: 64 - v * 46
    return f'M10,64 C{f(X(x1))},{f(Y(y1))} {f(X(x2))},{f(Y(y2))} 140,18'
cv1 = curve('标准', 'cubic-bezier(.45,0,.25,1)', bz(.45, 0, .25, 1))
cv2 = curve('落下回弹', 'cubic-bezier(.34,1.45,.64,1)', bz(.34, 1.45, .64, 1))
stamp_d = 'M10,64 C62,64 84,44 98,15 L104,11 Q112,21 140,18'
cv3 = curve('盖章', 'ease-in 撞击 + 0.97 压缩', stamp_d, col=RED, extra=f'<circle cx="98" cy="15" r="2" fill="{RED}"/>')

def pr(n, t, d):
    return f'''<div style="display:flex;gap:8px;margin-top:6px"><span style="font:700 15px {BAR};color:{RED};width:14px;line-height:1.2">{n}</span><div><div style="font:700 12px {SANS};color:{INK}">{t}</div><div style="font:400 10.5px {SANS};color:{INK2};line-height:1.4;margin-top:0">{d}</div></div></div>'''

# timing ruler
marks = [(80, '拿起'), (120, '落下'), (220, '卡片'), (260, '箭头'), (340, '盖章'), (600, '骰子')]
def ruler(y0, scale, label, col):
    s = f'<text x="0" y="{y0+4}" font-family="{SANS}" font-weight="700" font-size="9.5" fill="{INK}">{label}</text>'
    x0 = 52
    s += f'<rect x="{x0}" y="{y0-3}" width="{f(600*0.6*scale)}" height="6" fill="{col}" opacity="0.18"/>'
    for ms, nm in marks:
        x = x0 + ms * 0.6 * scale
        s += f'<path d="M{f(x)},{y0-5} V{y0+5}" stroke="{col}" stroke-width="1.2"/>'
    s += f'<text x="{f(x0+600*0.6*scale+5)}" y="{y0+4}" font-family="{BAR}" font-weight="700" font-size="10" fill="{col}">{int(600*scale)}ms</text>'
    return s
rul = f'<svg width="452" height="58" viewBox="0 0 452 58" style="display:block">'
rul += ruler(14, 1, '标准', INK) + ruler(40, 0.4, '快速模式', RED)
for ms, nm in marks:
    x = 52 + ms * 0.6
    rul += f'<text x="{f(x)}" y="57" text-anchor="middle" font-family="{SANS}" font-size="7.5" fill="{INK2}">{nm}</text>'
rul += '</svg>'

right = f'''<div style="width:466px">
<div style="display:flex;align-items:baseline;gap:10px;border-bottom:1px solid {INK};padding-bottom:4px"><span style="font:700 15px {SERIF};color:{INK};letter-spacing:0.06em">动效原则</span><span style="font:400 11px {SANS};color:{INK2}">像在桌上摆弄实物，而不是看特效</span></div>
<div style="border-top:1px solid {INK};margin-top:2px"></div>
<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:16px">
{pr('1','克制','单段动效 80–600ms；只动位置、缩放、透明度，不用发光和抖动特效。')}
{pr('2','分主次','只有战斗结算、胜利点易手、新回合用大动效；普通操作只给 80–120ms 反馈。')}
{pr('3','快速模式','设置中一键把全部时长缩到 40%（骰子 600→240ms），声音同步缩短。')}
{pr('4','可读、可关','闪动每秒不超过 3 次；系统开启“减少动态效果”时只保留淡入淡出。')}
</div>
<div style="font:700 11px {SANS};color:{INK};margin-top:8px">时长标尺 <span style="font-weight:400;color:#5C5446">· 单段动效位置（快速模式 ×0.4）</span></div>
{rul}
<div style="display:flex;justify-content:space-between;margin-top:4px">{cv1}{cv2}{cv3}</div>
</div>'''

defs = f'''<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
{GRAIN.replace('PFX', P)}
<filter id="mo-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.1" flood-color="#000" flood-opacity="0.35"/></filter>
<filter id="mo-sh2" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0.5" dy="4" stdDeviation="2.6" flood-color="#000" flood-opacity="0.5"/></filter>
<filter id="mo-bleed" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
<pattern id="mo-hex" width="31.177" height="54" patternUnits="userSpaceOnUse"><path d="M0,9 L15.588,0 L31.177,9 L31.177,27 L15.588,36 L0,27 Z M15.588,36 L15.588,54" fill="none" stroke="#24201A" stroke-opacity="0.22" stroke-width="0.5"/></pattern>
<pattern id="mo-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#A8352A" fill-opacity="0.1"/><path d="M0,0 V4" stroke="#A8352A" stroke-width="1.6" stroke-opacity="0.75"/></pattern>
<pattern id="mo-rain" width="7" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M3,0 V5" stroke="#3C6684" stroke-width="0.6" stroke-opacity="0.45"/></pattern>
<symbol id="mo-bg" viewBox="0 0 160 106">
<rect x="0" y="0" width="160" height="106" fill="{MAP}"/>
<ellipse cx="150" cy="4" rx="46" ry="30" fill="#C9AE82" opacity="0.18"/>
<ellipse cx="150" cy="4" rx="34" ry="21" fill="#C9AE82" opacity="0.2"/>
<path d="M104,4 C106,22 128,34 150,34 C172,34 196,20 196,4" fill="none" stroke="#8E6038" stroke-width="0.6" opacity="0.6"/>
<path d="M114,4 C116,17 132,26 150,26 C168,26 186,16 186,4" fill="none" stroke="#8E6038" stroke-width="1" opacity="0.6"/>
<path d="M124,4 C126,12 138,18 150,18 C162,18 176,12 176,4" fill="none" stroke="#8E6038" stroke-width="0.6" opacity="0.6"/>
<path d="M134,4 C136,8 142,11 150,11 C158,11 166,8 166,4" fill="none" stroke="#8E6038" stroke-width="0.6" opacity="0.6"/>
<g fill="#6E7748" opacity="0.5"><circle cx="8" cy="20" r="0.9"/><circle cx="14" cy="24" r="0.9"/><circle cx="6" cy="28" r="0.9"/><circle cx="20" cy="18" r="0.9"/><circle cx="12" cy="32" r="0.9"/><circle cx="22" cy="28" r="0.9"/><circle cx="4" cy="14" r="0.9"/><circle cx="17" cy="12" r="0.9"/></g>
<path d="M-4,96 C28,88 52,104 86,110" fill="none" stroke="#5E87A0" stroke-width="7"/>
<path d="M-4,96 C28,88 52,104 86,110" fill="none" stroke="#AFC3C6" stroke-width="5.6"/>
<path d="M-4,96 C28,88 52,104 86,110" fill="none" stroke="#5E87A0" stroke-width="0.4" opacity="0.7"/>
<rect x="0" y="0" width="160" height="106" fill="url(#mo-hex)"/>
<rect x="0" y="0" width="160" height="106" fill="#24201A" filter="url(#mo-grain)" opacity="0.14"/>
</symbol>
{counter_symbol('mo-cj', '#CDAE62', '#8A6E2E', '#5B2A1E', INK, 'XX', '11军', '6师团', '4-3-8', 'fff').replace('PFX', P)}
{counter_symbol('mo-cc', '#6F8AA3', '#3A5368', '#22324A', CARD, 'XX', '中央', '54军', '3-4-6', 'fff').replace('PFX', P)}
{counter_symbol('mo-cc2', '#6F8AA3', '#3A5368', '#22324A', CARD, 'XX', '中央', '54军', '2-3-6', 'fre').replace('PFX', P)}
</defs></svg>'''

grid = ''.join(group(g) for g in G)
body = f'''<div style="width:1400px;height:1000px;position:relative;overflow:hidden;background:{CARD};font-family:{SANS};color:{INK};box-sizing:border-box;padding:14px 24px 0 24px">
{defs}
<div style="display:flex;align-items:flex-end;gap:14px">
<div style="width:38px;height:38px;background:{RED};display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 2px {RED},inset 0 0 0 3px {CARD}"><span style="font:900 13px {SERIF};color:{CARD};line-height:1.05;writing-mode:vertical-rl;letter-spacing:0.05em">动效</span></div>
<div><div style="font:400 12px {SANS};color:{INK2}">画板说明：6 组关键事件分镜（每组 4 帧，帧下为时长与缓动）· 动效原则 · 缓动曲线 · 音效清单</div>
<div style="font:700 26px {SERIF};letter-spacing:0.12em;margin-top:2px">动效与音效规范 <span style="font:500 15px {SERIF};color:{INK2};letter-spacing:0.08em">分镜板</span></div></div>
<div style="margin-left:auto;text-align:right;font:400 10.5px {MONO};color:{INK2};line-height:1.6">档案 WH1938-MOT-01<br>武汉会战 1938 · 参谋本部典藏版</div>
</div>
<div style="border-top:1.5px solid {INK};margin-top:8px"></div><div style="border-top:0.5px solid {INK};margin-top:2px"></div>
<div style="display:grid;grid-template-columns:664px 664px;column-gap:24px;row-gap:10px;margin-top:12px">
{grid}
</div>
<div style="display:flex;gap:30px;margin-top:14px">
{table}
{right}
</div>
</div>'''

open('/home/user/design/project/Motion.dc.html', 'w').write(wrap('动效与音效规范', 1400, 1000, body, P))
print('written')
