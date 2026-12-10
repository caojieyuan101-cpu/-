import ast,math
head,filters,tail=ast.literal_eval(open('/home/user/poster/parts.py').read())
head=head.replace('<title>主海报 武汉会战</title>','<title>四格 寸土必争</title>')
R,B,C,K='#b8261c','#1d3c78','#e9dcbf','#1a1613'
def sun(cx,cy,r):
    pts=[]
    for i in range(24):
        a=math.pi*2*i/24-math.pi/2; rr=r if i%2==0 else r*0.62
        pts.append(f'{cx+rr*math.cos(a):.1f},{cy+rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{C}"/><circle cx="{cx}" cy="{cy}" r="{r*0.5:.1f}" fill="{B}"/><circle cx="{cx}" cy="{cy}" r="{r*0.42:.1f}" fill="{C}"/>'
p1=f'''<path d="M20 90 L250 90 L250 372 L20 372 Z" fill="{R}"/>
<path d="M124 110 L150 110 L150 372 L124 372 Z" fill="{K}"/>
<path d="M128 110 L137 80 L146 110 Z" fill="{C}" stroke="{K}" stroke-width="3"/>
<path d="M60 312 L214 312 L230 372 L44 372 Z" fill="{K}"/>
{''.join(f'<rect x="72" y="{y}" width="140" height="34" rx="17" fill="{C}" stroke="{K}" stroke-width="6"/>' for y in (180,212,244,276))}
<path d="M70 196 C60 160 90 150 118 156 L178 164 C196 168 196 186 180 190 L120 186 Z" fill="{C}" stroke="{K}" stroke-width="6"/>
<path d="M84 300 L86 340 M120 304 L124 350" stroke="{C}" stroke-width="4"/>'''
p2=f'''<rect x="0" y="80" width="262" height="130" fill="{R}"/>
<path d="M10 230 C60 216 100 244 150 230 C200 216 230 238 262 230 L262 372 L10 372 Z" fill="{B}"/>
<path d="M20 280 C60 270 90 290 130 280 M150 300 C190 290 220 310 250 300 M30 330 C70 320 100 340 140 330" stroke="{C}" stroke-width="4" fill="none"/>
<path d="M10 210 L262 196" stroke="{K}" stroke-width="5"/>
{''.join(f'<ellipse cx="{24+i*26}" cy="{209-i*1.4:.0f}" rx="13" ry="7" fill="none" stroke="{K}" stroke-width="5"/>' for i in range(10))}
<path d="M182 180 L262 150 L262 196 L190 206 Z" fill="{K}"/>
<path d="M210 150 L232 150 L232 172 L210 178 Z" fill="{K}"/>
<path d="M0 214 L0 120 L30 112 L52 130 L96 126 L118 214 Z" fill="{K}"/>
<path d="M70 134 L150 112" stroke="{K}" stroke-width="12"/>
<path d="M58 128 L88 118 L94 140 L62 146 Z" fill="{K}"/>
<path d="M20 150 L40 200 M80 160 L96 206" stroke="{C}" stroke-width="4"/>'''
p3=f'''<path d="M0 372 L60 200 L100 260 L160 120 L230 250 L262 210 L262 372 Z" fill="{K}"/>
<path d="M60 200 L78 226 L66 234 Z M160 120 L182 160 L160 170 L146 152 Z" fill="{C}"/>
<path d="M30 340 L80 280 M150 340 L190 240 M210 350 L240 300" stroke="{C}" stroke-width="4"/>
<path d="M0 372 L262 372 L262 330 C200 316 120 340 0 322 Z" fill="{R}"/>
{''.join(f'<g transform="translate({x} {y})"><circle r="7" fill="{K}"/><path d="M-8 6 L8 6 L10 30 L-10 30 Z" fill="{K}"/><path d="M6 6 L18 -22" stroke="{K}" stroke-width="3"/></g>' for x,y in [(160,88),(130,160),(190,146)])}'''
p4=f'''<path d="M60 90 C120 70 180 110 250 92 L250 260 C190 276 120 240 60 258 Z" fill="{R}"/>
<path d="M60 90 C92 80 122 86 150 94 L150 176 C122 168 92 164 60 172 Z" fill="{B}"/>
{sun(105,131,30)}
<path d="M52 80 L64 80 L64 372 L52 372 Z" fill="{K}"/>
<circle cx="58" cy="76" r="8" fill="{K}"/>
<path d="M30 300 L90 290 L96 326 L86 346 L34 346 Z" fill="{C}" stroke="{K}" stroke-width="5"/>
<path d="M40 314 L88 308 M40 330 L88 324" stroke="{K}" stroke-width="4"/>
<path d="M24 346 L100 340 L110 372 L14 372 Z" fill="{K}"/>'''
heads=['寸土必争','封锁长江','死守大别','最后胜利']
panels=[(p1,24,24),(p2,314,24),(p3,24,424),(p4,314,424)]
g=''.join(f'<g transform="translate({x} {y})"><rect x="0" y="0" width="262" height="380" fill="{C}" stroke="{K}" stroke-width="6"/><svg x="0" y="0" width="262" height="380" viewBox="0 0 262 380">{p}</svg></g>' for p,x,y in panels)
labels=''.join(f'<div style="position: absolute; left: {x}px; top: {y+14}px; width: 262px; text-align: center; font-weight: 900; font-size: 46px; line-height: 1; letter-spacing: 4px; filter: url(#r)">{h}</div>' for h,(p,x,y) in zip(heads,panels))
body=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: {C}; font-family: 'Noto Serif SC', serif; color: {K}">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}</defs>
<g filter="url(#r)">{g}</g>
<rect width="600" height="860" filter="url(#g)" opacity="0.55"/>
<rect width="600" height="860" filter="url(#w)" opacity="0.7"/>
</svg>
{labels}
<div style="position: absolute; left: 24px; right: 24px; bottom: 18px; display: flex; justify-content: space-between; font-weight: 600; font-size: 15px; letter-spacing: 3px"><span>（一）（二）（三）（四）</span><span>兵棋宣传画 第三号</span></div>
</div>
'''
open('/home/user/poster/project/Four.dc.html','w').write(head+body+tail)
