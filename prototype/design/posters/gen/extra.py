import ast,random
random.seed(2)
head,filters,tail=ast.literal_eval(open('/home/user/poster/parts.py').read())
head=head.replace('<title>主海报 武汉会战</title>','<title>号外</title>')
R,C,K='#b8261c','#e9dcbf','#1a1613'
bld=''
x=30
while x<570:
    w=random.randint(26,60);h=random.randint(40,130)
    bld+=f'<rect x="{x}" y="{520-h}" width="{w}" height="{h+10}"/>'
    if random.random()<.5: bld+=f'<path d="M{x} {520-h} L{x+w/2:.0f} {520-h-22} L{x+w} {520-h} Z"/>'
    x+=w+random.randint(-4,6)
win=''.join(f'<rect x="{random.randint(40,560)}" y="{random.randint(430,500)}" width="6" height="9" fill="{C}"/>' for _ in range(26))
flames=''.join(f'<path d="M{x} 470 C{x-30} 420 {x+10} 400 {x-6} {340+random.randint(-30,30)} C{x+30} 390 {x+40} 420 {x+22} 470 Z" fill="{R}"/>' for x in (120,260,300,440,500))
smoke=''
for cx,cy in ((130,300),(300,270),(450,310)):
    for i in range(7):
        smoke+=f'<circle cx="{cx+random.randint(-50,50)}" cy="{cy+random.randint(-40,40)}" r="{random.randint(22,40)}" fill="{K}"/>'
    smoke+=f'<path d="M{cx-40} {cy} C{cx-10} {cy-20} {cx+20} {cy-10} {cx+40} {cy-30} M{cx-30} {cy+26} C{cx} {cy+10} {cx+30} {cy+20} {cx+50} {cy}" stroke="{C}" stroke-width="4" fill="none"/>'

body=f'''<div style="position: relative; width: 600px; height: 860px; overflow: hidden; background: {C}; font-family: 'Noto Serif SC', serif; color: {K}">
<svg viewBox="0 0 600 860" width="600" height="860" style="position: absolute; inset: 0" aria-hidden="true">
<defs>{filters}</defs>
<g filter="url(#r)">
<rect x="24" y="200" width="552" height="340" fill="{C}" stroke="{K}" stroke-width="5"/>
{smoke}{flames}
<g fill="{K}">{bld}</g>{win}
<path d="M24 540 L576 540 L576 560 L24 560 Z" fill="{K}"/>
<path d="M30 520 L570 520" stroke="{C}" stroke-width="3"/>
<rect x="24" y="24" width="160" height="160" fill="{R}"/>
</g>
<rect width="600" height="860" filter="url(#g)" opacity="0.55"/>
<rect width="600" height="860" filter="url(#w)" opacity="0.6"/>
</svg>
<div style="position: absolute; left: 24px; top: 24px; width: 160px; height: 160px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: {C}; font-weight: 900; font-size: 66px; line-height: 1; filter: url(#r)">号<br/>外</div>
<div style="position: absolute; left: 206px; right: 24px; top: 20px; font-weight: 900; font-size: 86px; line-height: 1.4; letter-spacing: 2px; white-space: nowrap; filter: url(#r)">九江失守</div>
<div style="position: absolute; left: 210px; right: 24px; top: 152px; display: flex; justify-content: space-between; font-weight: 600; font-size: 15px; border-top: 3px solid {K}; padding-top: 6px"><span>第十三回合 · 七月二十六日</span><span>战地通讯社 汉口电</span></div>
<div style="position: absolute; left: 24px; right: 24px; top: 580px; columns: 3; column-gap: 22px; column-rule: 1px solid {K}; font-size: 15px; line-height: 1.75; text-align: justify">
<p style="margin: 0 0 6px; font-weight: 900; font-size: 18px; line-height: 1.35">敌波田支队与第一〇六师团合围九江，守军血战三昼夜后奉令转移</p>
<p style="margin: 0 0 6px">【本报讯】敌舰二十余艘溯江而上，以飞机掩护，于九江东郊强行登陆。我守城部队逐屋抵抗，予敌重创。</p>
<p style="margin: 0 0 6px">第九战区长官部令各部向庐山、瑞昌一线集结，阻敌西进。南浔铁路沿线工事已加紧构筑。</p>
<p style="margin: 0 0 6px">日方得胜利点四。中方尚余预备队三支，可于下回合投入。</p>
<p style="margin: 0; font-size: 12px; color: #5a4b3c">样例文字：接入游戏后，标题和正文按当回合战况自动生成。</p>
</div>
<div style="position: absolute; left: 24px; right: 24px; bottom: 24px; background: #1a1613; color: #e9dcbf; display: flex; justify-content: space-between; padding: 10px 16px; font-weight: 900; font-size: 17px; letter-spacing: 2px"><span>日方胜利点 十八</span><span>第十三回合 / 共二十回合</span></div>
</div>
'''
open('/home/user/poster/project/Extra.dc.html','w').write(head+body+tail)
