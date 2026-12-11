# 规则书第3版（第一部通用规则、第二部经典版增强规则、第三部卡牌版）。生成 build/rulebook/rulebook.html，再用 print_rulebook.js 打印成 PDF。
# 素材：rb2_map.js → map.jpg；rb2_assets.js → counters.json、img/（海报、卡牌版界面）；rb_moves.js → moves.json；
#       node 导出 engine.js 的 CARDS/TRAITS → cards.json（见 build_rulebook.sh）。
# 数值按 digital/game/rules.json 与 engine.js 写；字体用思源宋/黑、站酷小薇、Barlow 压缩体（RB_FONTS 目录，不入库）。
import json, math, os, shutil, html

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
GAME = os.path.join(ROOT, 'digital', 'game')
OUT = os.path.join(os.path.dirname(__file__), '..', 'build', 'rulebook')
os.makedirs(OUT, exist_ok=True)
R = json.load(open(os.path.join(GAME, 'rules.json')))
D = json.load(open(os.path.join(GAME, 'data.json')))
CTR = json.load(open(os.path.join(OUT, 'counters.json')))
shutil.copy(os.path.join(GAME, 'map.svg'), os.path.join(OUT, 'map.svg'))
G = D['geo']; CAL = R['cal']; SC = R['scen']['jj']
TOWNS = R['towns']; VPN = {k: v[0] for k, v in D['vp'].items()}; VPV = {k: v[1] for k, v in D['vp'].items()}
FORT = D['fort']
CJ = json.load(open(os.path.join(OUT, 'cards.json')))
CARDS = CJ['cards']; TRAITS = CJ['traits']
esc = html.escape


def center(h):
    c, r = int(h[:2]) - 1, int(h[2:]) - 1
    return (G['ml'] + (G['R'] + c * G['CW']) * G['unit'], G['mt'] + (G['D'] / 2 + r * G['D'] + (G['D'] / 2 if c % 2 else 0)) * G['unit'])


def corners(x, y, k=1.0):
    rr = G['R'] * G['unit'] * k
    return ' '.join(f'{x + rr * math.cos(math.radians(a)):.2f},{y + rr * math.sin(math.radians(a)):.2f}' for a in range(0, 360, 60))


def counter(key, x, y, s=1.0):
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({s})">{CTR[key]}</g>'


def mapview(x0, y0, w, h, inner='', width='100%', extra_style=''):
    return (f'<svg class="map" viewBox="{x0} {y0} {w} {h}" style="width:{width};{extra_style}" xmlns="http://www.w3.org/2000/svg">'
            f'<image href="map.jpg" x="0" y="0" width="{G["w"]}" height="{G["h"]}"/>{inner}</svg>')


def label(h, text, cls='vp', dy=9.5, fs=6):
    x, y = center(h)
    return f'<text class="{cls}" x="{x:.1f}" y="{y + dy:.1f}" font-size="{fs}" text-anchor="middle">{esc(text)}</text>'


def arrow(hexes, color='#9a2a17', w=2.2, dash=''):
    pts = ' '.join(f'{center(h)[0]:.1f},{center(h)[1]:.1f}' for h in hexes)
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#ah)" opacity="0.85"{d}/>'


# ---------------- 插图 ----------------
def fig_map():
    inner = ''
    inner += arrow(['3721', '3423', '3226', '3128', '2829', '2530'], dash='')             # 江南/沿江
    inner += arrow(['3721', '3219', '2821', '2725', '2526', '2125', '1927'], dash='5 3')  # 江北
    inner += arrow(['2530', '2334', '2337', '2441'], color='#b5651d', dash='3 2')         # 南浔线
    inner += arrow(['3906', '3610', '3107', '2406', '1503', '0902', '0402'], color='#5a2a0e', dash='5 3')  # 第2军
    for h, n in VPN.items():
        inner += label(h, f'{n} {VPV[h]}', 'vp', 10.5, 9)
    for h, n in FORT.items():
        if h not in VPN:
            inner += label(h, n, 'ft', 10.5, 7.5)
    for h, t in [('2821', '太湖'), ('2125', '广济'), ('2334', '德安'), ('3107', '六安'), ('3906', '合肥'), ('0717', '黄陂')]:
        inner += label(h, t, 'tw', 9.5, 7)
    x, y = 390, 100
    inner += (f'<g transform="translate({x} {y})"><rect x="-8" y="-16" width="200" height="92" rx="3" fill="#f6efda" fill-opacity="0.92" stroke="#6b5d3e" stroke-width="0.8"/>'
              f'<text x="0" y="2" font-size="9" class="lg">日军主要进攻方向</text>'
              f'<line x1="0" y1="14" x2="26" y2="14" stroke="#9a2a17" stroke-width="2.2"/><text x="32" y="17" font-size="7.5">第11军沿江（马当→九江）</text>'
              f'<line x1="0" y1="28" x2="26" y2="28" stroke="#9a2a17" stroke-width="2.2" stroke-dasharray="5 3"/><text x="32" y="31" font-size="7.5">第11军江北（太湖→田家镇）</text>'
              f'<line x1="0" y1="42" x2="26" y2="42" stroke="#b5651d" stroke-width="2.2" stroke-dasharray="3 2"/><text x="32" y="45" font-size="7.5">南浔线（九江→南昌）</text>'
              f'<line x1="0" y1="56" x2="26" y2="56" stroke="#5a2a0e" stroke-width="2.2" stroke-dasharray="5 3"/><text x="32" y="59" font-size="7.5">第2军大别山北麓（合肥→信阳）</text></g>')
    return mapview(8, 26, 566, 690, inner)


def fig_local():
    # 马当—湖口—九江一带，摆上开局部队
    x0, y0, w, h = 345, 330, 165, 115
    inner = ''
    for hx, key in [('3226', 'C72'), ('3128', 'C78'), ('2829', 'C12'), ('2530', 'C13'), ('2230', 'C98')]:
        cx, cy = center(hx); inner += counter({'C72': 'c72', 'C78': 'c72', 'C12': 'C12', 'C13': 'c13', 'C98': 'C98'}[key], cx, cy, 0.95)
    for hx, n in [('3226', '马当（要塞）'), ('2829', '湖口（要塞）'), ('2530', '九江（城市）'), ('3128', '彭泽'), ('2230', '瑞昌')]:
        inner += label(hx, n, 'vp' if hx in VPN else 'tw', 10.8, 4.6)
    return mapview(x0, y0, w, h, inner)


def fig_terrain():
    pick = [('p', '2126', '平原'), ('h', '2123', '丘陵'), ('m', '2031', '山地'), ('s', '2728', '湖沼'), ('w', '2627', '水域')]
    out = '<div class="terr">'
    for t, hx, nm in pick:
        x, y = center(hx); rr = G['R'] * G['unit']
        out += (f'<div><svg viewBox="{x - rr - 1:.1f} {y - rr - 1:.1f} {2 * rr + 2:.1f} {2 * rr + 2:.1f}"><defs><clipPath id="cp{hx}"><polygon points="{corners(x, y, 0.98)}"/></clipPath></defs>'
                f'<g clip-path="url(#cp{hx})"><image href="map.jpg" x="0" y="0" width="{G["w"]}" height="{G["h"]}"/></g><polygon points="{corners(x, y, 0.98)}" fill="none" stroke="#3a2f1c" stroke-width="0.5"/></svg><b>{nm}</b></div>')
    return out + '</div>'


def hexgrid(cells, cols=7, rows=5, R0=10):
    """抽象六角格示意图：cells = {(c,r): (fill, text)}"""
    CW, DD = 1.5 * R0, math.sqrt(3) * R0
    W, H = cols * CW + R0 * 0.6, rows * DD + DD / 2 + 2
    s = f'<svg viewBox="-{R0 + 1} -{DD / 2 + 1} {W + 2} {H}" class="hx">'
    for c in range(cols):
        for r in range(rows):
            x, y = c * CW, r * DD + (DD / 2 if c % 2 else 0)
            f, t = cells.get((c, r), ('#efe6cc', ''))
            pts = ' '.join(f'{x + R0 * math.cos(math.radians(a)):.2f},{y + R0 * math.sin(math.radians(a)):.2f}' for a in range(0, 360, 60))
            s += f'<polygon points="{pts}" fill="{f}" stroke="#8a7a55" stroke-width="0.5"/>'
            if t:
                s += f'<text x="{x:.1f}" y="{y + 2.2:.1f}" font-size="6" text-anchor="middle" fill="#2b1d00">{t}</text>'
    return s, CW, DD


def fig_zoc():
    # 中心日军 2 步以上 → 周围 6 格是控制区
    cells = {(3, 2): ('#e0b43a', '日军'), (3, 1): ('#f3c9b8', 'ZOC'), (3, 3): ('#f3c9b8', 'ZOC'), (2, 1): ('#f3c9b8', 'ZOC'), (2, 2): ('#f3c9b8', 'ZOC'),
             (4, 1): ('#f3c9b8', 'ZOC'), (4, 2): ('#f3c9b8', 'ZOC'), (0, 2): ('#4777b8', ''), (6, 3): ('#4777b8', '')}
    s, CW, DD = hexgrid(cells)
    def pc(c, r): return c * CW, r * DD + (DD / 2 if c % 2 else 0)
    (ax, ay), (bx, by) = pc(0, 2), pc(2, 2)
    s += f'<line x1="{ax:.1f}" y1="{ay:.1f}" x2="{bx - 4:.1f}" y2="{by:.1f}" stroke="#2d5d9f" stroke-width="1.6" marker-end="url(#ahb)"/>'
    s += f'<text x="{ax - 6:.1f}" y="{ay + 15:.1f}" font-size="5" fill="#2d5d9f">蓝箭头：进入即停</text>'
    (cx, cy), (dx, dy) = pc(4, 2), pc(5, 2)
    s += f'<text x="{ax:.1f}" y="{ay + 2:.1f}" font-size="6" text-anchor="middle" fill="#fff">中方</text>'
    ex, ey = pc(6, 3)
    s += f'<text x="{ex:.1f}" y="{ey + 2:.1f}" font-size="6" text-anchor="middle" fill="#fff">中方</text>'
    s += f'<line x1="{ex:.1f}" y1="{ey:.1f}" x2="{cx + 6:.1f}" y2="{cy + 3:.1f}" stroke="#b3261e" stroke-width="1.4" stroke-dasharray="2 1.5"/>'
    return s + '</svg>'


def fig_combat():
    # 湖口进攻：第6师团（2930）+ 波田支队（2830）→ 第12军（2829）
    cx0, cy0 = center('2829'); x0, y0, w, h = cx0 - 36, cy0 - 22, 76, 54
    inner = ''
    for hx in ['2829']:
        inner += f'<polygon points="{corners(*center(hx))}" fill="none" stroke="#b3261e" stroke-width="1.1" stroke-dasharray="2 1.2"/>'
    inner += counter('C12', *center('2829'), 0.78)
    inner += counter('b2', center('2930')[0] + 1.6, center('2930')[1] + 1.6, 0.78) + counter('b1', *center('2930'), 0.78)
    inner += counter('hata', *center('2830'), 0.78)
    for a in ['2930', '2830']:
        (x1, y1), (x2, y2) = center(a), center('2829')
        mx, my = x1 + (x2 - x1) * 0.42, y1 + (y2 - y1) * 0.42
        inner += f'<line x1="{x1 + (x2 - x1) * .3:.1f}" y1="{y1 + (y2 - y1) * .3:.1f}" x2="{x1 + (x2 - x1) * .62:.1f}" y2="{y1 + (y2 - y1) * .62:.1f}" stroke="#b3261e" stroke-width="1.3" marker-end="url(#ah)"/>'
    inner += label('2829', '湖口（要塞）', 'vp', -9.5, 3.6)
    return mapview(x0, y0, w, h, inner)


def ctr_svg(keys, s=5.2, gap=16):
    n = len(keys); W = n * gap
    return f'<svg viewBox="-8 -8 {W} 16" style="width:{W * s / 4:.0f}mm">' + ''.join(counter(k, i * gap, 0) for i, k in enumerate(keys)) + '</svg>'


def fig_anatomy():
    lines = [  # (x,y on counter, label x, y, text, anchor)
        (-4.6, -4.4, -26, -9, '部队级别：XX 师团 · X 旅团 · XXX 军', 'end'),
        (1.5, -4.4, 26, -9.5, '所属：日方写军，中方写派系', 'start'),
        (4.55, -4.55, 26, -4.5, '素质：甲 · 乙 · 丙', 'start'),
        (0, -1.8, -26, -2, '兵种符号（步兵）', 'end'),
        (0, 1.4, -26, 4, '部队名', 'end'),
        (1.6, 3.35, 26, 3.5, '步数：实心＝现有，红＝临时损失', 'start'),
        (-2, 5.4, -26, 10, '攻击-防御-移动（每步数值）', 'end'),
    ]
    K = 1.7
    s = '<svg viewBox="-78 -16 156 32" style="width:100%">' + counter('j6r', 0, 0, K)
    for x, y, lx, ly, t, an in lines:
        x, y, ly = x * K, y * K, ly * 1.3
        lx = lx * 1.05
        ex = lx + (3 if an == 'end' else -3)
        s += f'<polyline points="{x},{y} {ex * 0.55 + x * 0.45:.1f},{ly} {ex},{ly}" fill="none" stroke="#6b5d3e" stroke-width="0.25"/><circle cx="{x}" cy="{y}" r="0.45" fill="#b3261e"/>'
        s += f'<text x="{lx}" y="{ly + 0.9}" font-size="2.4" text-anchor="{an}" fill="#2a2416">{t}</text>'
    s += f'<text x="{6.2 * K:.1f}" y="{5.6 * K:.1f}" font-size="2.3" fill="#b3261e">← 减员红角</text>'
    return s + '</svg>'



MV = json.load(open(os.path.join(OUT, 'moves.json')))
WATER, ROAD, INK = '#2a6fa8', '#8a2c17', '#1f1f1f'


def fig_legend():
    rows = [
        (f'<line x1="0" y1="0" x2="18" y2="0" stroke="{WATER}" stroke-width="3.2"/>', '长江：沿格边，地面部队不能渡过'),
        (f'<line x1="0" y1="0" x2="18" y2="0" stroke="{WATER}" stroke-width="1.3"/>', '河流：沿格边，跨过移动+1；全部攻方隔河左1'),
        (f'<line x1="0" y1="0" x2="18" y2="0" stroke="#f6f0d6" stroke-width="2.4"/><line x1="0" y1="0" x2="18" y2="0" stroke="{ROAD}" stroke-width="1.1"/>', '公路：沿路每格1点，过桥不加'),
        (f'<line x1="0" y1="0" x2="18" y2="0" stroke="{INK}" stroke-width="1.3"/><g stroke="{INK}" stroke-width=".6">' + ''.join(f'<line x1="{x}" y1="-1.6" x2="{x}" y2="1.6"/>' for x in range(2, 18, 3)) + '</g>', '铁路：平汉、粤汉线，中方铁路运输'),
        (f'<line x1="0" y1="0" x2="18" y2="0" stroke="{INK}" stroke-width="1.3" stroke-dasharray="2.4 1.6"/>', '已破坏的铁路：南浔、淮南线，不能用'),
        ('<circle cx="9" cy="0" r="3.4" fill="#b03a2e"/><text x="9" y="1.4" font-size="4" text-anchor="middle" fill="#fff">4</text>', '胜利地点：数字是分值'),
        (f'<rect x="6.5" y="-2.5" width="5" height="5" fill="{INK}"/>', '要塞：中方守左2，堆叠+2，可坚守'),
        (f'<line x1="9" y1="-4" x2="9" y2="4" stroke="{INK}" stroke-width="1.8"/>', '阻塞线：江中短线，突破后打通上游江段'),
        ('<circle cx="9" cy="0" r="3.6" fill="#fff" stroke="#333" stroke-width=".6"/><text x="9" y="1.5" font-size="4.2" text-anchor="middle">D</text>', '地图外方框：C、D 日方后方，E、F、G 中方后方'),
        ('<circle cx="9" cy="0" r="1.6" fill="#1f1f1f"/>', '城镇：中方补给节点，补充、恢复的位置'),
    ]
    h = '<div class="legend">'
    for sym, txt in rows:
        h += f'<div><svg viewBox="-1 -5 20 10">{sym}</svg><span>{txt}</span></div>'
    return h + '</div>'


def fig_river():
    # 长江：从武汉到安庆，标出江段和阻塞线
    x0, y0, w, h = 90, 290, 480, 230
    inner = ''
    for nm, hexes in [('马当', ['3226']), ('湖口', ['2829']), ('田家镇', ['1927', '1928']), ('黄鄂', ['1322'])]:
        for hx in hexes:
            inner += f'<polygon points="{corners(*center(hx))}" fill="#b3261e" fill-opacity=".18" stroke="#b3261e" stroke-width="1.2"/>'
        inner += label(hexes[0], f'{nm}阻塞线', 'vp', -10, 8)
    for i, (hx, t) in enumerate([('3523', '第1段 开局已打通'), ('3027', '第2段'), ('2228', '第3段'), ('1525', '第4段'), ('1021', '第5段')]):
        x, y = center(hx)
        inner += f'<g transform="translate({x:.1f} {y:.1f})"><rect x="-26" y="-7" width="52" height="11" rx="2" fill="#2a6fa8"/><text y="1.5" font-size="7" text-anchor="middle" fill="#fff">{t}</text></g>'
    for h2, n in [('0619', '汉口'), ('0721', '武昌'), ('3721', '安庆'), ('2530', '九江')]:
        inner += label(h2, n, 'tw', 10, 8)
    return mapview(x0, y0, w, h, inner)


def fig_moves():
    fr = MV['from']; cx0, cy0 = center(fr)
    x0, y0, w, h = cx0 - 82, cy0 - 60, 120, 90
    inner = ''
    for hx, o in MV['opts'].items():
        x, y = center(hx)
        col = '#2a9d8f' if o['how'] == 'river' else '#e0a21b'
        inner += f'<polygon points="{corners(x, y, .94)}" fill="{col}" fill-opacity=".38" stroke="{col}" stroke-width=".5"/>'
        if o['how'] == 'move':
            inner += f'<text x="{x:.1f}" y="{y + 2.4:.1f}" font-size="7" text-anchor="middle" font-weight="700" fill="#2b1d00" class="num">{o["cost"]}</text>'
    keymap = {'J6': 'b1', 'J6-b': 'b2', 'JHATA': 'hata', 'C20': 'C20', 'C146': 'c72', 'C72': 'c72', 'C78': 'c72', 'C12': 'C12', 'C44': 'C44', 'C10': 'C44', 'C67': 'C44', 'C13': 'c13'}
    seen = {}
    for u in MV['units']:
        if u['id'] in keymap:
            x, y = center(u['loc']); n = seen.get(u['loc'], 0); seen[u['loc']] = n + 1
            inner += counter(keymap[u['id']], x + n * 1.6, y + n * 1.6, 0.8)
    inner += f'<polygon points="{corners(cx0, cy0, 1.02)}" fill="none" stroke="#f0b429" stroke-width="1.4"/>'
    return mapview(x0, y0, w, h, inner)


def fig_retreat():
    cells = {(3, 2): ('#4777b8', '守军'), (2, 1): ('#e0b43a', '日军'), (4, 1): ('#e0b43a', '日军'),
             (3, 3): ('#f3c9b8', 'ZOC'), (2, 2): ('#f3c9b8', 'ZOC'), (4, 2): ('#f3c9b8', 'ZOC'), (3, 1): ('#f3c9b8', 'ZOC')}
    s, CW, DD = hexgrid(cells, 7, 5)
    def pc(c, r): return c * CW, r * DD + (DD / 2 if c % 2 else 0)
    (ax, ay) = pc(3, 2)
    for (c, r), col, t in [((2, 3), '#2d5d9f', '可退'), ((4, 3), '#2d5d9f', '可退')]:
        bx, by = pc(c, r)
        s += f'<line x1="{ax:.1f}" y1="{ay + 3:.1f}" x2="{bx:.1f}" y2="{by - 3:.1f}" stroke="{col}" stroke-width="1.5" marker-end="url(#ahb)"/>'
        s += f'<text x="{bx:.1f}" y="{by + 2:.1f}" font-size="5.5" text-anchor="middle" fill="{col}">{t}</text>'
    bx, by = pc(3, 4)
    s += f'<text x="{bx:.1f}" y="{by + 3:.1f}" font-size="5.5" text-anchor="middle" fill="#b3261e">退进控制区：每格多损1步</text>'
    return s + '</svg>'


# ---------------- 第3版：经典版增强规则的插图 ----------------
EN = json.load(open(os.path.join(OUT, 'enh.json')))
LDATA = {x['id']: x for x in json.load(open(os.path.join(ROOT, '..', 'leaders', 'leaders.json')))['leaders']}


def hcube(c, r):
    z = r - (c - (c & 1)) // 2
    return c, -c - z, z


def hdist(a, b):
    p, q = hcube(*a), hcube(*b)
    return max(abs(p[0] - q[0]), abs(p[1] - q[1]), abs(p[2] - q[2]))


def mdist(a, b):
    return hdist((int(a[:2]) - 1, int(a[2:]) - 1), (int(b[:2]) - 1, int(b[2:]) - 1))


def fig_cmd():
    # 司令部指挥半径3格：半径内淡黄，半径外一支部队
    cols, rows, c0 = 9, 7, (4, 3)
    cells = {}
    for c in range(cols):
        for r in range(rows):
            d = hdist((c, r), c0)
            if d <= 3:
                cells[(c, r)] = ('#f3e2b0' if d else '#e9c977', '')
    s, CW, DD = hexgrid(cells, cols, rows)
    def pc(c, r): return c * CW, r * DD + (DD / 2 if c % 2 else 0)
    x, y = pc(*c0); s += counter('hq_okamura', x, y, 0.72)
    for (c, r), k in [((2, 2), 'b1'), ((6, 4), 'b2'), ((5, 1), 'sfa')]:
        x, y = pc(c, r); s += counter(k, x, y, 0.62)
    x, y = pc(8, 6); s += counter('hata', x, y, 0.62)
    s += f'<text x="{x:.1f}" y="{y - 9.5:.1f}" font-size="4.6" text-anchor="middle" fill="#9a2a17">半径外</text>'
    x, y = pc(4, 0); s += f'<text x="{x:.1f}" y="{y - 6:.1f}" font-size="4.6" text-anchor="middle" fill="#6b5d3e">指挥半径3格</text>'
    return s + '</svg>'


def fig_fog():
    # 同一局面在三档迷雾下日方看到什么：相邻1格、2格、4格各有一支中方部队
    own, foes = (1, 2), [((2, 2), 'C12', 1), ((3, 1), 'c13', 2), ((5, 3), 'C44', 4)]
    out = '<div class="fog3">'
    for nm, sub in [('关', '全部看得到'), ('轻度', '位置都看得到，相邻才见番号'), ('标准', '相邻见正面，日2格/中3格见背面')]:
        s, CW, DD = hexgrid({}, 7, 5)
        def pc(c, r): return c * CW, r * DD + (DD / 2 if c % 2 else 0)
        for c in range(7):
            for r in range(5):
                if nm == '标准' and hdist((c, r), own) <= 2:
                    x, y = pc(c, r)
                    s += f'<polygon points="{" ".join(f"{x + 10 * math.cos(math.radians(a)):.2f},{y + 10 * math.sin(math.radians(a)):.2f}" for a in range(0, 360, 60))}" fill="#fff6d8" fill-opacity=".75" stroke="#8a7a55" stroke-width=".5"/>'
        x, y = pc(*own); s += counter('b1', x, y, 0.7)
        for (c, r), k, d in foes:
            x, y = pc(c, r)
            if nm == '关' or d <= 1:
                s += counter(k, x, y, 0.7)
            elif nm == '轻度' or d <= 2:
                s += counter('fogC', x, y, 0.7)
            else:
                s += f'<rect x="{x - 6:.1f}" y="{y - 6:.1f}" width="12" height="12" rx=".8" fill="none" stroke="#6b5d3e" stroke-width=".5" stroke-dasharray="1.4 1"/><text x="{x:.1f}" y="{y + 2:.1f}" font-size="5" text-anchor="middle" fill="#6b5d3e">?</text>'
        out += f'<div>{s}</svg><b>{nm}</b><span>{sub}</span></div>'
    return out + '</div>'


def fig_break():
    # 突破：攻下目标格后，推进的部队可以再走1格，进入不在中方控制区的空格（相邻关系与地图相同：单数列下移半格）
    cells = {(2, 2): ('#f3c9b8', ''), (4, 1): ('#dfe6ee', ''), (3, 1): ('#efc9c0', '控制区'), (4, 2): ('#efc9c0', '控制区'), (3, 0): ('#efc9c0', '控制区'),
             (3, 2): ('#d9ecd2', '可去'), (2, 3): ('#d9ecd2', '可去'), (2, 1): ('#d9ecd2', '可去')}
    s, CW, DD = hexgrid(cells, 7, 5)
    def pc(c, r): return c * CW, r * DD + (DD / 2 if c % 2 else 0)
    x, y = pc(1, 2); s += counter('b1', x, y, 0.62)
    x, y = pc(4, 1); s += counter('C44', x, y, 0.62)
    (ax, ay), (bx, by), (cx, cy) = pc(1, 2), pc(2, 2), pc(3, 2)
    s += f'<line x1="{ax + 5:.1f}" y1="{ay - 2.5:.1f}" x2="{bx - 3:.1f}" y2="{by:.1f}" stroke="#9a2a17" stroke-width="1.5" marker-end="url(#ah)"/>'
    s += f'<line x1="{bx + 3:.1f}" y1="{by + 1:.1f}" x2="{cx - 4:.1f}" y2="{cy - .5:.1f}" stroke="#9a2a17" stroke-width="1.5" stroke-dasharray="2 1.2" marker-end="url(#ah)"/>'
    s += f'<text x="{bx:.1f}" y="{by - 4:.1f}" font-size="4.2" text-anchor="middle" fill="#9a2a17">目标</text>'
    return s + '</svg>'


def fig_air():
    # 九江一带：日方侦察区（红）与中方志愿队巡逻区（蓝），各3格
    rc, pt = '2533', '2229'
    hexes = [f'{c:02d}{r:02d}' for c in range(14, 33) for r in range(22, 40)]
    inner = ''
    for h in hexes:
        if mdist(h, rc) <= 3:
            inner += f'<polygon points="{corners(*center(h), .96)}" fill="#b3261e" fill-opacity=".16" stroke="#b3261e" stroke-width=".4"/>'
        if mdist(h, pt) <= 3:
            inner += f'<polygon points="{corners(*center(h), .96)}" fill="#2d5d9f" fill-opacity=".16" stroke="#2d5d9f" stroke-width=".4"/>'
    for h, t, col in [(rc, '侦察区中心', '#9a2a17'), (pt, '巡逻区中心', '#2d5d9f')]:
        x, y = center(h); inner += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.6" fill="{col}"/><text x="{x:.1f}" y="{y - 5:.1f}" font-size="6.5" text-anchor="middle" fill="{col}" class="lbl">{t}</text>'
    for h, n in [('2530', '九江'), ('2334', '德安'), ('2230', '瑞昌'), ('2829', '湖口')]:
        inner += label(h, n, 'tw', 10, 6.5)
    x0, y0 = center('1825'); x1, y1 = center('3037')
    return mapview(x0, y0, x1 - x0, y1 - y0, inner)


FT = EN['fireT']; FC = EN['fireCols']
FRES = {'-': ('—', ''), 'D': ('打乱', 'fd'), 'L': ('减1步', 'fl')}
fire_html = ('<table class="fire"><tr><th>骰</th>' + ''.join(f'<th>{c}</th>' for c in FC) + '</tr>' + ''.join(
    f'<tr><th>{i + 1}</th>' + ''.join(f'<td class="{FRES[ch][1]}">{FRES[ch][0]}</td>' for ch in row) + '</tr>' for i, row in enumerate(FT)) + '</table>')


def leader_card(L):
    d = LDATA.get(L['id'], {})
    side = 'J' if L['side'] == 'J' else 'C'
    where = '地图上（司令部算子）' if L['role'] == 'map' else '场外长官（不放算子）'
    arr = ''
    if L['role'] == 'map' and L.get('arrive', 0) > 1:
        arr = f'，第{L["arrive"]}回合到任'
    if L['id'] == 'higashikuni':
        arr = '，随第2军部队上图'
    if L['id'] == 'baichongxi':
        arr = f'，第{L["arrive"]}—{L["until"]}回合代理'
    return (f'<div class="ld {side}"><img src="img/portraits/{L["id"]}.svg"><div class="ld-b">'
            f'<div class="ld-n">{esc(L["name"])}<i>{esc(d.get("life", ""))}</i></div>'
            f'<div class="ld-p">{esc(L["post"])} · {where}{arr}</div>'
            f'<div class="ld-s">{esc(L["skill"])}</div><div class="ld-x">{esc(L["text"])}</div>'
            f'<div class="ld-h">{esc(d.get("bio", ""))}</div></div></div>')


LJ = [L for L in EN['leaders'] if L['side'] == 'J']
LC = [L for L in EN['leaders'] if L['side'] == 'C']

DEFS = ('<svg width="0" height="0" style="position:absolute"><defs>' + CTR['defs'] +
        '<marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#9a2a17"/></marker>'
        '<marker id="ahb" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#2d5d9f"/></marker>'
        '</defs></svg>')

# ---------------- 表格数据 ----------------
CRT = D['crt']; COLS = D['cols']
crt_html = '<table class="crt"><tr><th>骰</th>' + ''.join(f'<th>{c}</th>' for c in COLS) + '</tr>' + ''.join(
    f'<tr><th>{i + 1}</th>' + ''.join(f'<td>{c}</td>' for c in row) + '</tr>' for i, row in enumerate(CRT)) + '</table>'
WP = CAL.get('wuhanPts') or {'16': 4, '17': 3, '18': 2, '19': 1, '20': 0, '21': -1}
B = CAL['bands']; RC = CAL['resCost']
vp_list = '、'.join(f'{n}{VPV[h]}' for h, n in sorted(VPN.items(), key=lambda kv: -VPV[kv[0]]))
sc_vp = '、'.join(f'{TOWNS.get(h) or VPN.get(h) or h}{v}' for h, v in SC['vp'].items())
sb = SC['bands']

# 开局表
groups = D['groups']
units_by_group = {}
for u in R['units']:
    if u['side'] == 'C' and u.get('group'):
        units_by_group.setdefault(u['group'], []).append(u)
grp_rows = ''
for gk in sorted(groups, key=int):
    nm, area, st = groups[gk]
    us = units_by_group.get(int(gk), [])
    grp_rows += f'<tr><td>{gk}</td><td>{esc(nm)}</td><td>{"、".join(esc(u["name"].replace("第", "")) + f"({u["max"]})" for u in us)}</td><td>{esc(area)}</td><td>{esc(st)}</td></tr>'
jun = [u for u in R['units'] if u['side'] == 'J' and u.get('max', 0) > 0]  # 表中列师团，4步的开局分成两个2步旅团
jrows = ''.join(f'<tr><td>{esc(u["name"])}</td><td>{u.get("aff", "")}</td><td>{u["q"]}</td><td>{u["a"]}-{u["d"]}-{u["m"]}</td><td>{u["max"]}</td><td>{esc((next((x for x in D["units"] if x["id"] == u["id"]), {}) or {}).get("entry", ""))}</td></tr>' for u in jun)

turn_rows = ''.join(f'<tr><td>{t["t"]}</td><td>{t["date"]}</td><td>{t["rain"]}</td><td>{t["jair"]}</td><td>{t["cair"] or "—"}</td><td>{t["orders"]}</td><td>{esc(t["jrein"])}</td><td>{esc(t["crein"])}</td><td>{"日+1" if t["jrep"] else ""}</td><td>{t["wuhan"]}</td></tr>' for t in D['turns'])

jcount = sum(2 if (u['side'] == 'J' and u.get('size') == 'XX' and u.get('max', 0) >= 4) else 1 for u in R['units'] if u['side'] == 'J' and u.get('max', 0) > 0)
ccount = sum(1 for u in R['units'] if u['side'] == 'C')
scount = sum(1 for u in R['units'] if u['side'] == 'J' and not u.get('max'))
TIMELINE = [('6/12', 1, '日军占安庆'), ('6/26', 3, '马当要塞失守'), ('7/4', 4, '湖口失守'), ('7/26', 7, '九江失守'), ('8/24', 11, '瑞昌失守'),
            ('9/6', 13, '广济失守'), ('9/29', 16, '田家镇失守'), ('10/10', 18, '万家岭大捷'), ('10/12', 18, '信阳失守'), ('10/26', 20, '武汉三镇失守')]
tl = '<div class="tl">' + ''.join(f'<div><b>{d}</b><i>第{t}回合</i><span>{esc(e)}</span></div>' for d, t, e in TIMELINE) + '</div>'

# 卡牌版
WIN = {'att': ('进攻卡', '自己进攻时，在进攻面板里选用'), 'def': ('反应卡', '被进攻时，掷骰前打出'), 'any': ('攻防卡', '进攻或防守时都能用'), 'now': ('事件卡', '自己的阶段里直接打出')}
def card_html(c):
    tag, _ = WIN[c['win']]
    when = ''
    if c['win'] == 'now':
        when = '只在中方调令阶段' if c.get('when') == ['C-act'] else '航空分配之后，己方阶段'
    return (f'<div class="gc {c["side"]} w-{c["win"]}"><div class="gc-t"><span>{tag}</span><i>×{c["n"]}</i></div>'
            f'<div class="gc-n">{esc(c["name"])}</div><div class="gc-x">{esc(c["text"])}</div>'
            + (f'<div class="gc-w">{when}</div>' if when else '') +
            f'<div class="gc-h">{esc(c["hist"])}</div></div>')
def card_grid(side):
    cs = [c for c in CARDS if c['side'] == side]
    order = {'att': 0, 'any': 1, 'def': 2, 'now': 3}
    cs.sort(key=lambda c: order[c['win']])
    return '<div class="gcs">' + ''.join(card_html(c) for c in cs) + '</div>'
NC = sum(c['n'] for c in CARDS if c['side'] == 'C'); NJ = sum(c['n'] for c in CARDS if c['side'] == 'J')
TR_SIDE = {'kumamoto': 'J', 'okamura': 'J', 'higashikuni': 'J', 'hata': 'J', 'hatasd': 'J', 'tokusetsu': 'J', 'matsuura': 'J'}
def trait_rows(side):
    return ''.join(f'<tr><td><b>{esc(t["name"])}</b></td><td>{esc(t["text"])}</td><td class="mute">{esc(t["hist"])}</td></tr>'
                   for t in TRAITS if TR_SIDE.get(t['k'], 'C') == side)
BC = CAL['bandsClassic']; SBC = SC.get('bandsClassic') or SC['bands']
BE3 = CAL['bandsEnh3']; SBE = SC.get('bandsEnh3') or SC['bandsEnh']   # 经典版（增强规则全开）的暂定胜负线
def bands_div(b):
    return (f'<div class="bands"><div class="cb2">{b[3] - 1}及以下<br><b>中方大胜</b></div><div class="cb1">{b[3]}—{b[2] - 1}<br><b>中方小胜</b></div>'
            f'<div class="dr">{b[2]}—{b[1] - 1}<br><b>平局</b></div><div class="jb1">{b[1]}—{b[0] - 1}<br><b>日方小胜</b></div><div class="jb2">{b[0]}及以上<br><b>日方大胜</b></div></div>')
def bandtxt(b):
    return f'{b[0]}+ 日大胜 · {b[1]}—{b[0] - 1} 日小胜 · {b[2]}—{b[1] - 1} 平 · {b[3]}—{b[2] - 1} 中小胜 · ≤{b[3] - 1} 中大胜'
def poster(n, cap='', cls='pst'):
    return f'<figure class="{cls}"><img src="img/poster_{n}.jpg">' + (f'<figcaption>{cap}</figcaption>' if cap else '') + '</figure>'
def shot(n, cap):
    return f'<figure class="shot"><img src="img/{n}.jpg"><figcaption>{cap}</figcaption></figure>'

# ---------------- 正文 ----------------
body = f'''
<section class="cover">
  <div class="cv-desk"></div>
  <div class="cv-print"><img src="img/poster_Main.jpg"></div>
  <div class="cv-side">
    <div class="cv-k">参谋本部 · 典藏</div>
    <div class="cv-t">规则书</div>
    <div class="cv-line"></div>
    <div class="cv-what">经典版<br>卡牌版</div>
    <div class="cv-meta">双人兵棋<br>1938年6月—10月<br>长江两岸与大别山北麓</div>
    <div class="cv-ctr">{ctr_svg(['b1', 'C12', 'c13'], 3.6)}</div>
    <div class="cv-foot">第3版 · 2026年12月<br>数字版与实体版通用</div>
  </div>
</section>

<section class="toc pb">
<h2 class="nonum">目录</h2>
<div class="toc2">
<div><div class="tp">第一部　通用规则</div>
<ol>
<li>概述</li><li>地图</li><li>算子</li><li>回合流程</li><li>移动</li><li>中方反应</li><li>战斗</li><li>补给</li><li>要塞与长江</li>
<li>天气、疾病、恢复与补充</li><li>部队编制</li><li>激活、增援与预备</li><li>胜利</li><li>剧本</li>
</ol></div>
<div><div class="tp">第二部　经典版增强规则</div>
<ol start="15"><li>炮兵与火力表</li><li>空中任务与突破</li><li>中方调令</li><li>将领与司令部</li><li>将领一览</li><li>战争迷雾</li></ol>
<div class="tp">第三部　卡牌版</div>
<ol start="21"><li>卡牌版规则</li><li>中方卡牌</li><li>日方卡牌</li><li>部队特性与将领</li></ol>
<div class="tp">第四部　其他</div>
<ol start="25"><li>给新手的建议</li><li>术语表</li><li>设计笔记</li><li>数字版怎么玩</li></ol>
<p class="mute" style="margin-top:3mm">书末附速查两页。</p></div>
</div>
<div class="note"><b>怎么读这本书</b>　第一部是两种玩法共用的基础规则。<b>经典版</b>＝第一部＋第二部：炮兵与火力、空中任务、中方调令、将领，围绕兵力、地形与补给推演。<b>卡牌版</b>＝第一部＋第三部：一副史实卡牌和部队特性。战争迷雾（第20章）两种都能选。数字版里所有规则都由程序执行，先读第1、4、13章和第28章就能上手。灰底方框是例子，红线方框是容易弄错的地方。第3版新增的是第二部。</div>
<div class="pstrow">{poster('Defend')}{poster('Four')}{poster('JpRiver')}{poster('JpMount')}</div>
<p class="mute" style="text-align:center">书中插图取自游戏内的木刻与石印海报，仿1938年前后的战时宣传画绘制。</p>
</section>

<section class="pb">
<h2>概述</h2>
<p class="lead">1938年6月，日军攻占安庆，随后沿长江两岸和大别山北麓分路进攻武汉。中国军队以百万兵力层层阻击，在马当、田家镇、万家岭、富金山等地苦战四个多月。10月下旬，日军占领武汉三镇，但没能消灭中国军队主力，中日战争从此进入相持阶段。</p>
<p>本游戏由两名玩家对抗：一方指挥<b>日方</b>（华中派遣军第11军和第2军），一方指挥<b>中方</b>（第五、第九战区）。日方要在有限时间里攻占沿江要点和武汉，同时不能伤亡太大；中方要尽量拖住日军、守住要地、消耗敌人。</p>
<table class="kv">
<tr><th>时间</th><td>1回合＝1周。完整战役第1回合是6月12日，共21回合，到10月30日</td></tr>
<tr><th>地图</th><td>40列×42行六角格，共1680格，覆盖信阳、武汉、南昌、合肥之间</td></tr>
<tr><th>部队</th><td>日方一个算子是一个旅团或支队（4步的师团分成两个旅团）；中方一个算子是一个军（2至3个师）</td></tr>
<tr><th>步</th><td>算子的兵力单位。1步大约是日方一个联队、中方一个师。受损就减步，步数到0就被消灭</td></tr>
<tr><th>骰子</th><td>一颗六面骰</td></tr>
<tr><th>胜负</th><td>游戏结束时按胜利点分出日方大胜、日方小胜、平局、中方小胜、中方大胜（第13章）</td></tr>
</table>
<div class="sides"><div class="sj"><b>日方的任务</b><p>沿长江打通马当、湖口、田家镇三道阻塞线，让舰队和运输船一路开上去；同时从江北、南浔线和大别山北麓分路推进，在10月底前拿下武汉三镇。伤亡太大会被扣分。</p></div>
<div class="sc"><b>中方的任务</b><p>用要塞和山地层层阻击，拖慢日军；守住九江、田家镇、南昌、信阳等要地；找机会围歼冒进的日军旅团。不用死守每一格，保存兵力同样重要。</p></div></div>
<h3>史实进程</h3>
<p class="mute">游戏里的时间和真实战役一一对应，可以拿来比较自己打得快还是慢。</p>
{tl}
<h3>两种规则</h3>
<table class="vers"><tr><th></th><th>经典版</th><th>卡牌版</th></tr>
<tr><th>用到的规则</th><td>第1至20章</td><td>第1至14章，再加第21至24章（迷雾第20章可选）</td></tr>
<tr><th>特点</th><td>没有卡牌和随机事件。日方有重炮、野炮、舰炮和飞机组成的火力，中方有调令（反击、破坏、预备队）；双方将领带司令部和技能</td><td>双方各有一副史实卡（中方{NC}张、日方{NJ}张），有进攻卡、反应卡和事件卡；部队带特性和将领。防守方在对方回合也能出手</td></tr>
<tr><th>胜负线</th><td>第13章“经典版”一栏（暂定）</td><td>第13章“卡牌版”一栏（数值不同）</td></tr>
<tr><th>适合</th><td>熟悉兵棋、想要纯推演的玩家</td><td>第一次玩、想要更多选择和故事感的玩家</td></tr>
</table>
<h3>数字版与实体版</h3>
<p><b>数字版</b>在浏览器里打开就能玩，可以和电脑对打，也可以两个人联机或在同一台电脑上轮流下。移动范围、战斗比例、补给、胜利点都由程序算好（第28章）。<b>实体版</b>用打印的地图、算子和速查卡，规则完全相同，需要玩家自己计算和记录。</p>
<h3>实体版组件</h3>
<table class="kv">
<tr><th>地图</th><td>1张（A1整张，或A4纸16张拼接）</td></tr>
<tr><th>部队算子</th><td>日方{jcount}个（4步师团分成两个旅团），中方{ccount}个</td></tr>
<tr><th>支援标记</th><td>日方重炮、战车、工兵共{scount}个</td></tr>
<tr><th>经典版算子</th><td>野炮6个、中方炮兵团3个、司令部7个（数字版已有；实体版算子板待补）</td></tr>
<tr><th>状态标记</th><td>未激活、已动、已反应、已战斗、断补给、破路、控制、回合、阻塞线突破</td></tr>
<tr><th>速查卡</th><td>回合记录卡、回合流程卡、战斗卡、移动与补给卡、胜利卡、开局部署卡、部队登记表</td></tr>
<tr><th>卡牌（卡牌版）</th><td>中方{NC}张、日方{NJ}张，牌面见第22、23章，可按牌面自行打印</td></tr>
<tr><th>其他</th><td>六面骰1颗、铅笔</td></tr>
</table>
</section>

<section class="pb">
<h2>地图</h2>
<figure class="full">{fig_map()}<figcaption>图1　战场全图。红字是胜利地点及分值，黑字是要塞。箭头是历史上日军的主要进攻方向，游戏里不强制。</figcaption></figure>
<h3>图例</h3>
{fig_legend()}
<h3>格子与编号</h3>
<p>每个六角格有4位编号，前两位是列（01—40，从西到东），后两位是行（01—42，从北到南）。例如安庆是3721，武汉三镇是汉口0619、汉阳0620、武昌0721。</p>
<h3>地形</h3>
{fig_terrain()}
<table>
<tr><th>地形</th><th>日方移动</th><th>中方移动</th><th>战斗</th></tr>
<tr><td>平原</td><td>1</td><td>1</td><td>—</td></tr>
<tr><td>丘陵</td><td>2</td><td>2</td><td>左移1栏</td></tr>
<tr><td>山地</td><td>3</td><td>2</td><td>左移2栏</td></tr>
<tr><td>湖沼</td><td>2</td><td>2</td><td>左移1栏</td></tr>
<tr><td>水域</td><td colspan="2">不能进入</td><td>—</td></tr>
<tr><td>跨过河流</td><td>+1</td><td>+1</td><td>全部攻方隔河：左移1栏</td></tr>
<tr><td>沿公路</td><td>1</td><td>1</td><td>—</td></tr>
</table>
<p>中方熟悉山地，山地只花2点。沿公路走到相连的下一格只花1点，过桥不加。雨天离开公路进入丘陵、山地每格再+1。</p>
<h3>其他地图要素</h3>
<table class="kv">
<tr><th>长江</th><td>粗蓝线。地面部队不能自己渡过；日方靠江上运输沿江移动（第9章）。长江分成若干<b>江段</b>，地图上标“江段1”“江段2”……</td></tr>
<tr><th>城市</th><td>汉口、汉阳、武昌、九江、南昌、信阳、安庆、合肥。打城市左移1栏，堆叠多2步</td></tr>
<tr><th>要塞</th><td>马当、湖口、田家镇、富池口、黄鄂。中方守要塞左移2栏，堆叠多2步，可以坚守</td></tr>
<tr><th>铁路</th><td>平汉线、粤汉线可供中方铁路运输。南浔、淮南铁路已被破坏</td></tr>
<tr><th>地图外方框</th><td>地图边上的圆圈字母。C（合肥以东）、D（长江下游）是日方后方和补给源；E、F、G是中方后方和补给源</td></tr>
</table>
</section>

<section class="pb">
<h2>算子</h2>
<figure>{fig_anatomy()}<figcaption>图2　算子各部分的意思（这是减员1步、另有1步临时损失的第6师团）</figcaption></figure>
<h3>颜色</h3>
<div class="gallery">
<div>{ctr_svg(['b1'])}<span>日方 甲（旅团）</span></div><div>{ctr_svg(['hata'])}<span>日方支队</span></div>
<div>{ctr_svg(['C54'])}<span>中方 甲（未激活）</span></div><div>{ctr_svg(['c13'])}<span>中方 乙</span></div><div>{ctr_svg(['c72'])}<span>中方 丙（减员）</span></div>
</div>
<p>日方是黄色，顶部色带按军区分（第11军深红、第2军深褐）。中方是蓝色，甲级最深、丙级最浅，顶部色带按派系区分（中央军、桂军、川军、粤军、东北军、西北军、滇军等）。</p>
<h3>素质与数值</h3>
<table>
<tr><th>素质</th><th>攻-防-移</th><th>说明</th></tr>
<tr><td>日方 甲</td><td>4-3-8</td><td>常设师团</td></tr><tr><td>日方 乙</td><td>3-3-8</td><td>特设师团，疾病先由它们承担</td></tr>
<tr><td>中方 甲</td><td>2-2-7</td><td>中央军精锐</td></tr><tr><td>中方 乙</td><td>1-2-7</td><td>大多数部队</td></tr><tr><td>中方 丙</td><td>1-1-7</td><td>不能坚守；撤进敌方控制区损失加倍</td></tr>
</table>
<p>数值是<b>每步</b>的。算子的战斗力＝数值×现存步数（临时损失的步不算）。例：满编的第6师团·一旅（2步）进攻力是4×2＝8。</p>
<h3>未激活</h3>
<p>开局时很多中方军是<b>未激活</b>的（灰色，色带写“未激活”）：不能移动、进攻、反应、乘铁路，只能原地防守。用调令或日军靠近时激活（第12章）。</p>
<h3>支援标记</h3>
<div class="gallery"><div>{ctr_svg(['sart'])}<span>重炮</span></div><div>{ctr_svg(['stnk'])}<span>战车</span></div><div>{ctr_svg(['seng'])}<span>工兵</span></div></div>
<p>日方的重炮、战车、工兵是圆形标记，不占堆叠、没有步数。移动阶段先点标记，再点3格内要跟随的本军部队，它就和那支部队一起行动，在战斗中提供栏数移动（第7章）。每个标记每回合只能在一次战斗中使用。舰队、航空点不放在地图上，数字版在面板里显示。经典版里重炮变成有火力和射程的炮兵算子，另有野炮、中方炮兵团和将领司令部（第15、18章）。</p>
</section>

<section class="pb">
<h2>回合流程</h2>
<p>每个回合按下面的顺序进行。数字版顶部有当前阶段，右侧面板有本回合的阶段条，做完的阶段会划掉。</p>
<div class="flow">
<div class="ph b"><b>一、回合开始</b><span>天气 → 江段打通 → 补给判定 → 疾病 → 增援<i class="k">司令部到任</i> → <em>日方：预备与封锁</em><i class="k">侦察区</i> → <em class="c">中方：调令</em><i class="k">破坏 · 预备队 · 将领技能 · 巡逻区</i> → 支援分配（航空点）</span></div>
<div class="ph j"><b>二、日方第11军</b><span><em>移动</em><i class="k">移司令部、配属炮兵</i> → <em class="c">中方反应</em><i class="k">预备队 · 反登陆 · 攻势区</i> → <em>战斗</em><i class="k">炮击 · 轰炸 · 突破</i></span></div>
<div class="ph j"><b>三、日方第2军</b><span>同上：<em>移动</em> → <em class="c">中方反应</em> → <em>战斗</em>（第1至10回合第2军没有部队，跳过）</span></div>
<div class="ph c"><b>四、中方</b><span><em class="c">铁路运输与移动</em><i class="k">跨江调兵</i> → <em class="c">战斗</em><i class="k">炮击 · 轰炸 · 反击令</i></span></div>
<div class="ph b"><b>五、回合结束</b><span>恢复临时步 → 补充 → 阻塞线 → 收尾（作废未用的航空点和调令，检查突然胜利）<i class="k">日军修复破坏的道路</i></span></div>
</div>
<p class="mute">黄色是日方操作，蓝色是中方操作，灰色由程序或双方一起处理。<i class="k">红字小标</i>是经典版（第二部）才有的步骤。</p>
<div class="warn"><b>注意</b>　日方两个军分开行动：第11军移动、战斗完，才轮到第2军。两个军的部队不能一起打同一次战斗。</div>
</section>

<section class="pb">
<h2>移动</h2>
<p>在自己的移动阶段，可以移动任意多个部队，一个一个来。每个部队的移动力：日方师团、旅团、支队8点，中方军、师7点；重炮、战车标记6点（离开公路每格加倍），工兵标记8点。每进一格按第2章地形表花点数，点数不够就不能进。</p>
<div class="ex"><b>例子　第1回合第6师团·一旅从安庆出发</b>
<div class="two"><div>{fig_moves()}</div><div>
<p>黄色格是走得到的格，数字是到达该格最少要花的移动点（满8点为止）。沿公路往潜山方向走得最远；进丘陵、山地每格要2到3点，过河再加1。</p>
<p>青色格是江上运输能到的沿江格：已打通的第1江段两岸，不花移动点，但运完不能再动，占用江上运输8步中的2步。</p>
<p>靠近中方部队时会进入它们的控制区，进去就得停下，所以数字在中方部队附近戛然而止。</p>
</div></div></div>
<h3>控制区</h3>
<div class="two"><div>{fig_zoc()}<p class="mute" style="text-align:center">红色虚线：不能从一个控制区格直接走进相邻的控制区格</p></div><div>
<p>2步以上的算子对相邻6格形成<b>控制区</b>，1步的算子没有。控制区不越过长江和水域。</p>
<ul><li>进入敌方控制区必须停下。</li><li>回合开始时就在敌方控制区里的部队可以离开，第一格多花2点。</li><li>不能从一个敌方控制区格直接走进另一个敌方控制区格，除非那一格已有己方部队。</li><li>友军不抵消敌方控制区。</li></ul></div></div>
<h3>堆叠</h3>
<p>一格最多3个算子、合计8步；城市和要塞多2步（10步）。支援标记不算。移动途中可以穿过，停下时必须符合。</p>
<h3>中方铁路运输</h3>
<p>平汉、粤汉线和武汉轮渡。出发和到达都在铁路上，沿途不经过日方部队和日方控制区，距离不限。运过的部队本回合不能再移动和进攻。每回合合计6步，日方每用1个航空点封锁就少2步。这是中方<b>唯一的过江办法</b>；经典版里每支跨江的部队还要花1张调令（第17章）。</p>
<h3>日方江上运输</h3>
<p>从D框或已打通江段的沿江格出发，到同一航道另一个沿江格，运后不能再移动。每回合两个军合计8步。可在没有中方部队的沿江格登陆；在中方控制区登陆需要该江段有舰队，当回合进攻左移1栏。</p>
<h3>破坏道路</h3>
<p>第3版起取消了第1版的“破路”动作。经典版里中方用调令破坏公路（第17章）；卡牌版没有破坏道路。</p>
</section>

<section>
<h2>中方反应</h2>
<p>日方每个军移动完、战斗开始前，中方可以<b>反应</b>：最多2个算子，各走3点，用来补强受威胁的格。</p>
<table class="kv">
<tr><th>资格</th><td>已激活、有补给、反应开始时不在日方控制区</td></tr>
<tr><th>移动</th><td>3点，地形、公路照常，不能用铁路；进入日方控制区只能进入已有中方部队的格，进入后停止</td></tr>
<tr><th>次数</th><td>每个算子每回合只能反应一次</td></tr>
<tr><th>之后</th><td>本回合不能进攻；中方阶段还能移动，但回合结束不能恢复临时步</td></tr>
</table>
</section>

<section class="pb">
<h2>战斗</h2>
<h3>步骤</h3>
<ol class="steps">
<li>进攻方指定一个<b>目标格</b>，格里所有敌方部队一起防守。参战部队必须与目标格相邻。每个部队每个战斗阶段只打一次，每个目标格每个阶段只被打一次。</li>
<li>进攻方先宣布支援，防守方再宣布。卡牌版：进攻方同时可选1张进攻卡，防守方看到后可打1张反应卡。</li>
<li>算比例：攻方战斗力 ÷ 守方战斗力，向下取到表中的栏。低于1:2不能打。</li>
<li>把所有栏数修正加起来，<b>净右移最多2栏</b>，左移不限。卡牌版里，卡牌带来的移栏另算，不受这个上限（第21章）。移到1:2以左不能打，移到6:1以右按6:1。</li>
<li>掷骰查战斗结果表。先扣损失，再撤退，最后推进。</li>
</ol>
<h3>战斗结果表</h3>
{crt_html}
<p class="mute">攻N＝进攻方损失N步；守N＝防守方损失N步；退N＝防守方全部部队后退N格。</p>
<h3>栏数修正（地形只看目标格）</h3>
<table class="mods">
<tr><td>丘陵、湖沼</td><td>左1</td><td>进攻方断补给</td><td>左2</td></tr>
<tr><td>山地</td><td>左2</td><td>防守方断补给</td><td>右2</td></tr>
<tr><td>城市</td><td>左1</td><td>从3个以上相邻格进攻，或目标被包围</td><td>右1</td></tr>
<tr><td>要塞（中方守，可与地形叠加）</td><td>左{CAL.get('fort', 2)}</td><td>日方在离公路3格以上的山地进攻（万家岭）</td><td>左1</td></tr>
<tr><td>全部攻方隔着河流</td><td>左1</td><td>中方参战部队派系不同又不属同一兵团</td><td>左1</td></tr>
<tr><td>本回合登陆后进攻</td><td>左1</td><td>每项支援</td><td>右1 / 左1</td></tr>
</table>
<h3>支援</h3>
<table>
<tr><th>支援</th><th>效果与限制</th></tr>
<tr><td>航空点</td><td>进攻时每点右1，每次战斗最多1点。被进攻时，守方剩下的航空点自动用来防守，每点左1，每次最多2点（山地1点）；中方只在守胜利地点、要塞和武汉三镇时用。日方每回合3点（第9回合起4点），中方第1至8回合每回合1点、之后单数回合1点；雨天都减半。日方还可以在“预备与封锁”阶段拿0至2点封锁铁路</td></tr>
<tr><td>舰炮</td><td>只有日方进攻时用，右1。目标格在已打通江段的沿岸；每个日方军阶段最多2次</td></tr>
<tr><td>重炮</td><td>右1，每次战斗最多2个。须与参战部队同格；在不通公路的山地格不能用</td></tr>
<tr><td>战车</td><td>右1。目标格和战车所在格都是平原，或战车在公路上；打城市无效</td></tr>
<tr><td>工兵</td><td>取消隔河左移；参加打要塞时右1；须与参战部队同格</td></tr>
</table>
<div class="note"><b>经典版</b>　重炮、舰炮和航空进攻不再右移栏，改为把火力加进攻力，或先炮击把守军打乱（第15、16章）；日方要在司令部指挥范围内才有这些支援（第18章）。中方还可以下反击令（第17章）。战车、工兵和防守航空照本表。</div>
<h3>损失、撤退、坚守、推进</h3>
<ul>
<li><b>损失</b>由受损的一方自己决定扣哪个参战算子，一步一步扣（数字版会请你逐步点选；和电脑对打时电脑按“先平摊、再扣素质低的”自动分配）。战斗损失是永久损失。</li>
<li><b>撤退</b>（见右下图）：防守方全部部队一起后退，路线由防守方选；不能进入敌方部队格、水域，不能越过长江。退进敌方控制区每格多损失1步（丙级2步）；无路可退时每少退1格多损失1步。</li>
<li><b>坚守</b>：防守方在城市、要塞、丘陵或山地时，可以每“退1”多损失1步，留在原地。丙级不能坚守。</li>
<li><b>推进</b>：目标格空出后，参战部队可以进入，最多1格，不受控制区限制；断补给的不能推进。</li>
</ul>
<div class="two" style="margin-bottom:3mm"><div><p class="mute">撤退时优先走不在敌方控制区的格。被两面夹住的守军往往只能退进控制区，多付损失。这就是“从3格以上进攻”和包围右移的道理。</p></div><div>{fig_retreat()}</div></div>
<div class="ex"><b>例子　攻打湖口</b>
<div class="two"><div>{fig_combat()}</div><div>
<p>第6师团的两个旅团（同在一格，各2步）和波田支队（3步）进攻湖口的第12军（乙，3步）。</p>
<p>攻方：4×2＋4×2＋4×3＝<b>28</b>；守方：2×3＝<b>6</b>。28÷6＝4.67，取 <b>4:1</b>。</p>
<p>修正：要塞左2；日方航空1点右1、舰炮右1、重炮右1、工兵打要塞右1；中方用1个航空点防守左1。合计右1 → <b>5:1</b>。</p>
<p>掷出4，结果“守2 退2”：第12军损失2步，还剩1步，要后退2格。它在要塞里可以坚守，但那要再损失2步，等于全军覆没，所以选择撤退。日方可推进1格占领湖口。</p>
</div></div></div>
</section>

<section>
<h2>补给</h2>
<p>每回合开始时判定每个部队是否有补给，结果整回合有效。</p>
<table>
<tr><th></th><th>补给源</th><th>补给线</th></tr>
<tr><td>日方</td><td>C框、D框；已打通江段上日方控制的港口城镇；占领后的信阳</td><td>不超过6格到公路或港口，再沿公路连到补给源</td></tr>
<tr><td>中方</td><td>武汉三镇；与武汉有公路、铁路相连且没被切断的城镇；E、F、G框</td><td>不超过4格到公路、铁路或城镇，再连到补给源</td></tr>
</table>
<p>补给线不能穿过敌方部队，也不能穿过没有己方部队的敌方控制区。</p>
<p><b>断补给</b>：进攻左移2栏，被攻击时攻方右移2栏，不能补充、不能恢复临时步，战后不能推进。连续两个回合开始时都断补给，每回合永久损失1步。</p>
</section>

<section>
<h2>要塞与长江</h2>
{poster('Ochre', '', 'pst fr')}
<p>长江上有四道<b>阻塞线</b>：马当（3226）、湖口（2829）、田家镇（田家镇1927和富池口1928都要拿下）、黄鄂（1322）。</p>
<ol class="steps">
<li>一道阻塞线的所有要塞格都被日方控制，就算<b>突破</b>。</li>
<li>下一回合扫雷，再下一回合开始时上游一个江段<b>打通</b>，之后一直有效。</li>
<li>打通的江段上，日方可以放舰队、江上运输和登陆，并把日方控制的港口当补给源。</li>
</ol>
<figure class="full">{fig_river()}<figcaption>图　长江江段与阻塞线。突破一道阻塞线，两回合后上游下一段打通。</figcaption></figure>
<p>开局时第1江段已打通，马当以上都没有。要塞对中方守军左移2栏、堆叠多2步、可以坚守；日方占领后要塞效果对日方无效。</p>
<div class="warn"><b>要点</b>　日方推进速度主要取决于能不能早点打通长江。马当和湖口一丢，日方的运输和补给就能沿江往上延伸。</div>
</section>

<section class="pb">
<h2>天气、疾病、恢复与补充</h2>
<div class="two">
<div><h3>天气</h3>
<table><tr><th>月份</th><th>雨天</th></tr><tr><td>6月</td><td>掷1—3</td></tr><tr><td>7月</td><td>掷1—2</td></tr><tr><td>8月、9月</td><td>掷1</td></tr><tr><td>10月</td><td>掷1—2</td></tr></table>
<p>雨天：丘陵、山地不走公路每格+1；双方航空点减半（向下取整）。</p></div>
<div><h3>日方疾病</h3>
<table><tr><th>时间</th><th>第11军</th><th>第2军</th></tr>
<tr><td>6—7月</td><td>5—6：1步</td><td>6：1步</td></tr>
<tr><td>8—9月</td><td>1—2：1步；3—5：2步；6：3步</td><td>4—5：1步；6：2步</td></tr>
<tr><td>10月</td><td>1—3：1步；4—6：2步</td><td>5—6：1步</td></tr></table>
<p>是临时损失，乙级师团先承担。中方每回合掷一次，掷6有一个军临时损失1步。</p></div>
</div>
<h3>恢复与补充</h3>
<table class="kv">
<tr><th>恢复临时步</th><td>有补给、不在敌方控制区、整回合不移动不战斗：恢复1步；在公路上的城镇里恢复2步</td></tr>
<tr><th>日方补充</th><td>偶数回合每个军1步，只补有补给、不在敌方控制区的师团。被消灭的师团不能重建</td></tr>
<tr><th>中方补充</th><td>每回合2步，只补有补给、在城镇里或与城镇相邻的军</td></tr>
<tr><th>中方重建</th><td>被消灭的军进重建区，下回合起用2步补充换回1步，放在中方控制的武汉三镇之一，素质降一级</td></tr>
</table>
</section>

<section>
<h2>部队编制</h2>
<p>日方没有“拆分”这个动作：4步的师团从开局起就是两个独立的旅团算子，不需要也不能合并。</p>
<div class="split">
<div><div class="sp-t">日方师团＝两个旅团</div>{ctr_svg(['b1', 'b2'])}<span class="sp-n">第6师团在地图上一直是“一旅”“二旅”两个算子，各2步</span></div>
</div>
<table class="kv">
<tr><th>哪些师团</th><td>满编4步的师团（第6、9、10、13、16、3、101、106、116、18师团）开局或入场时就是两个旅团。3步的第27师团、第15/17/22师团和波田支队是一个算子</td></tr>
<tr><th>怎么用</th><td>两个旅团各自移动、各自战斗、各有控制区，可以分在两条路上，也可以叠在一格一起进攻</td></tr>
<tr><th>算“消灭师团”</th><td>同一个师团的两个旅团都被消灭，才算消灭一个师团（突然胜利条件）</td></tr>
</table>
<h3>中方抽师（可选操作）</h3>
<div class="split">
<div><div class="sp-t">中方：抽出1个师</div>{ctr_svg(['c13'])}<span class="arr">→</span>{ctr_svg(['d1', 'd2'])}</div>
</div>
<p>中方的军仍是一个算子。中方移动阶段，已激活、本回合没反应、没动过也没打过的军可以抽出1步的师，单独去守空着的要点；两者回到同一格时可以并回。格里要放得下多一个算子（最多3个）；第146/147师不能抽。抽出的师只有1步，没有控制区，被消灭后不能重建。</p>
</section>

<section class="pb">
<h2>激活、增援与预备</h2>
{poster('Green', '', 'pst fr')}
<h3>调令与自动激活</h3>
<p>中方每回合有调令：第1至4回合2张，第5回合起3张。每张激活1个军；田家镇要塞（第3组）和武汉卫戍（第9组）每个军要2张。没用完作废。</p>
<p>自动激活：日方部队进入未激活算子3格以内，该算子立即激活；日方部队进入武汉三镇5格以内，武汉卫戍全部激活。</p>
<p class="mute">经典版：调令还能下反击令、破坏道路、编预备队、跨江调兵（第17章），没用完的留到本回合结束；不在任何中方司令部3格内的军，激活多花1张（第18章）。</p>
<h3>增援</h3>
<p>增援在回合开始时放上地图（入场时间见第14章回合表）。日方第11军增援放在D框，用江上运输上地图；第2军增援放在C框，从合肥3906入场。中方第56、58军入场就是激活的。第146/147师第3回合结束时如还在地图上就撤出，不算损失。</p>
<h3>华中派遣军预备</h3>
<table>
<tr><th>预备</th><th>可用时间</th><th>扣分</th></tr>
<tr><td>解除第116师团守备（第4回合入场安庆，守备时只能在安庆及相邻格）</td><td>入场后</td><td>−{RC['r116']}</td></tr>
<tr><td>第18师团（甲4步）</td><td>第9至14回合，到D框</td><td>−{RC['r18']}</td></tr>
<tr><td>第15/17/22师团（乙3步，三选一）</td><td>第9回合起，到D框</td><td>−{RC['r15']}</td></tr>
</table>
<p>日方在“预备与封锁”阶段决定。扣分只算一次。</p>
</section>

<section class="pb">
<h2>胜利</h2>
<h3>胜利点（游戏结束时计算）</h3>
<table class="vp">
<tr><td>日方控制的胜利地点</td><td>{vp_list}</td><td class="n">＋</td></tr>
<tr><td>中方永久损失</td><td>每{CAL.get('cdiv', 3)}步1分（向下取整）</td><td class="n">＋</td></tr>
<tr><td>日方永久损失</td><td>每步{CAL['jloss']}分</td><td class="n">−</td></tr>
<tr><td>调用预备</td><td>见第12章</td><td class="n">−</td></tr>
<tr><td>卡牌版：毒气</td><td>日方每打一次【毒气】</td><td class="n">−1</td></tr>
<tr><td>经典版：焦土</td><td>中方每破坏一处胜利地点的道路</td><td class="n">＋1</td></tr>
<tr><td>经典版：弃守保全</td><td>陈诚弃守武汉，撤出的中方部队每3步换回1分，最多3分（第19章）</td><td class="n">−</td></tr>
<tr><td>武汉失守时间</td><td>日方第一次在回合结束时同时控制三镇：第16回合＋{WP['16']}、17＋{WP['17']}、18＋{WP['18']}、19＋{WP['19']}、20＋{WP['20']}、21回合{WP['21']}</td><td class="n">±</td></tr>
</table>
<p>控制：格里有哪方部队就归哪方；没有部队时归最后进入或经过的一方。</p>
<div class="two"><div><h3>经典版胜负线<i class="tmp">暂定</i></h3>{bands_div(BE3)}</div><div><h3>卡牌版胜负线</h3>{bands_div(B)}</div></div>
<p class="mute">两套线不同，是因为两种玩法的平均得分不同：经典版的炮兵、空中任务和将领让日方推进得更快，得分更高，线也更高。<b>经典版的线是暂定值</b>，按两台电脑对打定的，等真人对局多了再调。</p>
<h3>突然胜利（任何回合结束时检查）</h3>
<ul><li>日方累计{CAL['jdeadSudden']}个师团被消灭（两个旅团都没了才算一个师团）：<b>中方大胜</b>。</li><li>日方在第{CAL.get('wuhanSudden', 15)}回合或更早控制汉口、汉阳、武昌：<b>日方大胜</b>。</li><li>同时出现时中方优先。</li></ul>
<p class="mute">平衡：按以上数值两台电脑对打，经典版（第二部规则全开）日方胜43%、平局11%、中方胜47%；卡牌版日方胜44%、平局9%、中方胜48%。</p>
<div class="pstrow two2">{poster("EndCN", "结局海报·中方胜")}{poster("EndJP", "结局海报·日方胜")}</div>
</section>

<section class="pb">
<h2>剧本</h2>
<h3>完整战役（21回合，6月12日—10月30日）</h3>
<p>中方先部署，然后日方部署。“某地周围2格”指以该格为中心2格以内任选。</p>
<table class="small"><tr><th>组</th><th>名称</th><th>部队（步数）</th><th>部署区</th><th>开局</th></tr>{grp_rows}</table>
<p><b>日方开局</b>：波田支队、第6师团两个旅团（安庆3721或相邻一格）、重炮1、工兵1在安庆；舰队2在第1江段。日方控制合肥3906、舒城3610、桐城3614、安庆3721及合肥以东各格，其余归中方。</p>
<p class="mute">下表“步”是整个师团；4步的师团在地图上是两个2步旅团。</p><table class="small"><tr><th>日方部队</th><th>军</th><th>素质</th><th>攻-防-移</th><th>步</th><th>入场</th></tr>{jrows}</table>
<h3>回合表</h3>
<table class="small"><tr><th>回合</th><th>日期</th><th>雨天</th><th>日航</th><th>中航</th><th>调令</th><th>日方增援</th><th>中方增援</th><th>补充</th><th>武汉分</th></tr>{turn_rows}</table>
<div class="scen">
{poster('Madang', '', 'pst fr')}
<h3>短剧本：马当—九江（约一小时）</h3>
<p>{SC['last']}回合（6月12日—8月14日），只打长江沿线。日方要在8月14日前拿下马当、湖口和九江；中方要守住。</p>
<table class="kv">
<tr><th>部队</th><td>中方只用第1、2、4、6组；日方只有第11军。第2军、第101师团、预备师团、第56和58军都不上场</td></tr>
<tr><th>增援提前</th><td>第106师团第3回合、第9师团（连同重炮、战车）第5回合、第27师团第7回合到D框</td></tr>
<tr><th>胜利地点</th><td>{sc_vp}</td></tr>
<tr><th>计分</th><td>第{SC['last']}回合结束时计分，不算武汉分。日方{SC['jdeadSudden']}个师团被消灭则中方突然大胜</td></tr>
<tr><th>经典版胜负线</th><td>{bandtxt(SBE)}（暂定）</td></tr>
<tr><th>卡牌版胜负线</th><td>{bandtxt(sb)}</td></tr>
</table>
<p class="mute">短剧本节奏快，适合先学规则。经典版短剧本的胜负线是暂定值，电脑对打日方胜61%、平局5%、中方胜33%，明显偏日方，等真人对局后再调。</p>
</div>
</section>


<section class="pb part">
<div class="part-in">
<div class="part-k">第二部</div>
<div class="part-t">经典版</div>
<div class="part-s">炮兵与火力 · 空中任务 · 中方调令 · 将领 · 战争迷雾</div>
<div class="prow">{''.join(f'<img src="img/portraits/{k}.svg">' for k in ['okamura', 'hatashige', 'higashikuni', 'xueyue', 'zhangfakui', 'sunlianzhong', 'lipinxian'])}</div>
<div class="hqrow">{ctr_svg(['hq_okamura', 'hq_hatashige', 'hq_higashikuni', 'hq_xueyue', 'hq_zhangfakui', 'hq_sunlianzhong', 'hq_lipinxian'], 4.4)}</div>
<div class="hqrow">{ctr_svg(['sart', 'sfa', 'cart'], 4.4)}</div>
<p class="mute" style="text-align:center;margin-top:4mm">头像为自绘示意插画，不是照片。</p>
</div>
</section>

<section class="pb">
<h2>炮兵与火力表</h2>
<p class="lead">1938年日军打开中国阵地，靠的是重炮、舰炮和飞机。经典版把这三样统一成<b>火力</b>，用同一张火力表结算：可以先炮击把守军打乱，也可以把火力直接加到步兵的进攻里。中方也有少量炮兵和飞机。</p>
<table class="parts"><tr><th>第二部的规则</th><th>经典版</th><th>卡牌版</th></tr>
<tr><td>炮兵与火力表（第15章）、空中任务与突破（第16章）、中方调令（第17章）、将领（第18、19章）</td><td>新开局默认全部使用</td><td>不用，按第7章的支援规则</td></tr>
<tr><td>战争迷雾（第20章）</td><td colspan="2">两种版本都能选：关、轻度、标准</td></tr></table>
<h3>炮兵算子</h3>
<div class="gallery"><div>{ctr_svg(['sart'])}<span>日方重炮 5·3</span></div><div>{ctr_svg(['sfa'])}<span>日方野炮 3·2</span></div><div>{ctr_svg(['cart'])}<span>中方炮兵团 2·2</span></div><div>{ctr_svg(['sfa_used'])}<span>本回合已用</span></div></div>
<p>圆形算子下方的数字是“火力·射程”。炮兵不占堆叠、没有步数，自己不能移动，跟着一支己方部队走（日方只跟本军部队）；在自己的移动阶段可以改跟3格内另一支部队。</p>
<table><tr><th>火力来源</th><th>火力</th><th>射程</th><th>数量与限制</th></tr>
<tr><td>日方重炮</td><td>5</td><td>3</td><td>4门：开局安庆1门；第7、9回合第11军各到1门，第11回合第2军1门。在不通公路的山地格不能射击</td></tr>
<tr><td>日方野炮</td><td>3</td><td>2</td><td>6门，随第6、106、9、27、10、13师团入场</td></tr>
<tr><td>中方炮兵团</td><td>2</td><td>2</td><td>3个：炮兵第1、2、3团，开局分别配属长江南岸（第4组）、南浔线（第6组）、武汉卫戍（第9组）</td></tr>
<tr><td>舰炮</td><td>{EN['navf']}</td><td>—</td><td>每支舰队1次。目标在已打通江段的沿岸格；每个日方军阶段最多2次</td></tr>
<tr><td>飞机</td><td>每点{EN['airf']}</td><td>—</td><td>轰炸或近距支援（第16章）</td></tr></table>
<p>每门炮每回合只能用一次，<b>二选一</b>：炮击一个敌军格，或给一场进攻加火力。跟着的部队没了：同格有友军就改跟它，否则退到3格内最近的友军；3格内没有友军就留在原地，敌军部队一走进来就被<b>缴获</b>。</p>
<h3>火力表</h3>
<div class="two"><div>{fire_html}</div><div>
<ol class="steps small">
<li>在自己的战斗阶段选一个敌军格。它要在炮兵射程内，并且<b>看得见</b>：有己方部队在相邻格，或在日方航空侦察区里。</li>
<li>把参加的炮兵、舰炮、飞机火力加起来，找栏。</li>
<li>中方守的要塞或城市左1栏，山地左1栏，可以叠加。移出第一栏就不能打。</li>
<li>掷骰查表。“减1步”由格里步数最多的算子承担，并且全格打乱。</li>
</ol></div></div>
<h3>打乱</h3>
<div class="two"><div>
<p>被打乱的部队：<b>防御力减半</b>（全格合计，向上取整）；<b>不能移动</b>，也不能乘火车、江上运输、反应；战后不能推进。打乱一直到这支部队自己的下一个移动阶段结束为止。</p>
<p class="mute">所以要先炮击、再用步兵进攻：同一个战斗阶段里，被打乱的守军只剩一半防御力。中方在日方战斗阶段被打乱的部队，本回合中方移动阶段动不了。</p>
</div><div class="gallery" style="justify-content:center"><div>{ctr_svg(['c12dg'])}<span>被打乱的第12军</span></div></div></div>
<h3>火力支援进攻</h3>
<p>进攻时可以把射程内的炮兵、一支舰队和1点近距支援飞机的火力<b>直接加到进攻力上</b>，但加上去的火力最多等于参战部队自身的进攻力（最多翻一倍）。经典版里重炮、舰炮、航空进攻不再右移栏；战车、工兵、防守航空仍按第7章。</p>
<div class="ex"><b>例子　马当（经典版）</b>
<p>日方第6师团推进到马当附近，第11军战斗阶段。马当要塞（3226）里是中方第72军。跟着第6师团的重炮（5）在射程内，一支舰队在第1江段（4）：合计火力9，8–11栏；要塞左1，到5–7栏。掷5，查表“打乱”：第72军防御力减半，下一个中方移动阶段也动不了。接着同一阶段用步兵进攻，守方防御只算一半。</p>
<p>如果不炮击，也可以把这9点火力加进攻力：第6师团·一旅（2步，进攻8）最多只能加到16。哪种更划算，要看守军多强、能不能再补一刀。</p></div>
<div class="warn"><b>将领限制</b>　日方炮击、轰炸的目标要在本军司令部4格内；进攻时如果参战部队都不在本军司令部3格内，就没有炮兵、航空、舰炮支援（第18章）。</div>
</section>

<section>
<h2>空中任务与突破</h2>
<p>航空点的数量见第7章和回合表（雨天减半）。经典版里航空点可以执行以下任务：</p>
<table><tr><th>任务</th><th>谁</th><th>什么时候定</th><th>花费</th><th>效果</th></tr>
<tr><td>封锁铁路</td><td>日</td><td>预备与封锁阶段</td><td>0–2点</td><td>每点让中方本回合铁路运量−2步</td></tr>
<tr><td>侦察</td><td>日</td><td>预备与封锁阶段，选中心格</td><td>1点</td><td>中心3格内本回合都“看得见”：能炮击、轰炸；迷雾下敌军翻到正面；冈村宁次的技能要用它</td></tr>
<tr><td>巡逻</td><td>中</td><td>调令阶段，选中心格</td><td>1点</td><td>苏联志愿队拦截日机（见下）</td></tr>
<tr><td>轰炸</td><td>双方</td><td>自己战斗阶段</td><td>每点火力{EN['airf']}</td><td>和炮兵、舰炮一起查火力表；目标要看得见</td></tr>
<tr><td>近距支援</td><td>双方</td><td>进攻时</td><td>每场最多1点</td><td>火力{EN['airf']}加进攻力（最多翻一倍）</td></tr>
<tr><td>防守</td><td>双方</td><td>被进攻时自动</td><td>剩下的点</td><td>同第7章：每点左1栏，每次最多2点（山地1点）；中方只在守胜利地点、要塞、三镇时用</td></tr></table>
<p class="mute">航空点在“支援分配”时发放，先扣封锁，再扣侦察和巡逻。点数不够时侦察、巡逻取消。</p>
<div class="two"><figure>{fig_air()}<figcaption>图　红色是日方侦察区，蓝色是中方志愿队巡逻区，各以中心格算3格。在巡逻区里轰炸会被拦截。</figcaption></figure><div>
<h3>苏联志愿队拦截</h3>
<p>本回合日机<b>第一次</b>在巡逻区中心3格内轰炸或近距支援时，志愿队起飞拦截一次，掷骰：</p>
<table class="kv"><tr><th>1—2</th><td>整批日机被击退</td></tr><tr><th>3—4</th><td>击退1架（1点）</td></tr><tr><th>5—6</th><td>没能拦住</td></tr></table>
<p>被击退的航空点作废，火力相应减少；减到打不动就没有效果。每回合只拦截一次。</p>
<p class="mute">史实：1938年苏联志愿航空队驻武汉、南昌，参加了4月29日、5月31日的武汉空战。</p></div></div>
<h3>日方突破</h3>
<div class="two"><div>{fig_break()}<p class="mute" style="text-align:center">实线：推进1格；虚线：突破再走1格。红色是中方控制区，不能进</p></div><div>
<p>日方进攻把守方赶出目标格、推进进去以后（第7章），推进的部队可以<b>再走1格</b>。这一格要：</p>
<ul><li>和目标格相邻，没有中方部队；</li><li>不在中方控制区（只能冲进缺口，不能贴着敌军走）；</li><li>不隔长江，堆叠放得下。</li></ul>
<p>断补给或被打乱的部队不能推进，也就不能突破。中方没有突破。</p>
</div></div>
</section>

<section class="pb">
<h2>中方调令</h2>
<p class="lead">中国军队兵多，但调动慢、派系多。经典版的调令除了激活部队，还能下反击令、破坏道路、编预备队，以及跨江调兵。调令数和以前一样（第1至4回合2张，第5回合起3张），在调令阶段领取。<b>没用完的留到本回合结束</b>，反击令和跨江调兵要在后面的阶段用；回合结束时作废。</p>
<table><tr><th>用途</th><th>什么时候</th><th>花费</th><th>效果</th></tr>
<tr><td>激活</td><td>调令阶段</td><td>1张（田家镇要塞、武汉卫戍2张；不在任何中方司令部3格内再+1）</td><td>同第12章</td></tr>
<tr><td>反击令</td><td>中方战斗阶段，进攻时勾选</td><td>1张</td><td>右移1栏（算普通修正，受右2栏上限）。参战部队下回合<b>疲惫</b>，不能进攻。若这一击打掉守方步数，这些部队本阶段可以<b>乘胜追击</b>再打一次：左移1栏，不用调令</td></tr>
<tr><td>破坏</td><td>调令阶段</td><td>1张</td><td>毁掉一处公路（见下）</td></tr>
<tr><td>预备队</td><td>调令阶段，每回合1支</td><td>1张</td><td>指定一支已激活、没动过、不在日军控制区的部队：本回合反应阶段可以用<b>全部移动力</b>，可以坐铁路（占运量），不占2支反应名额</td></tr>
<tr><td>跨江调兵</td><td>中方移动阶段（预备队在反应阶段）</td><td>每支1张</td><td>坐铁路经武汉过长江（陈诚·战区分属）</td></tr>
<tr><td>将领技能</td><td>调令阶段</td><td>薛岳“合围”、白崇禧“调集重兵”各1张</td><td>第19章</td></tr></table>
<h3>破坏道路</h3>
<table class="kv">
<tr><th>哪里</th><td>中方控制、没有日军的公路格，2格内有中方部队</td></tr>
<tr><th>效果</th><td>日军进入这一格不算公路（按地形花费），再多花2点移动力。不影响补给</td></tr>
<tr><th>数量</th><td>每回合最多{EN['demoTurn']}处，地图上同时最多{EN['demoMax']}处</td></tr>
<tr><th>修复</th><td>回合结束时有日军部队停在破坏格上：当回合修好。日军控制了这一格但没停在上面：下一回合结束时修好。东久迩宫可以立即修好一处</td></tr>
<tr><th>代价</th><td>破坏的是胜利地点（焦土）：日方+1分</td></tr></table>
<p class="mute">卡牌版没有破坏道路，也没有第一版规则里的“破路”。</p>
<div class="warn"><b>中方怎么过长江</b>　长江上没有桥，步行、反应、撤退都不能过江。中方部队只能在中方移动阶段<b>坐铁路经武汉过江</b>（平汉线—武汉轮渡—粤汉线），每支部队花1张调令，并占用铁路运量；铁路沿途不能经过日军部队和日军控制区。编成预备队的部队在反应阶段坐铁路也一样。日方靠江上运输过江（第5章）。</div>
<div class="sides"><div class="sc"><b>调令怎么花</b><ul>
<li>日军靠近3格会自动激活，调令先给离日军远、但守着要点的军。</li>
<li>留1张给反击令：打孤立的日军旅团时右移1栏，再追一刀。</li>
<li>破坏九江—德安、瑞昌—阳新这类主干公路，比破坏小路有用；焦土要扣分。</li></ul></div>
<div class="sj"><b>日方怎么应对</b><ul>
<li>主攻方向的破坏格派部队踩上去，当回合就修好。</li>
<li>疲惫的中方部队下回合不能进攻，是推进的好时机。</li>
<li>武汉附近的铁路一断，中方就过不了江。</li></ul></div></div>
</section>

<section class="pb">
<h2>将领与司令部</h2>
<p class="lead">经典版有11位将领。7位在地图上有<b>司令部算子</b>（日方冈村宁次、波田重一、东久迩宫，中方薛岳、张发奎、孙连仲、李品仙）；4位是场外长官（畑俊六、李宗仁、白崇禧、陈诚），不放算子，技能照样用。</p>
<div class="gallery">{''.join(f'<div>{ctr_svg([k])}</div>' for k in ['hq_okamura', 'hq_hatashige', 'hq_higashikuni', 'hq_xueyue', 'hq_zhangfakui', 'hq_sunlianzhong', 'hq_lipinxian'])}<div>{ctr_svg(['hq_off'])}<span>指挥失效</span></div></div>
<h3>司令部算子</h3>
<table class="kv">
<tr><th>性质</th><td>不占堆叠、没有步数、不能被攻击</td></tr>
<tr><th>跟随</th><td>跟着一支己方部队走（日方只跟本军部队）。每回合可以在己方移动阶段改跟3格内另一支部队一次</td></tr>
<tr><th>到任</th><td>开局在场：薛岳在德安、张发奎在九江、孙连仲在商城、李品仙在太湖附近，波田重一跟着波田支队。冈村宁次第4回合到任（第11军编成）；东久迩宫随第2军部队上图。军司令官到任之前，这个军全部算在指挥中（华中派遣军直辖）</td></tr>
<tr><th>指挥半径</th><td>{EN['hqR']}格（数到司令部所在格的距离）。在半径内的部队“在指挥中”</td></tr>
</table>
<div class="two"><div>{fig_cmd()}<p class="mute" style="text-align:center">冈村宁次的司令部：淡黄色3格内的部队在指挥中，右下角的波田支队在半径外</p></div><div>
<h3>在指挥中有什么用</h3>
<table class="kv"><tr><th>中方</th><td>激活一个不在任何中方司令部3格内的军，多花1张调令</td></tr>
<tr><th>日方</th><td>进攻时，参战部队至少一支在<b>本军</b>司令部3格内，才能用炮兵、航空、舰炮支援。炮击、轰炸的目标要在本军司令部4格内</td></tr></table>
<h3>失守与后撤</h3>
<p>敌军部队走进司令部所在格（同格没有己方部队）：司令部退到最近的己方部队，<b>本回合和下回合指挥失效</b>，半径内也不算在指挥中，技能也不能用。</p>
<p>跟着的部队被消灭或撤出：同格有友军就改跟它；否则转到3格内最近的友军，指挥不断；3格内没有友军才后撤并失效。</p>
</div></div>
<div class="two"><div>
<h3>技能</h3>
<p>每位将领有一项技能（第19章），<b>每回合限用1次</b>。地图上的将领要司令部在图上、没有失效才能用。</p>
<p>多数中方技能在调令阶段用；张发奎、孙连仲的技能在战斗中出现时使用；冈村宁次、东久迩宫的技能在本军移动或战斗阶段用。场外长官没有司令部，技能不受指挥半径和失守影响。</p></div>
<figure class="shot"><img src="img/ui_lead.jpg"><figcaption>图　数字版的“将领”页：技能、取舍、反制和史实</figcaption></figure></div>
</section>

<section class="pb">
<h2>将领一览</h2>
<h3>日方</h3>
<div class="lds">{''.join(leader_card(L) for L in LJ)}</div>
<h3>中方</h3>
<div class="lds">{''.join(leader_card(L) for L in LC)}</div>
<div class="note"><b>第五战区谁当家</b>　李宗仁的技能只在第1回合有用。第{EN['leaders'][9]['arrive']}至{EN['leaders'][9]['until']}回合李宗仁因病离职，由副参谋总长白崇禧代理，这段时间用白崇禧的技能；第{EN['leaders'][9]['until'] + 1}回合李宗仁回任。</div>
<div class="note"><b>弃守保全的细节</b>　陈诚下令后，三镇里的中方部队无视控制区撤到2格内的空格，三镇归日方（照常算胜利地点和武汉失守时间）。撤出的部队每3步给中方换回1分，最多3分。之后中方部队不能再开进三镇，打回来可以。全局只能用一次。</div>
</section>

<section>
<h2>战争迷雾</h2>
<p class="lead">真实的战场上，你只知道眼前的敌人。战争迷雾只改<b>谁看得见什么</b>，规则和掷骰都不变。两种版本都能用，开局时选：关、轻度、标准（数字版默认标准）。</p>
{fig_fog()}
<table><tr><th>档位</th><th>相邻1格</th><th>稍远</th><th>更远</th></tr>
<tr><td>关</td><td>正面</td><td>正面</td><td>正面</td></tr>
<tr><td>轻度</td><td>正面</td><td>背面</td><td>背面</td></tr>
<tr><td>标准</td><td>正面</td><td>背面：日方{EN['fogRange']['J']}格内，中方{EN['fogRange']['C']}格内（民众情报）</td><td>看不到</td></tr></table>
<div class="two"><div class="gallery" style="justify-content:center"><div>{ctr_svg(['fogC'])}<span>中方部队的背面</span></div><div>{ctr_svg(['fogJ'])}<span>日方部队的背面</span></div></div><div>
<p><b>正面</b>：番号、素质、兵力都看得到。<b>背面</b>：只知道那里有敌军，一格里有几支都显示成一个“敌军”标记。距离从你最近的一支地面部队算起。</p></div></div>
<ul>
<li>日方航空侦察区里的敌军直接翻到正面（第16章）。炮击、轰炸仍然要“看得见”。</li>
<li>标准档有<b>情报淡影</b>：看到过、后来走出视野的敌军，地图上留一个虚线框，写着最后见到的回合。</li>
<li>对方的运输、反应、激活、增援入场等记录不出现在你的战报里。战斗、炮击的结果双方都看得到。</li>
<li>同一台电脑轮流下时，换人前会出现交接页挡住地图；联机时服务器只把你看得见的东西发给你；观战者只看到双方彼此看到的。对局结束全部翻开。</li>
<li>电脑对手按全图计算，不受迷雾影响。</li>
<li>实体版很难隐藏算子，需要一名裁判或双方各一张地图，建议先关掉迷雾。</li>
</ul>
</section>


<section class="pb part">
<div class="part-in">
<div class="part-k">第三部</div>
<div class="part-t">卡牌版</div>
<div class="part-s">一副史实卡牌 · 部队特性与将领</div>
<div class="pstrow two2">{poster('Hatch')}{poster('Cover')}</div>
</div>
</section>

<section class="pb">
<h2>卡牌版规则</h2>
<p class="lead">卡牌版用第一部的全部规则，再加一副史实卡牌和部队特性。卡牌让双方都有“在关键时刻出手”的机会：中方在日军进攻时可以打出反应卡顽强抵抗，日方可以集中航空、舰队或毒气打开缺口。每张牌都写着它背后的史实。</p>
<h3>牌堆与手牌</h3>
<table class="kv">
<tr><th>牌堆</th><td>中方{NC}张、日方{NJ}张，各自洗匀，背面朝上</td></tr>
<tr><th>抽牌</th><td>每回合开始时双方各抽2张；第1回合抽3张</td></tr>
<tr><th>手牌上限</th><td>5张；日方6张（将领特性“畑俊六·统筹”）。到上限就不再抽</td></tr>
<tr><th>洗牌</th><td>牌堆抽完时，把自己的弃牌堆洗匀成新牌堆</td></tr>
<tr><th>保密</th><td>手牌不给对方看。用过的牌放进弃牌堆，正面朝上</td></tr>
</table>
<h3>四种牌</h3>
<div class="kinds">
<div class="k-att"><b>进攻卡</b><p>自己进攻时，在宣布支援时选用。每场战斗最多1张。</p></div>
<div class="k-def"><b>反应卡</b><p>对方进攻你、掷骰之前，可以打1张。数字版会停下来问你。</p></div>
<div class="k-any"><b>攻防卡</b><p>进攻或防守都能用，按当时的身份算。</p></div>
<div class="k-now"><b>事件卡</b><p>在自己的移动或战斗阶段直接打出（航空点分配之后）。“调兵遣将”只在中方调令阶段打。</p></div>
</div>
<h3>出牌的细节</h3>
<ul>
<li>牌上的条件（“守方在丘陵或山地时才能打”等）不满足就不能打。</li>
<li>卡牌的移栏<b>不受净右移2栏的上限</b>：先把地形、支援、特性等修正相加并封顶，再加上卡牌的移栏。</li>
<li>“多损1步”“少损1步”在查表之后调整损失；“支援作废”在算比例之前取消对应支援。</li>
<li><b>弃牌换航空</b>：任何一张牌都可以在航空点分配之后、自己的阶段里弃掉，换1个航空点，当回合有效。</li>
<li>【毒气】每用一次，日方胜利点−1。</li>
</ul>
<div class="ex"><b>例子　湖口再战</b>
<p>还是第7章的湖口之战（为简单起见不计部队特性）：基础4:1，普通修正合计右1，到5:1。日方再打进攻卡【舰队集中】（目标在长江沿岸，右2），卡牌移栏另算，到6:1（最右一栏）。中方手里有反应卡【长江布雷】：攻方有舰炮支援，可以打。舰炮作废，普通修正从右1变成0；卡牌合计右2左1，净右1。最后是<b>5:1</b>。</p></div>
<h3>部队特性与将领</h3>
<p>卡牌版里，一些部队和整条战线有<b>特性</b>（第24章），多数以当时的指挥官命名。特性自动生效，它的移栏算在普通修正里，受净右移2栏的上限。数字版点部队就能在部队卡下方看到它的特性。</p>
<h3>胜负</h3>
<p>卡牌版用第13章“卡牌版胜负线”；短剧本见第14章。其余计分与经典版相同，另加【毒气】的扣分。</p>
</section>

<section class="pb">
<h2>中方卡牌</h2>
<p class="mute">共{NC}张，“×2”表示同样的牌有2张。牌面左上角的颜色条：灰蓝＝中方。</p>
{card_grid('C')}
</section>

<section class="pb">
<h2>日方卡牌</h2>
<p class="mute">共{NJ}张。牌面左上角的颜色条：土黄＝日方。</p>
{card_grid('J')}
</section>

<section class="pb">
<h2>部队特性与将领</h2>
<p class="mute">这是卡牌版的将领特性（自动生效的修正）。经典版的将领、司令部和技能是另一套，见第18、19章。</p>
<h3>日方</h3>
<table class="tr"><tr><th>特性</th><th>效果</th><th>史实</th></tr>{trait_rows('J')}</table>
<h3>中方</h3>
<table class="tr"><tr><th>特性</th><th>效果</th><th>史实</th></tr>{trait_rows('C')}</table>
<p class="mute">同一场战斗里，中方的兵团将领特性（薛岳、张发奎、陈诚）只算一条：优先薛岳（丘陵、山地），其次张发奎（胜利点或要塞），再次陈诚。</p>
</section>


<section class="pb">
<h2>给新手的建议</h2>
<div class="sides"><div class="sj"><b>执日方</b>
<ul><li>先打马当、湖口。江段打通后，江上运输一次能把8步部队送到前线，补给也跟着上来。</li>
<li>凑够3:1以上再打。比例低时攻方损失大，日方每损失1步就扣1分。</li>
<li>重炮、工兵跟着主攻部队走，打要塞时工兵能抵消一半要塞修正。</li>
<li>别让旅团单独深入山地：被包围、断补给后很容易被吃掉，两个旅团都没了就算丢一个师团。</li>
<li>预备师团要扣分，等江北、南浔线需要加一把力时再调。</li></ul></div>
<div class="sc"><b>执中方</b>
<ul><li>要塞、城市、山地是你的盾，守在这些地方可以坚守，不用后退。</li>
<li>每回合两次反应很宝贵，用来补强日军马上要打的格。</li>
<li>调令先激活离日军近、又守着要点的部队；日军靠近3格以内会自动激活，不必浪费调令。</li>
<li>日军的单个旅团只有2步。找机会从几个方向围住它，右移加断补给，比例会很好看。</li>
<li>损失按每3步给日方1分，打不过就撤，把兵力留到田家镇和武汉外围。</li></ul></div></div>
<h3>经典版的窍门</h3>
<table class="kv">
<tr><th>先炮击后进攻</th><td>打乱让守军防御减半，同一个战斗阶段再用步兵进攻；炮兵每回合只能用一次，想清楚是炮击还是加进攻力</td></tr>
<tr><th>侦察开路</th><td>侦察区里不相邻的目标也能炮击、轰炸，迷雾下还能看清番号；冈村宁次的穿插也要靠它</td></tr>
<tr><th>司令部跟主攻</th><td>日方部队离本军司令部超过3格就没有炮兵和飞机，司令部要跟着主攻方向走，也别让它孤零零暴露</td></tr>
<tr><th>中方留调令</th><td>反击令、跨江调兵要在后面的阶段用，调令阶段别全花光</td></tr>
<tr><th>巡逻守要点</th><td>志愿队巡逻区放在日军最可能轰炸的地方：要塞、九江、田家镇</td></tr>
</table>
<h3>卡牌版的窍门</h3>
<table class="kv">
<tr><th>留一张反应卡</th><td>中方手里总留一张【坚守令】这类反应卡，等日方打要塞、九江这样的硬仗时再用</td></tr>
<tr><th>卡牌突破封顶</th><td>普通修正已经右2栏时，进攻卡的移栏照样生效，是日方打硬点的关键</td></tr>
<tr><th>没用的牌换航空</th><td>条件凑不齐的牌，弃掉换1个航空点；攻方每战只能用1点，多出来的留着防守</td></tr>
<tr><th>毒气要算账</th><td>右2栏很诱人，但每次−1分；只在拿下高分地点时用</td></tr>
</table>
<h3>常见的误会</h3>
<table class="kv">
<tr><th>控制区</th><td>1步的算子（日方支队、中方抽出的师）没有控制区，挡不住敌人</td></tr>
<tr><th>堆叠</th><td>是“3个算子并且8步”，两个条件都要满足；支援标记不算</td></tr>
<tr><th>反应</th><td>反应过的中方部队本回合不能进攻，回合结束也不能恢复临时步</td></tr>
<tr><th>临时损失</th><td>疾病造成的是临时损失，不算胜利点，休整可以恢复；战斗损失才是永久损失</td></tr>
<tr><th>控制</th><td>胜利地点按回合结束时谁控制计算：最后进入或经过的一方控制，没人守也算</td></tr>
</table>
</section>

<section class="pb">
<h2>术语表</h2>
<table class="gloss">
<tr><th>步</th><td>兵力单位。损失按步计</td><th>控制区</th><td>2步以上算子相邻的6格</td></tr>
<tr><th>栏 / 移栏</th><td>战斗结果表的列；修正让比例左右移动</td><th>净移栏</th><td>所有修正相加，右移最多2栏</td></tr>
<tr><th>永久损失</th><td>战斗、断补给造成，计入胜利点</td><th>临时损失</th><td>疾病造成，可以恢复</td></tr>
<tr><th>激活</th><td>中方部队可以行动的状态</td><th>调令</th><td>中方用来激活部队的点数</td></tr>
<tr><th>反应</th><td>日方移动后中方的3点补强移动</td><th>坚守</th><td>多损失步数换取不后退</td></tr>
<tr><th>阻塞线</th><td>长江上的要塞线，突破后打通江段</td><th>江段</th><td>长江的分段，打通后日方可用</td></tr>
<tr><th>江上运输</th><td>日方沿已打通江段运兵，每回合8步</td><th>登陆</th><td>运到中方控制的沿江格，当回合进攻左1</td></tr>
<tr><th>铁路运输</th><td>中方沿铁路运兵，每回合6步</td><th>封锁</th><td>日方用航空点减少中方铁路运量</td></tr>
<tr><th>补给源</th><td>补给线的终点：方框、港口、三镇等</td><th>断补给</th><td>找不到补给线；进攻左2</td></tr>
<tr><th>旅团</th><td>日方师团的一半，2步</td><th>抽师</th><td>中方军临时分出1步的师</td></tr>
<tr><th>守备</th><td>第116师团入场后只能在安庆附近，解除要扣分</td><th>突然胜利</th><td>回合结束时立即判定的胜负</td></tr>
<tr><th>经典版</th><td>第一部＋第二部规则的玩法</td><th>卡牌版</th><td>第一部＋第三部规则：卡牌和部队特性</td></tr>
<tr><th>火力 / 火力表</th><td>炮兵、舰炮、飞机的打击力，相加后查火力表</td><th>打乱</th><td>防御减半、不能移动，到自己下次移动结束</td></tr>
<tr><th>侦察区</th><td>日方花1个航空点标定的3格范围，算看得见</td><th>巡逻区</th><td>中方志愿队的3格范围，拦截日机一次</td></tr>
<tr><th>近距支援</th><td>每场进攻最多1点飞机，火力加进攻力</td><th>突破</th><td>日方推进后再走1格，进不在控制区的空格</td></tr>
<tr><th>反击令</th><td>中方进攻右1栏，参战部队下回合疲惫</td><th>乘胜追击</th><td>反击令打掉守方步数后再打一次，左1栏</td></tr>
<tr><th>破坏</th><td>中方用调令毁掉公路，日军多花2点</td><th>预备队</th><td>反应阶段全移动力、可坐火车的一支部队</td></tr>
<tr><th>司令部</th><td>将领的算子，指挥半径3格</td><th>在指挥中</th><td>在己方（日方为本军）司令部3格内</td></tr>
<tr><th>正面 / 背面</th><td>迷雾下看得到番号兵力 / 只知道有敌军</td><th>情报淡影</th><td>走出视野的敌军留下的虚线框</td></tr>
<tr><th>进攻卡 / 反应卡</th><td>进攻时用 / 被进攻时用的卡</td><th>事件卡</th><td>自己阶段直接打出的卡</td></tr>
<tr><th>弃牌换航空</th><td>任一张牌弃掉换1个航空点</td><th>特性</th><td>部队或将领自带的修正，卡牌版才有</td></tr>
</table>
</section>

<section>
<h2>设计笔记</h2>
<p>武汉会战是抗战中规模最大的会战之一，但在兵棋里很少被单独做成一款游戏。这个设计想抓住三件事：长江是日军的命脉，每打通一段江，日军的运输和补给就往上游延伸一截；中方兵力多但素质参差，派系复杂，调令和激活体现了指挥上的迟缓；时间对日方不利：疾病在8、9月最严重，武汉拿得越晚，日方得分越少，拖到第21回合还要倒扣。</p>
<p>胜利点的设计让双方都有取舍：日方要快，又不能伤亡太大；中方要拖，又不能把部队打光。平局区间故意很窄，两台电脑对打的平局率在一成左右，大多数对局都会分出胜负。</p>
<p>第2版加了卡牌版。经典版好推演，但试玩时大家觉得中方“只能等着挨打”，决策太少；卡牌给了防守方在对方回合出手的机会，也把马当布雷、万家岭、苏联志愿航空队这些史实故事带上了桌面。为了不让卡牌压过兵力和地形，普通修正封顶右2栏，只有卡牌能越过这条线，而且每战每方只有一张。</p>
<p>第3版把经典版做厚了。12月的真人对局里日方明显打不动，试玩的同学建议加上空军轰炸和炮兵。1938年日军的优势本来就在火力：重炮、海军和航空兵，所以第3版把它们统一成一张火力表，也给中方配上调令和将领，让防守方的应对有花样：反击、焦土、预备队，以及陈诚“弃守保全”这样的抉择。将领技能都取自史实，比如冈村宁次依靠空中侦察派第106师团穿插、薛岳在万家岭合围、张发奎在长江南岸反登陆，每一项也都有取舍和反制。战争迷雾里中方看得比日方远，是民众情报的缘故。经典版的胜负线目前按电脑对打定为暂定值，真人对局多了再调。</p>
<p>规则里有些地方为了好玩做了简化：中方的“军”通常包含2到3个师，游戏里按步数表示；日方师团在1938年多数是两旅团四联队的编制，所以默认分成两个旅团。部队数值、增援时间和部署位置都参考了公开的战史资料，数据缺口按合理推断补齐。</p>
</section>

<section class="pb">
<h2>数字版怎么玩</h2>
<p style="text-align:left">数字版是一个网页，电脑浏览器打开就能玩（手机也能看，但电脑上最舒服）。联机正式版地址：<b>wuhan1938.caojieyuan101.workers.dev</b>。</p>
<div class="two">{shot('ui_title', '图　标题画面：开始作战、设置、音效、规则速查、继续存档')}{shot('ui_scn', '图　选剧本：全役21回合，或马当—九江短剧本')}</div>
<h3>开一局</h3>
<table class="kv">
<tr><th>选剧本</th><td>武汉会战全役（21回合，约三小时）或马当—九江（10回合，约一小时）</td></tr>
<tr><th>选规则</th><td>经典版（含第二部的火力、调令、将领）或卡牌版（第1章）</td></tr>
<tr><th>战争迷雾</th><td>关、轻度、标准（第20章），默认标准</td></tr>
<tr><th>选对手</th><td><b>AI模式</b>：和电脑对打，可选执日方或中方、电脑风格稳健或积极。<b>对抗模式</b>：两个人对打，可新建联机对局（发房间码或邀请链接给对手，断线可重连，也能观战），或在同一台电脑上轮流下</td></tr>
<tr><th>设置</th><td>电脑速度、回合过场日历、每回合战报与号外、轮到你时自动移镜头；音效里可调总音量和炮声</td></tr>
</table>
<div class="two">{shot('ui_jres', '图　经典版第1回合，日方“预备与封锁”阶段：调预备、封锁铁路、选侦察区')}{shot('ui_cards', '图　卡牌版对局：底部是手牌，选中的部队列出能去的格和它的特性')}</div>
<h3>基本操作</h3>
<table class="kv">
<tr><th>地图</th><td>滚轮或双指缩放，拖动平移。“全图”看整个战场，缩小时每格显示一个色块（数字是总步数）</td></tr>
<tr><th>移动</th><td>点自己的部队，亮起的格都能去：黄色走过去，青色江上运输，紫色铁路。点目标格，或直接把算子拖过去</td></tr>
<tr><th>叠放</th><td>点叠在一起的算子，整叠横着摊开，再点要选的那个；鼠标停在上面会预先摊开</td></tr>
<tr><th>下一支</th><td>中方部队多，面板里有“还没动的部队”列表，按 N 跳到下一支</td></tr>
<tr><th>战斗</th><td>红色虚线框是能打的格。点目标，勾选参战部队、支援和进攻卡，面板显示最终比例；按住骰子摇一摇，松手掷出</td></tr>
<tr><th>扣步</th><td>一叠里有几个算子要损失时，会请你逐步点选扣哪个</td></tr>
<tr><th>出牌</th><td>点手牌看详情；事件卡点“打出”，任何牌都可以“换航空”。对方进攻你时，若有能用的反应卡，会弹出来问你</td></tr>
<tr><th>炮击</th><td>经典版战斗阶段，点看得见的敌军格，在“炮击 / 轰炸”里勾选炮兵、舰炮和飞机，看好火力栏再掷骰</td></tr>
<tr><th>侦察、巡逻</th><td>日方在“预备与封锁”阶段按“选侦察区”，中方在调令阶段按“选巡逻区”，再点地图上的中心格</td></tr>
<tr><th>调令与技能</th><td>中方调令阶段的面板里有激活、破坏、预备队和将领技能；反击令在进攻面板里勾选</td></tr>
<tr><th>撤销与结束</th><td>“撤销”取消本阶段刚做的移动；“结束阶段”进入下一阶段</td></tr>
<tr><th>查看</th><td>面板的页签：行动、格子、胜负（当前胜利点）、将领（经典版）、记录（全部战报）。“控制区”“补给”按钮在地图上显示范围；“速查”是游戏内的规则摘要</td></tr>
</table>
<h3>代入感</h3>
<div class="two">{shot('ui_alm', '图　回合过场：每回合翻一页日历，配当周史实战事')}{shot('ui_doss', '图　部队档案与阶段电令：点部队看它的来历和本局战历')}</div>
<p>每回合开始有<b>战报电报</b>，重大战果出<b>号外</b>；每个阶段上方是<b>阶段电令</b>（如“军事委员会：着各部即行进入阵地”）。地图放在木桌上，配题签、图例、比例尺（1格约10公里）。</p>
<div class="two">{shot('ui_end', '图　结局：胜负电报、计分和“本局对史实”，看你比历史快了还是慢了')}<div>
<p><b>结局</b>：按胜方配结局海报，电报写明各项得分，并把每个要地的失守日期和史实对照（晚几周、早几周）。</p>
<p><b>和电脑对打</b>：电脑执日方时会按史实路线分配目标、守住要地、凑够比例再打，节奏接近1938年的进程；执中方时会反应补强、守要塞和山地。</p>
<p><b>存档</b>：单机对局自动保存，标题画面“继续存档”接着打。</p>
</div></div>
<div class="end">— 规则书完 —</div>
</section>

<section class="pb quick">
<h2 class="nonum">速查</h2>
<div class="two">
<div><h3>回合顺序</h3>
<ol class="steps small"><li>回合开始：天气、江段、补给、疾病、增援</li><li>日方：预备与封锁 → 中方：调令 → 支援分配</li><li>日方第一军：移动 → 中方反应 → 战斗</li><li>日方第二军：移动 → 中方反应 → 战斗</li><li>中方：铁路与移动 → 战斗</li><li>回合结束：修路、恢复、补充、阻塞线、收尾</li></ol>
<h3>移动消耗</h3>
<table><tr><th></th><th>日</th><th>中</th></tr><tr><td>平原 / 公路</td><td>1</td><td>1</td></tr><tr><td>丘陵、湖沼</td><td>2</td><td>2</td></tr><tr><td>山地</td><td>3</td><td>2</td></tr><tr><td>过河 / 雨天离路进丘陵山地</td><td>+1</td><td>+1</td></tr><tr><td>离开敌方控制区第一格</td><td>+2</td><td>+2</td></tr></table>
<h3>胜负线</h3>
<table><tr><th></th><th>日大胜</th><th>日小胜</th><th>平局</th><th>中小胜</th><th>中大胜</th></tr>
<tr><td>经典版*</td><td>{BE3[0]}+</td><td>{BE3[1]}—{BE3[0]-1}</td><td>{BE3[2]}—{BE3[1]-1}</td><td>{BE3[3]}—{BE3[2]-1}</td><td>≤{BE3[3]-1}</td></tr>
<tr><td>卡牌版</td><td>{B[0]}+</td><td>{B[1]}—{B[0]-1}</td><td>{B[2]}—{B[1]-1}</td><td>{B[3]}—{B[2]-1}</td><td>≤{B[3]-1}</td></tr></table>
<p class="mute">*暂定值。日方{CAL['jdeadSudden']}个师团被灭 → 中方大胜；第{CAL.get('wuhanSudden', 15)}回合前拿下三镇 → 日方大胜。</p>
<h3>卡牌版</h3>
<table><tr><td>抽牌</td><td>每回合2张（第1回合3张），上限5（日6）</td></tr><tr><td>每战</td><td>攻方1张进攻卡，守方1张反应卡</td></tr><tr><td>卡牌移栏</td><td>不受右2栏上限</td></tr><tr><td>弃1张</td><td>换1个航空点</td></tr></table>
</div>
<div><h3>战斗结果表</h3>
{crt_html}
<h3>常用修正</h3>
<table class="mods"><tr><td>丘陵、湖沼、城市</td><td>左1</td><td>山地</td><td>左2</td></tr><tr><td>要塞</td><td>左2</td><td>隔河 / 登陆</td><td>左1</td></tr><tr><td>攻方断补给</td><td>左2</td><td>守方断补给</td><td>右2</td></tr><tr><td>3格以上 / 包围</td><td>右1</td><td>每项支援</td><td>右1</td></tr></table>
<p class="mute">净右移最多2栏。损失→撤退→推进。</p>
</div></div>
</section>

<section class="pb quick">
<h2 class="nonum">速查 · 经典版</h2>
<div class="two">
<div><h3>火力表</h3>
{fire_html}
<p class="mute">火力：重炮5（射程3）、野炮3（2）、中方炮兵团2（2）、舰炮{EN['navf']}、飞机每点{EN['airf']}。中方守要塞或城市左1，山地左1。目标要看得见：相邻或在侦察区。每门炮每回合一次：炮击，或加进攻力（最多翻倍）。</p>
<h3>打乱</h3>
<p class="mute">防御减半，不能移动、反应、坐车船，不能推进；到自己下一个移动阶段结束。</p>
<h3>航空点</h3>
<table><tr><td>封锁</td><td>日，0–2点，每点铁路−2步</td></tr><tr><td>侦察</td><td>日，1点，中心3格看得见</td></tr><tr><td>巡逻</td><td>中，1点，拦截一次：1–2全退 · 3–4退1架 · 5–6无效</td></tr><tr><td>轰炸</td><td>每点火力{EN['airf']}，查火力表</td></tr><tr><td>近距支援</td><td>每场最多1点，火力加进攻力</td></tr><tr><td>防守</td><td>每点左1，最多2点（山地1）</td></tr></table>
<h3>突破</h3>
<p class="mute">日方推进后再走1格：相邻、没有敌军、不在中方控制区。</p>
</div>
<div><h3>中方调令</h3>
<table><tr><td>激活</td><td>1张（第3、9组2张；司令部半径外+1）</td></tr><tr><td>反击令</td><td>1张：右1，下回合疲惫；打掉步数可追击一次（左1）</td></tr><tr><td>破坏</td><td>1张：日军不算公路、+2点；每回合{EN['demoTurn']}处，最多{EN['demoMax']}处；得分城日+1</td></tr><tr><td>预备队</td><td>1张：反应阶段全移动力、可坐火车、不占名额</td></tr><tr><td>跨江</td><td>每支1张，只能坐铁路经武汉</td></tr></table>
<p class="mute">没用完的调令留到回合结束。</p>
<h3>将领（每回合1次）</h3>
<table class="small">{''.join(f'<tr><td>{esc(L.get("short") or L["name"])}</td><td>{esc(L["skill"])}</td></tr>' for L in EN['leaders'])}</table>
<p class="mute">司令部半径3格。日方半径外进攻无炮兵、航空、舰炮；炮击目标在本军司令部4格内。司令部所在格失守：后撤，到下回合结束失效。</p>
</div></div>
</section>

'''

CSS = '''
@font-face{font-family:"RS";font-weight:400;src:url("fonts/f4.ttf")}
@font-face{font-family:"RS";font-weight:600;src:url("fonts/f5.ttf")}
@font-face{font-family:"RS";font-weight:900;src:url("fonts/f6.ttf")}
@font-face{font-family:"RH";font-weight:400;src:url("fonts/f2.ttf")}
@font-face{font-family:"RH";font-weight:700;src:url("fonts/f3.ttf")}
@font-face{font-family:"BN";font-weight:500;src:url("fonts/f0.ttf")}
@font-face{font-family:"BN";font-weight:700;src:url("fonts/f1.ttf")}
@page{size:A4;margin:17mm 16mm 18mm;background:#f3ecd8}
*{box-sizing:border-box}
html{background:#f3ecd8}
body{margin:0;font-family:"RS",serif;font-size:9.4pt;line-height:1.62;color:#24201a;counter-reset:ch}
h1,h2,h3,.lg,.vp,.ft,.tw{font-family:"RS",serif;font-weight:900}
figcaption{font-family:"RS",serif}
table{font-family:"RH",sans-serif}
th{font-weight:700}
section{margin-top:9mm}
section.pb{break-before:page;margin-top:0}
section.cover{margin-top:0;break-before:auto;height:297mm;width:210mm;position:relative;overflow:hidden;background:#191816}
.cv-desk{position:absolute;inset:0;background:radial-gradient(ellipse at 38% 45%,#2b2924 0%,#191816 70%)}
.cv-print{position:absolute;left:16mm;top:24mm;width:118mm;padding:3.2mm;background:#efe6cf;box-shadow:0 3mm 8mm rgba(0,0,0,.6);transform:rotate(-1.2deg)}
.cv-print img{display:block;width:100%}
.cv-side{position:absolute;left:146mm;right:12mm;top:30mm;bottom:22mm;color:#e9dfc6}
.cv-k{font-family:"RS";font-size:11pt;letter-spacing:4pt;color:#c2a25a}
.cv-t{font-family:"RS";font-weight:900;font-size:40pt;line-height:1.2;writing-mode:vertical-rl;letter-spacing:10pt;margin:8mm 0 0 2mm;height:72mm}
.cv-line{width:30mm;border-top:.5mm solid #b3261e;margin:6mm 0}
.cv-what{font-family:"RS";font-weight:600;font-size:15pt;line-height:1.6;letter-spacing:3pt}
.cv-meta{font-family:"RS";font-size:10pt;line-height:1.8;color:#b9ad92;margin-top:6mm}
.cv-ctr{margin-top:10mm}
.cv-ctr svg{filter:drop-shadow(0 1mm 1mm rgba(0,0,0,.6))}
.cv-foot{position:absolute;bottom:0;left:0;font-family:"RS";font-size:9pt;line-height:1.7;color:#8f866f;letter-spacing:1pt}
h2{font-size:22pt;margin:0 0 5mm;padding-bottom:2mm;border-bottom:.5mm solid #3a2f1c;position:relative;letter-spacing:2pt}
h2:not(.nonum){counter-increment:ch}
h2:not(.nonum)::before{content:counter(ch);font-family:"BN";font-weight:700;display:inline-block;min-width:10mm;height:10mm;line-height:10mm;margin-right:4mm;text-align:center;background:#9a2a17;color:#fff4d6;font-size:15pt;border-radius:1mm;vertical-align:3pt}
h2::after{content:"";position:absolute;left:0;right:0;bottom:-1.6mm;border-bottom:.2mm solid #3a2f1c}
h3{font-size:13pt;margin:5mm 0 2mm;color:#3a2f1c;break-after:avoid}
h3::before{content:"";display:inline-block;width:1.2mm;height:4mm;background:#9a2a17;margin-right:2mm;vertical-align:-.6mm}
p{margin:0 0 2.4mm;text-align:justify}
.lead{font-size:10.6pt;line-height:1.75;color:#3a2f1c}
.mute{color:#6b5d3e;font-size:8.6pt}
table{width:100%;border-collapse:collapse;margin:1.5mm 0 3mm;font-size:8.8pt;break-inside:avoid;background:#fbf6e8}
th,td{border:.25mm solid #b8a77d;padding:1.2mm 2mm;text-align:left;vertical-align:top}
th{background:#e4d6ae;font-weight:700;color:#2b1d00}
table.kv th{width:22mm;white-space:nowrap}
table.small{font-size:7.4pt}table.small td,table.small th{padding:.8mm 1.2mm}
table.crt td,table.crt th{text-align:center;padding:1mm .8mm;font-size:8.2pt}
table.crt tr th:first-child{width:8mm}
table.mods td:nth-child(2n){width:12mm;text-align:center;font-weight:700;color:#9a2a17}
table.vp td.n{width:8mm;text-align:center;font-weight:700;font-size:11pt}
table.vp td:first-child{width:34mm;font-weight:700}
ul,ol{margin:0 0 2.6mm;padding-left:6mm}li{margin-bottom:1mm}
ol.steps{counter-reset:s;list-style:none;padding-left:0}
ol.steps li{counter-increment:s;position:relative;padding-left:8mm}
ol.steps li::before{content:counter(s);position:absolute;left:0;top:.4mm;width:5.4mm;height:5.4mm;border-radius:50%;background:#3a2f1c;color:#fff4d6;font-size:8pt;text-align:center;line-height:5.4mm}
figure{margin:2mm 0 4mm;break-inside:avoid}
figure.full svg.map{display:block;border:.4mm solid #3a2f1c;box-shadow:0 1mm 2mm rgba(0,0,0,.25)}
figcaption{font-size:9pt;color:#5a4c30;margin-top:1.5mm;text-align:center}
svg.map{background:#e4d8b4}
svg.map .vp{fill:#9a2a17;font-weight:700;paint-order:stroke;stroke:#fff8e6;stroke-width:2.2}
svg.map .ft{fill:#2b2a26;paint-order:stroke;stroke:#fff8e6;stroke-width:2}
svg.map .tw{fill:#3a2f1c;paint-order:stroke;stroke:#fff8e6;stroke-width:1.8}
svg text{font-family:"RS",serif;font-weight:600}
.terr{display:flex;gap:4mm;margin:1mm 0 2mm}
.terr>div{text-align:center;font-size:8.6pt}.terr svg{width:20mm;height:20mm;display:block}
.gallery{display:flex;gap:5mm;align-items:flex-end;margin:1mm 0 3mm;flex-wrap:wrap}
.gallery>div{text-align:center;font-size:8pt;color:#5a4c30}.gallery span{display:block;margin-top:1mm}
.gallery svg{display:block;margin:0 auto}
.flow{display:flex;flex-direction:column;gap:2mm;margin:3mm 0}
.flow .ph{display:grid;grid-template-columns:34mm 1fr;border:.3mm solid #8a7a55;border-radius:1.2mm;overflow:hidden;background:#fbf6e8}
.flow .ph b{font-family:"RS";font-size:11pt;padding:3mm;color:#fff4d6;display:flex;align-items:center}
.flow .ph span{padding:3mm 4mm;line-height:1.9}
.flow .b b{background:#5d5442}.flow .j b{background:#a8823a}.flow .c b{background:#4f6c87}
.flow em{font-style:normal;background:#f1d98e;padding:.3mm 1.5mm;border-radius:.8mm}
.flow em.c{background:#c9d8ef}
.note,.warn,.ex,.scen{padding:3mm 4mm;margin:3mm 0;border-radius:1mm;break-inside:avoid}
.note{background:#e9dfc2;border-left:1.4mm solid #6b5d3e}
.warn{background:#fbf3e6;border:.35mm solid #b3261e}
.warn b,.note b,.ex>b{font-family:"RS";font-size:10.5pt}
.ex{background:#e6dcc0;border:.25mm solid #a8956a}
.ex svg.map{width:100%;border:.3mm solid #3a2f1c}
.scen{background:#ece2c6;border:.4mm double #6b5d3e;margin-top:6mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:5mm;align-items:start}
svg.hx{width:100%}
.split{display:flex;flex-direction:column;gap:3mm;margin:2mm 0 3mm}
.split>div{display:flex;align-items:center;gap:4mm;background:#fbf6e8;border:.25mm solid #b8a77d;border-radius:1mm;padding:2mm 3mm}
.sp-t{width:48mm;font-family:"RS";font-size:10.5pt}
.arr{font-size:16pt;color:#9a2a17}
.sp-n{font-size:9pt;color:#5a4c30}
.bands{display:grid;grid-template-columns:repeat(5,1fr);margin:3mm 0 4mm;text-align:center;font-size:8.6pt;break-inside:avoid}
.bands>div{padding:2.5mm 1mm;color:#fff}.bands b{font-family:"RS";font-size:11.5pt}
.cb2{background:#2f4a63}.cb1{background:#6f8aa3}.dr{background:#8a7f68}.jb1{background:#c2a25a}.jb2{background:#86642a}
.toc ol{font-family:"RS";font-size:14pt;line-height:2.15;columns:2;column-gap:12mm;padding-left:10mm;margin:6mm 0 10mm}
.toc li::marker{color:#9a2a17;font-weight:700}
.legend{break-inside:avoid;display:grid;grid-template-columns:1fr 1fr;gap:1.4mm 6mm;margin:1mm 0 3mm;font-size:8.6pt}
.legend>div{display:flex;align-items:center;gap:3mm}.legend svg{width:16mm;height:8mm;flex:none}
.sides{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin:4mm 0}
.sides>div{border-radius:1.2mm;padding:3mm 4mm;break-inside:avoid}
.sides b{font-family:"RS";font-size:12pt;display:block;margin-bottom:1.5mm}
.sj{background:#f1e6c4;border-top:1.6mm solid #b08d3e}.sc{background:#dde4ea;border-top:1.6mm solid #4f6c87}
.sides ul{padding-left:4.5mm;margin:0}.sides p{margin:0}
.tl{display:grid;grid-template-columns:repeat(5,1fr);gap:1.5mm;margin:2mm 0 4mm}
.tl>div{background:#fbf6e8;border:.25mm solid #b8a77d;border-left:1.2mm solid #9a2a17;padding:1.5mm 2mm;font-size:8pt;line-height:1.35}
.tl b{font-family:"RS";font-size:10.5pt;color:#9a2a17;margin-right:1.5mm}.tl i{font-style:normal;color:#6b5d3e;font-size:7.5pt}.tl span{display:block}
table.gloss th{width:20mm;background:#e4d6ae}
.quick table{font-size:8pt}.quick table.crt td,.quick table.crt th{font-size:7.2pt;padding:.6mm .4mm}
ol.steps.small li{font-size:8.8pt}
svg .num{font-family:"RH";paint-order:stroke;stroke:#fff8e6;stroke-width:1.6}
.end{text-align:center;font-family:"RS";color:#6b5d3e;margin-top:10mm;letter-spacing:4pt}

.toc2{display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-top:4mm}
.toc2 ol{font-family:"RS";font-weight:600;font-size:12.5pt;line-height:2;padding-left:9mm;margin:1mm 0 4mm}
.toc2 li::marker{color:#9a2a17;font-family:"BN";font-weight:700}
.tp{font-family:"RS";font-size:12pt;color:#9a2a17;letter-spacing:2pt;border-bottom:.3mm solid #b8a77d;padding-bottom:1mm;margin-top:2mm}
.pstrow{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;margin:5mm 0 2mm}
.pstrow.two2{grid-template-columns:1fr 1fr;gap:6mm;width:52%;margin-left:auto;margin-right:auto}
figure.pst{margin:0;break-inside:avoid}
figure.pst img{display:block;width:100%;box-shadow:0 .8mm 2mm rgba(0,0,0,.35);border:.2mm solid #6b5d3e}
figure.pst figcaption{font-size:8pt}
figure.pst.fr{float:right;width:44mm;margin:1mm 0 3mm 6mm}
figure.shot{margin:2mm 0 3mm;break-inside:avoid}
figure.shot img{display:block;width:100%;border:.3mm solid #3a2f1c;box-shadow:0 .8mm 2mm rgba(0,0,0,.3)}
figure.shot figcaption{font-size:8.2pt;text-align:left}
table.vers th:first-child{width:22mm}
table.tr td:first-child{width:30mm;white-space:nowrap}table.tr td:nth-child(3){width:58mm;font-size:8pt}
.kinds{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:2mm 0 4mm}
.kinds>div{background:#fbf6e8;border:.25mm solid #b8a77d;border-top:1.4mm solid #5d5442;padding:2mm 2.5mm;font-size:8.6pt;line-height:1.5}
.kinds b{font-family:"RS";font-weight:900;font-size:11pt;display:block;margin-bottom:1mm}
.kinds .k-att{border-top-color:#9a2a17}.kinds .k-def{border-top-color:#4f6c87}.kinds .k-any{border-top-color:#86642a}
.kinds p{margin:0}
.gcs{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}
.gc{background:#f6f1e3;border:.3mm solid #8c836c;border-radius:1.2mm;padding:0 3mm 2.6mm;position:relative;break-inside:avoid;box-shadow:0 .6mm 1.4mm rgba(0,0,0,.25);display:flex;flex-direction:column;min-height:46mm}
.gc::before{content:"";display:block;height:2.2mm;margin:0 -3mm 2mm;border-radius:1.2mm 1.2mm 0 0;background:#6f8aa3}
.gc.J::before{background:#a8823a}
.gc-t{display:flex;justify-content:space-between;font-family:"RH";font-size:7.6pt;color:#6b6350}
.gc-t i{font-style:normal;font-family:"BN";font-weight:700;font-size:10pt;color:#3a2f1c}
.gc.w-def .gc-t span,.gc.w-any .gc-t span{color:#8a2a20}
.gc-n{font-family:"RS";font-weight:900;font-size:15pt;line-height:1.25;margin:.6mm 0 1.6mm;color:#1d1b16}
.gc-x{font-family:"RH";font-size:8.8pt;line-height:1.5;color:#24201a}
.gc-w{font-family:"RH";font-size:7.4pt;color:#8a2a20;margin-top:1mm}
.gc-h{margin-top:auto;padding-top:2mm;border-top:.2mm dashed #b8a77d;font-family:"RS";font-size:7.8pt;line-height:1.5;color:#5d5442}
section.part{height:263mm;display:flex;align-items:center;justify-content:center;text-align:center}
.part-k{font-family:"RS";font-size:14pt;letter-spacing:6pt;color:#9a2a17}
.part-t{font-family:"RS";font-weight:900;font-size:48pt;letter-spacing:12pt;margin:4mm 0 2mm;padding-left:12pt}
.part-s{font-family:"RS";font-size:12pt;color:#5d5442;letter-spacing:2pt;margin-bottom:8mm}
section.part .pstrow.two2{width:120mm}
table.parts th:first-child,table.parts td:first-child{width:58%}
.flow i.k{font-style:normal;font-family:"RH";font-size:7pt;color:#9a2a17;border:.2mm solid #c9877a;border-radius:.8mm;padding:0 1mm;margin-left:1mm;white-space:nowrap}
p i.k{font-style:normal;font-family:"RH";font-size:7pt;color:#9a2a17;border:.2mm solid #c9877a;border-radius:.8mm;padding:0 1mm}
h3 i.tmp{font-style:normal;font-family:"RH";font-size:8pt;font-weight:700;color:#fff4d6;background:#9a2a17;border-radius:.8mm;padding:.2mm 1.4mm;margin-left:2mm;vertical-align:1.5pt}
.prow{display:flex;justify-content:center;gap:3mm;margin:6mm 0 5mm}
.prow img{width:19mm;height:22.8mm;border:.3mm solid #6b5d3e;box-shadow:0 .6mm 1.4mm rgba(0,0,0,.3);background:#f6f1e3}
.hqrow{display:flex;justify-content:center;margin:2mm 0}
table.fire td,table.fire th{text-align:center;padding:1mm .6mm;font-size:8.2pt}
table.fire tr th:first-child{width:8mm}
table.fire td.fd{background:#f1e2b6;color:#6b4a10;font-weight:700}
table.fire td.fl{background:#e9b7a6;color:#7a1d10;font-weight:700}
.quick table.fire td,.quick table.fire th{font-size:7.2pt;padding:.6mm .3mm}
svg .lbl{paint-order:stroke;stroke:#fff8e6;stroke-width:1.8;font-weight:900}
.fog3{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin:2mm 0 3mm}
.fog3>div{text-align:center;background:#fbf6e8;border:.25mm solid #b8a77d;border-radius:1mm;padding:2mm}
.fog3 b{display:block;font-family:"RS";font-weight:900;font-size:11pt;margin-top:1mm}.fog3 span{font-size:7.8pt;color:#5a4c30}
.lds{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;margin:2mm 0 3mm}
.ld{display:flex;gap:3mm;background:#fbf6e8;border:.25mm solid #b8a77d;border-left:1.4mm solid #4f6c87;border-radius:1mm;padding:2.5mm;break-inside:avoid}
.ld.J{border-left-color:#a8823a}
.ld img{width:20mm;height:24mm;flex:none;border:.25mm solid #8c836c;background:#f6f1e3}
.ld-n{font-family:"RS";font-weight:900;font-size:12pt;line-height:1.2}.ld-n i{font-style:normal;font-family:"RH";font-weight:400;font-size:7.4pt;color:#6b5d3e;margin-left:1.5mm}
.ld-p{font-family:"RH";font-size:7.4pt;color:#5a4c30;margin:.4mm 0 1mm}
.ld-s{font-family:"RS";font-weight:900;font-size:9.6pt;color:#9a2a17}
.ld-x{font-family:"RH";font-size:8pt;line-height:1.5;margin:.4mm 0 1mm}
.ld-h{font-size:7.4pt;line-height:1.5;color:#5d5442;border-top:.2mm dashed #b8a77d;padding-top:1mm}
'''

doc = f'<!DOCTYPE html><html lang="zh"><head><meta charset="utf-8"><title>武汉会战1938 · 规则书</title><style>{CSS}</style></head><body>{DEFS}{body}</body></html>'
open(os.path.join(OUT, 'rulebook.html'), 'w').write(doc)
FD = os.environ.get('RB_FONTS', '/tmp/rbfonts'); os.makedirs(os.path.join(OUT, 'fonts'), exist_ok=True)
# 字体按全书用到的字做子集：小文件，打印时不会退成 Type 3 字形
from fontTools import subset as _ss
_txt = ''.join(sorted(set(html.unescape(doc)) | set(chr(c) for c in range(32, 127)) | set('，。、；：？！“”‘’（）《》【】—…·０１２３４５６７８９＋－×÷≤≥→←')))
for i in range(7):
    f = f'f{i}.ttf'
    if not os.path.exists(os.path.join(FD, f)):
        continue
    o = _ss.Options(); o.layout_features = ['*']; o.name_IDs = ['*']; o.notdef_outline = True
    ft = _ss.load_font(os.path.join(FD, f), o); sub = _ss.Subsetter(o); sub.populate(text=_txt); sub.subset(ft)
    _ss.save_font(ft, os.path.join(OUT, 'fonts', f), o)
print('ok', os.path.join(OUT, 'rulebook.html'))
