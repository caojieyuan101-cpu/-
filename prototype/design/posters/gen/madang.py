import ast
head,filters,tail=ast.literal_eval(open('/home/user/poster/parts.py').read())
head=head.replace('<title>主海报 武汉会战</title>','<title>剧本 马当到九江</title>')
R,B,C,K='#b8261c','#1d3c78','#e9dcbf','#1a1613'
ship=f'<g id="s"><path d="M0 0 L190 0 L176 24 L18 24 Z"/><rect x="60" y="-22" width="70" height="22"/><rect x="84" y="-42" width="30" height="20"/><rect x="120" y="-50" width="14" height="30"/><path d="M98 -42 L98 -86" stroke="{K}" stroke-width="4"/><path d="M150 -10 L196 -18" stroke="{K}" stroke-width="6"/><path d="M30 -8 L-14 -16" stroke="{K}" stroke-width="6"/></g>'
stakes=''.join(f'<path d="M{x} 552 L{x+6} 510 L{x+12} 552 Z"/>' for x in range(250,600,34))
body=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: {C}; font-family: 'Noto Serif SC', serif; color: {K}">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}{ship}</defs>
<g filter="url(#r)">
<rect x="0" y="250" width="600" height="300" fill="{B}"/>
<circle cx="430" cy="360" r="70" fill="{C}"/>
<path d="M0 430 L80 404 L160 420 L260 396 L380 418 L480 400 L600 414 L600 470 L0 470 Z" fill="#14294f"/>
<rect x="0" y="470" width="600" height="390" fill="{B}"/>
<rect x="0" y="760" width="600" height="100" fill="{K}"/>
<path d="M0 250 L0 700 L40 650 L90 600 L120 540 L150 490 L170 420 L200 380 L210 330 L236 300 L240 250 Z" fill="{K}"/>
<path d="M110 300 L232 296 L234 334 L108 340 Z" fill="{C}"/><rect x="130" y="312" width="18" height="12" fill="{K}"/><rect x="170" y="310" width="18" height="12" fill="{K}"/>
<path d="M130 290 L140 290 L140 300 L152 300 L152 290 L162 290 L162 300 L174 300 L174 290 L184 290 L184 300 L196 300 L196 290 L206 290 L206 300 L218 300 L218 290 L228 290 L228 298 L130 302 Z" fill="{C}"/>
<path d="M200 322 L300 300" stroke="{K}" stroke-width="12"/>
<path d="M300 300 L330 294" stroke="{R}" stroke-width="5"/>
<path d="M30 400 L70 470 M100 380 L126 450 M30 560 L56 610" stroke="{C}" stroke-width="4"/>
<g fill="{K}">{stakes}</g>
<path d="M240 540 L600 540" stroke="{C}" stroke-width="3" stroke-dasharray="14 10"/>
<g fill="{K}"><use href="#s" transform="translate(360 516) scale(0.9)"/><use href="#s" transform="translate(500 492) scale(0.6)"/><use href="#s" transform="translate(560 476) scale(0.4)"/></g>
<path d="M120 600 C220 590 300 616 420 600 C500 590 560 604 600 598" stroke="{C}" stroke-width="4" fill="none"/><path d="M200 680 C300 670 400 690 600 672" stroke="{C}" stroke-width="4" fill="none"/>

<rect x="0" y="0" width="600" height="250" fill="{C}"/>
<rect x="36" y="196" width="528" height="44" fill="{R}"/>
</g>
<rect width="600" height="860" filter="url(#g)" opacity="0.55"/>
<rect width="600" height="860" filter="url(#w)" opacity="0.7"/>
</svg>
<div style="position: absolute; left: 0; right: 0; top: 36px; text-align: center; font-weight: 900; font-size: 116px; line-height: 1; letter-spacing: 2px; filter: url(#r)">马当<span style="display: inline-block; width: 56px; height: 12px; background: #1a1613; vertical-align: 34px; margin: 0 10px"></span>九江</div>
<div style="position: absolute; left: 0; right: 0; top: 162px; text-align: center; font-weight: 600; font-size: 18px; letter-spacing: 8px">长江锁钥 · 要塞与阻塞线</div>
<div style="position: absolute; left: 36px; right: 36px; top: 200px; display: flex; justify-content: space-between; color: {C}; font-weight: 900; font-size: 24px; letter-spacing: 4px; padding: 0 16px"><span>短剧本</span><span>十回合</span><span>约一小时</span></div>
<div style="position: absolute; left: 40px; right: 40px; bottom: 40px; color: {C}; display: flex; justify-content: space-between; align-items: end">
<div style="font-weight: 900; font-size: 30px; line-height: 1.3; letter-spacing: 3px">六月二十四日<br/>至 八月十四日</div>
<div style="font-weight: 600; font-size: 15px; line-height: 1.7; text-align: right; letter-spacing: 2px">守住马当、湖口、九江<br/>日方溯江而上<br/>兵棋宣传画 第四号</div>
</div>
</div>
'''
open('/home/user/poster/project/Madang.dc.html','w').write(head+body+tail)
