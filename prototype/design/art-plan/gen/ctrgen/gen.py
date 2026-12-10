# -*- coding: utf-8 -*-
# Generator for Counters.dc.html (static output)
W, H = 1400, 1000
INK = '#24201A'; INKG = '#5C5446'; INKL = '#8C8270'
CARD = '#F4EEDD'; MAPP = '#E9DFC4'; CREASE = '#D6C7A1'
RBLK = '#171A18'; RDEEP = '#1F2420'; RLINE = '#343B35'; RTXT = '#E8E1CC'; RTXTG = '#A7A08C'
RED = '#A8352A'; BRASS = '#B8913A'; BRASSL = '#D8B865'
WATER = '#3C6684'; SHALLOW = '#AFC3C6'; WLINE = '#5E87A0'; CONT = '#8E6038'; HILL = '#C9AE82'

JP = dict(base='#CDAE62', deep='#A98A3E', side='#8A6E2E', band='#5B2A1E', txt='#24201A')
CN = dict(base='#6F8AA3', deep='#4E6A84', side='#3A5368', band='#22324A', txt='#F4EEDD')
FAC = {'中央': '#22324A', '桂': '#4A5A3A', '川': '#6A4A2E', '粤': '#5A3A4A', '东北': '#3A4A55', '西北': '#5A5040'}
ARMY = {'11军': '#5B2A1E', '2军': '#4A3A22'}

F_NUM = "'Barlow Condensed',sans-serif"
F_SANS = "'Noto Sans SC',sans-serif"
F_SERIF = "'Noto Serif SC',serif"
F_MONO = "'IBM Plex Mono',monospace"


def symbol(kind, x, y, w, h, c):
    sw = 1.35
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{c}" stroke-width="{sw}"></rect>']
    if kind in ('inf', 'fort'):
        out.append(f'<path d="M{x} {y}L{x+w} {y+h}M{x+w} {y}L{x} {y+h}" stroke="{c}" stroke-width="{sw*0.85}" fill="none"></path>')
    if kind == 'cav':
        out.append(f'<path d="M{x} {y+h}L{x+w} {y}" stroke="{c}" stroke-width="{sw*0.85}" fill="none"></path>')
    if kind == 'art':
        out.append(f'<circle cx="{x+w/2}" cy="{y+h/2}" r="2.7" fill="{c}"></circle>')
    if kind == 'fort':
        t = 2.4; tw = 3.2
        for i in range(4):
            tx = x + 1.2 + i * (w - 2.4 - tw) / 3
            out.append(f'<rect x="{tx:.2f}" y="{y-t}" width="{tw}" height="{t}" fill="{c}"></rect>')
    return ''.join(out)


def counter(side, level, aff, name, stats, steps, kind='inf', quality=None, band=None,
            state=None, grain='ctr-grain', bg=CARD, shadow=True):
    """Return markup in 64-unit coords, face at (0,0)."""
    P = JP if side == 'jp' else CN
    band = band or P['band']
    t = P['txt']
    o = []
    o.append(f'<g{" filter=\"url(#ctr-shadow)\"" if shadow else ""}>')
    o.append(f'<rect x="2" y="2" width="64" height="64" rx="3" fill="{P["side"]}"></rect>')
    o.append(f'<rect x="0" y="0" width="64" height="64" rx="3" fill="{P["base"]}"></rect>')
    o.append('</g>')
    inner = []
    # subtle lower tone
    inner.append(f'<rect x="0" y="40" width="64" height="24" rx="3" fill="{P["deep"]}" opacity="0.10"></rect>')
    inner.append(f'<path d="M0 3a3 3 0 0 1 3-3h58a3 3 0 0 1 3 3v8.5h-64z" fill="{band}"></path>')
    inner.append(f'<line x1="0" y1="11.5" x2="64" y2="11.5" stroke="{INK}" stroke-width="0.4" opacity="0.35"></line>')
    inner.append(f'<text x="3.6" y="8.9" font-family="{F_NUM}" font-weight="700" font-size="8.4" letter-spacing="0.3" fill="{CARD}">{level}</text>')
    if quality:
        inner.append(f'<text x="51.6" y="8.3" text-anchor="end" font-family="{F_SANS}" font-weight="700" font-size="6.2" fill="{CARD}">{aff}</text>')
        inner.append(f'<rect x="53.6" y="2.6" width="7" height="6.6" fill="none" stroke="{CARD}" stroke-width="0.55" opacity="0.85"></rect>')
        inner.append(f'<text x="57.1" y="7.9" text-anchor="middle" font-family="{F_SANS}" font-weight="700" font-size="5" fill="{CARD}">{quality}</text>')
    else:
        inner.append(f'<text x="60.6" y="8.3" text-anchor="end" font-family="{F_SANS}" font-weight="700" font-size="6.2" fill="{CARD}">{aff}</text>')
    sx, sy, sw_, sh = 16.2, 16.4, 22.4, 14
    inner.append(symbol(kind, sx, sy, sw_, sh, t))
    n = len(steps)
    if n <= 3:
        bs, gap = 4.2, 0.0
        gap = (sh - 3 * bs) / 2
    else:
        bs = 3.1; gap = (sh - 4 * bs) / 3
    bx = 43.6
    for i, s in enumerate(steps):
        by = sy + i * (bs + gap)
        if s == 'f':
            inner.append(f'<rect x="{bx}" y="{by:.2f}" width="{bs}" height="{bs}" fill="{t}"></rect>')
        elif s == 't':
            inner.append(f'<rect x="{bx}" y="{by:.2f}" width="{bs}" height="{bs}" fill="{RED}" stroke="{t}" stroke-width="0.4"></rect>')
        else:
            inner.append(f'<rect x="{bx+0.35}" y="{by+0.35:.2f}" width="{bs-0.7}" height="{bs-0.7}" fill="none" stroke="{t}" stroke-width="0.7"></rect>')
    inner.append(f'<text x="32" y="43.6" text-anchor="middle" font-family="{F_SANS}" font-weight="700" font-size="9.6" fill="{t}">{name}</text>')
    inner.append(f'<text x="32" y="59.6" text-anchor="middle" font-family="{F_NUM}" font-weight="700" font-size="15.5" letter-spacing="0.4" fill="{t}">{stats}</text>')
    # paper grain + top edge highlight
    inner.append(f'<rect x="0" y="0" width="64" height="64" rx="3" fill="#fff" filter="url(#{grain})" opacity="1"></rect>')
    inner.append(f'<path d="M0.6 3.2a2.6 2.6 0 0 1 2.6-2.6h57.6" fill="none" stroke="#fff" stroke-width="0.5" opacity="0.18"></path>')
    if state == 'inactive':
        o.append('<g filter="url(#ctr-desat)">' + ''.join(inner) + '</g>')
        o.append('<rect x="0" y="0" width="64" height="64" rx="3" fill="url(#ctr-hatch)"></rect>')
    else:
        o.append(''.join(inner))
    if state == 'moved':
        o.append(f'<polygon points="54,67 67,54 67,67" fill="{bg}"></polygon>')
        o.append(f'<polygon points="54,64 64,54 54,54" fill="{P["deep"]}" stroke="{P["side"]}" stroke-width="0.5" stroke-linejoin="round"></polygon>')
        o.append(f'<line x1="54.3" y1="63.7" x2="63.7" y2="54.3" stroke="{INK}" stroke-width="0.5" opacity="0.4"></line>')
    if state == 'selected':
        o.append(f'<rect x="-4" y="-4" width="74" height="74" rx="5" fill="none" stroke="{BRASS}" stroke-width="2"></rect>')
        o.append(f'<rect x="-1.6" y="-1.6" width="69.2" height="69.2" rx="4" fill="none" stroke="{BRASSL}" stroke-width="0.6"></rect>')
    if state == 'movable':
        o.append(f'<rect x="-5" y="-5" width="76" height="76" rx="6" fill="none" stroke="{BRASSL}" stroke-width="3" opacity="0.28"></rect>')
        o.append(f'<rect x="-2.6" y="-2.6" width="71.2" height="71.2" rx="4.5" fill="none" stroke="{BRASS}" stroke-width="1" opacity="0.85"></rect>')
    return ''.join(o)


def csvg(markup, size=64, extra_style=''):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 64 64" overflow="visible" '
            f'style="display:block;overflow:visible;{extra_style}">{markup}</svg>')


def sup_marker(icon, label, used=False):
    bgc = RDEEP if used else RBLK
    r1 = RLINE if used else BRASS
    ic = '#6B6A5C' if used else BRASSL
    tc = RTXTG if used else RTXT
    o = [f'<circle cx="20" cy="20" r="19.6" fill="{bgc}" filter="url(#ctr-shadow)"></circle>',
         f'<circle cx="20" cy="20" r="18.2" fill="none" stroke="{r1}" stroke-width="1"></circle>',
         f'<circle cx="20" cy="20" r="16.4" fill="none" stroke="{r1}" stroke-width="0.45"></circle>']
    g = f'<g fill="none" stroke="{ic}" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">'
    if used:
        o.append(f'<text x="20" y="23.4" text-anchor="middle" font-family="{F_SERIF}" font-weight="700" font-size="9" letter-spacing="1" fill="{tc}">已用</text>')
        o.append(f'<line x1="9" y1="27.5" x2="31" y2="27.5" stroke="{RLINE}" stroke-width="0.6"></line>')
        o.append(f'<text x="20" y="32.4" text-anchor="middle" font-family="{F_SANS}" font-weight="500" font-size="4.2" fill="#6B6A5C">{label}</text>')
        return ''.join(o)
    if icon == 'art':
        g += '<path d="M13 18.6L27.5 10.6"></path><path d="M26.4 9.2l2.2 2.8"></path><circle cx="16.8" cy="17.6" r="3.2"></circle><path d="M16.8 17.6L10.6 21.2"></path>'
    elif icon == 'eng':
        g += '<path d="M10 13.6H30"></path><path d="M11 13.6Q15.5 20 20 13.6Q24.5 20 29 13.6"></path><path d="M12.5 21.4q1.8-1.2 3.6 0t3.6 0t3.6 0t3.6 0"></path><path d="M13 13.6V10.6M27 13.6V10.6"></path>'
    elif icon == 'air':
        g += '<path d="M20 8.2V21.4"></path><path d="M10.4 13.4L20 12.4L29.6 13.4"></path><path d="M16.4 20.4H23.6"></path><path d="M18.6 8.8h2.8"></path>'
    elif icon == 'nav':
        g += '<path d="M9.6 17.2H30.4L27.8 20.8H12.6Z"></path><path d="M15.6 17.2V13.8H22V17.2"></path><path d="M22 14.6L28.6 12.6"></path><path d="M18 13.8V9.4"></path><path d="M15.8 11h4.4"></path>'
    g += '</g>'
    o.append(g)
    o.append(f'<text x="20" y="31.6" text-anchor="middle" font-family="{F_SERIF}" font-weight="700" font-size="7" letter-spacing="1.2" fill="{tc}">{label}</text>')
    return ''.join(o)


def sec_title(x, y, w, num, title, note=''):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;">'
            f'<div style="display:flex;align-items:baseline;gap:10px;">'
            f'<span style="font-family:{F_MONO};font-size:11px;color:{RED};letter-spacing:.06em;">{num}</span>'
            f'<span style="font-family:{F_SERIF};font-weight:700;font-size:17px;color:{INK};letter-spacing:.12em;">{title}</span>'
            f'<span style="flex:1"></span>'
            f'<span style="font-family:{F_MONO};font-size:10px;color:{INKL};letter-spacing:.04em;">{note}</span></div>'
            f'<div style="margin-top:5px;border-top:1px solid {INK};"></div>'
            f'<div style="margin-top:2px;border-top:0.5px solid {INK};opacity:.7"></div></div>')


def place(x, y, html):
    return f'<div style="position:absolute;left:{x}px;top:{y}px;">{html}</div>'


def lbl(x, y, html, w=None, align='left'):
    ws = f'width:{w}px;' if w else ''
    return f'<div style="position:absolute;left:{x}px;top:{y}px;{ws}text-align:{align};">{html}</div>'


def mono(t, size=10, color=INKG, extra=''):
    return f'<span style="font-family:{F_MONO};font-size:{size}px;color:{color};letter-spacing:.02em;{extra}">{t}</span>'


def sans(t, size=12, weight=500, color=INK, extra=''):
    return f'<span style="font-family:{F_SANS};font-size:{size}px;font-weight:{weight};color:{color};{extra}">{t}</span>'


body = []

# ---------------- defs ----------------
defs = f'''<svg width="0" height="0" style="position:absolute;left:0;top:0" aria-hidden="true"><defs>
<filter id="ctr-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="7" result="n"></feTurbulence>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0 0.10  0 0 0 -2.4 1.32" result="d"></feColorMatrix>
<feComponentTransfer in="d"><feFuncA type="linear" slope="0.11"></feFuncA></feComponentTransfer>
<feComposite in2="SourceGraphic" operator="in"></feComposite>
</filter>
<filter id="ctr-grain-lg" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.62" numOctaves="2" seed="7" result="n"></feTurbulence>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0 0.10  0 0 0 -2.4 1.32" result="d"></feColorMatrix>
<feComponentTransfer in="d"><feFuncA type="linear" slope="0.075"></feFuncA></feComponentTransfer>
<feComposite in2="SourceGraphic" operator="in"></feComposite>
</filter>
<filter id="ctr-grain-md" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7" result="n"></feTurbulence>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0 0.10  0 0 0 -2.4 1.32" result="d"></feColorMatrix>
<feComponentTransfer in="d"><feFuncA type="linear" slope="0.11"></feFuncA></feComponentTransfer>
<feComposite in2="SourceGraphic" operator="in"></feComposite>
</filter>
<filter id="ctr-paper" x="0" y="0" width="100%" height="100%">
<feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="3" result="n"></feTurbulence>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.30  0 0 0 0 0.20  0 0 0 -1.8 1.05"></feColorMatrix>
<feComponentTransfer><feFuncA type="linear" slope="0.10"></feFuncA></feComponentTransfer>
</filter>
<filter id="ctr-fiber" x="0" y="0" width="100%" height="100%">
<feTurbulence type="fractalNoise" baseFrequency="0.012 0.18" numOctaves="2" seed="11" result="n"></feTurbulence>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.36  0 0 0 0 0.22  0 0 0 -1.6 0.95"></feColorMatrix>
<feComponentTransfer><feFuncA type="linear" slope="0.07"></feFuncA></feComponentTransfer>
</filter>
<filter id="ctr-shadow" x="-30%" y="-30%" width="170%" height="170%">
<feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity="0.35"></feDropShadow>
</filter>
<filter id="ctr-desat" color-interpolation-filters="sRGB">
<feColorMatrix type="saturate" values="0.18"></feColorMatrix>
<feComponentTransfer><feFuncR type="linear" slope="0.92" intercept="0.03"></feFuncR><feFuncG type="linear" slope="0.92" intercept="0.03"></feFuncG><feFuncB type="linear" slope="0.92" intercept="0.03"></feFuncB></feComponentTransfer>
</filter>
<pattern id="ctr-hatch" patternUnits="userSpaceOnUse" width="3.2" height="3.2" patternTransform="rotate(45)">
<line x1="0" y1="0" x2="0" y2="3.2" stroke="{INK}" stroke-width="0.7" opacity="0.32"></line>
</pattern>
<pattern id="ctr-redhatch" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)">
<line x1="0" y1="0" x2="0" y2="4" stroke="{RED}" stroke-width="0.8" opacity="0.5"></line>
</pattern>
<linearGradient id="ctr-old-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E6FE0"></stop><stop offset="1" stop-color="#6A49C2"></stop></linearGradient>
<linearGradient id="ctr-old-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A86F0"></stop><stop offset="1" stop-color="#3D62D6"></stop></linearGradient>
</defs></svg>'''
body.append(defs)

# page paper texture
body.append(f'<svg width="{W}" height="{H}" style="position:absolute;left:0;top:0" aria-hidden="true">'
            f'<rect width="{W}" height="{H}" fill="{CARD}"></rect>'
            f'<rect width="{W}" height="{H}" filter="url(#ctr-paper)"></rect>'
            f'<rect width="{W}" height="{H}" filter="url(#ctr-fiber)"></rect>'
            f'<rect x="16" y="16" width="{W-32}" height="{H-32}" fill="none" stroke="{INK}" stroke-width="1.2"></rect>'
            f'<rect x="20.5" y="20.5" width="{W-41}" height="{H-41}" fill="none" stroke="{INK}" stroke-width="0.5"></rect>'
            f'</svg>')

# ---------------- header ----------------
body.append(lbl(40, 34, mono('武汉会战1938 · 参谋本部典藏版 · 美术规范', 10.5, INKG, 'letter-spacing:.08em;')))
body.append(lbl(40, 50, f'<span style="font-family:{F_SERIF};font-weight:900;font-size:30px;color:{INK};letter-spacing:.16em;">算子设计规范</span>'
                f'<span style="font-family:{F_SANS};font-size:12px;color:{INKG};margin-left:16px;">模切纸板算子 · 屏幕基准 64×64 · 本页全部为 1:1 或整数倍绘制</span>'))
# seal
body.append(place(1300, 34, f'<div style="width:46px;height:46px;border:2px solid {RED};box-sizing:border-box;padding:2px;transform:rotate(-4deg);">'
                  f'<div style="width:100%;height:100%;border:0.75px solid {RED};box-sizing:border-box;display:flex;align-items:center;justify-content:center;'
                  f'font-family:{F_SERIF};font-weight:900;font-size:13px;line-height:14px;color:{RED};text-align:center;letter-spacing:.05em;">定<br>稿</div></div>'))
body.append(lbl(1050, 38, mono('图版 CTR-01', 10.5, INK) + '<br>' + mono('1938 · 06 · 12 修订', 10, INKL), 230, 'right'))
body.append(f'<div style="position:absolute;left:40px;top:92px;width:1320px;border-top:1.5px solid {INK};"></div>'
            f'<div style="position:absolute;left:40px;top:95.5px;width:1320px;border-top:0.5px solid {INK};"></div>')

# ================= 01 anatomy =================
SX, SY = 40, 112
body.append(sec_title(SX, SY, 760, '01', '大样解剖', 'ANATOMY · 日 4× / 中 3×'))
ox, oy = 40, 160  # svg origin on page
svg = [f'<svg width="760" height="350" style="position:absolute;left:{ox}px;top:{oy}px;overflow:visible">']
JX, JY, JS = 128, 22, 4
svg.append(f'<g transform="translate({JX},{JY}) scale({JS})">' +
           counter('jp', 'X', '11军', '11旅团', '2-2-8', ['f', 'f'], 'inf', grain='ctr-grain-lg') + '</g>')
CXo, CYo, CS = 528, 22, 3
svg.append(f'<g transform="translate({CXo},{CYo}) scale({CS})">' +
           counter('cn', 'XXX', '中央', '54军', '2-3-6', ['f', 'f', 't'], 'inf', quality='甲', grain='ctr-grain-lg') + '</g>')


def jp(u, v):
    return JX + JS * u, JY + JS * v


def cn(u, v):
    return CXo + CS * u, CYo + CS * v


def leader(px, py, lx, ly, side):
    # dot at target, elbow to label
    ex = lx + (8 if side == 'L' else -8)
    return (f'<circle cx="{px}" cy="{py}" r="2.2" fill="{CARD}" stroke="{INK}" stroke-width="0.8"></circle>'
            f'<circle cx="{px}" cy="{py}" r="0.8" fill="{INK}"></circle>'
            f'<path d="M{px} {py}L{ex} {ly}L{lx} {ly}" fill="none" stroke="{INK}" stroke-width="0.6"></path>')


svg_labels = []
L = [  # (target u,v, label y, code, title, desc)
    ((12, 5.5), 26, 'A', '色带 · 级别', '高 18%，左写级别'),
    ((16.2, 22), 98, 'B', '兵种符号', '北约框 1.6∶1'),
    ((14.5, 40), 168, 'C', '部队名', 'Noto Sans 700'),
    ((10.5, 54), 236, 'D', '攻 - 防 - 移', 'Barlow 压缩体 700'),
]
R = [
    ((40, 5.5), 26, 'E', '所属番号', '色带右侧，浅色字'),
    ((45.7, 20), 98, 'F', '步数格', '实心=现有'),
    ((66, 34), 168, 'G', '纸板侧边', '右、下各 2px 深一阶'),
    ((64.2, 64.2), 236, 'H', '模切圆角', 'r = 3px，柔和投影'),
]
for (u, v), ly, code, t, d in L:
    px, py = jp(u, v)
    svg.append(leader(px, py, 100, ly, 'L'))
    svg_labels.append(lbl(ox + 0, oy + ly - 9, mono(code, 9.5, RED) + '&nbsp;' + sans(t, 12, 700) + '<br>' + sans(d, 10, 400, INKG), 96, 'right'))
for (u, v), ly, code, t, d in R:
    px, py = jp(u, v)
    svg.append(leader(px, py, 410, ly, 'R'))
    svg_labels.append(lbl(ox + 414, oy + ly - 9, mono(code, 9.5, RED) + '&nbsp;' + sans(t, 12, 700) + '<br>' + sans(d, 10, 400, INKG), 120))
# extra: step legend under F
svg_labels.append(lbl(ox + 414, oy + 124, f'<span style="display:inline-block;width:7px;height:7px;border:1px solid {INK};box-sizing:border-box;vertical-align:-1px;"></span>' + sans('&nbsp;空心=永久损失', 10, 400, INKG) +
                      '<br>' + f'<span style="display:inline-block;width:7px;height:7px;background:{RED};border:0.5px solid {INK};box-sizing:border-box;vertical-align:-1px;"></span>' + sans('&nbsp;朱红=临时损失', 10, 400, INKG)))
# CN dimension lines
c0x, c0y = cn(0, 0); c1x, c1y = cn(64, 64)
dim = f'stroke="{INKG}" stroke-width="0.6" fill="none"'
dy_ = c1y + 16
svg.append(f'<path d="M{c0x} {dy_-4}V{dy_+4}M{c1x} {dy_-4}V{dy_+4}M{c0x} {dy_}H{c1x}" {dim}></path>')
svg.append(f'<path d="M{c0x} {dy_}l4 -2v4zM{c1x} {dy_}l-4 -2v4z" fill="{INKG}"></path>')
svg.append(f'<rect x="{(c0x+c1x)/2-24}" y="{dy_-5}" width="48" height="10" fill="{CARD}"></rect>')
svg.append(f'<text x="{(c0x+c1x)/2}" y="{dy_+3}" text-anchor="middle" font-family="{F_MONO}" font-size="9" fill="{INKG}">64 px</text>')
bx_ = c1x + 16
by0, by1 = cn(0, 0)[1], cn(0, 11.5)[1]
svg.append(f'<path d="M{c1x+8} {by0}H{bx_+4}M{c1x+8} {by1}H{bx_+4}M{bx_} {by0}V{by1}" {dim}></path>')
svg.append(f'<text x="{bx_+6}" y="{(by0+by1)/2+3}" font-family="{F_MONO}" font-size="9" fill="{INKG}">18%</text>')
s0y, s1y = cn(0, 16.4)[1], cn(0, 30.4)[1]
svg.append(f'<path d="M{c1x+8} {s0y}H{bx_+4}M{c1x+8} {s1y}H{bx_+4}M{bx_} {s0y}V{s1y}" {dim}></path>')
svg.append(f'<text x="{bx_+6}" y="{(s0y+s1y)/2+3}" font-family="{F_MONO}" font-size="9" fill="{INKG}">1.6∶1</text>')
# quality callout
qx, qy = cn(57.1, 5.9)
svg.append(f'<circle cx="{qx}" cy="{qy}" r="13" fill="none" stroke="{RED}" stroke-width="0.8" stroke-dasharray="2 2"></circle>')
svg.append(f'<path d="M{qx} {qy-13}V{qy-26}H{qx-30}" fill="none" stroke="{RED}" stroke-width="0.6"></path>')
svg_labels.append(lbl(ox + qx - 254, oy + qy - 34, mono('I', 9.5, RED) + '&nbsp;' + sans('素质', 12, 700) + '&nbsp;&nbsp;' + sans('甲乙丙小字入色带', 10, 400, INKG), 220, 'right'))
svg.append('</svg>')
body.append(''.join(svg))
body.extend(svg_labels)

# captions under counters
def chip(c, name, code, txtc=INK):
    return (f'<div style="display:flex;align-items:center;gap:5px;">'
            f'<span style="width:14px;height:14px;background:{c};border:0.5px solid rgba(36,32,26,.45);box-sizing:border-box;display:inline-block;"></span>'
            f'{sans(name, 10, 500, INK)}{mono(code, 9, INKL)}</div>')

cap_y = oy + 300
body.append(lbl(ox + 128, cap_y - 12, sans('日方 · 11军 6师团 · 步兵第11旅团', 12, 700) + '&nbsp;&nbsp;' + mono('4×  256×256', 10, INKL)))
body.append(lbl(ox + 128, cap_y + 10, '<div style="display:flex;gap:12px;">' + chip(JP['base'], '底', '#CDAE62') + chip(JP['side'], '侧边', '#8A6E2E') + chip(JP['band'], '色带', '#5B2A1E') + chip(JP['txt'], '字', '#24201A') + '</div>'))
body.append(lbl(ox + 528, cap_y - 6 - 50, sans('中方 · XXX 54军 · 中央军 · 甲', 12, 700) + '<br>' + mono('3×  192×192', 10, INKL)))
body.append(lbl(ox + 528, cap_y - 6, '<div style="display:grid;grid-template-columns:auto auto;gap:5px 14px;">' + chip(CN['base'], '底', '#6F8AA3') + chip(CN['side'], '侧边', '#3A5368') + chip(CN['band'], '色带', '#22324A') + chip(CN['txt'], '字', '#F4EEDD') + '</div>'))

# ================= 02 arrays =================
AX, AY = 840, 112
body.append(sec_title(AX, AY, 520, '02', '标准尺寸', '1:1 · 64×64'))
jp_units = [
    ('X', '11军', '11旅团', '2-2-8', 'ff', 'inf', None),
    ('X', '11军', '36旅团', '2-2-8', 'ff', 'inf', None),
    ('XX', '11军', '106师团', '3-3-8', 'fff', 'inf', None),
    ('XX', '11军', '9师团', '4-3-8', 'ffff', 'inf', None),
    ('XX', '11军', '27师团', '3-3-8', 'fff', 'inf', None),
    ('XX', '11军', '101师团', '3-3-8', 'fff', 'inf', None),
    ('X', '11军', '波田支队', '2-2-8', 'ff', 'inf', None),
    ('X', '2军', '骑兵4旅', '1-1-12', 'ff', 'cav', '2军'),
]
cn_units = [
    ('XXX', '中央', '54军', '2-3-6', 'fff', 'inf', '甲'),
    ('XXX', '中央', '71军', '2-3-6', 'fff', 'inf', '甲'),
    ('XXX', '桂', '31军', '2-2-6', 'fff', 'inf', '乙'),
    ('XXX', '川', '67军', '1-2-7', 'ff', 'inf', '乙'),
    ('XXX', '粤', '64军', '2-2-6', 'fff', 'inf', '乙'),
    ('XXX', '东北', '53军', '1-2-6', 'ff', 'inf', '乙'),
    ('XXX', '西北', '59军', '2-2-6', 'fff', 'inf', '甲'),
    ('XXX', '东北', '骑2军', '1-1-10', 'ff', 'cav', '乙'),
    ('III', '中央', '炮兵团', '2-1-4', 'f', 'art', '乙'),
    ('III', '中央', '马当要塞', '0-4-0', 'ff', 'fort', '乙'),
]
gx0 = AX + 4
body.append(lbl(AX, 150, mono('日方', 10, RED, 'letter-spacing:.1em;') + sans('&nbsp;&nbsp;昭五式土黄 · 军色带：', 10.5, 400, INKG) +
                '<span style="display:inline-block;width:18px;height:6px;background:#5B2A1E;vertical-align:1px;"></span>' + mono(' 11军 ', 9.5, INKG) +
                '<span style="display:inline-block;width:18px;height:6px;background:#4A3A22;vertical-align:1px;"></span>' + mono(' 2军', 9.5, INKG)))
for i, (lv, af, nm, st, sp, kd, bnd) in enumerate(jp_units):
    x = gx0 + (i % 4) * 88; y = 174 + (i // 4) * 88
    body.append(place(x, y, csvg(counter('jp', lv, af, nm, st, list(sp), kd, band=ARMY.get(af)))))
body.append(lbl(AX, 352, mono('中方', 10, WATER, 'letter-spacing:.1em;') + sans('&nbsp;&nbsp;国军灰蓝 · 派系只改顶部色带', 10.5, 400, INKG)))
for i, (lv, af, nm, st, sp, kd, q) in enumerate(cn_units):
    x = gx0 + (i % 5) * 88 - (0 if i < 5 else 0); y = 376 + (i // 5) * 88
    body.append(place(x, y, csvg(counter('cn', lv, af, nm, st, list(sp), kd, quality=q, band=FAC[af]))))
# legend column (to right of JP grid)
lg = [f'<div style="font-family:{F_MONO};font-size:9.5px;color:{INKL};letter-spacing:.06em;margin-bottom:6px;">兵种符号</div>']
for kd, nm in [('inf', '步兵'), ('cav', '骑兵'), ('art', '炮兵'), ('fort', '要塞守备')]:
    lg.append(f'<div style="display:flex;align-items:center;gap:8px;height:22px;">'
              f'<svg width="30" height="20" viewBox="14 12 26 21">{symbol(kd, 16.2, 16.4, 22.4, 14, INK)}</svg>{sans(nm, 11, 500)}</div>')
body.append(lbl(AX + 360, 172, ''.join(lg), 150))
fl = [f'<div style="font-family:{F_MONO};font-size:9.5px;color:{INKL};letter-spacing:.06em;margin:0 0 6px;">中方派系色带</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 8px;">']
for k, v in FAC.items():
    fl.append(f'<div style="display:flex;align-items:center;gap:5px;"><span style="width:20px;height:8px;background:{v};display:inline-block;"></span>{sans(k, 10.5, 500)}</div>')
fl.append('</div>')
body.append(lbl(AX + 360, 280, ''.join(fl), 150))

# ================= 03 states =================
TX, TY = 40, 568
body.append(sec_title(TX, TY, 760, '03', '状态', 'STATES · 1:1'))
states = [
    ('满编', '全部实心', None, 'fff'),
    ('临时损失', '朱红步格，可补充', None, 'fft'),
    ('永久损失', '空心步格', None, 'ffp'),
    ('未激活', '降饱和 + 斜纹', 'inactive', 'fff'),
    ('选中', '黄铜双线外框', 'selected', 'fff'),
    ('可移动', '黄铜淡边', 'movable', 'fff'),
    ('已移动', '右下折角', 'moved', 'fff'),
]
for i, (nm, d, stt, sp) in enumerate(states):
    x = TX + 14 + i * 106
    body.append(place(x, 618, csvg(counter('cn', 'XXX', '桂', '31军', '2-2-6', list(sp), 'inf', quality='乙', band=FAC['桂'], state=stt))))
    body.append(lbl(x - 18, 700, mono(f'{i+1:02d}', 9, RED) + '&nbsp;' + sans(nm, 12, 700) + '<br>' + sans(d, 10, 400, INKG), 100, 'center'))
    if i < 6:
        body.append(f'<div style="position:absolute;left:{x+86}px;top:626px;height:60px;border-left:0.5px dashed {CREASE};"></div>')

# ================= 04 stacks =================
KX, KY = 840, 568
body.append(sec_title(KX, KY, 520, '04', '叠放', 'STACK'))
hexpts = lambda cx, cy, r: ' '.join(f'{cx + r*__import__("math").cos(__import__("math").radians(a)):.1f},{cy + r*__import__("math").sin(__import__("math").radians(a)):.1f}' for a in range(0, 360, 60))
st = [f'<svg width="520" height="170" style="position:absolute;left:{KX}px;top:606px;overflow:visible">']
# map paper patch under normal stack
st.append(f'<rect x="0" y="6" width="150" height="150" fill="{MAPP}"></rect>')
st.append(f'<rect x="0" y="6" width="150" height="150" filter="url(#ctr-paper)"></rect>')
st.append(f'<polygon points="{hexpts(75, 82, 58)}" fill="none" stroke="{INK}" stroke-width="0.6" opacity="0.3"></polygon>')
for k, (lv, af, nm, ss, sp) in enumerate([('XX', '11军', '27师团', '3-3-8', 'fff'), ('XX', '11军', '106师团', '3-3-8', 'fff'), ('XX', '11军', '9师团', '4-3-8', 'ffff')]):
    st.append(f'<g transform="translate({34 + k*6},{38 + k*6})">' + counter('jp', lv, af, nm, ss, list(sp), 'inf', band=ARMY[af]) + '</g>')
# arrow between
st.append(f'<path d="M168 82H214" stroke="{INKG}" stroke-width="0.8" fill="none" stroke-dasharray="3 2"></path><path d="M214 78l7 4l-7 4z" fill="{INKG}"></path>')
st.append(f'<text x="192" y="74" text-anchor="middle" font-family="{F_SANS}" font-size="10" fill="{INKG}">点选</text>')
# spread tray
tx0, ty0, tw, th = 236, 18, 280, 104
st.append(f'<g filter="url(#ctr-shadow)"><rect x="{tx0}" y="{ty0}" width="{tw}" height="{th}" rx="2" fill="{CARD}"></rect></g>')
st.append(f'<rect x="{tx0}" y="{ty0}" width="{tw}" height="{th}" rx="2" fill="none" stroke="{BRASS}" stroke-width="1"></rect>')
st.append(f'<rect x="{tx0+3}" y="{ty0+3}" width="{tw-6}" height="{th-6}" rx="1" fill="none" stroke="{BRASS}" stroke-width="0.4" opacity="0.8"></rect>')
st.append(f'<path d="M{tx0+tw/2-8} {ty0+th}L{tx0+tw/2} {ty0+th+9}L{tx0+tw/2+8} {ty0+th}" fill="{CARD}" stroke="{BRASS}" stroke-width="1"></path>')
st.append(f'<rect x="{tx0+tw/2-7}" y="{ty0+th-1.5}" width="14" height="2.5" fill="{CARD}"></rect>')
st.append(f'<text x="{tx0+12}" y="{ty0+16}" font-family="{F_MONO}" font-size="9" fill="{INKG}">格 2923 · 3 枚 · 共 10 步</text>')
st.append(f'<line x1="{tx0+12}" y1="{ty0+21}" x2="{tx0+tw-12}" y2="{ty0+21}" stroke="{CREASE}" stroke-width="0.6"></line>')
for k, (lv, af, nm, ss, sp, stt) in enumerate([('XX', '11军', '9师团', '4-3-8', 'ffff', 'selected'), ('XX', '11军', '106师团', '3-3-8', 'fff', None), ('XX', '11军', '27师团', '3-3-8', 'fft', None)]):
    st.append(f'<g transform="translate({tx0 + 28 + k*80},{ty0 + 30})">' + counter('jp', lv, af, nm, ss, list(sp), 'inf', band=ARMY[af], state=stt) + '</g>')
# target hex below tray
st.append(f'<polygon points="{hexpts(tx0+tw/2, 156, 22)}" fill="none" stroke="{BRASS}" stroke-width="1.2"></polygon>')
st.append(f'<polygon points="{hexpts(tx0+tw/2, 156, 19)}" fill="none" stroke="{BRASS}" stroke-width="0.5"></polygon>')
st.append('</svg>')
body.append(''.join(st))
body.append(lbl(KX, 768, sans('平时：右下斜错 6px，露出下层色带', 10, 400, INKG), 200))
body.append(lbl(KX + 196, 748, '<div style="width:150px;text-align:right;">' + sans('选中后横向摊开：卡片纸托板<br>+ 黄铜细边 + 指向原格小箭头', 10, 400, INKG) + '</div>'))
body.append(lbl(KX + 408, 748, '<div style="width:112px;">' + sans('托板内可点任一枚<br>单独选中、移动', 10, 400, INKG) + '</div>'))

# ================= 05 support =================
PX, PY = 40, 800
body.append(sec_title(PX, PY, 440, '05', '支援标记', 'Ø 40 · 正 / 背'))
sups = [('art', '重炮'), ('eng', '工兵'), ('air', '航空'), ('nav', '舰炮')]
for i, (ic, nm) in enumerate(sups):
    x = PX + 6 + i * 92
    body.append(place(x, 842, f'<svg width="80" height="80" viewBox="0 0 40 40" overflow="visible" style="display:block;overflow:visible">{sup_marker(ic, nm)}</svg>'))
    body.append(place(x + 20, 934, f'<svg width="40" height="40" viewBox="0 0 40 40" overflow="visible" style="display:block;overflow:visible">{sup_marker(ic, nm)}</svg>'))
xu = PX + 6 + 4 * 92
body.append(place(xu, 842, f'<svg width="80" height="80" viewBox="0 0 40 40" overflow="visible" style="display:block;overflow:visible">{sup_marker("art", "重炮", used=True)}</svg>'))
body.append(place(xu + 20, 934, f'<svg width="40" height="40" viewBox="0 0 40 40" overflow="visible" style="display:block;overflow:visible">{sup_marker("art", "重炮", used=True)}</svg>'))
body.append(f'<div style="position:absolute;left:{xu-8}px;top:846px;height:132px;border-left:0.5px dashed {INKL};"></div>')
body.append(lbl(PX - 2, 926, mono('2×', 9, INKL)))
body.append(lbl(PX - 2, 948, mono('1:1', 9, INKL)))
body.append(lbl(xu, 829, mono('背面', 9, INKL), 80, 'center'))

# ================= 06 distant =================
DX, DY = 510, 800
body.append(sec_title(DX, DY, 300, '06', '远景色块', '缩放 < 50%'))
import math
ds = [f'<svg width="300" height="140" style="position:absolute;left:{DX}px;top:840px;overflow:hidden">']
ds.append(f'<rect width="300" height="140" fill="{MAPP}"></rect><rect width="300" height="140" filter="url(#ctr-paper)"></rect>')
# hills & river
ds.append(f'<path d="M150 -10C170 30 210 40 230 70S280 110 310 120" fill="none" stroke="{WATER}" stroke-width="7"></path>')
ds.append(f'<path d="M150 -10C170 30 210 40 230 70S280 110 310 120" fill="none" stroke="{SHALLOW}" stroke-width="3" opacity="0.5"></path>')
for k, r in enumerate([34, 26, 18, 10]):
    ds.append(f'<ellipse cx="60" cy="110" rx="{r*1.5}" ry="{r}" fill="{HILL if k==0 else "none"}" fill-opacity="0.35" stroke="{CONT}" stroke-width="0.6" opacity="0.7"></ellipse>')
R_ = 17
hw = R_ * 1.5; hh = R_ * math.sqrt(3)
for col in range(-1, 14):
    for row in range(-1, 6):
        cx = col * hw; cy = row * hh + (hh / 2 if col % 2 else 0)
        ds.append(f'<polygon points="{hexpts(cx, cy, R_)}" fill="none" stroke="{INK}" stroke-width="0.5" opacity="0.22"></polygon>')


def block(col, row, side, steps, cnt, band=None):
    cx = col * hw; cy = row * hh + (hh / 2 if col % 2 else 0)
    P = JP if side == 'jp' else CN
    b = band or P['band']
    s = 22
    x = cx - s / 2; y = cy - s / 2
    return (f'<g filter="url(#ctr-shadow)"><rect x="{x+1}" y="{y+1}" width="{s}" height="{s}" rx="1.5" fill="{P["side"]}"></rect>'
            f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="1.5" fill="{P["base"]}"></rect></g>'
            f'<rect x="{x}" y="{y}" width="{s}" height="4" fill="{b}"></rect>'
            f'<text x="{cx-1.5}" y="{y+18.5}" text-anchor="middle" font-family="{F_NUM}" font-weight="700" font-size="14" fill="{P["txt"]}">{steps}</text>'
            f'<text x="{x+s-1.6}" y="{y+s-1.8}" text-anchor="end" font-family="{F_NUM}" font-weight="600" font-size="6.5" fill="{P["txt"]}" opacity="0.85">{cnt}</text>')


ds.append(block(9, 0, 'jp', 10, 3))
ds.append(block(10, 2, 'jp', 4, 1))
ds.append(block(7, 1, 'jp', 2, 1))
ds.append(block(3, 1, 'cn', 9, 3, FAC['桂']))
ds.append(block(4, 2, 'cn', 6, 2))
ds.append(block(2, 3, 'cn', 3, 1, FAC['川']))
ds.append('</svg>')
body.append(''.join(ds))
body.append(f'<div style="position:absolute;left:{DX}px;top:840px;width:300px;height:140px;box-sizing:border-box;border:0.75px solid {INK};"></div>')
# legend for block
lgb = (f'<svg width="34" height="34" viewBox="0 0 26 26" style="vertical-align:middle">'
       f'<rect x="2" y="2" width="22" height="22" rx="1.5" fill="{JP["base"]}"></rect><rect x="2" y="2" width="22" height="4" fill="{JP["band"]}"></rect>'
       f'<text x="11.5" y="20.5" text-anchor="middle" font-family="{F_NUM}" font-weight="700" font-size="14" fill="{INK}">10</text>'
       f'<text x="22.4" y="22.2" text-anchor="end" font-family="{F_NUM}" font-weight="600" font-size="6.5" fill="{INK}">3</text></svg>')
body.append(lbl(DX + 312, 846, lgb + '<div style="margin-top:4px;">' + sans('大字 = 格内总步数', 10, 500) + '<br>' + sans('右下小字 = 算子枚数', 10, 400, INKG) + '<br>' + sans('色带 = 主力派系', 10, 400, INKG) + '</div>', 110))

# ================= 07 before/after =================
BX, BY = 960, 800
body.append(sec_title(BX, BY, 400, '07', '现状 → 新版', 'BEFORE / AFTER'))
old = f'''<svg width="90" height="90" viewBox="0 0 64 64" style="display:block;overflow:visible">
<rect x="0.8" y="0.8" width="62.4" height="62.4" rx="5" fill="url(#ctr-old-g)" stroke="#1E2A78" stroke-width="2"></rect>
<rect x="2" y="2" width="60" height="13" rx="3.5" fill="url(#ctr-old-b)"></rect>
<text x="5" y="11.4" font-family="Arial,sans-serif" font-weight="700" font-size="8" fill="#fff">XXX</text>
<text x="42" y="11.6" font-family="sans-serif" font-weight="700" font-size="8" fill="#FFE14A">川</text>
<circle cx="56" cy="8.6" r="4.4" fill="#fff"></circle><text x="56" y="11.4" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="6.2" fill="#6A49C2">丙</text>
<rect x="21" y="18" width="22" height="13" fill="none" stroke="#fff" stroke-width="1.6"></rect><path d="M21 18L32 25L43 18M21 31L32 24.5L43 31" fill="none" stroke="#fff" stroke-width="1.4"></path>
<text x="32" y="42" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="10" fill="#fff">72军</text>
<circle cx="28.5" cy="47.5" r="2.2" fill="#fff"></circle><circle cx="35.5" cy="47.5" r="2.2" fill="#fff"></circle>
<text x="32" y="59" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="10" fill="#fff">1-1-7</text>
</svg>'''
body.append(place(BX + 4, 846, old))
body.append(lbl(BX + 4, 950, mono('现状 · 1.4×', 9, INKL), 90, 'center'))
body.append(f'<svg width="40" height="20" style="position:absolute;left:{BX+102}px;top:880px"><path d="M2 10H30" stroke="{INK}" stroke-width="0.9"></path><path d="M30 5l9 5l-9 5z" fill="{INK}"></path></svg>')
newc = (f'<svg width="90" height="90" viewBox="0 0 64 64" style="display:block;overflow:visible">' +
        counter('cn', 'XXX', '川', '72军', '1-1-7', ['f', 'f', 'p'], 'inf', quality='丙', band=FAC['川'], grain='ctr-grain-md') + '</svg>')
body.append(place(BX + 148, 846, newc))
body.append(lbl(BX + 148, 950, mono('新版 · 1.4×', 9, INKL), 90, 'center'))
# numbered pins on new counter
pins = [(-7, 22, 1), (-7, 54, 2), (53, 21, 3), (56, 40, 4), (70, 60, 5)]
pin_svg = [f'<svg width="120" height="120" style="position:absolute;left:{BX+148}px;top:846px;overflow:visible">']
sc = 90 / 64
for u, v, n in pins:
    x, y = u * sc, v * sc
    pin_svg.append(f'<circle cx="{x}" cy="{y}" r="5.4" fill="{RED}" stroke="{CARD}" stroke-width="0.8"></circle>'
                   f'<text x="{x}" y="{y+2.9}" text-anchor="middle" font-family="{F_MONO}" font-size="7.5" fill="{CARD}">{n}</text>')
pin_svg.append('</svg>')
body.append(''.join(pin_svg))
notes = [('降饱和', '紫/亮蓝 → 灰蓝+细色带'),
         ('压缩数字', '黑体 → Barlow 压缩体'),
         ('步数方块', '圆点 → 方块，三态'),
         ('纸纹', '平涂渐变 → 细噪点'),
         ('侧边厚度', '粗描边 → 2px 纸板边')]
nh = []
for i, (t, d) in enumerate(notes):
    nh.append(f'<div style="display:flex;gap:6px;margin-bottom:3px;line-height:12.5px;">'
              f'<span style="flex:none;width:12px;height:12px;border-radius:50%;background:{RED};color:{CARD};font-family:{F_MONO};font-size:8px;line-height:12px;text-align:center;">{i+1}</span>'
              f'<div style="white-space:nowrap;">{sans(t, 10.5, 700)}<br>{sans(d, 9.5, 400, INKG)}</div></div>')
body.append(lbl(BX + 256, 838, ''.join(nh), 144))

# footer
body.append(lbl(1050, 72, mono('注：数值为示意，以规则书为准', 9, INKL), 230, 'right'))


FONTS = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&amp;family=Noto+Sans+SC:wght@400;500;700&amp;family=ZCOOL+XiaoWei&amp;family=Barlow+Condensed:wght@500;600;700&amp;family=IBM+Plex+Mono:wght@400;500&amp;display=swap'
html = f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>算子设计规范</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="{FONTS}" rel="stylesheet">
<style>
body{{margin:0}}
</style>
</helmet>
<div style="width: {W}px; height: {H}px; position: relative; overflow: hidden; background: {CARD};">
{chr(10).join(body)}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open('/home/user/design/project/Counters.dc.html', 'w', encoding='utf-8').write(html)
print('ok', len(html))
