"""生成纸面原型的地图（SVG，单位毫米）。

数据全部来自第4步的地图草图 map/hexmap-widget.jsx：地形字符串、河流、长江、
公路、铁路、城镇和地名。本脚本只换比例尺、加格号和游戏用的标注。
用法：python3 make_map.py  →  ../build/map.svg
"""
import math, re, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(HERE, '..', 'build')
os.makedirs(OUT, exist_ok=True)

SRC = open(os.path.join(ROOT, 'map', 'hexmap-widget.jsx'), encoding='utf-8').read()

# ---- 比例尺 ----
HEX_MM = 16.0                      # 六角格对边距离（毫米），配 13 毫米算子
UNIT = HEX_MM / 10.0               # 第4步几何里 1 单位 = D/10
WS, WOX, WOY = 1.95, 40, 76        # 草图的像素比例和原点
K = UNIT / WS                      # 草图像素 → 毫米
R = 10 / math.sqrt(3); D = 10; CW = 1.5 * R
NC, NR = 40, 42
MARGIN_L, MARGIN_T = 11.0, 30.0    # 地图区左、上边距（留给格号和方框）
MAP_W = (R * 2 + (NC - 1) * CW) * UNIT
MAP_H = (D * NR + D / 2) * UNIT
SHEET_W = MARGIN_L + MAP_W + 11
SHEET_H = MARGIN_T + MAP_H + 80    # 下方留图例

PAINTED = True                     # 手绘风格底图；False 回到平涂色块
INK = '#1f1f1f'; QUIET = '#6b6b6b'; WATER = '#2f78b7' if not PAINTED else '#2a6fa8'; ROAD = '#c0392b' if not PAINTED else '#8a2c17'
TERRAIN = {  # 填色（图例也用）
    'p': '#ffffff', 'h': '#efe3c8', 'm': '#cfb48a', 's': '#d7ece6', 'w': '#9cc7e8'} if not PAINTED else {
    'p': '#cfe0a4', 'h': '#e3e2aa', 'm': '#c99a65', 's': '#9fc7b0', 'w': '#86b9d8'}
TERRAIN_NAME = {'p': '平原', 'h': '丘陵', 'm': '山地', 's': '湖沼', 'w': '水域'}

T = SRC[SRC.find("const T = '") + 11:][:NC * NR]
assert len(T) == NC * NR and set(T) <= set('phmsw')


def hex_center(c, r):  # c, r 从 0 起
    return (MARGIN_L + (R + c * CW) * UNIT,
            MARGIN_T + (D / 2 + r * D + (D / 2 if c % 2 else 0)) * UNIT)


def hex_points(c, r):
    x, y = hex_center(c, r); rr = R * UNIT
    return ' '.join('%.2f,%.2f' % (x + rr * math.cos(math.radians(a)),
                                   y + rr * math.sin(math.radians(a)))
                    for a in range(0, 360, 60))


def hid(code):  # '0619' → (5, 18)
    return int(code[:2]) - 1, int(code[2:]) - 1


def group(anchor):
    i = SRC.find("data-claude-anchor='%s'" % anchor)
    i = SRC.rfind('<g', 0, i)
    depth, j = 0, i
    while True:
        a = SRC.find('<g', j + 1); b = SRC.find('</g>', j + 1)
        if a != -1 and a < b: depth += 1; j = a
        else:
            if depth == 0: return SRC[SRC.find('>', i) + 1:b]
            depth -= 1; j = b


def jsx2svg(x):
    x = x.replace('{ink}', '"%s"' % INK).replace('{quiet}', '"%s"' % QUIET)
    x = x.replace('{water}', '"%s"' % WATER).replace('{road}', '"%s"' % ROAD).replace('{accent}', '"#c0392b"')
    x = re.sub(r" data-claude-text-id='[^']*'", '', x)
    for a, b in [('strokeWidth', 'stroke-width'), ('strokeLinejoin', 'stroke-linejoin'),
                 ('strokeLinecap', 'stroke-linecap'), ('strokeDasharray', 'stroke-dasharray'),
                 ('fillOpacity', 'fill-opacity'), ('fontSize', 'font-size'),
                 ('fontWeight', 'font-weight'), ('textAnchor', 'text-anchor'),
                 ('fontStyle', 'font-style')]:
        x = x.replace(a + '=', b + '=')
    return x


def strip_attr(x, name):
    return re.sub(r" %s='[^']*'" % name, '', x)


def widget_layer(inner, **attrs):
    a = ' '.join("%s='%s'" % (k.replace('_', '-'), v) for k, v in attrs.items())
    return ("<g transform='translate(%.3f %.3f) scale(%.5f) translate(%d %d)' %s>%s</g>"
            % (MARGIN_L, MARGIN_T, K, -WOX, -WOY, a, inner))


def px(mm):  # 毫米 → 草图像素（用在草图图层里）
    return '%.3f' % (mm / K)


# ---- 游戏数据（第6、8、9步） ----
VP = {'0619': ('汉口', 4), '0721': ('武昌', 3), '0620': ('汉阳', 2), '0402': ('信阳', 3),
      '2441': ('南昌', 3), '2530': ('九江', 2), '1927': ('田家镇', 2), '3721': ('安庆', 2),
      '3226': ('马当', 1), '2829': ('湖口', 1)}
FORTRESS = {'3226': '马当', '2829': '湖口', '1927': '田家镇', '1928': '富池口', '1322': '黄鄂'}
CITY_STACK = ['0619', '0620', '0721', '2530', '2441', '0402', '3721', '3906']  # 第6步列名的城市
# 阻塞线（草图像素坐标）：马当、田家镇、黄鄂取自第4步；湖口按第6步补画在湖口格北边的江面上
BLOCK = [((584, 599), (577, 587), '马当'), ((346, 609), (353, 596), '田家镇'),
         ((256, 492), (263, 479), '黄鄂'), ((507.5, 624), (507.5, 640), '湖口')]
OFFMAP = {  # 方框位置（草图像素，取自第4步的方框字母）与说明
    'A': ((83, 88), '平汉线北段·中方后方'), 'B': ((480, 88), '黄泛区·不可通行'),
    'C': ((709, 217), '合肥以东·日方后方'), 'D': ((709, 420), '长江下游·日方舰队与补给'),
    'E': ((526, 892), '南昌以南·中方后方'), 'F': ((52, 666), '粤汉线南段·中方后方'),
    'G': ((52, 437), '汉水以西·中方后方')}


def build(digital=False):
    """digital=True：电子版用的作战参谋地图风格。纸色底、格号变淡，地名、图例和标题不印（由网页按缩放另画）。"""
    o = []
    o.append("<svg xmlns='http://www.w3.org/2000/svg' width='%.1fmm' height='%.1fmm' "
             "viewBox='0 0 %.2f %.2f' font-family='WenQuanYi Zen Hei, Noto Sans CJK SC, sans-serif'>"
             % (SHEET_W, SHEET_H, SHEET_W, SHEET_H))
    o.append("<rect width='100%%' height='100%%' fill='%s'/>" % ('#e4d8b4' if digital else 'white'))
    if digital:   # 图廓：外粗内细两道墨线
        o.append("<rect x='%.2f' y='%.2f' width='%.2f' height='%.2f' fill='none' stroke='#2b2a26' stroke-width='1.2'/>" % (MARGIN_L - 6, MARGIN_T - 8, MAP_W + 12, MAP_H + 16))
        o.append("<rect x='%.2f' y='%.2f' width='%.2f' height='%.2f' fill='none' stroke='#2b2a26' stroke-width='0.35'/>" % (MARGIN_L - 1.2, MARGIN_T - 1.2, MAP_W + 2.4, MAP_H + 2.4))
    # 地形：手绘风格底图（paint_terrain.py 生成），嵌进 SVG，再叠格网
    tj = os.path.join(OUT, 'terrain_staff.jpg' if digital else 'terrain.jpg')
    if PAINTED and os.path.exists(tj):
        import base64
        b64 = base64.b64encode(open(tj, 'rb').read()).decode()
        o.append("<rect x='%.2f' y='%.2f' width='%.2f' height='%.2f' fill='#cfe0a4'/>" % (MARGIN_L, MARGIN_T, MAP_W, MAP_H))
        o.append("<image x='%.2f' y='%.2f' width='%.2f' height='%.2f' preserveAspectRatio='none' href='data:image/jpeg;base64,%s'/>"
                 % (MARGIN_L, MARGIN_T, MAP_W, MAP_H, b64))
        o.append("<g fill='none' stroke='#2e3b2c' stroke-opacity='%s' stroke-width='0.16'>" % ('0.22' if digital else '0.32'))
        for c in range(NC):
            for r in range(NR):
                o.append("<polygon points='%s'/>" % hex_points(c, r))
        o.append('</g>')
    else:
        o.append("<g stroke='#8a8a8a' stroke-width='0.18'>")
        for c in range(NC):
            for r in range(NR):
                o.append("<polygon points='%s' fill='%s'/>" % (hex_points(c, r), TERRAIN[T[c * NR + r]]))
        o.append('</g>')
    # 城市格加宽边（堆叠+2）
    o.append("<g fill='none' stroke='%s' stroke-width='0.5' stroke-dasharray='1.2 0.8'>" % INK)
    for h in CITY_STACK:
        o.append("<polygon points='%s'/>" % hex_points(*hid(h)))
    o.append('</g>')
    # 河流、长江、公路、铁路（草图图层）
    o.append(widget_layer(strip_attr(jsx2svg(group('rivers')), 'stroke-width'),
                          fill='none', stroke=WATER, stroke_width=px(0.7), stroke_linejoin='round'))
    y = strip_attr(jsx2svg(group('yangtze')), 'stroke-width')
    o.append(widget_layer(y, stroke_width=px(1.8)))
    roads = strip_attr(jsx2svg(group('roads')), 'stroke-width')
    if PAINTED:   # 公路下面垫一道浅色衬边，在彩色底图上看得清
        o.append(widget_layer(strip_attr(roads, 'stroke'), fill='none', stroke='#f6f0d6', stroke_opacity='0.85',
                              stroke_width=px(1.25), stroke_linejoin='round', stroke_linecap='round'))
    o.append(widget_layer(roads, fill='none', stroke=ROAD, stroke_width=px(0.6), stroke_linejoin='round'))
    rail = jsx2svg(group('rail')).replace("stroke-dasharray='5 3'", "stroke-dasharray='%s %s'" % (px(1.6), px(1.0)))
    o.append(widget_layer(strip_attr(rail, 'stroke-width'), fill='none', stroke=INK,
                          stroke_width=px(0.75), stroke_linejoin='round'))
    # 阻塞线
    bl = ''.join("<line x1='%s' y1='%s' x2='%s' y2='%s'/>" % (a[0], a[1], b[0], b[1]) for a, b, _ in BLOCK)
    if not digital: o.append(widget_layer(bl, stroke=INK, stroke_width=px(1.3), stroke_linecap='round'))  # 电子版由网页画（带突破状态）
    # 城镇点
    towns = jsx2svg(group('towns'))
    towns = re.sub(r"<rect [^>]*/>", '', towns)          # 要塞方块由下面统一画
    if digital:   # 电子版：城镇点缩小成白心墨圈，免得在空格里像一团黑斑
        towns = re.sub(r"<circle cx='([\d.]+)' cy='([\d.]+)' r='([\d.]+)' fill=\"#1f1f1f\"/>",
                       lambda m: "<circle cx='%s' cy='%s' r='%.2f' fill='#f4eedd' stroke='#24201a' stroke-width='0.8'/>" % (m.group(1), m.group(2), float(m.group(3)) * 0.42), towns)
    o.append(widget_layer(towns))
    # 要塞
    for h, name in ({} if digital else FORTRESS).items():   # 电子版要塞、胜利地点由网页画
        x, yy = hex_center(*hid(h)); s = 2.6
        o.append("<g><rect x='%.2f' y='%.2f' width='%.2f' height='%.2f' "
                 "fill='%s'/><rect x='%.2f' y='%.2f' width='%.2f' height='%.2f' fill='white'/></g>"
                 % (x + 3.0, yy - 1.3, s, s, INK, x + 3.6, yy - 0.7, s - 1.2, s - 1.2))
    # 胜利地点
    for h, (name, v) in ({} if digital else VP).items():
        c, r = hid(h); x, yy = hex_center(c, r)
        o.append("<polygon points='%s' fill='none' stroke='%s' stroke-width='0.9'/>"
                 % (hex_points(c, r), '#b03a2e' if h in ('0619', '0620', '0721') else INK))
        o.append("<circle cx='%.2f' cy='%.2f' r='2.1' fill='#b03a2e'/><text x='%.2f' y='%.2f' "
                 "font-size='2.6' font-weight='700' fill='white' text-anchor='middle'>%d</text>"
                 % (x - 4.2, yy + 3.6, x - 4.2, yy + 4.5, v))
    # 地名
    lab = '' if digital else jsx2svg(group('town-labels'))
    lab = re.sub(r"font-size='([0-9.]+)'", lambda m: "font-size='%s'" % px(3.0 if float(m.group(1)) >= 12 else 2.5), lab)
    if lab: o.append(widget_layer(lab, paint_order='stroke', stroke='#fbf8e6', stroke_width=px(0.8 if PAINTED else 0.6)))
    feat = jsx2svg(group('feature-labels'))
    feat = re.sub(r"font-size='[0-9.]+'", "font-size='%s'" % px(4.5), feat)
    if not digital: o.append(widget_layer(feat, fill_opacity='0.75'))   # 电子版：山名水名由网页按缩放另画
    seg = jsx2svg(group('river-segments'))
    seg = re.sub(r"font-size='[0-9.]+'", "font-size='%s'" % px(3.0), seg)
    if not digital: o.append(widget_layer(seg, paint_order='stroke', stroke='white', stroke_width=px(0.7)))
    # 格号（每格上方）
    if not digital:   # 电子版：格号由网页在放大时另画
        o.append("<g font-size='1.55' fill='%s' text-anchor='middle'>" % ('#3b4536' if PAINTED else '#555'))
        for c in range(NC):
            for r in range(NR):
                x, yy = hex_center(c, r)
                o.append("<text x='%.2f' y='%.2f'>%02d%02d</text>" % (x, yy - 5.3, c + 1, r + 1))
        o.append('</g>')
    # 列号、行号
    o.append("<g font-size='3' fill='%s' text-anchor='middle'>" % QUIET)
    for c in range(NC):
        x, _ = hex_center(c, 0)
        o.append("<text x='%.2f' y='%.2f'>%02d</text>" % (x, MARGIN_T - 3, c + 1))
        o.append("<text x='%.2f' y='%.2f'>%02d</text>" % (x, MARGIN_T + MAP_H + 5, c + 1))
    for r in range(NR):
        _, yy = hex_center(0, r)
        o.append("<text x='%.2f' y='%.2f' text-anchor='end'>%02d</text>" % (MARGIN_L - 3, yy + 1, r + 1))
        _, yy = hex_center(NC - 1, r)
        o.append("<text x='%.2f' y='%.2f' text-anchor='start'>%02d</text>" % (MARGIN_L + MAP_W + 3, yy + 1, r + 1))
    o.append('</g>')
    # 地图外方框：地图边缘的字母，方框本身在辅助卡上
    for k, ((wx, wy), desc) in OFFMAP.items():
        x = MARGIN_L + (wx - WOX) * K; yy = MARGIN_T + (wy - WOY) * K
        o.append("<circle cx='%.2f' cy='%.2f' r='3.6' fill='white' stroke='%s' stroke-width='0.6'/>"
                 "<text x='%.2f' y='%.2f' font-size='4' font-weight='700' fill='%s' text-anchor='middle'>%s</text>"
                 % (x, yy, INK, x, yy + 1.45, INK, k))
    if digital:
        o.append('</svg>')
        return '\n'.join(o)
    # 标题与图例
    o.append("<text x='%.1f' y='12' font-size='8' font-weight='700' fill='%s'>武汉会战 1938 · 地图（纸面原型）</text>" % (MARGIN_L, INK))
    o.append("<text x='%.1f' y='19' font-size='3.2' fill='%s'>40列×42行，1格=10公里，1回合=1周。格号四位：前两位列（从西往东），后两位行（从北往南）。</text>" % (MARGIN_L, QUIET))
    ly = MARGIN_T + MAP_H + 14
    o.append("<g font-size='3' fill='%s'>" % INK)
    x0 = MARGIN_L
    o.append("<text x='%.1f' y='%.1f' font-weight='700' font-size='3.6'>地形（移动消耗 日/中，战斗修正）</text>" % (x0, ly))
    rows = [('p', '平原 1/1'), ('h', '丘陵 2/2，左1'), ('m', '山地 3/2，左2'), ('s', '湖沼 2/2，左1'), ('w', '水域 不能进入')]
    for i, (t, txt) in enumerate(rows):
        yy = ly + 6 + i * 7
        o.append("<rect x='%.1f' y='%.1f' width='8' height='5' fill='%s' stroke='#8a8a8a' stroke-width='0.2'/>" % (x0, yy - 4, TERRAIN[t]))
        o.append("<text x='%.1f' y='%.1f'>%s</text>" % (x0 + 10, yy, txt))
    x1 = MARGIN_L + 120
    o.append("<text x='%.1f' y='%.1f' font-weight='700' font-size='3.6'>线状要素</text>" % (x1, ly))
    lines = [("stroke='%s' stroke-width='1.8'" % WATER, '长江（沿格边，地面部队不能渡过）'),
             ("stroke='%s' stroke-width='0.7'" % WATER, '河流（沿格边，跨过+1，公路过桥不加）'),
             ("stroke='%s' stroke-width='0.6'" % ROAD, '公路（沿路每格1点）'),
             ("stroke='%s' stroke-width='0.75'" % INK, '铁路（只限中方）'),
             ("stroke='%s' stroke-width='0.75' stroke-dasharray='1.6 1'" % INK, '已破坏铁路（不能用）')]
    for i, (st, txt) in enumerate(lines):
        yy = ly + 6 + i * 7
        o.append("<line x1='%.1f' y1='%.1f' x2='%.1f' y2='%.1f' %s/>" % (x1, yy - 1.5, x1 + 10, yy - 1.5, st))
        o.append("<text x='%.1f' y='%.1f'>%s</text>" % (x1 + 13, yy, txt))
    x2 = MARGIN_L + 270
    o.append("<text x='%.1f' y='%.1f' font-weight='700' font-size='3.6'>要点</text>" % (x2, ly))
    pts = ["<circle cx='%.1f' cy='%.1f' r='2.1' fill='#b03a2e'/>", "<rect x='%.1f' y='%.1f' width='2.6' height='2.6' fill='%s'/>",
           "<polygon points='%s' fill='none' stroke='%s' stroke-width='0.5' stroke-dasharray='1.2 0.8'/>",
           "<line x1='%.1f' y1='%.1f' x2='%.1f' y2='%.1f' stroke='%s' stroke-width='1.3'/>"]
    items = ['红圈数字：胜利地点及分值（第8步，共23分）', '方块：要塞（守方左2，可坚守）', '虚线框：城市格（左1，堆叠+2步）',
             '江中短线：阻塞线（马当、湖口、田家镇、黄鄂）', '红框：武汉三镇']
    for i, txt in enumerate(items):
        yy = ly + 6 + i * 7; cx = x2 + 4
        if i == 0: o.append(pts[0] % (cx, yy - 1.3))
        elif i == 1: o.append(pts[1] % (cx - 1.3, yy - 2.6, INK))
        elif i == 2:
            hp = ' '.join('%.2f,%.2f' % (cx + 3 * math.cos(math.radians(a)), yy - 1.3 + 3 * math.sin(math.radians(a))) for a in range(0, 360, 60))
            o.append(pts[2] % (hp, INK))
        elif i == 3: o.append(pts[3] % (cx, yy - 3.5, cx, yy + 0.8, INK))
        else:
            hp = ' '.join('%.2f,%.2f' % (cx + 3 * math.cos(math.radians(a)), yy - 1.3 + 3 * math.sin(math.radians(a))) for a in range(0, 360, 60))
            o.append("<polygon points='%s' fill='none' stroke='#b03a2e' stroke-width='0.9'/>" % hp)
        o.append("<text x='%.1f' y='%.1f'>%s</text>" % (x2 + 10, yy, txt))
    o.append("<text x='%.1f' y='%.1f' fill='%s'>江段：第1段（地图东缘至马当）开局已打通；突破一道阻塞线后再扫雷一整回合，下一回合开始时上游一段打通。</text>"
             % (MARGIN_L, ly + 46, QUIET))
    o.append("<text x='%.1f' y='%.1f' fill='%s'>黄鄂要塞格1322、湖口阻塞线的位置是本步按第4步地图补定的（设计假定）。</text>" % (MARGIN_L, ly + 51, QUIET))
    if PAINTED:
        o.append("<text x='%.1f' y='%.1f' fill='%s'>底图里的树林、田块、街区和山地内部的高低层只是美术（树林取自美国陆军1:25万地图的林地），不影响规则；规则地形看格子的底色和等高线：浅黄绿圈＝丘陵，深棕描边以内＝山地。</text>"
                 % (MARGIN_L, ly + 61, QUIET))
    o.append("<text x='%.1f' y='%.1f' fill='%s'>地图外方框（地图边缘的圆圈字母，方框在辅助卡上）：%s</text>"
             % (MARGIN_L, ly + 56, QUIET, '；'.join('%s %s' % (k, d.replace('·', '，')) for k, (_, d) in OFFMAP.items())))
    o.append('</g></svg>')
    return '\n'.join(o)


if __name__ == '__main__':
    svg = build()
    open(os.path.join(OUT, 'map.svg'), 'w', encoding='utf-8').write(svg)
    print('map.svg  %.0f × %.0f mm' % (SHEET_W, SHEET_H))
