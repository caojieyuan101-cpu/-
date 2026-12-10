import ast,math,random
random.seed(5)
head,filters,tail=ast.literal_eval(open('/home/user/poster/parts.py').read())
R,B,C,K='#b8261c','#1d3c78','#e9dcbf','#1a1613'
def sun(cx,cy,r):
    pts=[]
    for i in range(24):
        a=math.pi*2*i/24-math.pi/2; rr=r if i%2==0 else r*0.62
        pts.append(f'{cx+rr*math.cos(a):.1f},{cy+rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{C}"/><circle cx="{cx}" cy="{cy}" r="{r*0.5:.1f}" fill="{B}"/><circle cx="{cx}" cy="{cy}" r="{r*0.42:.1f}" fill="{C}"/>'
crowd=''
for row,(y,k) in enumerate(((690,1.0),(740,1.15),(800,1.3))):
    for i in range(9):
        x=20+i*68+(34 if row%2 else 0)+random.randint(-8,8)
        up=random.random()<.5
        crowd+=f'<g transform="translate({x} {y}) scale({k})"><circle r="13" fill="{K}"/><path d="M-20 14 L20 14 L26 90 L-26 90 Z" fill="{K}"/>'
        crowd+=(f'<path d="M14 14 L26 -40" stroke="{K}" stroke-width="9" stroke-linecap="round"/><circle cx="27" cy="-44" r="7" fill="{C}" stroke="{K}" stroke-width="3"/>' if up else f'<path d="M-12 14 L-18 -50" stroke="{K}" stroke-width="3"/><rect x="-18" y="-56" width="30" height="20" fill="{R}"/>')
        crowd+='</g>'
cn=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: {C}; font-family: 'Noto Serif SC', serif; color: {K}">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}</defs>
<g filter="url(#r)">
<path d="M70 120 C180 80 300 150 420 110 C480 90 540 100 580 110 L580 470 C520 450 470 470 400 480 C290 500 180 440 70 470 Z" fill="{R}"/>
<path d="M70 120 C130 98 190 104 250 122 L250 300 C190 284 130 282 70 300 Z" fill="{B}"/>
{sun(160,208,62)}
<path d="M50 90 L68 90 L68 860 L50 860 Z" fill="{K}"/><circle cx="59" cy="84" r="12" fill="{K}"/>
<path d="M300 240 C360 230 420 256 520 236 M280 330 C360 320 440 346 540 326 M300 420 C380 410 440 430 540 416" stroke="#8e1d15" stroke-width="5" fill="none"/>
{crowd}
</g>
<rect width="600" height="860" filter="url(#g)" opacity="0.55"/>
<rect width="600" height="860" filter="url(#w)" opacity="0.7"/>
</svg>
<div style="position: absolute; left: 96px; right: 20px; top: 488px; font-weight: 900; font-size: 104px; line-height: 1; letter-spacing: 6px; filter: url(#r)">守住武汉</div>
<div style="position: absolute; left: 100px; right: 20px; top: 604px; display: flex; justify-content: space-between; font-weight: 600; font-size: 17px; letter-spacing: 3px"><span>中方胜利 · 战局终</span><span>第二十回合</span></div>
<div style="position: absolute; right: 30px; top: 300px; width: 92px; height: 92px; border: 5px solid {C}; color: {C}; display: flex; align-items: center; justify-content: center; text-align: center; font-weight: 900; font-size: 30px; line-height: 1.05; transform: rotate(-8deg)">大胜</div>
</div>
'''
open('/home/user/poster/project/EndCN.dc.html','w').write(head.replace('<title>主海报 武汉会战</title>','<title>结局 中方胜</title>')+cn+tail)

src=open('/home/user/gen/jp.py').read();ns={}
exec(src.split("river=f'''")[0],ns)
jhead,WC,strokes=ns['head'],ns['WC'],ns['strokes']
tower='''<g fill="#2f302b"><rect x="170" y="430" width="260" height="170"/><rect x="262" y="300" width="76" height="140"/><rect x="272" y="250" width="56" height="54"/><path d="M268 250 L300 196 L332 250 Z"/><path d="M300 196 L300 168" stroke="#2f302b" stroke-width="4"/><rect x="140" y="470" width="40" height="130"/><rect x="420" y="470" width="40" height="130"/></g>
<circle cx="300" cy="340" r="22" fill="#cfc6a8"/><path d="M300 340 L300 324 M300 340 L312 346" stroke="#2f302b" stroke-width="3"/>
<g fill="#cfc6a8" opacity="0.5">'''+''.join(f'<rect x="{x}" y="{y}" width="14" height="22"/>' for x in range(186,420,30) for y in (460,510,556) if not 250<x<350)+'</g>'
jp=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: #efe6d2; font-family: 'Shippori Mincho B1', 'Noto Serif JP', serif; color: #1f1c18">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}{WC}<clipPath id="fe"><rect x="28" y="28" width="544" height="640"/></clipPath>
<linearGradient id="sk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d8a7e"/><stop offset="1" stop-color="#c9b98f"/></linearGradient></defs>
<g clip-path="url(#fe)"><g filter="url(#wc)">
<rect x="0" y="0" width="600" height="700" fill="url(#sk2)"/>
{strokes(60,20,560,30,420,["#6f6c62","#a39f90","#57554d"],w=(6,16),op=0.4)}
<g filter="url(#soft)" opacity="0.75"><ellipse cx="180" cy="200" rx="140" ry="70" fill="#4d4c46"/><ellipse cx="430" cy="160" rx="160" ry="80" fill="#5c5a52"/><ellipse cx="320" cy="420" rx="200" ry="50" fill="#6a675d"/></g>
{tower}
<rect x="0" y="596" width="600" height="110" fill="#6b5d45"/>
{strokes(40,20,560,600,670,["#8a7a5a","#4f4433","#a8966e"],op=0.5)}
</g></g>
<rect x="28" y="28" width="544" height="640" fill="none" stroke="#1f1c18" stroke-width="1.2"/>
<rect width="600" height="860" filter="url(#g)" opacity="0.35"/>
</svg>
<div style="position: absolute; left: 28px; right: 28px; top: 688px; display: flex; justify-content: space-between; align-items: flex-start">
<div style="font-family: 'Noto Serif JP', serif; font-weight: 900; font-size: 74px; line-height: 1; letter-spacing: 8px">武漢陷落</div>
<div style="width: 86px; height: 86px; border: 4px solid #a8322b; color: #a8322b; display: flex; align-items: center; justify-content: center; text-align: center; font-weight: 800; font-size: 22px; line-height: 1.15; transform: rotate(6deg)">日方<br/>勝利</div></div>
<div style="position: absolute; left: 28px; right: 28px; top: 790px; display: flex; justify-content: space-between; font-weight: 700; font-size: 15px; letter-spacing: 2px; border-top: 1.5px solid #1f1c18; padding-top: 10px"><span>昭和十三年十月二十五日 · 戰局終</span><span>漢口 · 江漢關</span></div>
</div>
'''
open('/home/user/poster/project/EndJP.dc.html','w').write(jhead.replace('<title>主海报 武汉会战</title>','<title>结局 日方胜</title>')+jp+ns['tail'])
