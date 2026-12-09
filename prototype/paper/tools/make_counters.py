"""生成算子和标记（HTML，A4，每个13毫米），打印后沿线剪开。
用法：python3 make_counters.py → ../build/counters.html"""
import os, re
from units import JAPAN, CHINA, CHINA_REINF, VALUES, FACTION_COLOR, check

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build')
SZ = 13  # 毫米
COLS, ROWS = 14, 20

CSS = """
@page { size: A4; margin: 8mm 7mm; }
body { margin:0; font-family: 'WenQuanYi Zen Hei', 'Noto Sans CJK SC', sans-serif; }
.page { page-break-after: always; }
h2 { font-size: 4mm; margin: 0 0 1.5mm 0; }
.grid { display:grid; grid-template-columns: repeat(%d, %dmm); grid-auto-rows: %dmm; }
.c { position:relative; box-sizing:border-box; border:0.15mm solid #777; overflow:hidden; }
.sz { position:absolute; top:0.4mm; left:0.6mm; font-size:1.7mm; font-weight:700; letter-spacing:-0.1mm; }
.q { position:absolute; top:0.3mm; right:0.6mm; font-size:2mm; font-weight:700; }
.nm { position:absolute; top:2.5mm; left:0; right:0; text-align:center; font-weight:700; white-space:nowrap; }
.af { position:absolute; top:5.9mm; left:0; right:0; text-align:center; font-size:1.55mm; white-space:nowrap; }
.pip { position:absolute; top:8.1mm; left:0; right:0; text-align:center; line-height:0; }
.pip i { display:inline-block; width:1.1mm; height:1.1mm; border-radius:50%%; background:#222; margin:0 0.25mm; }
.v { position:absolute; bottom:0.3mm; left:0; right:0; text-align:center; font-size:2.3mm; font-weight:700; }
.stripe { position:absolute; left:0; top:0; bottom:0; width:1.3mm; }
.mk { display:flex; align-items:center; justify-content:center; text-align:center; font-weight:700; line-height:1.15; }
.note { font-size:2.8mm; color:#444; margin:1.5mm 0 2.5mm; }
""" % (COLS, SZ, SZ)

JP_BG = {'甲': '#e9d79a', '乙': '#f3e8c2'}
CN_BG = {'甲': '#b9cde6', '乙': '#d3e0ef', '丙': '#e9eff7'}


def short(name):
    return name.replace('第', '')


def unit(name, steps, q, side, aff, corner='', size=None, fs=None):
    a, d, m = VALUES[(side, q)]
    bg = (JP_BG if side == '日' else CN_BG)[q]
    size = size or ('XX' if side == '日' else 'XXX')
    nm = short(name)
    fs = fs or (2.9 if len(nm) <= 4 else 2.4 if len(nm) <= 5 else 1.9)
    stripe = ''
    if side == '中':
        stripe = "<div class='stripe' style='background:%s'></div>" % FACTION_COLOR[aff[1]]
        aff = aff[0]
    pips = '<i></i>' * steps
    c = ("<div class='c' style='background:%s'>%s<div class='sz'>%s</div><div class='q'>%s</div>"
         "<div class='nm' style='font-size:%.1fmm'>%s</div><div class='af'>%s</div>"
         "<div class='pip'>%s</div><div class='v'>%d-%d-%d</div>%s</div>"
         % (bg, stripe, size, q, fs, nm, aff, pips, a, d, m, corner))
    return c


def marker(text, bg='#fff', fg='#111', fs=2.4, border='#777'):
    return ("<div class='c mk' style='background:%s;color:%s;font-size:%.1fmm;border-color:%s'>%s</div>"
            % (bg, fg, fs, border, text))


def blank():
    return "<div class='c' style='border-color:#ddd'></div>"


def sheet(title, note, cells):
    out = []
    per = COLS * ROWS
    for i in range(0, len(cells), per):
        chunk = cells[i:i + per]
        chunk += [blank()] * ((-len(chunk)) % COLS)
        out.append("<div class='page'><h2>%s</h2><div class='note'>%s</div><div class='grid'>%s</div></div>"
                   % (title, note, ''.join(chunk)))
    return ''.join(out)


def build():
    check()
    # ---- 日方 ----
    jp = []
    for n, s, q, army, entry in JAPAN:
        corner = ''
        if not entry.startswith('开局'):
            m = re.match(r'第([0-9–]+)回合(起)?', entry)
            tag = 'T' + m.group(1) + ('+' if m.group(2) else '')
            corner = "<div style='position:absolute;top:7.7mm;right:0.4mm;font-size:1.4mm;color:#8b1a1a;font-weight:700'>%s</div>" % tag
        aff = army if army != '预备' else '预备'
        jp.append(unit(n, s, q, '日', aff, corner, size='XX' if '支队' not in n else 'X', fs=2.2 if len(short(n)) > 5 else None))
    # 拆分用的空白算子（第5步：旅团2步、联队支队1步）
    for q, k in (('甲', 8), ('乙', 4)):
        for _ in range(k):
            jp.append(unit('____旅团', 2, q, '日', '拆分', size='X', fs=1.9))
    for q, k in (('甲', 8), ('乙', 4)):
        for _ in range(k):
            jp.append(unit('____支队', 1, q, '日', '拆分', size='III', fs=1.9))
    # ---- 中方 ----
    cn = []
    for n, s, q, f, g in CHINA:
        aff = ('组%d·%s' % (g, f) if g else CHINA_REINF[n].split(' ')[0].replace('回合', '') + '·' + f, f)
        cn.append(unit(n, s, q, '中', aff))
    for q, k in (('甲', 4), ('乙', 10), ('丙', 4)):
        for _ in range(k):
            cn.append(unit('____师', 1, q, '中', ('抽出的师', '其他'), size='XX', fs=1.9))
    # ---- 标记 ----
    mk = []
    mk += [marker('未激活', '#9a9a9a', '#fff', 2.6)] * 32
    mk += [marker('重炮', '#e9d79a', fs=2.8)] * 4
    mk += [marker('战车', '#e9d79a', fs=2.8)] * 2
    mk += [marker('工兵', '#e9d79a', fs=2.8)] * 2
    mk += [marker('舰队', '#e9d79a', fs=2.8)] * 2
    mk += [marker('116<br>守备', '#e9d79a', fs=2.2)]
    mk += [marker('日方<br>控制', '#f6efd6', fs=2.2)] * 30
    mk += [marker('中方<br>控制', '#e3ebf5', fs=2.2)] * 12
    mk += [marker('破路', '#fff', '#b03a2e', 2.8)] * 12
    mk += [marker('断补给', '#fff3c4', fs=2.3)] * 16
    mk += [marker('连续<br>断补给', '#ffd27a', fs=2.1)] * 8
    mk += [marker('已反应', '#fff', '#2f5fa7', 2.3)] * 10
    mk += [marker('已行动', '#fff', '#555', 2.3)] * 30
    mk += [marker('阻塞线<br>突破', '#fff', fs=2.0)] * 4
    mk += [marker('江段<br>打通', '#fff', '#2f78b7', 2.0)] * 4
    mk += [marker('回合', '#333', '#fff', 2.8), marker('晴/雨', '#fff', fs=2.4)]
    mk += [marker('日方<br>胜利点', '#e9d79a', fs=2.0), marker('日方<br>十位', '#e9d79a', fs=2.0)]
    mk += [marker('日方<br>损失', '#e9d79a', fs=2.0), marker('中方<br>损失', '#d3e0ef', fs=2.0),
           marker('中方<br>损失×10', '#d3e0ef', fs=1.8)]
    note_u = ('算子下沿“攻-防-移”是<b>每步</b>数值（第6步），战斗力 = 每步数值 × 现存步数。圆点是满编步数；现存步数和临时损失记在部队登记表上。'
              '左上是规模（XX师团/师，XXX军，X旅团，III联队），右上是质量。')
    html = ("<html><head><meta charset='utf-8'><style>%s</style></head><body>" % CSS
            + sheet('日方算子（%d个师团 + 拆分用空白算子）' % len(JAPAN), note_u + ' 空白算子拆分时在横线上写番号。', jp)
            + sheet('中方算子（%d个军 + 抽出的师）' % len(CHINA),
                    note_u + ' 左侧色带是派系（第6步派系协同），“组N”是第9步的开局组。'
                    + ' '.join("<span style='display:inline-block;width:3mm;height:2.2mm;background:%s'></span>%s" % (c, f)
                               for f, c in FACTION_COLOR.items()), cn)
            + sheet('标记', '支援标记、状态标记和记录轨标记。数量按需要可以多印一份。', mk)
            + '</body></html>')
    open(os.path.join(OUT, 'counters.html'), 'w', encoding='utf-8').write(html)
    print('counters: 日方%d 中方%d 标记%d' % (len(jp), len(cn), len(mk)))


if __name__ == '__main__':
    build()
