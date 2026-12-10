import math, sys
sys.path.insert(0, '/tmp/gen')
from common import *
INK='#24201A'; INK2='#5C5446'; INK3='#8C8270'; RED='#A8352A'; BR='#B8913A'; BR2='#D8B865'
CARD='#F4EEDD'; MAP='#E9DFC4'; CREASE='#D6C7A1'; ROOM='#171A18'; ROOM2='#1F2420'; RLINE='#343B35'; RT='#E8E1CC'; RT2='#A7A08C'
PB='#3C6684'; PBL='#AFC3C6'; PBW='#5E87A0'; OCH='#8E6038'; HILL='#C9AE82'; HILLD='#A7835A'

def csym(id_, side, base, sidec, band, txt, lvl, unit, name, stats, steps='fff'):
    s = counter_symbol(id_, base, sidec, band, txt, lvl, unit, name, stats, steps).replace('PFX', 'ph')
    if not side:
        s = s.replace(f'<rect x="2" y="2" width="64" height="64" rx="3" fill="{sidec}"/>', '').replace('viewBox="0 0 68 68"', 'viewBox="0 0 64 64"')
    return s
J = ('#CDAE62', '#8A6E2E')
Cn = ('#6F8AA3', '#3A5368')
units = [
 ('j6', J, '#5B2A1E', INK, 'XX', '11军', '6师团', '4-3-8'),
 ('j106', J, '#5B2A1E', INK, 'XX', '11军', '106师团', '3-3-8'),
 ('j9', J, '#5B2A1E', INK, 'XX', '11军', '9师团', '4-3-8'),
 ('j27', J, '#5B2A1E', INK, 'XX', '11军', '27师团', '3-3-8'),
 ('j101', J, '#5B2A1E', INK, 'XX', '11军', '101师团', '3-3-8'),
 ('jbt', J, '#5B2A1E', INK, 'X', '11军', '波田支队', '2-2-8'),
 ('c54', Cn, '#22324A', CARD, 'XX', '中央', '54军', '3-4-6'),
 ('c18', Cn, '#22324A', CARD, 'XX', '中央', '18军', '3-4-6'),
 ('c74', Cn, '#22324A', CARD, 'XX', '中央', '74军', '3-4-6'),
 ('c31', Cn, '#4A5A3A', CARD, 'XX', '桂', '31军', '3-3-6'),
 ('c84', Cn, '#4A5A3A', CARD, 'XX', '桂', '84军', '3-3-6'),
]
syms = ''
for u in units:
    id_, (b, sd), band, txt, lvl, unit, name, st = u
    syms += csym('ph-' + id_, True, b, sd, band, txt, lvl, unit, name, st) + '\n'
    syms += csym('ph-f' + id_, False, b, sd, band, txt, lvl, unit, name, st) + '\n'

def label(n, t, sub=''):
    return f'<div style="display:flex;align-items:baseline;gap:8px;white-space:nowrap"><span style="font:700 14px {BAR};color:{BR}">{n}</span><span style="font:700 13px {SERIF};color:{RT};letter-spacing:0.08em">{t}</span><span style="font:400 11px {SANS};color:{RT2}">{sub}</span></div>'

# ================= COVER =================
def plane(x, y, s=1, rot=-12, col=INK):
    return (f'<g transform="translate({x},{y}) rotate({rot}) scale({s})" fill="{col}">'
            f'<path d="M-2,-14 Q0,-17 2,-14 L2.2,10 L0,13 L-2.2,10 Z"/>'
            f'<path d="M-19,-2 L19,-2 L19,1.6 L2,3 L-2,3 L-19,1.6 Z"/>'
            f'<path d="M-7,9 L7,9 L7,11.5 L-7,11.5 Z"/></g>')
def gunboat(x, y, s=1, col=INK):
    return (f'<g transform="translate({x},{y}) scale({s})" fill="{col}">'
            f'<path d="M-62,0 L58,0 L66,-7 L-66,-7 Z"/>'
            f'<path d="M-40,-7 L-40,-14 L20,-14 L20,-7 Z"/><path d="M-22,-14 L-22,-22 L6,-22 L6,-14 Z"/>'
            f'<path d="M-8,-22 L-6,-34 L0,-34 L1,-22 Z"/><rect x="-36" y="-44" width="1.6" height="30"/><rect x="14" y="-38" width="1.4" height="24"/>'
            f'<path d="M30,-7 L30,-11 L44,-11 L44,-7 Z"/><rect x="42" y="-12.5" width="12" height="1.6"/></g>')
def mountain(xl, xp, yp, xr, base, cl, cr):
    return f'<polygon points="{xl},{base} {xp},{yp} {xp},{base}" fill="{cl}"/><polygon points="{xp},{yp} {xr},{base} {xp},{base}" fill="{cr}"/>'

def cover_svg(W=520):
    s = f'<svg width="540" height="536" viewBox="0 0 540 536" style="display:block">'
    s += '<defs><clipPath id="ph-cv"><rect x="16" y="16" width="488" height="488"/></clipPath><clipPath id="ph-sun"><circle cx="260" cy="300" r="96"/></clipPath></defs>'
    # box sides
    s += f'<polygon points="520,0 536,12 536,532 520,520" fill="#2A302B"/><polygon points="0,520 520,520 536,532 16,532" fill="#121412"/>'
    s += f'<rect x="0" y="0" width="520" height="520" fill="{INK}"/>'
    s += f'<g clip-path="url(#ph-cv)">'
    s += f'<rect x="16" y="16" width="488" height="488" fill="{MAP}"/>'
    # deco sky: concentric rings + speed lines (no rays)
    for i in range(7):
        s += f'<circle cx="260" cy="300" r="{128+i*26}" fill="none" stroke="{CREASE}" stroke-width="{7-i*0.7}" opacity="0.8"/>'
    for i in range(5):
        y = 150 + i * 14
        s += f'<path d="M16,{y} H{90-i*10} M{430+i*10},{y} H504" stroke="{INK}" stroke-width="0.8" opacity="0.5"/>'
    # sun
    s += f'<circle cx="260" cy="300" r="96" fill="{BR}"/>'
    s += f'<g clip-path="url(#ph-sun)">' + ''.join(f'<rect x="150" y="{238+i*11}" width="220" height="{2+i*0.9}" fill="{MAP}"/>' for i in range(6)) + '</g>'
    s += f'<circle cx="260" cy="300" r="104" fill="none" stroke="{BR}" stroke-width="1.2"/><circle cx="260" cy="300" r="110" fill="none" stroke="{BR}" stroke-width="0.6"/>'
    # planes
    s += plane(400, 72, 1.0) + plane(440, 100, 0.85) + plane(362, 108, 0.85)
    s += f'<path d="M418,86 L470,74 M378,121 L420,112 M457,112 L500,102" stroke="{INK}" stroke-width="0.6" opacity="0.4"/>'
    # back mountains
    for m in [(-10, 60, 236, 140), (80, 156, 210, 236), (330, 404, 222, 486), (430, 492, 242, 560)]:
        s += mountain(m[0], m[1], m[2], m[3], 302, PBW, PB)
    # front hills ochre
    for m in [(-20, 36, 262, 112), (440, 486, 266, 540)]:
        s += mountain(m[0], m[1], m[2], m[3], 304, HILLD, OCH)
    # skyline
    sk = ''
    # Hanyang: 龟山 + chimneys
    sk += f'<path d="M40,304 Q60,262 106,266 Q142,270 156,304 Z"/>'
    sk += ''.join(f'<rect x="{x}" y="{y}" width="5" height="{304-y}"/>' for x, y in [(116, 252), (128, 244), (140, 256)])
    sk += f'<path d="M110,284 H156 V304 H110 Z"/>'
    # Hankou: buildings + customs tower
    for x, w, h in [(166, 18, 30), (186, 22, 40), (210, 10, 26), (252, 16, 44), (270, 20, 34), (292, 12, 24), (306, 22, 30)]:
        sk += f'<rect x="{x}" y="{304-h}" width="{w}" height="{h}"/>'
    sk += f'<rect x="212" y="272" width="40" height="32"/><rect x="222" y="236" width="20" height="40"/><rect x="225" y="226" width="14" height="12"/><path d="M227,226 L232,206 L237,226 Z"/>'
    sk += f'<path d="M190,264 Q197,254 204,264 Z"/>'
    # Wuchang: 蛇山 + pagoda
    sk += f'<path d="M330,304 Q350,280 390,282 Q430,284 452,304 Z"/>'
    sk += ''.join(f'<rect x="{410-k*0.0-(7-k)}" y="{276-k*7}" width="{14-2*k}" height="6"/>' for k in range(5)) + '<path d="M408,241 L410,232 L412,241 Z"/>'
    s += f'<g fill="{INK}">{sk}</g>'
    s += f'<circle cx="232" cy="250" r="4.5" fill="{MAP}"/><path d="M232,247.5 V250 H234" stroke="{INK}" stroke-width="0.8" fill="none"/>'
    # river
    s += f'<rect x="16" y="304" width="488" height="96" fill="{PB}"/>'
    s += f'<path d="M16,304 H504" stroke="{RED}" stroke-width="2"/>'
    for i in range(9):
        y = 314 + i * 9.5
        for j in range(5):
            x0 = 16 + ((i * 37 + j * 113) % 480)
            ln = 30 + ((i * 17 + j * 29) % 60)
            s += f'<path d="M{x0},{f(y)} H{x0+ln}" stroke="{PBL}" stroke-width="{0.8+i*0.12}" opacity="0.55"/>'
    s += ''.join(f'<path d="M{x},{310} V{310+h}" stroke="{INK}" stroke-width="{w}" opacity="0.35"/>' for x, h, w in [(232, 26, 3), (259, 16, 6), (226, 14, 2)])
    s += gunboat(372, 366, 1.0) + gunboat(110, 336, 0.42)
    s += f'<path d="M300,368 H446" stroke="{PBL}" stroke-width="1" opacity="0.8"/><path d="M84,338 H136" stroke="{PBL}" stroke-width="0.8" opacity="0.8"/>'
    # title band
    s += f'<rect x="16" y="400" width="488" height="104" fill="{INK}"/>'
    s += f'<path d="M16,403 H504 M16,407 H504" stroke="{RED}" stroke-width="1.2"/>'
    s += '</g>'
    # title with misregistered red
    s += f'<text x="39.5" y="463.5" font-family="{ZC}" font-size="64" letter-spacing="7" fill="{RED}">武汉会战</text>'
    s += f'<text x="38" y="462" font-family="{ZC}" font-size="64" letter-spacing="7" fill="{CARD}">武汉会战</text>'
    s += f'<text x="488" y="462" text-anchor="end" font-family="{BAR}" font-weight="700" font-size="62" letter-spacing="2" fill="{BR2}">1938</text>'
    s += f'<text x="40" y="490" font-family="{SERIF}" font-weight="500" font-size="13.5" letter-spacing="4" fill="{RT2}">长江中游作战 · 双人兵棋</text>'
    # icons
    ic = f'<g transform="translate(300,477)" fill="none" stroke="{BR2}" stroke-width="1.3">'
    ic += '<circle cx="5" cy="4" r="3"/><path d="M0,15 Q0,8 5,8 Q10,8 10,15"/><circle cx="13" cy="4.5" r="2.5" opacity="0.7"/><path d="M10,9 Q16,8 17,15" opacity="0.7"/>'
    ic += '<circle cx="66" cy="8" r="7"/><path d="M66,4 V8 L69,10"/>'
    ic += '<rect x="132" y="0.5" width="22" height="15"/></g>'
    ic += f'<text x="322" y="491" font-family="{BAR}" font-weight="700" font-size="15" fill="{RT}">2</text>'
    ic += f'<text x="377" y="491" font-family="{BAR}" font-weight="700" font-size="15" fill="{RT}">1–4</text><text x="398" y="490" font-family="{SANS}" font-size="9.5" fill="{RT2}">小时</text>'
    ic += f'<text x="443" y="489.5" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="12" fill="{RT}">14+</text>'
    s += ic
    # frame
    s += f'<rect x="8" y="8" width="504" height="504" fill="none" stroke="{BR}" stroke-width="1.2"/><rect x="12" y="12" width="496" height="496" fill="none" stroke="{BR}" stroke-width="0.6"/>'
    for cx, cy, sx, sy in [(8, 8, 1, 1), (512, 8, -1, 1), (8, 512, 1, -1), (512, 512, -1, -1)]:
        s += f'<path d="M{cx},{cy+sy*30} H{cx+sx*10} V{cy+sy*10} H{cx+sx*30}" fill="none" stroke="{BR}" stroke-width="1.2"/><rect x="{cx+sx*16-3}" y="{cy+sy*16-3}" width="6" height="6" fill="{BR}" transform="rotate(45 {cx+sx*16} {cy+sy*16})"/>'
    # seal
    s += f'<g transform="translate(36,34)"><rect x="0" y="0" width="40" height="40" fill="{RED}"/><rect x="3" y="3" width="34" height="34" fill="none" stroke="{CARD}" stroke-width="0.8"/><text x="20" y="18" text-anchor="middle" font-family="{SERIF}" font-weight="900" font-size="12" fill="{CARD}">典藏</text><text x="20" y="32" text-anchor="middle" font-family="{SERIF}" font-weight="900" font-size="12" fill="{CARD}">之版</text></g>'
    s += f'<text x="86" y="48" font-family="{MONO}" font-size="9.5" letter-spacing="1" fill="{INK2}">参谋本部典藏版</text><text x="86" y="62" font-family="{MONO}" font-size="9.5" letter-spacing="1" fill="{INK2}">作战档案 第一号</text>'
    s += f'<rect x="16" y="16" width="488" height="488" fill="#24201A" filter="url(#ph-grain)" opacity="0.12"/>'
    return s + '</svg>'

# ================= BACK =================
def scattered(id_, x, y, rot, s=46):
    return f'<g transform="translate({x},{y}) rotate({rot})"><use href="#ph-{id_}" x="{-s/2}" y="{-s/2}" width="{s}" height="{s}" filter="url(#ph-sh)"/></g>'
def die(cx, cy, rot, n, s=16):
    pip = {1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],4:[(-1,-1),(1,-1),(-1,1),(1,1)],5:[(-1,-1),(1,-1),(0,0),(-1,1),(1,1)],6:[(-1,-1),(1,-1),(-1,0),(1,0),(-1,1),(1,1)]}[n]
    col = RED if n in (1, 4) else INK
    pr = 2.2 if n == 1 else 1.4
    p = ''.join(f'<circle cx="{f(a*s*0.27)}" cy="{f(b*s*0.27)}" r="{pr}" fill="{col}"/>' for a, b in pip)
    h = s / 2
    return f'<g transform="translate({cx},{cy}) rotate({rot})"><rect x="{-h+1.5}" y="{-h+1.5}" width="{s}" height="{s}" rx="3" fill="#000" opacity="0.3"/><rect x="{-h}" y="{-h}" width="{s}" height="{s}" rx="3" fill="#EFE6CF" stroke="#8C8270" stroke-width="0.6"/>{p}</g>'
def mapsample(x, y, w, h, idc):
    s = f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{MAP}"/>'
    for i in range(6):
        s += f'<ellipse cx="{w*0.78}" cy="{h*0.18}" rx="{30+i*22}" ry="{18+i*13}" fill="{HILL if i<3 else "none"}" fill-opacity="{0.25 if i<3 else 0}" stroke="{OCH}" stroke-width="{1 if i==3 else 0.6}" opacity="0.7"/>'
    s += f'<path d="M-10,{h*0.72} C{w*0.25},{h*0.6} {w*0.45},{h*0.92} {w*0.7},{h*0.75} S{w},{h*0.62} {w+10},{h*0.7}" fill="none" stroke="{PB}" stroke-width="16"/>'
    s += f'<path d="M-10,{h*0.72} C{w*0.25},{h*0.6} {w*0.45},{h*0.92} {w*0.7},{h*0.75} S{w},{h*0.62} {w+10},{h*0.7}" fill="none" stroke="{PBL}" stroke-width="12"/>'
    s += f'<path d="M-10,{h*0.72} C{w*0.25},{h*0.6} {w*0.45},{h*0.92} {w*0.7},{h*0.75} S{w},{h*0.62} {w+10},{h*0.7}" fill="none" stroke="{PBW}" stroke-width="0.6"/>'
    s += f'<g fill="#6E7748" opacity="0.55">' + ''.join(f'<circle cx="{20+(k*37)%140}" cy="{14+(k*23)%60}" r="1.1"/>' for k in range(26)) + '</g>'
    s += f'<path d="M0,{h*0.4} L{w},{h*0.3}" stroke="{INK}" stroke-width="2.4"/><path d="M0,{h*0.4} L{w},{h*0.3}" stroke="{MAP}" stroke-width="1.2" stroke-dasharray="6 6"/>'
    s += f'<rect width="{w}" height="{h}" fill="url(#ph-hex)"/>'
    s += '</svg>'
    return s
def back_svg():
    s = f'<svg width="390" height="390" viewBox="0 0 520 520" style="display:block">'
    s += f'<rect x="0" y="0" width="520" height="520" fill="{CARD}"/><rect x="0" y="0" width="520" height="62" fill="{INK}"/>'
    s += f'<text x="24" y="42" font-family="{ZC}" font-size="30" letter-spacing="3" fill="{CARD}">武汉会战</text><text x="160" y="42" font-family="{BAR}" font-weight="700" font-size="30" fill="{BR2}">1938</text>'
    s += f'<text x="496" y="40" text-anchor="end" font-family="{SERIF}" font-weight="500" font-size="12" letter-spacing="2" fill="{RT2}">长江中游作战 · 双人兵棋</text>'
    s += f'<path d="M0,64 H520" stroke="{RED}" stroke-width="2"/>'
    # photo area
    s += f'<rect x="24" y="80" width="472" height="196" fill="{ROOM2}"/>'
    s += f'<g transform="rotate(-3 200 180)">{mapsample(40, 96, 300, 170, 0)}<rect x="40" y="96" width="300" height="170" fill="none" stroke="{INK}" stroke-width="0.5"/></g>'
    # rulebook
    s += f'<g transform="rotate(6 420 170)"><rect x="352" y="96" width="120" height="156" fill="{CARD}"/><rect x="352" y="96" width="120" height="30" fill="{INK}"/><text x="362" y="117" font-family="{ZC}" font-size="15" fill="{CARD}">规则书</text>'
    s += ''.join(f'<rect x="362" y="{136+i*9}" width="{100 if i%4!=3 else 60}" height="3" fill="{CREASE}"/>' for i in range(12)) + '</g>'
    s += scattered('j6', 120, 160, -8) + scattered('j106', 168, 140, 4) + scattered('c54', 236, 196, -3) + scattered('c31', 286, 176, 10) + scattered('jbt', 96, 222, 12)
    s += die(330, 246, 18, 4) + die(356, 236, -12, 1)
    s += f'<text x="30" y="270" font-family="{MONO}" font-size="9" fill="{RT2}">组件实物示意</text>'
    # selling points
    pts = [('1', '真实测绘地图', ['仿民国 1:20 万地形图绘制', '连续地形，六角格淡印其上']),
           ('2', '195 枚模切算子', ['日军、国军按真实番号编成', '正反两面表现战损']),
           ('3', '一局 1–4 小时', ['规则书 24 页、速查卡 2 张', '两人对坐即可开局'])]
    for i, (n, t, ls) in enumerate(pts):
        x = 24 + i * 160
        s += f'<text x="{x}" y="312" font-family="{BAR}" font-weight="700" font-size="22" fill="{RED}">{n}</text><text x="{x+18}" y="310" font-family="{SERIF}" font-weight="700" font-size="14" fill="{INK}">{t}</text>'
        s += f'<path d="M{x},318 H{x+148}" stroke="{INK}" stroke-width="0.6"/>'
        s += ''.join(f'<text x="{x}" y="{336+k*16}" font-family="{SANS}" font-size="11" fill="{INK2}">{l}</text>' for k, l in enumerate(ls))
    # components
    s += f'<text x="24" y="398" font-family="{SERIF}" font-weight="700" font-size="13" fill="{INK}">盒内组件</text><path d="M24,405 H330 M24,407.5 H330" stroke="{INK}" stroke-width="0.6"/>'
    comps = [('作战地图', '1 张', 'A1'), ('模切算子', '195 枚', '1.9mm'), ('规则书', '24 页', ''), ('速查卡', '2 张', ''), ('骨色骰子', '2 枚', '')]
    for i, (a, b, c) in enumerate(comps):
        y = 426 + i * 18
        s += f'<text x="24" y="{y}" font-family="{SANS}" font-size="11.5" fill="{INK}">{a}</text><text x="180" y="{y}" text-anchor="end" font-family="{BAR}" font-weight="700" font-size="14" fill="{INK}">{b}</text><text x="196" y="{y}" font-family="{MONO}" font-size="10" fill="{INK3}">{c}</text>'
        s += f'<path d="M24,{y+5} H330" stroke="{CREASE}" stroke-width="0.6"/>'
    # info + barcode slot
    s += f'<g transform="translate(352,392)"><rect x="0" y="0" width="144" height="56" fill="none" stroke="{INK}" stroke-width="0.6"/>'
    s += f'<text x="12" y="24" font-family="{BAR}" font-weight="700" font-size="18" fill="{INK}">2</text><text x="24" y="23" font-family="{SANS}" font-size="9" fill="{INK2}">人</text>'
    s += f'<text x="48" y="24" font-family="{BAR}" font-weight="700" font-size="18" fill="{INK}">1–4</text><text x="76" y="23" font-family="{SANS}" font-size="9" fill="{INK2}">小时</text>'
    s += f'<text x="104" y="24" font-family="{BAR}" font-weight="700" font-size="18" fill="{INK}">14+</text>'
    s += f'<text x="12" y="44" font-family="{SANS}" font-size="9" fill="{INK3}">玩家　　　时长　　　年龄</text></g>'
    s += f'<rect x="352" y="458" width="144" height="40" fill="none" stroke="{INK3}" stroke-width="0.6" stroke-dasharray="3 2"/><text x="424" y="482" text-anchor="middle" font-family="{SANS}" font-size="10" fill="{INK3}">条码位</text>'
    s += f'<rect x="0" y="512" width="520" height="8" fill="{INK}"/>'
    s += f'<rect x="0" y="0" width="520" height="520" fill="none" stroke="{INK}" stroke-width="1"/>'
    return s + '</svg>'

side_a = f'''<div style="width:56px;height:390px;background:{INK};position:relative;box-shadow:0 6px 14px rgba(0,0,0,.4)">
<div style="position:absolute;inset:5px;border:0.6px solid {BR}"></div>
<div style="position:absolute;left:0;right:0;top:22px;display:flex;justify-content:center"><span style="writing-mode:vertical-rl;font:400 26px {ZC};letter-spacing:0.25em;color:{CARD}">武汉会战</span></div>
<div style="position:absolute;left:0;right:0;top:190px;text-align:center;font:700 20px {BAR};color:{BR2};line-height:1">19<br>38</div>
<div style="position:absolute;left:0;right:0;top:250px;display:flex;justify-content:center"><span style="writing-mode:vertical-rl;font:500 10px {SERIF};letter-spacing:0.3em;color:{RT2}">长江中游作战</span></div>
<div style="position:absolute;left:14px;bottom:14px;width:28px;height:28px;background:{RED};display:flex;align-items:center;justify-content:center;font:900 10px {SERIF};color:{CARD};line-height:1.1;text-align:center">典<br>藏</div>
</div>'''
side_b = f'''<div style="width:390px;height:56px;background:{INK};position:relative;display:flex;align-items:center;padding:0 16px;box-sizing:border-box;box-shadow:0 6px 14px rgba(0,0,0,.4)">
<div style="position:absolute;inset:5px;border:0.6px solid {BR}"></div>
<span style="font:400 20px {ZC};color:{CARD};letter-spacing:0.12em">武汉会战</span><span style="font:700 18px {BAR};color:{BR2};margin-left:8px">1938</span>
<span style="margin-left:auto;font:700 14px {BAR};color:{RT}">2</span><span style="font:400 9px {SANS};color:{RT2};margin:0 10px 0 3px">人</span>
<span style="font:700 14px {BAR};color:{RT}">1–4</span><span style="font:400 9px {SANS};color:{RT2};margin:0 10px 0 3px">小时</span>
<span style="font:700 12px {BAR};color:{RT};border:1px solid {RT2};padding:0 3px">14+</span>
</div>'''

# ================= MAP FOLD =================
def mapfold():
    s = f'<svg width="520" height="316" viewBox="0 0 520 316" style="display:block">'
    sc = 0.36; W = 841*sc; H = 594*sc; x0, y0 = 30, 34
    s += f'<rect x="{x0+4}" y="{y0+5}" width="{f(W)}" height="{f(H)}" fill="#000" opacity="0.35"/>'
    s += mapsample(x0, y0, int(W), int(H), 0)
    s += f'<rect x="{x0}" y="{y0}" width="{f(W)}" height="{f(H)}" fill="none" stroke="{INK}" stroke-width="0.8"/>'
    # fold lines
    for k in (1, 2):
        x = x0 + W*k/3
        dash = '5 3' if k == 1 else '8 2 2 2'
        col = RED
        s += f'<path d="M{f(x)},{y0-6} V{f(y0+H+6)}" stroke="{col}" stroke-width="1.3" stroke-dasharray="{dash}"/>'
    s += f'<path d="M{x0-6},{f(y0+H/2)} H{f(x0+W+6)}" stroke="{RED}" stroke-width="1.3" stroke-dasharray="8 2 2 2"/>'
    for i in range(6):
        cx = x0 + W/6 + (i % 3) * W/3; cy = y0 + H/4 + (i // 3) * H/2
        s += f'<circle cx="{f(cx)}" cy="{f(cy)}" r="9" fill="{CARD}" stroke="{INK}" stroke-width="0.8"/><text x="{f(cx)}" y="{f(cy+4)}" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="11" fill="{INK}">{i+1}</text>'
    # dims
    s += f'<path d="M{x0},{y0-16} H{f(x0+W)} M{x0},{y0-20} V{y0-12} M{f(x0+W)},{y0-20} V{y0-12}" stroke="{RT2}" stroke-width="0.7"/>'
    s += f'<rect x="{f(x0+W/2-26)}" y="{y0-23}" width="52" height="14" fill="{ROOM2}"/><text x="{f(x0+W/2)}" y="{y0-12}" text-anchor="middle" font-family="{BAR}" font-weight="600" font-size="12" fill="{RT}">841 mm</text>'
    s += f'<path d="M{x0-16},{y0} V{f(y0+H)} M{x0-20},{y0} H{x0-12} M{x0-20},{f(y0+H)} H{x0-12}" stroke="{RT2}" stroke-width="0.7"/>'
    s += f'<g transform="translate({x0-14},{f(y0+H/2)}) rotate(-90)"><rect x="-26" y="-9" width="52" height="14" fill="{ROOM2}"/><text x="0" y="2" text-anchor="middle" font-family="{BAR}" font-weight="600" font-size="12" fill="{RT}">594 mm</text></g>'
    for k in (1, 2):
        s += f'<text x="{f(x0+W*k/3)}" y="{f(y0+H+20)}" text-anchor="middle" font-family="{BAR}" font-weight="600" font-size="10" fill="{RT2}">{int(841*k/3)}</text>'
    # steps
    sx = 370
    s += f'<text x="{sx}" y="44" font-family="{SANS}" font-weight="700" font-size="11" fill="{RT}"><tspan font-family="{BAR}" fill="{BR2}">①</tspan> 竖向风琴折 ×2</text>'
    s += f'<path d="M{sx},70 L{sx+30},60 L{sx+60},70 L{sx+90},60" fill="none" stroke="{CARD}" stroke-width="2.2" stroke-linejoin="round"/><path d="M{sx},70 L{sx+30},60 L{sx+60},70 L{sx+90},60" fill="none" stroke="{RED}" stroke-width="0" />'
    s += f'<text x="{sx+100}" y="68" font-family="{BAR}" font-weight="600" font-size="11" fill="{RT2}">280×594</text>'
    s += f'<text x="{sx}" y="102" font-family="{SANS}" font-weight="700" font-size="11" fill="{RT}"><tspan font-family="{BAR}" fill="{BR2}">②</tspan> 横向对折，图面朝外</text>'
    s += f'<path d="M{sx},128 H{sx+60} Q{sx+70},128 {sx+70},122 Q{sx+70},116 {sx+60},116 H{sx+10}" fill="none" stroke="{CARD}" stroke-width="2.2"/>'
    s += f'<text x="{sx+80}" y="126" font-family="{BAR}" font-weight="600" font-size="11" fill="{RT2}">280×297</text>'
    # folded packet
    px, py = 386, 150; pw, ph_ = 280*sc, 297*sc
    for k in range(5, 0, -1):
        s += f'<rect x="{f(px+k*1.6)}" y="{f(py+k*1.2)}" width="{f(pw)}" height="{f(ph_)}" fill="{MAP if k%2 else CREASE}" stroke="{INK3}" stroke-width="0.4"/>'
    s += f'<rect x="{px}" y="{py}" width="{f(pw)}" height="{f(ph_)}" fill="{INK}"/>'
    s += f'<rect x="{px+5}" y="{py+5}" width="{f(pw-10)}" height="{f(ph_-10)}" fill="none" stroke="{BR}" stroke-width="0.6"/>'
    s += f'<text x="{f(px+pw/2)}" y="{py+44}" text-anchor="middle" font-family="{ZC}" font-size="16" fill="{CARD}">作战地图</text>'
    s += f'<text x="{f(px+pw/2)}" y="{py+62}" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="13" fill="{BR2}">1938</text>'
    s += f'<text x="{f(px+pw/2)}" y="{py+86}" text-anchor="middle" font-family="{MONO}" font-size="7" fill="{RT2}">第 1 面为封面</text>'
    s += f'<path d="M{px},{f(py+ph_+14)} H{f(px+pw)}" stroke="{RT2}" stroke-width="0.7"/><text x="{f(px+pw/2)}" y="{f(py+ph_+27)}" text-anchor="middle" font-family="{BAR}" font-weight="600" font-size="12" fill="{RT}">280 × 297 mm</text>'
    # legend
    ly = 286
    s += f'<path d="M30,{ly} H54" stroke="{RED}" stroke-width="1.3" stroke-dasharray="5 3"/><text x="60" y="{ly+4}" font-family="{SANS}" font-size="10" fill="{RT2}">谷折</text>'
    s += f'<path d="M96,{ly} H120" stroke="{RED}" stroke-width="1.3" stroke-dasharray="8 2 2 2"/><text x="126" y="{ly+4}" font-family="{SANS}" font-size="10" fill="{RT2}">峰折</text>'
    s += f'<text x="30" y="{ly+24}" font-family="{SANS}" font-size="10.5" fill="{RT2}">折线避开胜利点城市与图例；折后适配内腔 ≥ 300×300mm 的盒子。</text>'
    return s + '</svg>'

# ================= COUNTER SHEET =================
def sheet():
    W, H = 496, 360
    s = f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block"><defs><clipPath id="ph-sc"><rect x="0" y="0" width="{W}" height="{H}"/></clipPath></defs><g clip-path="url(#ph-sc)">'
    s += f'<rect x="0" y="0" width="{W}" height="{H}" fill="#E7E1D0"/>'
    T = 72  # trim origin
    B = 8   # bleed 3mm ~ 8px
    s += f'<rect x="{T-B}" y="{T-B}" width="{W}" height="{H}" fill="{ROOM2}"/>'
    s += f'<path d="M{T},{H} V{T} H{W}" fill="none" stroke="{CARD}" stroke-width="0.5"/>'
    s += f'<path d="M{T-B},{H} V{T-B} H{W}" fill="none" stroke="{RED}" stroke-width="0.8" stroke-dasharray="3 2"/>'
    # crop marks
    s += f'<path d="M{T},6 V{T-14} M6,{T} H{T-14}" stroke="{INK}" stroke-width="0.6"/>'
    # registration mark
    def reg(x, y):
        return f'<g stroke="{INK}" stroke-width="0.6" fill="none"><circle cx="{x}" cy="{y}" r="6"/><circle cx="{x}" cy="{y}" r="3"/><path d="M{x-10},{y} H{x+10} M{x},{y-10} V{y+10}"/></g>'
    s += reg(22, 22) + reg(300, 22)
    # color bar
    cb = [('#00A0E0', 'C'), ('#E0007A', 'M'), ('#F2DC00', 'Y'), ('#1A1A1A', 'K'), (RED, '朱红'), (BR, '黄铜'), (PB, ''), ('#808080', ''), ('#B3B3B3', ''), ('#D9D9D9', '')]
    for i, (c, t) in enumerate(cb):
        x = 70 + i * 20
        if x + 18 > 290: break
        s += f'<rect x="{x}" y="14" width="18" height="14" fill="{c}"/>'
        if t:
            s += f'<text x="{x+9}" y="38" text-anchor="middle" font-family="{SANS}" font-size="7" fill="{INK2}">{t}</text>'
    s += ''.join(f'<rect x="{320+i*20}" y="14" width="18" height="14" fill="{c}"/>' for i, c in enumerate([RED, BR, PB, INK, RED, BR, PB, INK]))
    # sheet header band
    s += f'<text x="{T+8}" y="{T+16}" font-family="{MONO}" font-size="8.5" fill="{RT2}">算子板 A　正面　15mm　1.9mm 灰板</text>'
    s += f'<rect x="{T+8+190}" y="{T+7}" width="12" height="12" fill="{RED}"/>'
    # counters
    cs = 39; gx, gy = T + 14, T + 30
    order = ['j6', 'j106', 'j9', 'j27', 'j101', 'jbt', 'j6', 'j106', 'j9', 'j27', 'j101']
    order2 = ['c54', 'c18', 'c74', 'c31', 'c84', 'c54', 'c18', 'c74', 'c31', 'c84', 'c54']
    rows = 8; cols = 11
    for r in range(rows):
        for c in range(cols):
            lst = order if r < 3 else order2
            u = lst[(c + r * 2) % len(lst)]
            s += f'<use href="#ph-f{u}" x="{gx+c*cs}" y="{gy+r*cs}" width="{cs}" height="{cs}"/>'
    # cut lines w/ bridges
    cut = ''
    for r in range(rows + 1):
        y = gy + r * cs
        for c in range(cols):
            xa = gx + c * cs; m = xa + cs / 2
            cut += f'M{xa},{y} H{f(m-1.6)} M{f(m+1.6)},{y} H{xa+cs} '
    for c in range(cols + 1):
        x = gx + c * cs
        for r in range(rows):
            ya = gy + r * cs; m = ya + cs / 2
            cut += f'M{x},{ya} V{f(m-1.6)} M{x},{f(m+1.6)} V{ya+cs} '
    s += f'<path d="{cut}" stroke="#121412" stroke-width="0.7" fill="none"/>'
    for r in range(rows + 1):
        for c in range(cols + 1):
            x = gx + c * cs; y = gy + r * cs
            s += f'<path d="M{x},{y-1.6} L{x+1.6},{y} L{x},{y+1.6} L{x-1.6},{y} Z" fill="#121412"/>'
    s += '</g>'
    # callouts
    def call(x1, y1, x2, y2, t, anchor='start'):
        tw = len(t) * 10 + 12
        bx = x2 if anchor == 'start' else x2 - tw
        return (f'<path d="M{x1},{y1} L{x2},{y2}" stroke="{BR2}" stroke-width="0.8"/><circle cx="{x1}" cy="{y1}" r="2" fill="{BR2}"/>'
                f'<rect x="{bx}" y="{y2-9}" width="{tw}" height="17" fill="{ROOM}" stroke="{BR}" stroke-width="0.6"/>'
                f'<text x="{bx+6}" y="{y2+3.5}" font-family="{SANS}" font-weight="500" font-size="10" fill="{RT}">{t}</text>')
    # 15mm dimension
    dx = gx + 4 * cs
    s += f'<rect x="{dx}" y="{gy-12}" width="{cs}" height="10" fill="{ROOM2}"/><path d="M{dx},{gy-6} H{dx+cs} M{dx},{gy-10} V{gy-2} M{dx+cs},{gy-10} V{gy-2}" stroke="{BR2}" stroke-width="0.7"/><text x="{dx+cs/2}" y="{gy-9}" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="9" fill="{BR2}">15mm</text>'
    s += call(gx + 2*cs + cs/2, gy + 3*cs, 300, gy + 3*cs + 66, '模切桥接点')
    s += call(gx + 6*cs, gy + 5*cs, 380, gy + 5*cs + 52, '圆角 R1mm')
    s += call(T - B, 150, 8, 196, '出血 3mm')
    s += call(30, 22, 36, 50, '套准标记')
    s += call(200, 28, 200, 50, '色块校色条')
    return s + '</svg>'

# ================= RULEBOOK =================
def rulebook():
    W, H = 464, 300
    s = f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="display:block"><defs><linearGradient id="ph-gut" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.14"/></linearGradient><linearGradient id="ph-gut2" x1="1" x2="0"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.14"/></linearGradient></defs>'
    s += f'<rect x="10" y="10" width="448" height="286" fill="#000" opacity="0.35"/>'
    L, Rx, T, PW, PH = 6, 232, 4, 226, 286
    s += f'<rect x="{L}" y="{T}" width="{PW}" height="{PH}" fill="{CARD}"/><rect x="{Rx}" y="{T}" width="{PW}" height="{PH}" fill="{CARD}"/>'
    s += f'<rect x="{Rx-22}" y="{T}" width="22" height="{PH}" fill="url(#ph-gut)"/><rect x="{Rx}" y="{T}" width="22" height="{PH}" fill="url(#ph-gut2)"/>'
    # left page
    x = L + 16
    s += f'<text x="{x}" y="{T+16}" font-family="{MONO}" font-size="6" fill="{INK3}">武汉会战 1938 · 规则书</text>'
    s += f'<text x="{x}" y="{T+50}" font-family="{BAR}" font-weight="700" font-size="34" fill="{RED}">5</text>'
    s += f'<text x="{x+26}" y="{T+38}" font-family="{MONO}" font-size="6.5" fill="{INK2}">第五章</text><text x="{x+26}" y="{T+52}" font-family="{SERIF}" font-weight="900" font-size="15" letter-spacing="3" fill="{INK}">战斗</text>'
    s += f'<path d="M{x},{T+60} H{L+PW-16} M{x},{T+62.5} H{L+PW-16}" stroke="{INK}" stroke-width="0.6"/>'
    col1 = [('5.1 宣告进攻', True), ('战斗阶段中，行动方可用', False), ('与敌方算子相邻的己方', False), ('算子宣告进攻。一个算子', False), ('每阶段只能进攻一次。', False), ('', False), ('5.2 计算比例', True), ('合计参战算子攻击力，', False), ('与防守方防御力相比，', False), ('向下取整为整数比。', False)]
    col2 = [('5.3 地形修正', True), ('防守方在丘陵、城镇、', False), ('要塞格时，比例向左移', False), ('一至两栏，见速查卡。', False), ('', False), ('5.4 掷骰与结果', True), ('掷两枚骰子相加，在', False), ('战斗结果表中查得结果', False), ('并立即执行损失与撤退。', False)]
    for ci, col in enumerate((col1, col2)):
        cx = x + ci * 102
        for k, (t, b) in enumerate(col):
            if not t: continue
            s += f'<text x="{cx}" y="{T+78+k*10.5}" font-family="{SERIF if b else SANS}" font-weight="{700 if b else 400}" font-size="{7 if b else 6.4}" fill="{INK if b else INK2}">{t}</text>'
    # illustration
    iy = T + 178
    s += f'<rect x="{x}" y="{iy}" width="194" height="70" fill="{MAP}" stroke="{INK}" stroke-width="0.5"/>'
    s += f'<svg x="{x}" y="{iy}" width="194" height="70" viewBox="0 0 194 70"><rect width="194" height="70" fill="url(#ph-hex)"/><ellipse cx="170" cy="8" rx="40" ry="22" fill="none" stroke="{OCH}" stroke-width="0.5"/><ellipse cx="170" cy="8" rx="26" ry="14" fill="none" stroke="{OCH}" stroke-width="0.8"/>'
    s += f'<use href="#ph-j6" x="40" y="18" width="30" height="30"/><use href="#ph-c54" x="120" y="24" width="30" height="30"/>'
    s += f'<path d="M72,30 C90,20 104,24 116,34" fill="none" stroke="{RED}" stroke-opacity="0.85" stroke-width="3.2" stroke-linecap="round"/><path d="M109,28 L117,35 L107,38" fill="none" stroke="{RED}" stroke-opacity="0.85" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    s += f'<text x="{x}" y="{iy+82}" font-family="{SANS}" font-size="6.2" fill="{INK3}">图 5-1　6师团向相邻的 54军 宣告进攻</text>'
    s += f'<text x="{x}" y="{T+PH-8}" font-family="{BAR}" font-weight="600" font-size="8" fill="{INK3}">14</text>'
    # right page
    x = Rx + 16
    s += f'<text x="{Rx+PW-16}" y="{T+16}" text-anchor="end" font-family="{MONO}" font-size="6" fill="{INK3}">第五章 · 战斗</text>'
    s += f'<rect x="{x}" y="{T+26}" width="34" height="13" fill="{INK}"/><text x="{x+17}" y="{T+35.5}" text-anchor="middle" font-family="{SERIF}" font-weight="700" font-size="7.5" fill="{CARD}">示例</text>'
    s += f'<text x="{x+42}" y="{T+36}" font-family="{SERIF}" font-weight="700" font-size="9.5" fill="{INK}">九江方向的进攻</text>'
    s += f'<path d="M{x},{T+45} H{Rx+PW-16} M{x},{T+47.5} H{Rx+PW-16}" stroke="{INK}" stroke-width="0.6"/>'
    # diagram
    dy = T + 54
    s += f'<svg x="{x}" y="{dy}" width="194" height="128" viewBox="0 0 194 128"><rect width="194" height="128" fill="{MAP}"/>'
    s += f'<path d="M-4,100 C40,90 80,116 120,104 S170,90 200,96" fill="none" stroke="{PB}" stroke-width="12"/><path d="M-4,100 C40,90 80,116 120,104 S170,90 200,96" fill="none" stroke="{PBL}" stroke-width="9"/>'
    s += f'<g transform="scale(1.25)"><rect width="160" height="110" fill="url(#ph-hex)"/></g>'
    cxy = (97.4, 56.25)
    s += f'<polygon points="{hexpts(cxy[0], cxy[1], 22.5)}" fill="url(#ph-hatch)" stroke="{RED}" stroke-width="0.8"/>'
    s += f'<circle cx="{cxy[0]}" cy="{cxy[1]+12}" r="7" fill="none" stroke="{RED}" stroke-width="0.9"/><circle cx="{cxy[0]}" cy="{cxy[1]+12}" r="5" fill="none" stroke="{RED}" stroke-width="0.5"/>'
    s += f'<use href="#ph-c54" x="{cxy[0]-15}" y="{cxy[1]-19}" width="30" height="30" filter="url(#ph-sh)"/>'
    s += f'<text x="{cxy[0]+12}" y="{cxy[1]+22}" font-family="{SERIF}" font-weight="700" font-size="8" fill="{RED}">九江</text>'
    atk = [(58.4, 33.75, 'j6', '1'), (78, 0, '', ''), (136.4, 33.75, 'j106', '2'), (58.4, 78.75, 'jbt', '3')]
    for ax, ay, u, n in atk:
        if not u: continue
        s += f'<use href="#ph-{u}" x="{ax-14}" y="{ay-15}" width="28" height="28" filter="url(#ph-sh)"/>'
        mx, my = (ax + cxy[0]) / 2, (ay + cxy[1] - 4) / 2
        s += f'<path d="M{f(ax+(cxy[0]-ax)*0.28)},{f(ay+(cxy[1]-4-ay)*0.28)} L{f(ax+(cxy[0]-ax)*0.62)},{f(ay+(cxy[1]-4-ay)*0.62)}" stroke="{RED}" stroke-opacity="0.8" stroke-width="2.4" stroke-linecap="round"/>'
        s += f'<circle cx="{f(ax-12)}" cy="{f(ay-14)}" r="6" fill="{RED}"/><text x="{f(ax-12)}" y="{f(ay-11)}" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="8.5" fill="{CARD}">{n}</text>'
    s += '</svg>'
    s += f'<rect x="{x}" y="{dy}" width="194" height="128" fill="none" stroke="{INK}" stroke-width="0.5"/>'
    # calc box
    by = dy + 138
    s += f'<rect x="{x}" y="{by}" width="194" height="22" fill="none" stroke="{INK}" stroke-width="0.5"/>'
    s += f'<text x="{x+6}" y="{by+14.5}" font-family="{SANS}" font-size="6.4" fill="{INK2}">攻</text><text x="{x+16}" y="{by+15}" font-family="{BAR}" font-weight="700" font-size="10" fill="{INK}">4 + 3 + 2 = 9</text>'
    s += f'<text x="{x+82}" y="{by+14.5}" font-family="{SANS}" font-size="6.4" fill="{INK2}">防</text><text x="{x+92}" y="{by+15}" font-family="{BAR}" font-weight="700" font-size="10" fill="{INK}">4</text>'
    s += f'<text x="{x+108}" y="{by+15}" font-family="{BAR}" font-weight="700" font-size="10" fill="{INK}">→ 2:1</text><text x="{x+138}" y="{by+14.5}" font-family="{SANS}" font-size="6.4" fill="{RED}">城镇左移 → 1:1</text>'
    notes = ['① 6师团、② 106师团、③ 波田支队与九江相邻，合并进攻。', '防守方在城镇，按 5.3 比例左移一栏。', '掷骰后按结果表执行，见 5.4。']
    for k, t in enumerate(notes):
        s += f'<text x="{x}" y="{by+36+k*11}" font-family="{SANS}" font-size="6.3" fill="{INK2}">{t}</text>'
    s += f'<text x="{Rx+PW-16}" y="{T+PH-8}" text-anchor="end" font-family="{BAR}" font-weight="600" font-size="8" fill="{INK3}">15</text>'
    return s + '</svg>'

# ================= PRINT SPEC =================
sw = [(RED, '朱红', '专色（推荐）', '参考 C15 M90 Y85 K10', CARD),
      (BR, '黄铜', '专色金 / 烫金', '盒面标题、边框、1938', INK),
      (INK, '墨', '小字 K100 单色', '大面积 C40 M40 Y50 K100', CARD),
      (PB, '普鲁士蓝', '四色', '参考 C80 M45 Y25 K20', CARD),
      (CARD, '卡片纸', '底色', '参考 C3 M5 Y15 K0', INK),
      (MAP, '地图纸', '底色', '参考 C8 M10 Y25 K0', INK)]
swh = ''
for c, n, a, b, tc in sw:
    swh += f'''<div style="width:72px"><div style="height:44px;background:{c};border:1px solid {INK};position:relative">{'<div style="position:absolute;right:4px;top:4px;font:700 9px '+BAR+';color:'+tc+'">SPOT</div>' if n in ('朱红','黄铜') else ''}</div>
<div style="font:700 11px {SANS};color:{INK};margin-top:4px">{n}</div><div style="font:500 9.5px {SANS};color:{INK};line-height:1.35">{a}</div><div style="font:400 8.5px {SANS};color:{INK2};line-height:1.35">{b}</div></div>'''
mats = [('游戏盒', '天地盖，灰板裱纸，覆哑膜', '标题局部 UV；“1938”与边框烫金'),
        ('算子', '1.9mm 灰板，双面印刷覆哑膜', '模切 15mm，圆角 R1，留桥接点'),
        ('地图', '157g 哑粉纸，A1', '四色 + 朱红专色，六折'),
        ('规则书', '24 页，内文 128g 哑粉', '骑马钉；示例图与数字版卷宗同风格'),
        ('速查卡', '2 张，300g 白卡', '双面覆哑膜'),
        ('骰子', '2 枚，仿骨色', '1 点与 4 点为朱红')]
mt = ''.join(f'<tr style="border-bottom:1px solid {CREASE}"><td style="padding:3px 10px 3px 0;font:700 11px {SANS};color:{INK};white-space:nowrap">{a}</td><td style="padding:3px 10px;font:400 10.5px {SANS};color:{INK}">{b}</td><td style="padding:3px 0;font:400 10px {SANS};color:{INK2}">{c}</td></tr>' for a, b, c in mats)
def h2(t, sub=''):
    return f'<div style="display:flex;align-items:baseline;gap:8px;margin-top:14px;border-bottom:1px solid {INK};padding-bottom:3px"><span style="font:700 12.5px {SERIF};color:{INK};letter-spacing:0.06em">{t}</span><span style="font:400 10px {SANS};color:{INK2}">{sub}</span></div>'
spec = f'''<div style="width:496px;height:484px;background:{CARD};box-sizing:border-box;padding:16px 20px;position:relative;box-shadow:0 8px 18px rgba(0,0,0,.45)">
<div style="display:flex;align-items:baseline"><span style="font:700 18px {SERIF};color:{INK};letter-spacing:0.12em">印刷说明</span><span style="margin-left:auto;font:400 9.5px {MONO};color:{INK2}">SPEC-PRT-01 · 交印前对照</span></div>
<div style="border-top:1.5px solid {INK};margin-top:6px"></div><div style="border-top:0.5px solid {INK};margin-top:2px"></div>
{h2('色彩', '四色 CMYK + 两个专色；数值为参考，以打样为准')}
<div style="display:flex;justify-content:space-between;margin-top:8px">{swh}</div>
{h2('纸张与工艺')}
<table style="width:100%;border-collapse:collapse;margin-top:2px">{mt}</table>
{h2('印前规范')}
<div style="display:flex;gap:16px;margin-top:7px">
<div style="flex:1;font:400 10.5px {SANS};color:{INK};line-height:1.65">最小字号 <b style="font:700 12px {BAR}">7pt</b>，反白字 ≥ <b style="font:700 12px {BAR}">8pt</b><br>细线 ≥ <b style="font:700 12px {BAR}">0.25pt</b>；出血 <b style="font:700 12px {BAR}">3mm</b>，安全边距 <b style="font:700 12px {BAR}">5mm</b><br>小字与细线只用 K100 单色，避免套印偏差</div>
<div style="width:158px;margin-right:52px;border:1px solid {INK};padding:6px 8px;box-sizing:border-box">
<div style="font:400 9.33px {SANS};color:{INK}"><span style="font:600 9px {BAR};color:{RED};margin-right:4px">7pt</span>长江中游作战 4-3-8</div>
<div style="font:400 10.67px {SANS};color:{INK};margin-top:2px"><span style="font:600 9px {BAR};color:{RED};margin-right:4px">8pt</span>长江中游作战 4-3-8</div>
<div style="font:400 10.67px {SANS};color:{CARD};background:{INK};margin-top:3px;padding:1px 3px"><span style="font:600 9px {BAR};color:{BR2};margin-right:4px">8pt</span>反白最小</div>
</div></div>
<div style="position:absolute;right:14px;bottom:22px;width:44px;height:44px;border:1.5px solid {RED};transform:rotate(-8deg);display:flex;align-items:center;justify-content:center;text-align:center;font:900 11px {SERIF};color:{RED};line-height:1.2;opacity:0.85">待<br>打样</div>
</div>'''

defs = f'''<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
{GRAIN.replace('PFX', 'ph')}
<filter id="ph-sh" x="-30%" y="-30%" width="170%" height="170%"><feDropShadow dx="0.5" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity="0.4"/></filter>
<pattern id="ph-hex" width="31.177" height="54" patternUnits="userSpaceOnUse"><path d="M0,9 L15.588,0 L31.177,9 L31.177,27 L15.588,36 L0,27 Z M15.588,36 L15.588,54" fill="none" stroke="#24201A" stroke-opacity="0.22" stroke-width="0.5"/></pattern>
<pattern id="ph-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0,0 V4" stroke="#A8352A" stroke-width="1.2" stroke-opacity="0.55"/></pattern>
<pattern id="ph-cloth" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0,0 H6 M0,3 H6" stroke="#E8E1CC" stroke-opacity="0.025" stroke-width="1"/></pattern>
{syms}
</defs></svg>'''

body = f'''<div style="width:1600px;height:1000px;position:relative;overflow:hidden;background:{ROOM2};font-family:{SANS};color:{RT}">
{defs}
<div style="position:absolute;inset:0;background-image:radial-gradient(rgba(232,225,204,0.035) 1px, transparent 1px);background-size:5px 5px"></div>
<div style="position:absolute;left:32px;top:16px;right:32px;display:flex;align-items:flex-end">
<div><div style="font:400 12px {SANS};color:{RT2}">画板说明：实体版延伸 —— 盒面正面、侧面与背面、地图折叠、算子板、规则书跨页、印刷说明</div>
<div style="font:700 24px {SERIF};letter-spacing:0.14em;color:{RT};margin-top:2px">实体版延伸 <span style="font:500 14px {SERIF};color:{RT2};letter-spacing:0.08em">典藏盒装</span></div></div>
<div style="margin-left:auto;text-align:right;font:400 10.5px {MONO};color:{RT2};line-height:1.6">档案 WH1938-PHY-01<br>盒面 300×300mm 示意</div>
</div>
<div style="position:absolute;left:32px;right:32px;top:66px;border-top:1px solid {RLINE}"></div>

<div style="position:absolute;left:32px;top:76px">{label('01', '盒面正面', '装饰艺术海报 · 五色套印')}</div>
<div style="position:absolute;left:32px;top:100px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.5))">{cover_svg()}</div>

<div style="position:absolute;left:592px;top:76px">{label('02', '盒侧面与背面', '缩略 75%')}</div>
<div style="position:absolute;left:592px;top:100px">{side_a}</div>
<div style="position:absolute;left:664px;top:100px;box-shadow:0 8px 16px rgba(0,0,0,.45)">{back_svg()}</div>
<div style="position:absolute;left:664px;top:504px">{side_b}</div>
<div style="position:absolute;left:592px;top:500px;width:60px;font:400 9.5px {SANS};color:{RT2};line-height:1.5">左：长侧<br>下：短侧</div>

<div style="position:absolute;left:32px;top:652px">{label('03', '地图折叠', 'A1 六折 · 风琴折 + 对折')}</div>
<div style="position:absolute;left:32px;top:676px">{mapfold()}</div>

<div style="position:absolute;left:592px;top:652px">{label('04', '规则书跨页', '左：章节 + 两栏正文 + 插图　右：示例图解')}</div>
<div style="position:absolute;left:588px;top:676px">{rulebook()}</div>

<div style="position:absolute;left:1072px;top:76px">{label('05', '算子板一角', '15mm 模切 · 出血 · 套准 · 校色条')}</div>
<div style="position:absolute;left:1072px;top:100px;box-shadow:0 8px 18px rgba(0,0,0,.45)">{sheet()}</div>

<div style="position:absolute;left:1072px;top:480px">{label('06', '印刷说明')}</div>
<div style="position:absolute;left:1072px;top:504px">{spec}</div>
</div>'''
open('/home/user/design/project/Physical.dc.html', 'w').write(wrap('实体版延伸', 1600, 1000, body, 'ph'))
print('ok')
