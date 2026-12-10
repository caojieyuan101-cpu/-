import ast,random
random.seed(4)
def strokes(n,x0,x1,y0,y1,cols,w=(3,9),l=(30,90),op=0.35):
    o=''
    for i in range(n):
        x=random.uniform(x0,x1);y=random.uniform(y0,y1);L=random.uniform(*l);d=random.uniform(-6,6)
        o+=f'<path d="M{x:.0f} {y:.0f} q{L/2:.0f} {d:.0f} {L:.0f} {random.uniform(-3,3):.0f}" stroke="{random.choice(cols)}" stroke-width="{random.uniform(*w):.1f}" stroke-linecap="round" opacity="{op}" fill="none"/>'
    return o

head,filters,tail=ast.literal_eval(open('/home/user/poster/parts.py').read())
JPF='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&amp;family=Shippori+Mincho+B1:wght@700;800&amp;family=Noto+Serif+JP:wght@700;900&amp;display=swap">'
head=head.replace('<html lang="zh-CN">','<html lang="ja">')
head=head.replace('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600;900&amp;display=swap">',JPF)
WC='''<filter id="wc" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="5"/><feDisplacementMap in="SourceGraphic" scale="16" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="0.8"/></filter>
<clipPath id="fr"><rect x="28" y="150" width="544" height="650"/></clipPath>
<filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>'''
ship='''<g id="s"><path d="M0 0 L250 -4 L236 30 L30 34 Z" fill="#555a58"/><path d="M0 0 L250 -4 L246 6 L6 10 Z" fill="#8a8c84"/><rect x="70" y="-34" width="110" height="34" fill="#666a66"/><rect x="100" y="-62" width="44" height="28" fill="#5c605d"/><rect x="152" y="-72" width="20" height="40" fill="#3f4442"/><path d="M122 -62 L122 -120" stroke="#3f4442" stroke-width="4"/><path d="M40 -6 L-8 -14" stroke="#3f4442" stroke-width="7"/><path d="M196 -8 L250 -18" stroke="#3f4442" stroke-width="7"/><path d="M76 -20 L180 -20" stroke="#9a9c92" stroke-width="3"/><path d="M0 0 L250 -4 L236 30 L30 34 Z M70 -34 L180 -34 L180 0 M100 -62 L144 -62 L144 -34" fill="none" stroke="#2a2a26" stroke-width="2"/><g fill="#3a3a30"><circle cx="190" cy="-40" r="4"/><rect x="186" y="-38" width="8" height="10"/><circle cx="202" cy="-40" r="4"/><rect x="198" y="-38" width="8" height="10"/><circle cx="214" cy="-40" r="4"/><rect x="210" y="-38" width="8" height="10"/><circle cx="226" cy="-40" r="4"/><rect x="222" y="-38" width="8" height="10"/></g><path d="M150 -10 L170 -10 L170 -2 L150 -2 Z" fill="#d6c79a"/></g>'''
river=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: #efe6d2; font-family: 'Shippori Mincho B1', 'Noto Serif JP', serif; color: #1f1c18">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}{WC}{ship}
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c9b8"/><stop offset="0.6" stop-color="#e6d7aa"/><stop offset="1" stop-color="#d9b97a"/></linearGradient>
<linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b89a68"/><stop offset="1" stop-color="#7d6a4c"/></linearGradient></defs>
<g clip-path="url(#fr)"><g filter="url(#wc)">
<rect x="28" y="150" width="544" height="650" fill="url(#sky)"/>
<g filter="url(#soft)" opacity="0.8"><ellipse cx="420" cy="300" rx="90" ry="60" fill="#8f8c80"/><ellipse cx="470" cy="240" rx="70" ry="50" fill="#a8a495"/><ellipse cx="380" cy="380" rx="70" ry="40" fill="#7d7a70"/><ellipse cx="160" cy="330" rx="80" ry="40" fill="#bdb8a4"/></g>
<path d="M28 440 C90 410 150 430 220 412 C300 392 380 420 460 404 C520 394 560 410 572 406 L572 470 L28 470 Z" fill="#7f8470"/>
<path d="M28 460 C120 450 220 470 320 456 C420 444 500 462 572 452 L572 476 L28 476 Z" fill="#636a58"/>
<rect x="28" y="470" width="544" height="330" fill="url(#wat)"/>
{strokes(70,28,540,160,420,["#f3e6bb","#b9b8a8","#d8c48c","#9fa39a"])}{strokes(90,28,540,480,790,["#6d5a3e","#c9ae78","#5e4c36","#a8916a"],l=(40,120))}<path d="M60 520 C160 512 220 530 320 520 M260 600 C360 590 440 610 540 598 M80 700 C180 690 260 712 380 700" stroke="#d8c49a" stroke-width="3" fill="none" opacity="0.8"/>
<use href="#s" transform="translate(140 640) scale(1.35)"/>
<use href="#s" transform="translate(420 520) scale(0.55)"/>
<use href="#s" transform="translate(520 490) scale(0.32)"/>
<path d="M120 680 C170 670 200 690 260 676 C320 664 360 690 420 676" stroke="#efe6d2" stroke-width="6" fill="none" opacity="0.9"/>
<path d="M110 690 C80 700 60 712 40 720" stroke="#efe6d2" stroke-width="4" fill="none"/>
<g filter="url(#soft)"><ellipse cx="350" cy="470" rx="40" ry="70" fill="#4e4f4a" opacity="0.6"/></g>
</g></g>
<rect x="28" y="150" width="544" height="650" fill="none" stroke="#1f1c18" stroke-width="1.5"/>
<rect width="600" height="860" filter="url(#g)" opacity="0.4"/>
</svg>
<div style="position: absolute; left: 0; right: 0; top: 26px; text-align: center; font-family: 'Dela Gothic One', 'Noto Serif JP', serif; font-size: 92px; line-height: 1; letter-spacing: 10px; color: #c2302a">戰線畫報</div>
<div style="position: absolute; right: 30px; top: 124px; font-weight: 800; font-size: 16px; letter-spacing: 3px">昭和十三年九月號</div>
<div style="position: absolute; left: 48px; top: 176px; writing-mode: vertical-rl; font-weight: 800; font-size: 30px; line-height: 1.3; letter-spacing: 6px">第十一軍<br/>長江を溯る</div>
<div style="position: absolute; left: 32px; right: 32px; bottom: 18px; display: flex; justify-content: space-between; align-items: baseline; font-weight: 800">
<span style="font-size: 15px; letter-spacing: 2px">日方 · 波田支隊 · 第六 · 第九 · 第一〇六師團</span><span style="font-size: 26px; color: #c2302a; letter-spacing: 4px">定價三十錢</span></div>
</div>
'''
open('/home/user/poster/project/JpRiver.dc.html','w').write(head.replace('<title>主海报 武汉会战</title>','<title>日方 第十一军</title>')+river+tail)
