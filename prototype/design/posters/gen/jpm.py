import ast,random
random.seed(9)
src=open('/home/user/gen/jp.py').read()
ns={}
exec(src.split("river=f'''")[0],ns)
head,filters,tail,WC,strokes=ns['head'],ns['filters'],ns['tail'],ns['WC'],ns['strokes']
def col(x,y,k):
    return f'<g transform="translate({x} {y}) scale({k})" fill="#3d3628"><circle cx="0" cy="-22" r="5"/><path d="M-5 -17 L5 -17 L7 4 L-7 4 Z"/><path d="M4 -16 L-6 -34" stroke="#3d3628" stroke-width="2"/><path d="M-5 4 L-8 16 M4 4 L6 16" stroke="#3d3628" stroke-width="3"/></g>'
def horse(x,y,k):
    return f'<g transform="translate({x} {y}) scale({k})" fill="#4a3a28"><path d="M-16 -14 L14 -14 L20 -24 L28 -20 L18 -6 L16 2 L-16 2 Z"/><path d="M-12 2 L-13 16 M-6 2 L-6 16 M8 2 L9 16 M14 2 L14 16" stroke="#4a3a28" stroke-width="3"/><rect x="-12" y="-26" width="22" height="12" fill="#7a6a4a"/></g>'
road='M0 820 C120 790 260 760 300 700 C340 640 200 620 220 570 C240 520 380 520 420 470 C450 430 400 400 440 370'
pts=[(70,800,1.3),(120,786,1.25),(176,770,1.2),(236,748,1.15),(282,712,1.05),(296,668,.95),(260,630,.9),(228,596,.85),(236,556,.75),(290,532,.7),(346,516,.65),(392,490,.6),(420,456,.55),(424,420,.5),(430,392,.45)]
figs=''.join((horse if i%4==2 else col)(x,y,k) for i,(x,y,k) in enumerate(pts))
body=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: #f1ebdc; font-family: 'Shippori Mincho B1', 'Noto Serif JP', serif; color: #1f1c18">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}{WC}<clipPath id="fm"><rect x="24" y="24" width="552" height="740"/></clipPath>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c2c0"/><stop offset="1" stop-color="#ead9b0"/></linearGradient></defs>
<g clip-path="url(#fm)"><g filter="url(#wc)" transform="translate(24 24) scale(0.92 0.86)">
<rect x="-20" y="-20" width="640" height="900" fill="url(#sky)"/>
{strokes(50,0,560,0,240,["#f4ead0","#a9b2ae","#d9cfb4"])}
<path d="M0 300 L80 220 L150 260 L240 170 L330 240 L420 160 L520 230 L600 190 L600 420 L0 420 Z" fill="#9aa29a"/>
<path d="M0 380 L100 300 L190 350 L280 280 L380 340 L470 290 L600 340 L600 520 L0 520 Z" fill="#7c8a72"/>
<path d="M0 480 L120 420 L200 460 L330 400 L460 450 L600 410 L600 900 L0 900 Z" fill="#8b7d55"/>
{strokes(80,0,580,420,880,["#6f6442","#a69466","#5b5236","#b9a77a"],l=(30,90),op=0.45)}
<path d="M600 560 C520 600 470 700 520 900 L600 900 Z" fill="#5d5a3c"/>
<path d="M0 640 C60 680 80 780 40 900 L0 900 Z" fill="#5d5a3c"/>
<path d="{road}" stroke="#d8c08a" stroke-width="26" fill="none" stroke-linecap="round"/>
<g filter="url(#soft)" opacity="0.55"><ellipse cx="200" cy="760" rx="120" ry="30" fill="#e2cf9e"/><ellipse cx="300" cy="640" rx="60" ry="20" fill="#e2cf9e"/></g>
{figs}
</g></g>
<rect x="24" y="24" width="552" height="740" fill="none" stroke="#1f1c18" stroke-width="1.2"/>
<rect width="600" height="860" filter="url(#g)" opacity="0.35"/>
</svg>
<div style="position: absolute; left: 24px; right: 24px; top: 776px; display: flex; justify-content: space-between; align-items: baseline">
<span style="font-weight: 800; font-size: 30px; letter-spacing: 8px">大別山を越ゆ</span>
<span style="font-weight: 700; font-size: 18px; letter-spacing: 4px">第二軍 · 北路</span></div>
<div style="position: absolute; left: 24px; right: 24px; top: 826px; font-weight: 700; font-size: 13px; letter-spacing: 2px; color: #5a5040">日方 · 第十 · 第十三 · 第十六師團　　大別山北麓より信陽・麻城へ</div>
</div>
'''
open('/home/user/poster/project/JpMount.dc.html','w').write(head.replace('<title>主海报 武汉会战</title>','<title>日方 第二军</title>')+body+tail)
