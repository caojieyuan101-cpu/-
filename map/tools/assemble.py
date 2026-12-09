import math, pickle, sys, re
sys.path.insert(0, '.')
from geo import *
exec(open('render.py').read().split('# ---------- label placement')[0])
labels = pickle.load(open('labels.pkl', 'rb'))
pieces, ids_used = pickle.load(open('pieces.pkl', 'rb'))
def T_(id_, x, y, txt, size=11, fill='ink', anchor='start', weight=None, italic=False):
    assert id_ not in ids_used, id_
    ids_used.add(id_)
    a = f" textAnchor='{anchor}'" if anchor != 'start' else ''
    w = f" fontWeight='{weight}'" if weight else ''
    it = " fontStyle='italic'" if italic else ''
    return f"<text data-claude-text-id='{id_}' x='{f(x)}' y='{f(y)}' fontSize='{size}'{a}{w}{it} fill={{{fill}}}>{txt}</text>"
PY = {'信阳':'xinyang','武胜关':'wushengguan','广水':'guangshui','孝感':'xiaogan','黄陂':'huangpi','麻城':'macheng','罗山':'luoshan','潢川':'huangchuan','固始':'gushi','富金山':'fujinshan','商城':'shangcheng','叶家集':'yejiaji','沙窝':'shawo','六安':'luan','霍山':'huoshan','合肥':'hefei','舒城':'shucheng','桐城':'tongcheng','安庆':'anqing','潜山':'qianshan','太湖':'taihu','宿松':'susong','黄梅':'huangmei','广济':'guangji','武穴':'wuxue','田家镇':'tianjiazhen','富池口':'fuchikou','蕲春':'qichun','浠水':'xishui','黄冈':'huanggang','鄂城':'echeng','大冶':'daye','阳新':'yangxin','咸宁':'xianning','瑞昌':'ruichang','九江':'jiujiang','湖口':'hukou','彭泽':'pengze','马当':'madang','星子':'xingzi','马回岭':'mahuiling','德安':'dean','万家岭':'wanjialing','永修':'yongxiu','武宁':'wuning','南昌':'nanchang','蒲圻':'puqi','辛潭铺':'xintanpu','新洲':'xinzhou'}
lab = ["<g data-claude-anchor='town-labels'>"]
for n, (x, y, anc, size) in labels.items():
    lab.append(T_(f'town-{PY[n]}', x, y, n, size, 'ink', anc, '600' if size > 12 else None))
hx_, hy_ = hc(towns['汉阳'][0])
lab.append(T_('town-wuhan', hx_ - 12, hy_ + 4, '武汉三镇', 13, 'accent', 'end', '600'))
lab.append('</g>')
def L(lon, lat): return P((lon - LON0) * KX, (LAT0 - lat) * KY)
feat = [('dabieshan','大别山',115.75,31.08,15,'middle'),('mufushan','幕阜山',114.55,29.33,14,'middle'),('jiulingshan','九岭山',114.95,28.86,13,'middle'),
        ('lushan','庐山',115.91,29.585,11,'end'),('poyanghu','鄱阳湖',116.42,29.02,13,'middle'),('longganhu','龙感湖',116.22,29.90,10.5,'middle'),
        ('liangzihu','梁子湖',114.60,30.06,10.5,'middle'),('changjiang-2','长江',113.98,30.12,11.5,'middle'),
        ('hanshui','汉水',113.88,30.80,10.5,'middle'),('pihe','淠河',116.62,32.08,10.5,'start'),('shihe','史河',115.86,32.30,10.5,'start'),
        ('huanghe','潢河',114.98,31.90,10.5,'end'),('xiushui','修水',114.80,29.08,10.5,'middle'),('boyanghe','博阳河',115.98,29.22,10.5,'middle'),
        ('fushui','富水',114.85,29.64,10.5,'middle')]
fl = ["<g data-claude-anchor='feature-labels'>"]
for i_, t, lon, lat, size, anc in feat:
    x, y = L(lon, lat)
    fl.append(T_(i_, x, y, t, size, 'water' if size <= 11.5 and i_ not in ('lushan',) and not i_.endswith('shan') else 'quiet', anc, None, True))
fl.append('</g>')
# segment numbers along the Yangtze
seg = [('seg-1','江段1',117.12,30.68),('seg-2','江段2',116.42,29.79),('seg-3','江段3',115.86,29.79),('seg-4','江段4',115.03,30.16),('seg-5','江段5',114.62,30.78)]
sg = ["<g data-claude-anchor='river-segments'>"]
for i_, t, lon, lat in seg:
    x, y = L(lon, lat); sg.append(T_(i_, x, y, t, 10.5, 'water', 'middle', '600'))
sg.append('</g>')
# off-map arrows
offmap = [('A',113.98,32.35,0,-1),('B',116.10,32.35,0,-1),('C',117.39,31.70,1,0),('D',117.39,30.76,1,0),('E',116.35,28.52,0,1),('F',113.75,29.62,-1,0),('G',113.75,30.68,-1,0)]
om = ["<g data-claude-anchor='off-map'>"]
for k, lon, lat, dx, dy in offmap:
    x, y = L(lon, lat); x -= dx * 12; y -= dy * 12
    om.append(f"<circle cx='{f(x)}' cy='{f(y)}' r='8' fill='none' stroke={{ink}} strokeWidth='1.25'/>")
    om.append(T_(f'off-{k.lower()}', x, y + 4, k, 11, 'ink', 'middle', '600'))
om.append('</g>')
# legend
LY = OY + MAP_H + 36
lg = ["<g data-claude-anchor='legend'>"]
def hexsw(x, y, fillv, op, stroke='grid', sw='0.75'):
    pts = ' '.join(f'{f(x + 7 * math.cos(math.radians(a)))},{f(y + 7 * math.sin(math.radians(a)))}' for a in range(0, 360, 60))
    return f"<polygon points='{pts}' fill={{{fillv}}} fillOpacity='{op}' stroke={{{stroke}}} strokeWidth='{sw}'/>"
c1, c2, c3 = 40, 268, 516; step = 19
lg.append(T_('leg-terrain', c1, LY, '地形（格内）', 12, 'ink', weight='600'))
lg.append(T_('leg-lines', c2, LY, '线状要素', 12, 'ink', weight='600'))
lg.append(T_('leg-points', c3, LY, '要点', 12, 'ink', weight='600'))
ter = [('plain','平原',"'none'",0),('hill','丘陵','relief',0.13),('mountain','山地','relief',0.34),('marsh','湖沼（水网、沼泽）','water',0.16),('water','水域（湖泊）','water',0.42)]
for i, (k, t, fv, op) in enumerate(ter):
    y = LY + 20 + i * step
    fill = fv if fv.startswith("'") else fv
    if fv.startswith("'"):
        pts = ' '.join(f'{f(c1 + 8 + 7 * math.cos(math.radians(a)))},{f(y - 4 + 7 * math.sin(math.radians(a)))}' for a in range(0, 360, 60))
        lg.append(f"<polygon points='{pts}' fill='none' stroke={{axis}} strokeWidth='0.75'/>")
    else:
        lg.append(hexsw(c1 + 8, y - 4, fv, op, 'axis'))
    lg.append(T_(f'leg-{k}', c1 + 24, y, t, 11.5))
lines = [('yangtze','长江（沿格边）',"stroke={water} strokeWidth='3.4'"),('river','河流（沿格边）',"stroke={water} strokeWidth='1.4'"),
         ('rail','铁路',"stroke={ink} strokeWidth='2'"),('rail-broken','已破坏铁路（南浔、淮南）',"stroke={ink} strokeWidth='2' strokeDasharray='5 3'"),
         ('road','公路（史料所载路线）',"stroke={road} strokeWidth='1.6'"),('blocking','江中阻塞线',None)]
for i, (k, t, st) in enumerate(lines):
    y = LY + 20 + i * step
    if st: lg.append(f"<line x1='{c2}' y1='{f(y-4)}' x2='{c2+22}' y2='{f(y-4)}' {st}/>")
    else:
        lg.append(f"<line x1='{c2}' y1='{f(y-4)}' x2='{c2+22}' y2='{f(y-4)}' stroke={{water}} strokeWidth='3.4'/>")
        lg.append(f"<line x1='{c2+11}' y1='{f(y-11)}' x2='{c2+11}' y2='{f(y+3)}' stroke={{ink}} strokeWidth='3.2' strokeLinecap='round'/>")
    lg.append(T_(f'leg-{k}', c2 + 30, y, t, 11.5))
pts_ = [('wuhan','武汉三镇（主目标）'),('vp','胜利点候选格'),('city','城市'),('town','城镇'),('fortress','要塞'),('pass','隘口、山地阵地')]
for i, (k, t) in enumerate(pts_):
    y = LY + 20 + i * step; x = c3 + 8; yy = y - 4
    if k == 'wuhan': lg.append(hexsw(x, yy, 'accent', 0.22, 'accent', '2'))
    elif k == 'vp': lg.append(f"<polygon points='{' '.join(f'{f(x + 7 * math.cos(math.radians(a)))},{f(yy + 7 * math.sin(math.radians(a)))}' for a in range(0, 360, 60))}' fill='none' stroke={{ink}} strokeWidth='1.6'/>")
    elif k == 'city': lg.append(f"<circle cx='{x}' cy='{f(yy)}' r='4' fill={{ink}}/>")
    elif k == 'town': lg.append(f"<circle cx='{x}' cy='{f(yy)}' r='2.6' fill={{ink}}/>")
    elif k == 'fortress': lg.append(f"<rect x='{f(x-3.5)}' y='{f(yy-3.5)}' width='7' height='7' fill={{ink}}/>")
    else: lg.append(f"<path d='M{f(x)} {f(yy-4.5)}L{f(x+4.5)} {f(yy+3.5)}L{f(x-4.5)} {f(yy+3.5)}Z' fill={{ink}}/>")
    lg.append(T_(f'leg-{k}', c3 + 24, y, t, 11.5))
OY2 = LY + 20 + 6 * step + 14
lg.append(T_('leg-offmap', c1, OY2, '地图外方框（地图边缘的字母）', 12, 'ink', weight='600'))
offt = [('a','A  平汉线北段：中方后方'),('b','B  黄泛区：地图北面，不可通行'),('c','C  合肥以东：日军后方'),('d','D  长江下游：日军舰队与补给'),
        ('e','E  南昌以南：中方后方'),('f','F  粤汉线南段：岳阳、长沙方向'),('g','G  汉水以西：宜昌方向')]
for i, (k, t) in enumerate(offt):
    col = i % 2; row = i // 2
    lg.append(T_(f'leg-off-{k}', c1 + col * 340, OY2 + 20 + row * step, t, 11.5))
lg.append('</g>')
H = int(OY2 + 20 + 3 * step + 22)
body = ''.join(pieces) + ''.join(sg) + ''.join(lab) + ''.join(fl) + ''.join(om) + ''.join(lg)
title = '日军四条进攻走廊被大别山、长江、庐山和鄱阳湖隔开'
module = ("export default () => { const s = 1.95, ox = 40, oy = 76, R = 5.7735, D = 10, CW = 8.6603; "
  "const ink = 'var(--cds-text-primary)', quiet = 'var(--cds-text-secondary)', grid = 'var(--cds-chart-grid)', axis = 'var(--cds-chart-axis)', "
  "water = 'var(--cds-chart-categorical-1)', relief = 'var(--cds-text-secondary)', road = 'var(--cds-chart-status-warning)', accent = 'var(--cds-chart-status-critical)'; "
  f"const T = '{T}'; "
  "const hx = (c, r) => { const cx = ox + s * (R + c * CW), cy = oy + s * (D / 2 + r * D + (c % 2 ? D / 2 : 0)); return [0, 60, 120, 180, 240, 300].map(a => `${(cx + s * R * Math.cos(a * Math.PI / 180)).toFixed(1)},${(cy + s * R * Math.sin(a * Math.PI / 180)).toFixed(1)}`).join(' '); }; "
  f"return <svg viewBox='0 0 760 {H}' role='img' aria-label='{title}' fontSize='11'>{body}</svg>; }};")
open('module.jsx', 'w').write(module)
# ---- preview svg
col = {'ink': '#222', 'quiet': '#666', 'grid': '#c9c9c9', 'axis': '#888', 'water': '#2f74d0', 'relief': '#6b5e4a', 'road': '#d4880f', 'accent': '#d03030'}
sv = body
hexes = []
for i in range(1680):
    c, r = divmod(i, 42); t = T[i]
    cx, cy = OX + S * (R + c * CW), OY + S * (D / 2 + r * D + (D / 2 if c % 2 else 0))
    pts = ' '.join(f'{cx + S * R * math.cos(math.radians(a)):.1f},{cy + S * R * math.sin(math.radians(a)):.1f}' for a in range(0, 360, 60))
    fill = 'none' if t == 'p' else (col['water'] if t in 'ws' else col['relief'])
    op = {'w': 0.42, 's': 0.16, 'm': 0.34, 'h': 0.13, 'p': 0}[t]
    hexes.append(f'<polygon points="{pts}" fill="{fill}" fill-opacity="{op}" stroke="{col["grid"]}" stroke-width="0.5"/>')
sv = re.sub(r"\{Array\.from.*?\}\)\}", ''.join(hexes), sv, count=1, flags=re.S)
for k, v in col.items(): sv = sv.replace('{' + k + '}', f'"{v}"')
for a, b in [('strokeWidth', 'stroke-width'), ('fillOpacity', 'fill-opacity'), ('textAnchor', 'text-anchor'), ('fontSize', 'font-size'), ('fontWeight', 'font-weight'), ('fontStyle', 'font-style'), ('strokeDasharray', 'stroke-dasharray'), ('strokeLinejoin', 'stroke-linejoin'), ('strokeLinecap', 'stroke-linecap')]:
    sv = sv.replace(a + '=', b + '=')
html = f"<html><body style='margin:0;background:#fff;font-family:Noto Sans CJK SC, sans-serif'><svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 760 {H}' width='760' height='{H}' font-size='11'>{sv}</svg></body></html>"
open('preview.html', 'w').write(html)
print('H', H, 'module bytes', len(module))
