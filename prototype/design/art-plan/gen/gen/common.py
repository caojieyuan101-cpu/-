import math
FONTS = '<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&family=Noto+Sans+SC:wght@400;500;700&family=ZCOOL+XiaoWei&family=Barlow+Condensed:wght@500;600;700&display=swap&family=IBM+Plex+Mono:wght@400;500" rel="stylesheet">'
FONTS = '<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&amp;family=Noto+Sans+SC:wght@400;500;700&amp;family=ZCOOL+XiaoWei&amp;family=Barlow+Condensed:wght@500;600;700&amp;family=IBM+Plex+Mono:wght@400;500&amp;display=swap" rel="stylesheet">'
SERIF = "'Noto Serif SC',serif"
SANS = "'Noto Sans SC',sans-serif"
BAR = "'Barlow Condensed',sans-serif"
MONO = "'IBM Plex Mono','Noto Sans SC',monospace"
ZC = "'ZCOOL XiaoWei','Noto Serif SC',serif"

def f(v):
    s = ('%.2f' % v).rstrip('0').rstrip('.')
    return '0' if s == '-0' else s

def hexpts(cx, cy, r=18):
    pts = []
    for k in range(6):
        a = math.radians(-90 + 60 * k)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return ' '.join(f'{f(x)},{f(y)}' for x, y in pts)

def wrap(title, w, h, body, prefix):
    return f'''<!doctype html>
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
body{{margin:0}}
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
'''

# counter symbols (viewBox 0 0 68 68, face 64 at origin, side 2px)
def counter_symbol(id_, base, side, band, txt, lvl, unit, name, stats, steps, quality=''):
    st = ''
    for i, s in enumerate(steps):
        y = 19 + i * 6
        if s == 'f':
            st += f'<rect x="48" y="{y}" width="4.5" height="4.5" fill="{txt}"/>'
        elif s == 'e':
            st += f'<rect x="48.5" y="{y+0.5}" width="3.5" height="3.5" fill="none" stroke="{txt}" stroke-width="1"/>'
        else:
            st += f'<rect x="48" y="{y}" width="4.5" height="4.5" fill="#A8352A"/>'
    bandtxt = '#F4EEDD'
    return f'''<symbol id="{id_}" viewBox="0 0 68 68">
<rect x="2" y="2" width="64" height="64" rx="3" fill="{side}"/>
<rect x="0" y="0" width="64" height="64" rx="3" fill="{base}"/>
<path d="M3,0 H61 A3,3 0 0 1 64,3 V11.5 H0 V3 A3,3 0 0 1 3,0 Z" fill="{band}"/>
<text x="4" y="9.3" font-family="{BAR}" font-weight="700" font-size="9" fill="{bandtxt}">{lvl}</text>
<text x="60" y="9" text-anchor="end" font-family="{SANS}" font-weight="700" font-size="7.5" fill="{bandtxt}">{unit}</text>
<rect x="15" y="18" width="27" height="17" fill="none" stroke="{txt}" stroke-width="1.6"/>
<path d="M15,18 L42,35 M42,18 L15,35" stroke="{txt}" stroke-width="1.4"/>
{st}
<text x="32" y="46" text-anchor="middle" font-family="{SANS}" font-weight="700" font-size="9.5" fill="{txt}">{name}</text>
<text x="32" y="60" text-anchor="middle" font-family="{BAR}" font-weight="700" font-size="15" fill="{txt}">{stats}</text>
<rect x="0" y="0" width="64" height="64" rx="3" fill="#24201A" filter="url(#PFX-grain)" opacity="0.5"/>
</symbol>'''

GRAIN = '''<filter id="PFX-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.12  0 0 0 0 0.1  0 0 0 -1.6 0.95"/><feComposite in2="SourceGraphic" operator="in"/></filter>'''
