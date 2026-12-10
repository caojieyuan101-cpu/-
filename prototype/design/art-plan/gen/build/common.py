# Shared helpers for the static mockup builders (output is plain static markup).
FONTS = ('<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900'
         '&amp;family=Noto+Sans+SC:wght@400;500;700&amp;family=ZCOOL+XiaoWei'
         '&amp;family=Barlow+Condensed:wght@500;600;700&amp;family=IBM+Plex+Mono:wght@400;500'
         '&amp;display=swap" rel="stylesheet">')

STYLE = """body{margin:0}
.fb{font-family:'Barlow Condensed',sans-serif}
.fs{font-family:'Noto Serif SC',serif}
.fn{font-family:'Noto Sans SC',sans-serif}
.fm{font-family:'IBM Plex Mono',monospace}
.fz{font-family:'ZCOOL XiaoWei',serif}
.ic{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.dbl{border-bottom:3px double rgba(36,32,26,.55)}"""


def page(title, w, h, body):
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
{FONTS}
<style>
{STYLE}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{
renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
"""


# ---------------------------------------------------------------- icons (24 grid, 1.5 stroke)
ICONS = {
    'move': '<path d="M4 19c2.5-.4 4-1.6 5-3.6s2.2-5.4 4.4-7.2"></path><path d="M11.2 6.6l4.4-1.4 1 4.5"></path><circle cx="4" cy="19" r="1.2"></circle><path d="M19.5 4.5l.01 0"></path>',
    'attack': '<path d="M3 12h12.5"></path><path d="M11.5 7l5 5-5 5"></path><path d="M20.5 5v14"></path>',
    'retreat': '<path d="M20 8.5H9.5a4.75 4.75 0 0 0 0 9.5H13"></path><path d="M12.5 4.5l-4 4 4 4"></path>',
    'supply': '<path d="M4 8.5l8-4 8 4v8l-8 4-8-4z"></path><path d="M4 8.5l8 4 8-4"></path><path d="M12 12.5v8"></path><path d="M8 6.5l8 4"></path>',
    'air': '<path d="M12 3c.9 0 1.4 1 1.4 2.4v4.1l7.1 3.9v1.8l-7.1-2.1v4.4l2.2 1.8v1.4L12 19.8l-3.6 1.1v-1.4l2.2-1.8v-4.4l-7.1 2.1v-1.8l7.1-3.9V5.4C10.6 4 11.1 3 12 3z"></path>',
    'artillery': '<circle cx="12" cy="12" r="2.6"></circle><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4L18 18M18 6l-2.6 2.6M8.6 15.4L6 18"></path>',
    'engineer': '<rect x="3.5" y="6" width="17" height="12" rx="0.5"></rect><path d="M7 15v-5h10v5M12 10v5"></path>',
    'crossing': '<path d="M3 18c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0"></path><path d="M4 13.5c3.5-5 12.5-5 16 0"></path><path d="M8 10.4v4.1M12 9.2v4.8M16 10.4v4.1"></path>',
    'fort': '<path d="M12 3.2l2.3 4.9 5.3.6-3.9 3.7 1 5.3L12 15.1l-4.7 2.6 1-5.3-3.9-3.7 5.3-.6z"></path><path d="M5 20.5h14"></path>',
    'city': '<path d="M3 20.5h18"></path><path d="M5 20.5V11l4-2.5v12"></path><path d="M9 20.5V5h6.5v15.5"></path><path d="M15.5 20.5V12H19v8.5"></path><path d="M11.5 8.5h2M11.5 12h2M11.5 15.5h2"></path>',
    'rail': '<path d="M8.5 3L6 21M15.5 3L18 21"></path><path d="M7.4 7.5h9.2M6.8 12h10.4M6.2 16.5h11.6"></path>',
    'sun': '<circle cx="12" cy="12" r="3.8"></circle><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"></path>',
    'rain': '<path d="M7.5 15.5h9.5a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6.8 9.6a3 3 0 0 0 .7 5.9z"></path><path d="M8.5 18.5l-1 2M12.5 18.5l-1 2M16.5 18.5l-1 2"></path>',
    'undo': '<path d="M8.5 13.5L4 9l4.5-4.5"></path><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"></path>',
    'sound': '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"></path><path d="M15.5 9.2a4 4 0 0 1 0 5.6"></path><path d="M18 6.8a7.4 7.4 0 0 1 0 10.4"></path>',
    'menu': '<path d="M4 7h16M4 12h16M4 17h16"></path>',
    'zoomin': '<circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.3 15.3L20.5 20.5"></path><path d="M8 10.5h5M10.5 8v5"></path>',
    'zoomout': '<circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.3 15.3L20.5 20.5"></path><path d="M8 10.5h5"></path>',
    # extra UI icons
    'flag': '<path d="M5.5 21V3.5"></path><path d="M5.5 4.5h11l-2.2 3.5 2.2 3.5h-11"></path>',
    'hex': '<path d="M7.5 4.5h9L21 12l-4.5 7.5h-9L3 12z"></path>',
    'scale': '<path d="M12 4v16M7 20h10M5 7h14"></path><path d="M5 7l-2.5 6h5zM19 7l-2.5 6h5z"></path>',
    'list': '<path d="M9 7h11M9 12h11M9 17h11"></path><path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01"></path>',
    'dice': '<rect x="4" y="4" width="16" height="16" rx="2.5"></rect><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"></path>',
    'fit': '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"></path>',
    'layers': '<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"></path><path d="M3.5 12.5L12 17l8.5-4.5"></path><path d="M3.5 16.5L12 21l8.5-4.5"></path>',
    'close': '<path d="M6 6l12 12M18 6L6 18"></path>',
    'next': '<path d="M5 5.5l8 6.5-8 6.5z"></path><path d="M17.5 5.5v13"></path>',
    'info': '<circle cx="12" cy="12" r="8.5"></circle><path d="M12 11v5.5M12 7.8h.01"></path>',
    'chev': '<path d="M9 6l6 6-6 6"></path>',
}


def icon(name, size=20, color='currentColor', sw=1.5, extra=''):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" class="ic" '
            f'style="color:{color};stroke-width:{sw};flex:none;{extra}">{ICONS[name]}</svg>')


# ---------------------------------------------------------------- counters
JP = dict(base='#CDAE62', deep='#A98A3E', side='#8A6E2E', band='#5B2A1E', text='#24201A', bandtext='#EADFC3')
CN = dict(base='#6F8AA3', deep='#4E6A84', side='#3A5368', band='#22324A', text='#F4EEDD', bandtext='#E8E1CC')


def defs_counter(p):
    """Filters/patterns used by counters.  p = id prefix"""
    return f"""
<filter id="{p}-shadow" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="1.5" flood-color="#000" flood-opacity="0.35"></feDropShadow></filter>
<filter id="{p}-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n"></feTurbulence><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.05  0 0 0 1.4 -0.35"></feColorMatrix><feComposite in2="SourceGraphic" operator="in"></feComposite></filter>
<filter id="{p}-desat"><feColorMatrix type="saturate" values="0.15"></feColorMatrix><feComponentTransfer><feFuncR type="linear" slope="0.82" intercept="0.06"></feFuncR><feFuncG type="linear" slope="0.82" intercept="0.06"></feFuncG><feFuncB type="linear" slope="0.82" intercept="0.06"></feFuncB></feComponentTransfer></filter>
<pattern id="{p}-inact" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="none"></rect><line x1="0" y1="0" x2="0" y2="4" stroke="#24201A" stroke-width="1" stroke-opacity="0.35"></line></pattern>
"""


def counter(p, x, y, s, side, level, corps, quality, name, stats, steps,
            band=None, inactive=False, symbol='inf', extra='', grain=None):
    """Counter at top-left (x,y), size s px. Drawn on a 64 grid then scaled."""
    c = JP if side == 'jp' else CN
    band = band or c['band']
    k = s / 64.0
    t = c['text']
    # symbol
    sx, sy, sw_, sh = 12, 16, 27, 17
    sym = f'<rect x="{sx}" y="{sy}" width="{sw_}" height="{sh}" fill="none" stroke="{t}" stroke-width="1.5"></rect>'
    if symbol in ('inf', 'mot'):
        sym += (f'<path d="M{sx} {sy}L{sx+sw_} {sy+sh}M{sx+sw_} {sy}L{sx} {sy+sh}" stroke="{t}" stroke-width="1.3"></path>')
    if symbol == 'mot':
        sym += f'<path d="M{sx+13.5} {sy}v{sh}" stroke="{t}" stroke-width="1.3"></path>'
    if symbol == 'art':
        sym += f'<circle cx="{sx+13.5}" cy="{sy+8.5}" r="2.6" fill="{t}"></circle>'
    # steps
    st = ''
    for i, sv in enumerate(steps):
        yy = 16 + i * 6.25
        if sv == 'f':
            st += f'<rect x="45" y="{yy}" width="4.6" height="4.6" fill="{t}"></rect>'
        elif sv == 't':
            st += f'<rect x="45" y="{yy}" width="4.6" height="4.6" fill="#A8352A" stroke="{t}" stroke-width="0.5"></rect>'
        else:
            st += f'<rect x="45.4" y="{yy+0.4}" width="3.8" height="3.8" fill="none" stroke="{t}" stroke-width="0.8"></rect>'
    q = ''
    if quality:
        q = (f'<rect x="53.5" y="2.3" width="7.6" height="7.6" fill="none" stroke="{c["bandtext"]}" stroke-width="0.6" stroke-opacity="0.8"></rect>'
             f'<text x="57.3" y="8.6" text-anchor="middle" class="fn" font-weight="700" font-size="6.2" fill="{c["bandtext"]}">{quality}</text>')
        cx_end = 51.5
    else:
        cx_end = 60.5
    body = f"""
<rect x="2" y="2" width="64" height="64" rx="3" fill="{c['side']}"></rect>
<rect x="0" y="0" width="64" height="64" rx="3" fill="{c['base']}"></rect>
<path d="M0 3Q0 0 3 0H61Q64 0 64 3V11.5H0Z" fill="{band}"></path>
<rect x="0" y="0" width="64" height="64" rx="3" fill="#fff" filter="url(#{grain or (p + '-grain')})" opacity="0.9"></rect>
<rect x="0.6" y="0.6" width="62.8" height="62.8" rx="2.5" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="0.8"></rect>
<line x1="0" y1="11.5" x2="64" y2="11.5" stroke="#000" stroke-opacity="0.25" stroke-width="0.6"></line>
<text x="3.6" y="9.1" class="fb" font-weight="700" font-size="9" letter-spacing="0.3" fill="{c['bandtext']}">{level}</text>
<text x="{cx_end}" y="8.9" text-anchor="end" class="fn" font-weight="700" font-size="7" fill="{c['bandtext']}">{corps}</text>
{q}{sym}{st}
<text x="32" y="44.2" text-anchor="middle" class="fn" font-weight="700" font-size="9.6" fill="{t}">{name}</text>
<text x="32" y="58.6" text-anchor="middle" class="fb" font-weight="700" font-size="15.5" letter-spacing="0.6" fill="{t}">{stats}</text>
"""
    if inactive:
        body = (f'<g filter="url(#{p}-desat)">{body}</g>'
                f'<rect x="0" y="0" width="64" height="64" rx="3" fill="url(#{p}-inact)"></rect>')
    return (f'<g transform="translate({x:.1f} {y:.1f}) scale({k:.4f})" {extra}>'
            f'<g filter="url(#{p}-shadow)">{body}</g></g>')


def support_marker(x, y, label, ic, r=20):
    """Round support marker centred at x,y (40px default)."""
    k = r / 20.0
    return f"""<g transform="translate({x} {y}) scale({k})">
<circle cx="0" cy="1.5" r="20" fill="#000" opacity="0.3"></circle>
<circle cx="0" cy="0" r="20" fill="#171A18"></circle>
<circle cx="0" cy="0" r="18.4" fill="none" stroke="#B8913A" stroke-width="0.9"></circle>
<circle cx="0" cy="0" r="16.4" fill="none" stroke="#B8913A" stroke-width="0.5" stroke-opacity="0.8"></circle>
<g transform="translate(-6.5 -14) scale(0.54)" style="color:#D8B865" class="ic" stroke-width="2.2">{ICONS[ic]}</g>
<text x="0" y="10.6" text-anchor="middle" class="fn" font-weight="700" font-size="8.6" letter-spacing="0.5" fill="#E8E1CC">{label}</text>
</g>"""


def stamp_filter(p, seed=3, a=-2.2, b=2.0, freq=0.75):
    return f"""<filter id="{p}" x="-10%" y="-10%" width="120%" height="120%">
<feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="2" seed="{seed}" result="n"></feTurbulence>
<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 {a} {b}" result="m"></feColorMatrix>
<feComposite in="SourceGraphic" in2="m" operator="in" result="t"></feComposite>
<feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="{seed+5}" result="w"></feTurbulence>
<feDisplacementMap in="t" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G"></feDisplacementMap>
</filter>"""


def stamp(text, color='#A8352A', w=96, h=34, rot=-8, fid='stamp', size=15, sub=None):
    """Rectangular seal stamp (svg). Uses filter id fid (must be defined in a defs block on page)."""
    sub_svg = ''
    ty = h / 2 + size * 0.36
    if sub:
        ty = h / 2 + size * 0.36 - 4
        sub_svg = (f'<text x="{w/2}" y="{h-5}" text-anchor="middle" class="fm" font-size="6.5" '
                   f'letter-spacing="1" fill="{color}">{sub}</text>')
    return (f'<svg width="{w+8}" height="{h+8}" viewBox="-4 -4 {w+8} {h+8}" '
            f'style="transform:rotate({rot}deg);mix-blend-mode:multiply;opacity:0.9;display:block">'
            f'<g filter="url(#{fid})">'
            f'<rect x="1.2" y="1.2" width="{w-2.4}" height="{h-2.4}" rx="2" fill="none" stroke="{color}" stroke-width="2.4"></rect>'
            f'<rect x="4.4" y="4.4" width="{w-8.8}" height="{h-8.8}" rx="1" fill="none" stroke="{color}" stroke-width="0.8"></rect>'
            f'<text x="{w/2}" y="{ty}" text-anchor="middle" class="fs" font-weight="900" font-size="{size}" '
            f'letter-spacing="3" fill="{color}">{text}</text>{sub_svg}</g></svg>')


def grain_overlay(p, opacity=0.06, freq=0.8, w='100%', h='100%', blend='multiply', seed=2):
    return (f'<svg style="position:absolute;left:0;top:0;width:{w};height:{h};pointer-events:none;'
            f'mix-blend-mode:{blend};opacity:{opacity}" preserveAspectRatio="none">'
            f'<filter id="{p}"><feTurbulence type="fractalNoise" baseFrequency="{freq}" numOctaves="3" seed="{seed}"></feTurbulence>'
            f'<feColorMatrix type="saturate" values="0"></feColorMatrix></filter>'
            f'<rect width="100%" height="100%" filter="url(#{p})"></rect></svg>')
