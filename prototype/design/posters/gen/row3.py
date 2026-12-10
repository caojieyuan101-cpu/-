import ast,math,random
head0,filters,tail=ast.literal_eval(open('/home/user/poster/parts.py').read())
C,K,R='#e9dcbf','#1a1613','#b8261c'
P='/home/user/poster/project/'
def head(t): return head0.replace('<title>主海报 武汉会战</title>',f'<title>{t}</title>')
def wrap(bg,svg,html,extra_defs=''):
    return f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: {bg}; font-family: 'Noto Serif SC', serif; color: {K}">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}{extra_defs}</defs>
{svg}
<rect width="600" height="860" filter="url(#g)" opacity="0.55"/>
<rect width="600" height="860" filter="url(#w)" opacity="0.6"/>
</svg>
{html}
</div>
'''
def sun(cx,cy,r,fg,bg):
    pts=[]
    for i in range(24):
        a=math.pi*2*i/24-math.pi/2; rr=r if i%2==0 else r*0.62
        pts.append(f'{cx+rr*math.cos(a):.1f},{cy+rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{fg}"/><circle cx="{cx}" cy="{cy}" r="{r*0.5:.1f}" fill="{bg}"/><circle cx="{cx}" cy="{cy}" r="{r*0.42:.1f}" fill="{fg}"/>'

# ---- A green helmet
random.seed(3)
G,GD='#5f9a3e','#2f5a22'
people=''
kinds=['sold','farm','work','stud']
for i,(x,h) in enumerate([(160,96),(204,118),(250,132),(300,140),(350,128),(396,114),(440,96)]):
    k=kinds[i%4];y=430
    people+=f'<g transform="translate({x} {y})" stroke="{C}" stroke-width="3" paint-order="stroke"><circle cx="0" cy="{-h}" r="17"/><path d="M-22 {-h+18} C-10 {-h+14} 10 {-h+14} 22 {-h+18} L26 10 L-26 10 Z"/>'
    if k=='sold': people+=f'<path d="M-20 {-h-6} C-18 {-h-26} 18 {-h-26} 20 {-h-6} L26 {-h} L-26 {-h} Z"/><path d="M18 0 L26 {-h-50}" stroke="{K}" stroke-width="6"/><path d="M24 {-h-50} L30 {-h-80} L30 {-h-50}Z" fill="{C}"/>'
    if k=='farm': people+=f'<path d="M-34 {-h-10} L0 {-h-30} L34 {-h-10} Z"/><path d="M-20 -10 L-36 {-h-40}" stroke="{K}" stroke-width="5"/><path d="M-46 {-h-46} L-26 {-h-50} L-30 {-h-30} Z"/>'
    if k=='work': people+=f'<path d="M22 {-h+30} L40 {-h-30}" stroke="{K}" stroke-width="6"/><rect x="30" y="{-h-46}" width="24" height="16"/>'
    if k=='stud': people+=f'<rect x="-20" y="{-h-22}" width="40" height="10"/><rect x="18" y="{-h+40}" width="22" height="30" fill="{C}" stroke="{K}" stroke-width="3"/>'
    people+='</g>'
helmet=f'<path d="M110 760 C100 640 120 470 300 430 C480 470 500 640 490 760 L540 800 L60 800 Z" fill="{G}" stroke="{K}" stroke-width="6"/><path d="M60 800 L540 800 L520 820 L80 820 Z" fill="{GD}"/><path d="M150 720 C150 600 190 500 260 460" stroke="{C}" stroke-width="10" fill="none" opacity="0.5"/>'
svgA=f'''<rect width="600" height="860" fill="{G}"/>
<g filter="url(#soft2)"><ellipse cx="300" cy="520" rx="250" ry="320" fill="{C}"/></g>
<g filter="url(#r)">{helmet}{sun(200,640,40,C,G)}<g fill="{K}">{people}</g></g>'''
htmlA=f'''<div style="position: absolute; left: 0; right: 0; top: 34px; text-align: center; font-weight: 900; font-size: 74px; line-height: 1; letter-spacing: 10px; color: {K}; filter: url(#r)">人人上阵</div>
<div style="position: absolute; left: 0; right: 0; top: 122px; text-align: center; font-weight: 600; font-size: 20px; letter-spacing: 8px; color: {K}">兵农工学 · 共守武汉</div>
<div style="position: absolute; left: 20px; bottom: 30px; writing-mode: vertical-rl; font-weight: 600; font-size: 14px; letter-spacing: 3px">兵棋宣传画 第五号</div>'''
open(P+'Green.dc.html','w').write(head('人人上阵')+wrap(G,svgA,htmlA,'<filter id="soft2"><feGaussianBlur stdDeviation="40"/></filter>')+tail)

# ---- B ochre four panels
Y,OK='#d6b24a','#23281c'
def tower(x,h):
    h=int(h*0.8)
    s=f'<rect x="{x}" y="{360-h}" width="80" height="{h}" fill="{Y}" stroke="{OK}" stroke-width="6"/>'
    for j in range(360-h+20,360,24): s+=f'<path d="M{x} {j} L{x+80} {j}" stroke="{OK}" stroke-width="4"/>'
    for j,yy in enumerate(range(360-h+20,360,24)):
        for xx in range(x+(20 if j%2 else 0),x+80,40): s+=f'<path d="M{xx} {yy} L{xx} {yy+24}" stroke="{OK}" stroke-width="4"/>'
    s+=''.join(f'<rect x="{x+i*20}" y="{360-h-16}" width="12" height="16" fill="{Y}" stroke="{OK}" stroke-width="5"/>' for i in range(4))
    s+=f'<path d="M{x+40} {360-h-10} L{x+100} {360-h-44}" stroke="{OK}" stroke-width="16"/><circle cx="{x+100}" cy="{360-h-44}" r="8" fill="{Y}" stroke="{OK}" stroke-width="5"/>'
    return s
b1=tower(30,200)+tower(130,250)
b2=''.join(f'<path d="M{-10+i*44} {390} L{150+i*30} {150-i*10}" stroke="{OK}" stroke-width="30" stroke-linecap="butt"/><path d="M{-10+i*44} {390} L{150+i*30} {150-i*10}" stroke="{Y}" stroke-width="18"/><circle cx="{150+i*30}" cy="{150-i*10}" r="15" fill="{Y}" stroke="{OK}" stroke-width="6"/><circle cx="{150+i*30}" cy="{150-i*10}" r="5" fill="{OK}"/>' for i in range(4))
b2+=''.join(f'<path d="M{x} {y} l18 -30 l10 26 l20 -20 l-4 30 l24 6 l-28 10" fill="{OK}"/>' for x,y in ((60,130),(200,100)))
b3=f'<path d="M0 300 C60 280 200 290 262 270 L262 380 L0 380 Z" fill="{OK}"/>'+''.join(f'<ellipse cx="{30+i*44}" cy="{262-(i%2)*4}" rx="26" ry="14" fill="{Y}" stroke="{OK}" stroke-width="5"/>' for i in range(6))+''.join(f'<ellipse cx="{52+i*44}" cy="{238}" rx="26" ry="14" fill="{Y}" stroke="{OK}" stroke-width="5"/>' for i in range(5))+''.join(f'<g transform="translate({x} 222)"><path d="M-18 0 C-16 -24 16 -24 18 0 L24 6 L-24 6 Z" fill="{OK}"/><path d="M10 -2 L90 -20" stroke="{OK}" stroke-width="7"/></g>' for x in (70,160))+''.join(f'<path d="M{x} 380 L{x} 310" stroke="{Y}" stroke-width="6"/>' for x in (20,100,180,250))+'<path d="M20 322 L100 332 L180 318 L250 328 M20 346 L100 340 L180 352 L250 344" stroke="{Y}" stroke-width="3" fill="none"/>'
b3=b3.replace('L262 380 L0 380 Z','L262 380 L0 380 Z').replace('M0 300 C60 280 200 290 262 270','M0 290 C60 276 200 286 262 266')
b3=f'<g transform="translate(-34 -96) scale(1.26)">'+b3+'</g>'
b4=''
for i,(x,top) in enumerate([(30,170),(80,120),(132,96),(184,128),(230,180)]):
    b4+=f'<rect x="{x-14}" y="{top+40}" width="30" height="{380-top}" fill="{OK}"/><rect x="{x-26}" y="{top}" width="54" height="58" rx="14" fill="{Y}" stroke="{OK}" stroke-width="6"/><path d="M{x-24} {top+16} L{x+26} {top+16} M{x-24} {top+30} L{x+26} {top+30} M{x-24} {top+44} L{x+26} {top+44}" stroke="{OK}" stroke-width="4"/>'
heads=['江防坚固','炮火压制','层层阻击','万众一心']
panels=[(b1,24,24),(b2,314,24),(b3,24,424),(b4,314,424)]
gB=''.join(f'<g transform="translate({x} {y})"><rect width="262" height="380" fill="#e8dcae" stroke="{OK}" stroke-width="8"/><svg width="262" height="380" viewBox="0 0 262 380">{p}</svg></g>' for p,x,y in panels)
svgB=f'<rect width="600" height="860" fill="#e8dcae"/><g filter="url(#r)">{gB}</g>'
htmlB=''.join(f'<div style="position: absolute; left: {x}px; top: {y+16}px; width: 262px; text-align: center; font-weight: 900; font-size: 44px; line-height: 1; letter-spacing: 4px; color: {OK}; filter: url(#r)">{h}</div>' for h,(p,x,y) in zip(heads,panels))
htmlB+=f'<div style="position: absolute; left: 24px; right: 24px; bottom: 18px; display: flex; justify-content: space-between; font-weight: 600; font-size: 15px; letter-spacing: 3px; color: {OK}"><span>江防要塞 · 田家镇</span><span>兵棋宣传画 第六号</span></div>'
open(P+'Ochre.dc.html','w').write(head('四格 江防坚固')+wrap('#e8dcae',svgB,htmlB)+tail)
