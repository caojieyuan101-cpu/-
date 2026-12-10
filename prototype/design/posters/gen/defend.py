import ast
head,filters,tail=ast.literal_eval(open('/home/user/poster/parts.py').read())
head=head.replace('<title>主海报 武汉会战</title>','<title>保卫大武汉</title>')
M='''<g id="m">
<path d="M-36 -8 C-20 -16 20 -16 40 -12 C58 -6 64 14 60 40 L56 140 L-42 140 Z"/>
<path d="M-10 -60 L42 -60 L48 -48 L58 -36 L46 -32 L48 -20 L36 -12 L-6 -14 Z"/>
<path d="M-34 -66 C-32 -100 -8 -114 14 -112 C40 -110 52 -92 52 -70 L62 -60 L-42 -58 Z"/>
<path d="M14 50 L-36 -132" stroke="#1a1613" stroke-width="10"/>
<path d="M-36 -132 L-44 -160" stroke="#e9dcbf" stroke-width="3"/>
<path d="M-20 -98 C-8 -106 6 -108 20 -104 M20 -44 L38 -46 M-26 0 L40 120 M-38 70 L56 66" fill="none" stroke="#e9dcbf" stroke-width="4"/>
</g>'''
ks=[1.35,1.1,.9,.74,.6,.5,.42,.35]
pos=[];x,y=512,236
for i,k in enumerate(ks):
    pos.append((x,y,k))
    if i+1<len(ks):
        dx=62*k+42*ks[i+1]+4; x-=dx; y+=dx*1.05
pos=pos[::-1]
uses=''.join(f'<use href="#m" transform="translate({x} {y}) scale({k})"/>' for x,y,k in pos)
body=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: #e9dcbf; font-family: 'Noto Serif SC', serif; color: #1a1613">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}{M}</defs>
<g filter="url(#r)">
<path d="M0 0 L600 0 L600 120 L420 210 L300 330 L170 470 L60 610 L0 700 Z" fill="#dc8526"/>
<path d="M600 860 L600 420 L540 520 L470 600 L420 700 L330 860 Z" fill="#dc8526"/>
<g fill="#1a1613" stroke="#e9dcbf" stroke-width="5" paint-order="stroke">{uses}</g>
</g>
<rect width="600" height="860" filter="url(#g)" opacity="0.55"/>
<rect width="600" height="860" filter="url(#w)" opacity="0.7"/>
</svg>
<div style="position: absolute; left: 34px; top: 30px; font-weight: 900; font-size: 112px; line-height: 1.04; filter: url(#r)">保卫<br/>大武汉</div>
<div style="position: absolute; left: 40px; top: 290px; font-weight: 600; font-size: 20px; letter-spacing: 3px">第五战区 · 第九战区</div>
<div style="position: absolute; right: 26px; bottom: 30px; writing-mode: vertical-rl; font-weight: 600; font-size: 14px; letter-spacing: 3px">兵棋宣传画 第二号</div>
</div>
'''
open('/home/user/poster/project/Defend.dc.html','w').write(head+body+tail)
