exec(open('/home/user/gen/row3.py').read().split('# ---- A green helmet')[0])
import re
# ---- C cover (woodcut)
GR='#9c9a92'
svgC=f'''<rect width="600" height="860" fill="{GR}"/>
<g filter="url(#r)">
<path d="M130 860 L156 716 C220 690 380 690 444 716 L470 860 Z" fill="{K}"/>
<path d="M170 722 L296 758 L280 830 L196 806 Z M430 722 L304 758 L320 830 L404 806 Z" fill="{K}" stroke="{C}" stroke-width="4"/>
<path d="M226 758 L258 770 L234 786 Z M374 758 L342 770 L366 786 Z" fill="{R}"/>
<path d="M190 840 L200 800 M410 840 L400 800 M300 790 L300 860" stroke="{C}" stroke-width="4"/>
<ellipse cx="166" cy="566" rx="14" ry="30" fill="{C}" stroke="{K}" stroke-width="5"/><ellipse cx="434" cy="566" rx="14" ry="30" fill="{C}" stroke="{K}" stroke-width="5"/>
<path d="M172 480 C172 440 220 430 300 430 C380 430 428 440 428 480 C440 580 400 690 300 712 C200 690 160 580 172 480 Z" fill="{C}" stroke="{K}" stroke-width="6"/>
<path d="M172 486 L428 486 L426 528 C402 538 382 524 362 534 C344 526 322 536 300 552 C278 536 256 526 238 534 C218 524 198 538 174 528 Z" fill="{K}"/>
<path d="M222 516 C236 506 258 506 270 516 C258 522 236 522 222 516 Z M330 516 C342 506 364 506 378 516 C364 522 342 522 330 516 Z" fill="{C}"/>
<circle cx="248" cy="512" r="5" fill="{K}"/><circle cx="352" cy="512" r="5" fill="{K}"/>
<path d="M302 552 L318 556 L336 596 L304 606 Z" fill="{K}"/>
<path d="M264 594 C274 576 326 576 336 594 C320 606 280 606 264 594 Z" fill="{K}"/>
<path d="M272 594 L292 590 M308 590 L328 594" stroke="{C}" stroke-width="4"/>
<path d="M258 644 C282 630 318 630 342 644 C318 654 282 654 258 644 Z" fill="{K}"/>
<path d="M404 540 C410 600 390 660 340 700 C380 650 396 600 398 540 Z" fill="{K}"/>
<path d="M410 560 L394 570 M412 590 L392 598 M408 620 L388 626 M398 650 L378 654" stroke="{K}" stroke-width="4"/>
<path d="M240 700 C270 716 330 716 360 700 C340 724 260 724 240 700 Z" fill="{K}"/>
<path d="M196 560 C200 600 214 640 240 672" stroke="{K}" stroke-width="3" fill="none"/>
<path d="M98 500 C98 330 180 236 300 232 C420 236 502 330 502 500 C470 478 400 464 300 464 C200 464 130 478 98 500 Z" fill="{K}"/>
<path d="M98 500 C130 478 200 464 300 464 C400 464 470 478 502 500 C470 494 400 482 300 482 C200 482 130 494 98 500 Z" fill="{K}" stroke="{C}" stroke-width="3"/>
<path d="M170 300 C200 266 250 248 300 246" stroke="{C}" stroke-width="9" fill="none" stroke-linecap="round"/>
<path d="M140 360 C150 330 166 310 182 296 M130 420 C134 400 140 384 148 372 M380 270 C410 286 434 310 448 340" stroke="{C}" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M280 250 C300 300 306 380 300 440 M220 262 C232 320 236 390 232 444 M350 264 C366 320 372 390 368 446" stroke="#3a3a36" stroke-width="3" fill="none"/>
<rect x="0" y="0" width="300" height="170" fill="{R}"/>
<rect x="0" y="760" width="600" height="100" fill="{R}"/><path d="M400 760 L400 730 L600 730 L600 760 Z" fill="{R}"/>
</g>
<rect width="600" height="860" filter="url(#g)" opacity="0.55"/>
<rect width="600" height="860" filter="url(#w)" opacity="0.5"/>'''
htmlC=f'''<div style="position: absolute; left: 26px; top: 14px; color: #f4efe4; font-family: 'Noto Sans SC', sans-serif; font-weight: 900; font-size: 128px; line-height: 1.1; letter-spacing: 4px">画刊</div>
<div style="position: absolute; left: 30px; top: 712px; color: #f4efe4; font-weight: 900; font-size: 22px; letter-spacing: 4px">保卫武汉的人</div>
<div style="position: absolute; left: 30px; right: 30px; top: 778px; display: flex; justify-content: space-between; align-items: baseline; color: #f4efe4; font-weight: 900"><span style="font-size: 22px; letter-spacing: 3px">一九三八年六月号</span><span style="font-size: 52px; line-height: 1">一角</span></div>'''
headC=head('画刊封面').replace('family=Noto+Serif+SC:wght@600;900','family=Noto+Serif+SC:wght@600;900&amp;family=Noto+Sans+SC:wght@900')
open(P+'Cover.dc.html','w').write(headC+wrap(GR,svgC,htmlC)+tail)

# ---- D hatched black/red
m=open(P+'Main.dc.html').read()
sold=m[m.index('<g fill="#1a1613">'):m.index('<g fill="#1a1613">\n<use')]
sold=sold.replace('<g fill="#1a1613">','<g fill="url(#hat)" stroke="#cfc4ab" stroke-width="3">',1)
face_path='<path d="M172 254 L292 252 L300 272 L318 300 L332 318 L312 324 L314 340 L304 346 L308 362 L292 372 L286 392 L246 396 L200 360 Z"/>'
sold=sold.replace(face_path,face_path.replace('<path ','<path fill="#c43a22" '))
defsD=f'''<pattern id="hat" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="6" height="6" fill="{K}"/><rect y="0" width="6" height="1.6" fill="#cfc4ab"/></pattern>
<pattern id="red" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><rect width="7" height="7" fill="{K}"/><rect y="0" width="7" height="3.4" fill="#c43a22"/></pattern>
<pattern id="wall" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#cfc4ab"/><path d="M0 0 L40 0 M0 10 L40 10 M10 0 L10 10 M30 10 L30 20" stroke="{K}" stroke-width="3"/></pattern>'''
svgD=f'''<rect width="600" height="860" fill="{K}"/>
<g filter="url(#r)">
<path d="M0 260 C150 200 300 300 600 220 L600 560 C400 600 200 520 0 580 Z" fill="url(#red)"/>
<path d="M0 640 L0 560 L30 560 L30 540 L60 540 L60 560 L90 560 L90 540 L120 540 L120 560 L150 560 L150 540 L180 540 L180 600 L600 640 L600 860 L0 860 Z" fill="url(#wall)"/>
<path d="M440 860 L440 600 L520 560 L600 600 L600 860 Z" fill="url(#wall)"/>
<g transform="translate(110 40) scale(1.0)">{sold}</g>
<g transform="translate(110 40)">
<path d="M110 722 L352 330" stroke="#cfc4ab" stroke-width="22"/><path d="M110 722 L352 330" stroke="{K}" stroke-width="12"/>
<path d="M346 336 L360 326 L402 254 Z" fill="#cfc4ab" stroke="{K}" stroke-width="2"/>
<path d="M283 455 L325 446 L340 470 L332 494 L292 498 Z" fill="#c43a22" stroke="{K}" stroke-width="4"/>
<path d="M168 624 L212 618 L224 645 L210 664 L174 662 Z" fill="#c43a22" stroke="{K}" stroke-width="4"/>
<path d="M300 412 L104 646" stroke="#cfc4ab" stroke-width="8"/><path d="M64 636 L376 622" stroke="#cfc4ab" stroke-width="5"/>
</g></g>'''
htmlD=f'''<div style="position: absolute; left: 0; right: 0; top: 22px; text-align: center; color: #e9dcbf; font-weight: 900; font-size: 84px; line-height: 1; letter-spacing: 12px; filter: url(#r)">壮士从军</div>
<div style="position: absolute; left: 24px; top: 130px; writing-mode: vertical-rl; color: #e9dcbf; font-weight: 600; font-size: 14px; letter-spacing: 3px">兵棋宣传画 第七号</div>
<div style="position: absolute; right: 24px; top: 120px; writing-mode: vertical-rl; color: #e9dcbf; font-weight: 600; font-size: 20px; letter-spacing: 6px">保卫大武汉</div>'''
open(P+'Hatch.dc.html','w').write(head('壮士从军')+wrap(K,svgD,htmlD,defsD)+tail)
