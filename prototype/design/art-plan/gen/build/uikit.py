from common import *

P = 'uk'
INK, INK2, INK3 = '#24201A', '#5C5446', '#8C8270'
CARD, MAPP, KRAFT = '#F4EEDD', '#E9DFC4', '#D6C7A1'
RB, RD, RL, RT, RT2 = '#171A18', '#1F2420', '#343B35', '#E8E1CC', '#A7A08C'
RED, BRASS, BRASS2 = '#A8352A', '#B8913A', '#D8B865'
CNI = '#3A5368'


def card(x, y, w, h, title, code, inner, pad='12px 14px', note=''):
    return f"""<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;box-sizing:border-box;background:{CARD};border:1px solid rgba(36,32,26,.5);box-shadow:0 0 0 1px rgba(0,0,0,.35),0 10px 22px -12px rgba(0,0,0,.7);padding:{pad};overflow:hidden">
{grain_overlay(P + '-g' + code.replace('-', ''), 0.07, 0.85, seed=int(code[-2:]))}
<div style="position:relative;display:flex;justify-content:space-between;align-items:baseline;padding-bottom:4px" class="dbl">
<span class="fs" style="font-weight:700;font-size:14.5px;letter-spacing:.16em;color:{INK}">{title}</span>{note}
<span class="fm" style="font-size:9.5px;letter-spacing:.1em;color:{INK3}">{code}</span></div>
<div style="position:relative">{inner}</div></div>"""


def lab(t, extra=''):
    return f'<div class="fn" style="font-size:10.5px;color:{INK3};letter-spacing:.08em;{extra}">{t}</div>'


def sub(t):
    return f'<div class="fn" style="font-size:11px;font-weight:500;color:{INK2};letter-spacing:.12em;margin:8px 0 5px">{t}</div>'


# ------------------------------------------------------------------ buttons
def btn_primary(text, state='normal', w=None, ic=None):
    bg = {'normal': RED, 'hover': '#B8402F', 'press': '#8F2C23', 'disabled': '#C9BFA8'}[state]
    col = CARD if state != 'disabled' else '#8C8270'
    inner = f'inset 0 0 0 1px #7E2620,inset 0 0 0 3px {bg},inset 0 0 0 3.7px rgba(244,238,221,.55)'
    sh = {'normal': ',0 2px 0 #6E221B', 'hover': ',0 2px 0 #6E221B,0 4px 10px -4px rgba(168,53,42,.6)', 'press': '', 'disabled': ''}[state]
    if state == 'disabled':
        inner = 'inset 0 0 0 1px rgba(36,32,26,.25)'
    ty = 'transform:translateY(2px);' if state == 'press' else ''
    icn = icon(ic, 16, col) if ic else ''
    ww = f'width:{w}px;' if w else 'padding:0 16px;'
    return (f'<div style="{ww}height:36px;display:flex;align-items:center;justify-content:center;gap:6px;background:{bg};color:{col};'
            f'border-radius:2px;box-shadow:{inner}{sh};{ty}box-sizing:border-box">{icn}<span class="fn" style="font-size:13.5px;font-weight:700;letter-spacing:.2em">{text}</span></div>')


def btn_secondary(text, state='normal', w=None):
    bc, col, bg = {'normal': (INK, INK, 'transparent'), 'hover': (INK, INK, 'rgba(214,199,161,.55)'),
                   'disabled': ('rgba(140,130,112,.6)', INK3, 'transparent')}[state]
    ww = f'width:{w}px;' if w else 'padding:0 16px;'
    dash = 'border-style:dashed;' if state == 'disabled' else ''
    return (f'<div style="{ww}height:36px;display:flex;align-items:center;justify-content:center;border:1px solid {bc};{dash}border-radius:2px;background:{bg};color:{col};box-sizing:border-box">'
            f'<span class="fn" style="font-size:13.5px;font-weight:500;letter-spacing:.2em">{text}</span></div>')


def btn_icon(name, state='normal'):
    s = {'normal': (RD, RL, RT, ''), 'hover': ('#283029', '#4A534B', '#F4EEDD', ''),
         'active': (RD, BRASS, BRASS2, f',inset 0 0 0 1px {BRASS}'), 'disabled': (RB, '#2A302B', '#5A5A50', '')}[state]
    return (f'<div style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;background:{s[0]};'
            f'border:1px solid {s[1]};box-sizing:border-box;box-shadow:inset 0 1px 0 rgba(232,225,204,.05){s[3]}">{icon(name, 20, s[2])}</div>')


def col_cap(items):
    return ''.join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{a}{lab(b)}</div>' for a, b in items)


def buttons_card():
    row1 = col_cap([(btn_primary('掷骰', 'normal', 84, 'dice'), '主 · 常态'), (btn_primary('掷骰', 'hover', 84, 'dice'), '悬停'),
                    (btn_primary('掷骰', 'press', 84, 'dice'), '按下'), (btn_primary('掷骰', 'disabled', 84, 'dice'), '禁用')])
    row2 = col_cap([(btn_secondary('取消', 'normal', 84), '次 · 常态'), (btn_secondary('取消', 'hover', 84), '悬停'),
                    (btn_secondary('取消', 'disabled', 84), '禁用'),
                    (f'<div style="width:84px;height:36px;display:flex;align-items:center;justify-content:center;color:{RED};gap:3px"><span class="fn" style="font-size:13px;font-weight:500;letter-spacing:.08em;border-bottom:1px solid {RED}">查看记录</span>{icon("chev", 13, RED)}</div>', '文字链接')])
    dark = col_cap([(btn_icon('undo', 'normal'), '常态'), (btn_icon('undo', 'hover'), '悬停'), (btn_icon('sound', 'active'), '激活'),
                    (btn_icon('undo', 'disabled'), '禁用')]).replace(f'color:{INK3}', f'color:{RT2}')
    endbtn = (f'<div style="height:36px;display:flex;align-items:center;gap:7px;padding:0 13px 0 10px;background:{RED};color:{CARD};'
              f'box-shadow:inset 0 0 0 1px #7E2620,inset 0 0 0 3px {RED},inset 0 0 0 3.7px rgba(244,238,221,.55);border-radius:2px">'
              f'{icon("next", 15, CARD)}<span class="fn" style="font-size:13px;font-weight:500;letter-spacing:.1em">结束阶段</span></div>')
    return f"""{sub('主按钮 · 朱红底 + 火漆内描线')}
<div style="display:flex;justify-content:space-between">{row1}</div>
{sub('次按钮 · 透明底墨描边')}
<div style="display:flex;justify-content:space-between">{row2}</div>
{sub('图标按钮 · 作战室')}
<div style="background:{RB};padding:8px 14px 5px;display:flex;justify-content:space-between;align-items:flex-start;box-shadow:inset 0 0 0 1px {RL}">
<div style="display:flex;gap:14px">{dark}</div>
<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{endbtn}<div class="fn" style="font-size:10.5px;color:{RT2};letter-spacing:.08em">顶栏主按钮</div></div>
</div>"""


def forms_card():
    tri = '<svg width="9" height="6" viewBox="0 0 9 6"><path d="M0.5 0.5h8L4.5 5.5z" fill="#24201A"></path></svg>'
    tri_up = '<svg width="9" height="6" viewBox="0 0 9 6"><path d="M0.5 5.5h8L4.5 0.5z" fill="#24201A"></path></svg>'
    sel_closed = (f'<div style="width:128px;height:32px;box-sizing:border-box;border:1px solid {INK};background:#FAF6EA;display:flex;align-items:center;justify-content:space-between;padding:0 10px;box-shadow:inset 0 1px 2px rgba(36,32,26,.12)">'
                  f'<span class="fn" style="font-size:13px;color:{INK}">中速</span>{tri}</div>')
    opts = [('慢速', False), ('中速', True), ('快速', False), ('立即', False)]
    ol = ''.join(f'<div class="fn" style="height:26px;display:flex;align-items:center;justify-content:space-between;padding:0 10px;font-size:13px;'
                 f'{"background:" + INK + ";color:" + CARD if on else "color:" + INK}">{t}{"<span class=\"fm\" style=\"font-size:9px;color:" + BRASS2 + "\">当前</span>" if on else ""}</div>' for t, on in opts)
    sel_open = (f'<div style="width:128px;position:relative">'
                f'<div style="height:32px;box-sizing:border-box;border:1px solid {INK};outline:1px solid {BRASS};outline-offset:1px;background:#FAF6EA;display:flex;align-items:center;justify-content:space-between;padding:0 10px">'
                f'<span class="fn" style="font-size:13px;color:{INK}">中速</span>{tri_up}</div>'
                f'<div style="margin-top:4px;border:1px solid {INK};background:#FAF6EA;box-shadow:0 8px 16px -8px rgba(36,32,26,.5);padding:3px 0">{ol}</div></div>')
    num = (f'<div style="display:flex;height:32px;border:1px solid {INK};width:128px;box-sizing:border-box;background:#FAF6EA">'
           f'<div style="width:30px;display:flex;align-items:center;justify-content:center;border-right:1px solid rgba(36,32,26,.4)"><svg width="10" height="10"><path d="M1 5h8" stroke="#24201A" stroke-width="1.5"></path></svg></div>'
           f'<div class="fb" style="flex:1;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:{INK}">2</div>'
           f'<div style="width:30px;display:flex;align-items:center;justify-content:center;border-left:1px solid rgba(36,32,26,.4)"><svg width="10" height="10"><path d="M1 5h8M5 1v8" stroke="#24201A" stroke-width="1.5"></path></svg></div></div>')

    def toggle(on, text):
        if on:
            tr = (f'<div style="width:40px;height:20px;box-sizing:border-box;border:1px solid {INK};background:{INK};position:relative">'
                  f'<div style="position:absolute;right:2px;top:2px;width:14px;height:14px;background:{BRASS};box-shadow:inset 0 0 0 1px {BRASS2}"></div></div>')
        else:
            tr = (f'<div style="width:40px;height:20px;box-sizing:border-box;border:1px solid {INK2};background:transparent;position:relative">'
                  f'<div style="position:absolute;left:2px;top:2px;width:14px;height:14px;background:{KRAFT};box-shadow:inset 0 0 0 1px rgba(36,32,26,.45)"></div></div>')
        return f'<div style="display:flex;align-items:center;gap:8px">{tr}<span class="fn" style="font-size:12.5px;color:{INK}">{text}</span></div>'
    return f"""<div style="display:flex;gap:16px;margin-top:10px">
<div>{lab('下拉框 · 收起', 'margin-bottom:6px')}{sel_closed}
{lab('数字输入', 'margin:14px 0 6px')}{num}<div class="fn" style="font-size:11px;color:{INK3};margin-top:6px">航空点 · 0–2</div></div>
<div>{lab('下拉框 · 展开', 'margin-bottom:6px')}{sel_open}</div>
<div>{lab('开关', 'margin-bottom:9px')}<div style="display:flex;flex-direction:column;gap:12px">{toggle(True, '控制区')}{toggle(False, '格号')}{toggle(True, '音效')}</div>
<div class="fn" style="font-size:10.5px;color:{INK3};margin-top:12px;line-height:15px">开 = 墨底黄铜钮<br>关 = 牛皮纸钮</div></div>
</div>"""


def tabs_html(active=0):
    tabs = [('flag', '行动'), ('hex', '格子'), ('scale', '胜负'), ('list', '记录')]
    th = ''
    for i, (ic, t) in enumerate(tabs):
        if i == active:
            th += (f'<div style="position:relative;flex:1;height:34px;display:flex;align-items:center;justify-content:center;gap:5px;background:#FAF6EA;color:{INK};'
                   f'border:1px solid rgba(36,32,26,.45);border-bottom:none;border-radius:3px 3px 0 0;z-index:2">{icon(ic, 15, INK)}'
                   f'<span class="fs" style="font-weight:700;font-size:13px;letter-spacing:.1em">{t}</span>'
                   f'<span style="position:absolute;left:0;right:0;bottom:-1px;height:2px;background:#FAF6EA"></span></div>')
        else:
            th += (f'<div style="flex:1;height:29px;display:flex;align-items:center;justify-content:center;gap:5px;background:{KRAFT};color:{INK2};'
                   f'border:1px solid rgba(36,32,26,.3);border-bottom:none;border-radius:3px 3px 0 0;box-shadow:inset 0 -6px 8px -6px rgba(36,32,26,.25)">'
                   f'{icon(ic, 14, INK2)}<span class="fn" style="font-weight:500;font-size:12px;letter-spacing:.08em">{t}</span></div>')
    return (f'<div style="display:flex;align-items:flex-end;gap:3px;padding:0 4px">{th}</div>'
            f'<div style="height:18px;background:#FAF6EA;border:1px solid rgba(36,32,26,.45);border-top-color:rgba(36,32,26,.45);margin-top:-1px"></div>')


def phase_html(cur, side_jp=True):
    phases = ['开始', '预备', '调令', '支援', '11军移动', '反应', '战斗', '中方移动', '中方战斗', '结束']
    out = ''
    for row in (phases[:5], phases[5:]):
        cells = ''
        for i, p_ in enumerate(row):
            idx = phases.index(p_)
            if idx < cur:
                st = f'color:{INK3};text-decoration:line-through;text-decoration-color:rgba(36,32,26,.55)'; bg = 'transparent'
            elif idx == cur:
                st = f'color:{CARD};font-weight:700'; bg = INK if side_jp else CNI
            else:
                st = f'color:{INK}'; bg = 'transparent'
            num = f'<span class="fb" style="font-size:9.5px;font-weight:600;margin-right:3px;opacity:.7">{idx+1:02d}</span>'
            bl = 'border-left:1px solid rgba(36,32,26,.25);' if i else ''
            grow = '1.45' if len(p_) > 2 else '1'
            cells += f'<div class="fn" style="flex:{grow};height:24px;display:flex;align-items:center;justify-content:center;font-size:11.5px;{bl}background:{bg};{st}">{num}{p_}</div>'
        out += f'<div style="display:flex;border:1px solid rgba(36,32,26,.45)">{cells}</div>'
    return f'<div style="display:flex;flex-direction:column;gap:4px">{out}</div>'


def tabs_card():
    leg = ''.join(f'<div style="display:flex;align-items:center;gap:6px">{a}<span class="fn" style="font-size:11px;color:{INK2}">{b}</span></div>' for a, b in [
        (f'<span class="fn" style="font-size:11px;color:{INK3};text-decoration:line-through;border:1px solid rgba(36,32,26,.45);padding:1px 6px">反应</span>', '已完成 · 划线淡墨'),
        (f'<span class="fn" style="font-size:11px;color:{CARD};background:{INK};padding:2px 7px;font-weight:700">战斗</span>', '当前 · 反白'),
        (f'<span class="fn" style="font-size:11px;color:{CARD};background:{CNI};padding:2px 7px;font-weight:700">中方</span>', '中方回合用靛色')])
    return f"""{sub('页签 · 牛皮纸小签，当前页签与面板相连')}
{tabs_html(0)}
{sub('阶段条 · 日方战斗中（中方回合当前格改用靛色）')}
{phase_html(6)}
<div style="display:flex;gap:14px;margin-top:12px;flex-wrap:wrap">{leg}</div>"""


# ------------------------------------------------------------------ unit / hex cards
def unit_card():
    svg = (f'<svg width="140" height="140" viewBox="0 0 140 140" style="display:block"><defs>{defs_counter(P)}</defs>'
           + f'<filter id="{P}-grain2" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="4" result="n"></feTurbulence><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.05  0 0 0 1.2 -0.3"></feColorMatrix><feComposite in2="SourceGraphic" operator="in"></feComposite></filter>'
           + counter(P, 4, 4, 128, 'jp', 'XX', '11军', '甲', '106师团', '5-4-5', ['f', 'f', 't'], grain=P + '-grain2') + '</svg>')

    def stat(k, v, col=INK, note=''):
        return (f'<div style="flex:1;border:1px solid rgba(36,32,26,.45);background:#FAF6EA;padding:4px 0 3px;display:flex;flex-direction:column;align-items:center">'
                f'<span class="fn" style="font-size:10.5px;color:{INK2};letter-spacing:.1em">{k}</span>'
                f'<span class="fb" style="font-size:26px;font-weight:700;line-height:27px;color:{col}">{v}</span>'
                f'<span class="fm" style="font-size:8.5px;color:{INK3};height:10px;line-height:10px">{note}</span></div>')
    steps = ''.join(f'<div style="width:22px;height:14px;{s}"></div>' for s in [
        f'background:{INK}', f'background:{INK}', f'background:{RED};box-shadow:inset 0 0 0 1px {INK}', 'box-shadow:inset 0 0 0 1px rgba(36,32,26,.6)'])

    def row(k, v):
        return (f'<div style="display:flex;align-items:center;gap:8px;padding:3px 0;border-bottom:1px solid rgba(36,32,26,.14)">'
                f'<span class="fn" style="width:36px;font-size:11.5px;color:{INK2}">{k}</span>{v}</div>')
    chip = lambda t, c=INK, b='rgba(36,32,26,.45)': f'<span class="fn" style="font-size:11.5px;color:{c};border:1px solid {b};padding:0 6px;line-height:18px">{t}</span>'
    return f"""<div style="display:flex;gap:14px;margin-top:10px">
<div style="width:140px;flex:none">{svg}
<div class="fn" style="display:flex;justify-content:center;gap:8px;margin-top:4px"><span style="font-size:9.5px;color:{INK2}">■ 现有</span><span style="font-size:9.5px;color:{RED}">■ 临时</span><span style="font-size:9.5px;color:{INK2}">□ 永久损失</span></div>
<div class="fm" style="font-size:9px;color:{INK3};text-align:center;margin-top:3px;letter-spacing:.06em">算子 2× · 128px</div></div>
<div style="flex:1;min-width:0">
<div style="display:flex;align-items:baseline;justify-content:space-between"><span class="fs" style="font-weight:900;font-size:21px;letter-spacing:.08em;color:{INK}">106师团</span><span class="fm" style="font-size:9.5px;color:{INK3}">日 · 师团级</span></div>
<div style="display:flex;gap:5px;margin-top:8px">{stat('攻', 5)}{stat('防', 4)}{stat('移', 5, INK, '剩 2')}{stat('步', 2, RED, '共 3')}</div>
<div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px"><span class="fn" style="font-size:11px;color:{INK2}">步数条 · 2 / 3</span>
<div style="display:flex;gap:3px">{steps}</div></div>
<div style="margin-top:5px">{row('所属', chip('第11军'))}{row('素质', chip('甲等'))}{row('补给', chip('正常', '#4F5A33', 'rgba(110,119,72,.7)') + f'<span class="fn" style="font-size:10.5px;color:{INK3}">经南浔铁路</span>')}</div>
</div></div>"""


def hex_card():
    # small map vignette inside hex
    hp = ' '.join(f'{60 + 52 * __import__("math").cos(__import__("math").radians(a)):.1f},{52 + 52 * __import__("math").sin(__import__("math").radians(a)):.1f}' for a in range(0, 360, 60))
    hp2 = ' '.join(f'{60 + 46 * __import__("math").cos(__import__("math").radians(a)):.1f},{52 + 46 * __import__("math").sin(__import__("math").radians(a)):.1f}' for a in range(0, 360, 60))
    vig = f"""<svg width="120" height="104" viewBox="0 0 120 104" style="display:block"><defs><clipPath id="{P}-hx"><polygon points="{hp}"></polygon></clipPath></defs>
<g clip-path="url(#{P}-hx)"><rect width="120" height="104" fill="#E9DFC4"></rect>
<path d="M-5 26C30 18 60 30 125 14" fill="none" stroke="#5E87A0" stroke-width="27" stroke-opacity="0.7"></path>
<path d="M-5 26C30 18 60 30 125 14" fill="none" stroke="#E9DFC4" stroke-width="25"></path>
<path d="M-5 26C30 18 60 30 125 14" fill="none" stroke="#3C6684" stroke-width="20"></path>
<path d="M75 104C78 80 86 64 118 52" fill="none" stroke="#8E6038" stroke-width="0.6"></path><path d="M86 104C88 84 96 72 120 64" fill="none" stroke="#8E6038" stroke-width="0.6"></path>
<path d="M58 40V104" stroke="#24201A" stroke-width="3.6"></path><path d="M58 40V104" stroke="#F4EEDD" stroke-width="1.8" stroke-dasharray="6 6"></path>
<circle cx="58" cy="58" r="9" fill="none" stroke="#A8352A" stroke-width="1.5"></circle><circle cx="58" cy="58" r="5.2" fill="none" stroke="#A8352A" stroke-width="1.1"></circle><circle cx="58" cy="58" r="1.8" fill="#A8352A"></circle>
<text x="72" y="63" class="fs" font-weight="700" font-size="12" fill="#A8352A" letter-spacing="1" stroke="#E9DFC4" stroke-width="2.5" paint-order="stroke">九江</text></g>
<polygon points="{hp}" fill="none" stroke="#B8913A" stroke-width="2.2"></polygon><polygon points="{hp2}" fill="none" stroke="#B8913A" stroke-width="0.9"></polygon></svg>"""
    rows = [('地形', '平原 · 城市', 'city'), ('河流', '长江（北侧，不可直接渡）', 'crossing'), ('要塞', '无', 'fort'),
            ('控制方', f'<span style="display:inline-flex;align-items:center;gap:5px"><span style="width:10px;height:10px;background:#CDAE62;box-shadow:inset 0 0 0 1px #8A6E2E;display:inline-block"></span>日方</span>', 'flag'),
            ('胜利点', f'<span style="display:inline-flex;align-items:center;gap:6px"><span class="fb" style="font-size:15px;font-weight:700;color:{RED}">2</span><span style="color:{INK3};font-size:11px">城市胜利点</span></span>', 'scale')]
    rh = ''.join(f'<div style="display:flex;align-items:center;gap:7px;height:23px;border-bottom:1px solid rgba(36,32,26,.14)">{icon(ic, 15, INK2)}'
                 f'<span class="fn" style="width:42px;font-size:11.5px;color:{INK2}">{k}</span><span class="fn" style="font-size:12px;color:{INK}">{v}</span></div>' for k, v, ic in rows)
    return f"""<div style="display:flex;gap:14px;margin-top:8px;align-items:flex-start">
<div style="flex:none;display:flex;flex-direction:column;align-items:center">{vig}<div class="fb" style="font-size:12px;font-weight:600;color:{INK3};letter-spacing:.1em;margin-top:4px">格 0804</div></div>
<div style="flex:1">{rh}<div class="fn" style="font-size:11px;color:{INK2};margin-top:5px;line-height:16px">移动消耗 1 · 防御无修正 · 江上运输可在此登陆</div></div></div>"""


def stamps_card():
    st = (f'<div style="display:flex;justify-content:space-around;align-items:center;margin-top:4px;height:48px">'
          f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{stamp("日方行动", RED, 100, 36, -8, P + "-st1", 15)}</div>'
          f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{stamp("中方行动", CNI, 100, 36, 5, P + "-st2", 15)}</div>'
          f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px">{stamp("已结束", "#5C5446", 86, 36, -3, P + "-st3", 15)}</div></div>'
          f'<div style="display:flex;justify-content:space-around">{lab("日方 · 朱红")}{lab("中方 · 靛")}{lab("已结束 · 墨灰")}</div>')
    return f"""{st}
<svg width="0" height="0" style="position:absolute">{stamp_filter(P + '-st1', 3)}{stamp_filter(P + '-st2', 9)}{stamp_filter(P + '-st3', 14, -2.6, 2.0)}</svg>"""


# ------------------------------------------------------------------ victory / log / icons
def markers_card():
    marks = ''
    for t, ic, d in (('重炮', 'artillery', '火力支援'), ('工兵', 'engineer', '渡河 / 要塞'), ('航空', 'air', '空中支援'), ('舰炮', 'crossing', '沿江格')):
        marks += (f'<div style="display:flex;align-items:center;gap:7px"><svg width="44" height="44" viewBox="-22 -22 44 44">{support_marker(0, 0, t, ic)}</svg>'
                  f'<div><div class="fn" style="font-size:12px;font-weight:500;color:{INK}">{t}</div><div class="fn" style="font-size:10px;color:{INK3}">{d}</div></div></div>')
    return f'<div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">{marks}</div>'


def victory_card():
    W = 360
    x0, x1 = 6, W - 6
    vmax = 30
    X = lambda v: x0 + (x1 - x0) * v / vmax
    cur = 11
    ticks = ''
    for v in range(0, vmax + 1):
        h = 5 if v % 5 else 8
        ticks += f'<path d="M{X(v):.1f} 46v{h}" stroke="#24201A" stroke-width="{0.8 if v % 5 else 1}" stroke-opacity="0.7"></path>'
        if v % 5 == 0:
            ticks += f'<text x="{X(v):.1f}" y="66" text-anchor="middle" class="fb" font-weight="600" font-size="10" fill="#8C8270">{v}</text>'
    lines = ''
    for v, t, col, an, dx in ((7, '中方大胜', CNI, 'middle', 0), (15, '中方胜', CNI, 'end', 2), (17, '日方胜', '#8A6E2E', 'start', -2), (23, '日方大胜', '#8A6E2E', 'middle', 0)):
        lines += (f'<path d="M{X(v):.1f} 14V46" stroke="#24201A" stroke-width="1.2" stroke-dasharray="2 2"></path>'
                  f'<rect x="{X(v)-10:.1f}" y="1" width="20" height="13" fill="#24201A"></rect>'
                  f'<text x="{X(v):.1f}" y="11.6" text-anchor="middle" class="fb" font-weight="700" font-size="11.5" fill="#F4EEDD">{v}</text>'
                  f'<text x="{X(v)+dx:.1f}" y="82" text-anchor="{an}" class="fn" font-weight="500" font-size="10" fill="{col}">{t}</text>')
    bar = f"""<svg width="{W}" height="90" viewBox="0 0 {W} {90}" style="display:block;margin-top:6px">
<defs><pattern id="{P}-draw" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#24201A" stroke-width="1" stroke-opacity="0.35"></line></pattern></defs>
<rect x="{x0}" y="20" width="{x1-x0}" height="22" fill="#6F8AA3"></rect>
<rect x="{x0}" y="20" width="{X(cur)-x0:.1f}" height="22" fill="#CDAE62"></rect>
<rect x="{X(15):.1f}" y="20" width="{X(17)-X(15):.1f}" height="22" fill="url(#{P}-draw)"></rect>
<rect x="{x0}" y="20" width="{x1-x0}" height="22" fill="none" stroke="#24201A" stroke-width="1"></rect>
<rect x="{x0-3}" y="17" width="{x1-x0+6}" height="28" fill="none" stroke="#24201A" stroke-width="0.5"></rect>
<path d="M{X(cur):.1f} 16V46" stroke="#24201A" stroke-width="2"></path>
<path d="M{X(cur)-6:.1f} 13L{X(cur)+6:.1f} 13L{X(cur):.1f} 20Z" fill="#A8352A"></path>
{ticks}{lines}
<text x="{x0+6}" y="35.5" class="fn" font-weight="700" font-size="11" fill="#24201A">日方</text>
<text x="{x1-6}" y="35.5" text-anchor="end" class="fn" font-weight="700" font-size="11" fill="#F4EEDD">中方</text>
</svg>"""
    items = [('九江', '+2', '第8回合'), ('马当', '+1', '第3回合')]
    ih = ''.join(f'<div style="display:flex;align-items:center;gap:6px;height:22px;border-bottom:1px solid rgba(36,32,26,.14)"><span style="width:7px;height:7px;border:1.5px solid {RED};border-radius:50%;box-sizing:border-box"></span>'
                 f'<span class="fn" style="font-size:12px;color:{INK}">{a}</span><span style="flex:1"></span><span class="fm" style="font-size:9.5px;color:{INK3}">{c}</span>'
                 f'<span class="fb" style="width:22px;text-align:right;font-size:14px;font-weight:700;color:{RED}">{b}</span></div>' for a, b, c in items)
    return f"""<div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:8px">
<div><div class="fn" style="font-size:10.5px;color:{INK2};letter-spacing:.1em">日方胜利点</div><div class="fb" style="font-size:38px;font-weight:700;line-height:38px;color:{INK}">11<span style="font-size:15px;color:{INK3};font-weight:600"> / 30</span></div></div>
<div style="text-align:right"><div class="fn" style="font-size:11px;color:{INK2}">距日方胜</div><div class="fb" style="font-size:20px;font-weight:700;color:#8A6E2E;line-height:22px">还差 6</div></div></div>
{bar}
<div class="fn" style="font-size:10.5px;color:{INK3};margin:0 0 3px;letter-spacing:.06em">已得胜利点（15–17 之间为平局区，斜线）</div>{ih}"""


def log_card():
    entries = [
        ('07/31', '战斗', 'attack', '106师团、9师团 进攻马回岭 2:1，骰 4。', '守退', RED, True),
        ('07/31', '支援', 'air', '日方投入航空点 1，支援马回岭。', '支援', INK2, False),
        ('07/24', '中方', 'retreat', '64军 自沙河退守马回岭，损失 1 步。', '损 1', RED, False),
    ]
    out = ''
    for d, ph, ic, t, res, rc, cur in entries:
        bg = 'background:rgba(214,199,161,.38);box-shadow:inset 0 0 0 1px rgba(184,145,58,.6);' if cur else ''
        r = f'<span class="fn" style="font-size:11px;color:{rc};border:1px solid {rc};padding:0 5px;line-height:17px;white-space:nowrap;flex:none">{res}</span>' if res else ''
        out += (f'<div style="display:flex;gap:9px;padding:7px 8px;border-bottom:1px solid rgba(36,32,26,.14);{bg}align-items:flex-start">'
                f'<div style="width:38px;flex:none"><div class="fm" style="font-size:10px;color:{INK2}">{d}</div><div class="fn" style="font-size:10px;color:{INK3};margin-top:1px">{ph}</div></div>'
                f'<div style="margin-top:1px">{icon(ic, 16, INK if cur else INK2)}</div>'
                f'<div class="fn" style="flex:1;font-size:12px;line-height:17px;color:{INK}">{t}</div>{r}</div>')
    return f'<div style="margin-top:8px">{out}</div>'


ICON_SET = [('move', '移动'), ('attack', '进攻'), ('retreat', '撤退'), ('supply', '补给'), ('air', '空袭'), ('artillery', '炮击'),
            ('engineer', '工兵'), ('crossing', '渡河'), ('fort', '要塞'), ('city', '城市'), ('rail', '铁路'), ('sun', '晴'),
            ('rain', '雨'), ('undo', '撤销'), ('sound', '声音'), ('menu', '菜单'), ('zoomin', '放大'), ('zoomout', '缩小')]


def icon_grid(dark):
    fg = RT if dark else INK
    lc = RT2 if dark else INK3
    gl = 'rgba(232,225,204,.07)' if dark else 'rgba(36,32,26,.08)'
    cells = ''
    for i, (n, t) in enumerate(ICON_SET):
        grid = (f'<div style="position:relative;width:24px;height:24px;outline:1px dashed {gl};outline-offset:0">{icon(n, 24, fg)}</div>')
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:4px;width:44px">{grid}'
                  f'<span class="fn" style="font-size:9.5px;color:{lc}">{t}</span></div>')
    bg = f'background:{RB};box-shadow:inset 0 0 0 1px {RL};' if dark else f'background:#FAF6EA;box-shadow:inset 0 0 0 1px rgba(36,32,26,.25);'
    return f'<div style="{bg}padding:10px 4px 8px;display:grid;grid-template-columns:repeat(9,1fr);row-gap:9px;justify-items:center">{cells}</div>'


def icons_card():
    return f"""<div style="display:flex;gap:16px;margin-top:8px">
<div style="flex:1">{lab('室字 · 室黑底', 'margin-bottom:5px')}{icon_grid(True)}</div>
<div style="flex:1">{lab('墨色 · 卡片纸', 'margin-bottom:5px')}{icon_grid(False)}</div></div>"""


def build():
    hdr = f"""<div style="position:absolute;left:24px;top:0;right:24px;height:56px;display:flex;align-items:center;gap:12px;border-bottom:1px solid {RL}">
<svg width="30" height="30" viewBox="0 0 38 38" style="transform:rotate(-3deg)"><g filter="url(#{P}-seal)"><rect x="1" y="1" width="36" height="36" rx="2.5" fill="{RED}"></rect><rect x="3.6" y="3.6" width="30.8" height="30.8" rx="1" fill="none" stroke="{CARD}" stroke-width="0.9"></rect>
<text x="19" y="18.2" text-anchor="middle" class="fz" font-size="15.5" fill="{CARD}">武</text><text x="19" y="32.4" text-anchor="middle" class="fz" font-size="15.5" fill="{CARD}">汉</text></g></svg>
<span class="fs" style="font-weight:700;font-size:18px;letter-spacing:.16em;color:{RT}">界面组件库</span>
<span class="fn" style="font-size:12px;color:{RT2};letter-spacing:.04em">参谋本部 · 典藏版 —— 作战室深底 + 卷宗卡片纸；朱红只给主操作与敌方，黄铜只给选中。</span>
<span style="flex:1"></span>
<span class="fm" style="font-size:10px;color:{RT2};letter-spacing:.12em">UI KIT · v1 · 1938</span>
<svg width="0" height="0" style="position:absolute">{stamp_filter(P + '-seal', 4, -1.6, 1.85, 0.9)}</svg>
</div>"""
    cA, cB, cC = 24, 482, 940
    wA, wB, wC = 434, 434, 436
    body = f"""<div style="position:relative;width:1400px;height:900px;overflow:hidden;background:{RB};font-family:'Noto Sans SC',sans-serif">
{grain_overlay(P + '-bg', 0.06, 0.9, blend='screen')}
{hdr}
{card(cA, 72, wA, 308, '按钮', 'UI-01', buttons_card())}
{card(cA, 392, wA, 228, '表单控件', 'UI-02', forms_card())}
{card(cA, 632, wA, 246, '页签与阶段条', 'UI-03', tabs_card())}
{card(cB, 72, wB, 268, '部队详情卡', 'UI-04', unit_card())}
{card(cB, 352, wB, 190, '格子信息卡', 'UI-05', hex_card())}
{card(cB, 554, wB, 117, '印章', 'UI-06', stamps_card())}
{card(cC, 72, wC, 268, '胜负面板', 'UI-07', victory_card())}
{card(cC, 352, wC, 204, '战报记录', 'UI-08', log_card())}
{card(cC, 568, wC, 103, '支援标记', 'UI-09', markers_card())}
{card(cB, 683, cC + wC - cB, 195, '线性图标', 'UI-10', icons_card(), note=f'<span class="fm" style="font-size:9.5px;color:{INK3};margin-left:14px;letter-spacing:.04em">24 × 24 栅格 · 描边 1.5px · 圆头圆角 · 18 枚</span>')}
</div>"""
    return page('界面组件库', 1400, 900, body)


if __name__ == '__main__':
    open('/home/user/design/project/UIKit.dc.html', 'w').write(build())
    print('ok')
