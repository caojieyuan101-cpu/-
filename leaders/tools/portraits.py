"""自绘木刻风将领头像生成器：读 leaders.json，写 portraits/<id>.svg。
不是照片肖像，只按发型/眼镜/胡子/脸型等少量特征做示意。"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
INK, PAPER, RED = '#24201a', '#efe4c8', '#a8352a'
SIDE = {'JP': '#d9a93a', 'CN': '#3c6684'}
FACE = {'oval': (37, 46), 'round': (41, 44), 'long': (35, 50), 'square': (40, 46), 'narrow': (33, 47)}

def star(cx, cy, r, fill):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.42
        pts.append(f'{cx + rr * math.cos(a):.1f},{cy + rr * math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{fill}"/>'

def sun(cx, cy, r):
    s = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{PAPER}"/>', f'<circle cx="{cx}" cy="{cy}" r="{r*0.45:.1f}" fill="{SIDE["CN"]}"/>']
    for i in range(12):
        a = i * math.pi / 6
        s.append(f'<line x1="{cx+r*0.55*math.cos(a):.1f}" y1="{cy+r*0.55*math.sin(a):.1f}" x2="{cx+r*0.9*math.cos(a):.1f}" y2="{cy+r*0.9*math.sin(a):.1f}" stroke="{SIDE["CN"]}" stroke-width="1"/>')
    return ''.join(s)

def portrait(L):
    lk, side, pid = L['look'], L['side'], L['id']
    rx, ry = FACE[lk['face']]
    cx, cy = 100, 114
    top = cy - ry
    o = []
    o.append(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240">
<title>{L['name']}（自绘示意）</title>
<defs>
<filter id="r{pid}" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="{len(pid)*7}"/><feDisplacementMap in="SourceGraphic" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="g{pid}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 0.14 0 0 0 0 0.12 0 0 0 0 0.1 0 0 0 1.4 -0.62"/></filter>
<clipPath id="f{pid}">{face_shape(lk['face'], cx, cy, rx, ry, clip=True)}</clipPath>
<clipPath id="b{pid}"><rect x="6" y="6" width="188" height="228"/></clipPath>
</defs>
<rect width="200" height="240" fill="{PAPER}"/>
<g clip-path="url(#b{pid})" filter="url(#r{pid})">''')
    # 背景色块：拱形 + 横向刀痕
    col = SIDE[side]
    o.append(f'<path d="M22 234 V96 A78 78 0 0 1 178 96 V234 Z" fill="{col}"/>')
    for i, y in enumerate(range(30, 234, 7)):
        x1 = 26 + (i * 37) % 23
        x2 = 174 - (i * 53) % 29
        o.append(f'<path d="M{x1} {y} Q100 {y-1.5} {x2} {y+0.5}" stroke="{PAPER}" stroke-width="{0.8 + (i%3)*0.35:.2f}" fill="none" opacity="0.55"/>')
    # 肩与军服
    o.append(f'<path d="M4 240 L10 214 Q20 186 62 174 L82 168 L118 168 L138 174 Q180 186 190 214 L196 240 Z" fill="{INK}"/>')
    # 左肩受光刀痕
    for k in range(5):
        o.append(f'<path d="M{18+k*7} {236-k*2} Q{30+k*6} {200-k*3} {62+k*3} {182-k}" stroke="{PAPER}" stroke-width="1.3" fill="none" opacity="0.8"/>')
    # 肩章
    o.append(f'<path d="M30 190 L58 178 L62 186 L34 199 Z" fill="{col}" stroke="{PAPER}" stroke-width="1"/>')
    o.append(f'<path d="M170 190 L142 178 L138 186 L166 199 Z" fill="{col}" stroke="{PAPER}" stroke-width="1"/>')
    # 脖子
    o.append(f'<path d="M84 {cy+ry-10} L84 176 L116 176 L116 {cy+ry-10} Z" fill="{PAPER}" stroke="{INK}" stroke-width="3"/>')
    for k in range(4):
        o.append(f'<line x1="{104+k*4}" y1="{cy+ry-6}" x2="{100+k*4}" y2="175" stroke="{INK}" stroke-width="1.8"/>')
    o.append(f'<path d="M84 {cy+ry-8} Q100 {cy+ry+8} 116 {cy+ry-8} L116 {cy+ry+4} Q100 {cy+ry+14} 84 {cy+ry+4} Z" fill="{INK}"/>')
    # 领子
    if side == 'JP':
        o.append(f'<path d="M80 168 L100 186 L120 168 L124 182 L100 196 L76 182 Z" fill="{INK}" stroke="{PAPER}" stroke-width="1.5"/>')
        o.append(f'<rect x="78" y="174" width="12" height="8" fill="{RED}" transform="rotate(30 84 178)"/><rect x="110" y="174" width="12" height="8" fill="{RED}" transform="rotate(-30 116 178)"/>')
    else:
        o.append(f'<path d="M78 166 L100 190 L86 202 L70 178 Z" fill="{INK}" stroke="{PAPER}" stroke-width="1.6"/><path d="M122 166 L100 190 L114 202 L130 178 Z" fill="{INK}" stroke="{PAPER}" stroke-width="1.6"/>')
        o.append(f'<rect x="76" y="180" width="9" height="6" fill="{RED}" transform="rotate(50 80 183)"/><rect x="115" y="180" width="9" height="6" fill="{RED}" transform="rotate(-50 120 183)"/>')
    for y in (206, 222):
        o.append(f'<circle cx="100" cy="{y}" r="2.6" fill="{PAPER}"/>')
    if side == 'CN':  # 武装带
        o.append(f'<path d="M140 176 L84 240" stroke="{PAPER}" stroke-width="2" fill="none" opacity="0.85"/>')
    # 耳朵
    for s in (-1, 1):
        o.append(f'<ellipse cx="{cx+s*(rx+2)}" cy="{cy+2}" rx="5" ry="9" fill="{PAPER}" stroke="{INK}" stroke-width="3"/>')
    # 脸
    o.append(face_shape(lk['face'], cx, cy, rx, ry, fill=PAPER))
    # 右侧阴影排线
    o.append(f'<g clip-path="url(#f{pid})">')
    for k in range(-12, 16):
        x = cx + rx * 0.38 + k * 5
        o.append(f'<line x1="{x}" y1="{cy-ry}" x2="{x-24}" y2="{cy+ry}" stroke="{INK}" stroke-width="2"/>')
    o.append(f'<rect x="{cx-rx-2}" y="{cy-ry}" width="{rx*1.35:.1f}" height="{ry*2}" fill="{PAPER}"/>')
    # 脸部靠左再盖一次，留出右侧阴影带
    o.append('</g>')
    o.append(f'<g clip-path="url(#f{pid})"><path d="M{cx+rx*0.35:.1f} {cy-ry} Q{cx+rx*0.6:.1f} {cy} {cx+rx*0.2:.1f} {cy+ry}" stroke="{INK}" stroke-width="2.4" fill="none"/></g>')
    # 头发
    hair = lk['hair']
    if hair == 'shaved':
        o.append(f'<g clip-path="url(#f{pid})">')
        for i in range(120):
            a = (i * 137.5) % 360
            rr = (i * 7919 % 100) / 100
            hx = cx + math.cos(math.radians(a)) * rx * rr
            hy = top + 3 + (i * 31 % 17)
            o.append(f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="0.7" fill="{INK}" opacity="0.55"/>')
        o.append('</g>')
    elif hair == 'bald':
        for s in (-1, 1):
            o.append(f'<path d="M{cx+s*rx*0.92:.1f} {cy-12} Q{cx+s*(rx+3)} {cy-2} {cx+s*rx*0.96:.1f} {cy+6}" stroke="{INK}" stroke-width="4" fill="none"/>')
    elif hair == 'parted':
        o.append(f'<path d="M{cx-rx-2} {cy-6} Q{cx-rx-4} {top-8} {cx} {top-9} Q{cx+rx+6} {top-8} {cx+rx+2} {cy-8} Q{cx+rx*0.5:.1f} {top+10} {cx-rx*0.25:.1f} {top+6} Q{cx-rx*0.7:.1f} {top+14} {cx-rx-2} {cy-6} Z" fill="{INK}"/>')
        o.append(f'<path d="M{cx-rx*0.3:.1f} {top-7} Q{cx-rx*0.35:.1f} {top} {cx-rx*0.28:.1f} {top+6}" stroke="{PAPER}" stroke-width="1.6" fill="none"/>')
        for k in range(4):
            o.append(f'<path d="M{cx-rx*0.1+k*8:.1f} {top-6} Q{cx+k*8+6} {top} {cx+rx*0.6:.1f} {top+6+k*2}" stroke="{PAPER}" stroke-width="0.9" fill="none" opacity="0.7"/>')
    else:  # short：帽下鬓角
        for s in (-1, 1):
            o.append(f'<path d="M{cx+s*rx*0.95:.1f} {cy-20} L{cx+s*rx*0.98:.1f} {cy-2}" stroke="{INK}" stroke-width="5"/>')
    # 眉眼
    ey = cy - 4
    for s in (-1, 1):
        ex = cx + s * 13
        o.append(f'<path d="M{ex-s*8} {ey-11} L{ex+s*9} {ey-14}" stroke="{INK}" stroke-width="4.2" stroke-linecap="round"/>')
        o.append(f'<path d="M{ex-7} {ey} Q{ex} {ey-4} {ex+7} {ey}" stroke="{INK}" stroke-width="2.6" fill="none"/>')
        o.append(f'<circle cx="{ex}" cy="{ey+0.5}" r="2.3" fill="{INK}"/>')
    # 鼻
    o.append(f'<path d="M{cx-1} {ey+1} L{cx-5} {cy+13} Q{cx} {cy+16} {cx+5} {cy+13}" stroke="{INK}" stroke-width="2.6" fill="none" stroke-linejoin="round"/>')
    # 胡子与嘴
    m, my = lk['mustache'], cy + 20
    if m == 'small':
        o.append(f'<path d="M{cx-7} {my-1} Q{cx} {my-4} {cx+7} {my-1} L{cx+6} {my+2} Q{cx} {my} {cx-6} {my+2} Z" fill="{INK}"/>')
    elif m == 'brush':
        o.append(f'<path d="M{cx-12} {my} Q{cx} {my-6} {cx+12} {my} L{cx+11} {my+3} Q{cx} {my+1} {cx-11} {my+3} Z" fill="{INK}"/>')
    elif m == 'full':
        o.append(f'<path d="M{cx-17} {my+3} Q{cx-10} {my-6} {cx} {my-3} Q{cx+10} {my-6} {cx+17} {my+3} Q{cx+8} {my+1} {cx} {my+2} Q{cx-8} {my+1} {cx-17} {my+3} Z" fill="{INK}"/>')
    o.append(f'<path d="M{cx-9} {cy+27} Q{cx} {cy+29} {cx+9} {cy+27}" stroke="{INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>')
    if lk['age'] >= 1:
        for s in (-1, 1):
            o.append(f'<path d="M{cx+s*9} {cy+12} Q{cx+s*15} {cy+20} {cx+s*13} {cy+28}" stroke="{INK}" stroke-width="1.4" fill="none"/>')
    if lk['age'] >= 2 and not lk['cap']:
        for k in range(3):
            o.append(f'<path d="M{cx-14} {top+12+k*5} Q{cx} {top+10+k*5} {cx+14} {top+12+k*5}" stroke="{INK}" stroke-width="1.1" fill="none"/>')
    # 眼镜
    if lk['glasses']:
        for s in (-1, 1):
            o.append(f'<circle cx="{cx+s*13}" cy="{ey}" r="9" fill="none" stroke="{INK}" stroke-width="2.4"/>')
            o.append(f'<line x1="{cx+s*22}" y1="{ey-1}" x2="{cx+s*(rx+1)}" y2="{ey-3}" stroke="{INK}" stroke-width="2"/>')
        o.append(f'<path d="M{cx-4} {ey-1} Q{cx} {ey-4} {cx+4} {ey-1}" stroke="{INK}" stroke-width="2" fill="none"/>')
    # 军帽
    if lk['cap']:
        w = rx + 12
        cyb = top + 10
        band = RED if side == 'JP' else INK
        o.append(f'<path d="M{cx-w} {cyb-6} Q{cx-w-4} {top-22} {cx} {top-26} Q{cx+w+4} {top-22} {cx+w} {cyb-6} Z" fill="{INK}"/>')
        o.append(f'<path d="M{cx-w+6} {top-16} Q{cx} {top-24} {cx+w-10} {top-18}" stroke="{PAPER}" stroke-width="1.2" fill="none" opacity="0.7"/>')
        o.append(f'<path d="M{cx-rx-2} {cyb-8} L{cx+rx+2} {cyb-8} L{cx+rx+2} {cyb+2} L{cx-rx-2} {cyb+2} Z" fill="{band}" stroke="{PAPER}" stroke-width="1"/>')
        o.append(f'<path d="M{cx-rx} {cyb+2} Q{cx} {cyb+16} {cx+rx} {cyb+2} Q{cx} {cyb+8} {cx-rx} {cyb+2} Z" fill="{INK}"/>')
        if side == 'JP':
            o.append(star(cx, cyb - 15, 6.5, '#e0b43a'))
        else:
            o.append(sun(cx, cyb - 15, 6.5))
    o.append('</g>')
    o.append(f'<rect width="200" height="240" filter="url(#g{pid})" opacity="0.55"/>')
    o.append(f'<rect x="6" y="6" width="188" height="228" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    o.append('</svg>')
    return '\n'.join(o)

def face_shape(kind, cx, cy, rx, ry, fill=None, clip=False):
    if kind == 'square':
        d = (f'M{cx-rx} {cy-ry*0.55:.1f} Q{cx-rx} {cy-ry} {cx} {cy-ry} Q{cx+rx} {cy-ry} {cx+rx} {cy-ry*0.55:.1f} '
             f'L{cx+rx-2} {cy+ry*0.45:.1f} Q{cx+rx-6} {cy+ry} {cx} {cy+ry} Q{cx-rx+6} {cy+ry} {cx-rx+2} {cy+ry*0.45:.1f} Z')
    else:
        d = (f'M{cx} {cy-ry} C{cx+rx*1.1:.1f} {cy-ry} {cx+rx*1.05:.1f} {cy+ry*0.5:.1f} {cx} {cy+ry} '
             f'C{cx-rx*1.05:.1f} {cy+ry*0.5:.1f} {cx-rx*1.1:.1f} {cy-ry} {cx} {cy-ry} Z')
    if clip:
        return f'<path d="{d}"/>'
    return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="4"/>'

if __name__ == '__main__':
    data = json.load(open(os.path.join(ROOT, 'leaders.json'), encoding='utf-8'))
    for L in data['leaders']:
        with open(os.path.join(ROOT, 'portraits', L['id'] + '.svg'), 'w', encoding='utf-8') as f:
            f.write(portrait(L))
    print('ok', len(data['leaders']))
