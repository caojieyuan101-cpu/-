#!/bin/sh
# 规则书第4版「投鞭断流」一键生成。需要：digital/game 下开 http.server 8766；字体在 $RB_FONTS（默认 /tmp/rbfonts，Google Fonts 下载 f0-f6.ttf 与海报字体 posterfonts.css）。
# 海报 img/poster_*.jpg 和旧截图 img/ui_alm、ui_doss、ui_end、ui_cards.jpg 沿用第2、3版（img/ 不入库，可用 pdfimages 从旧版 PDF 里取回）。
set -e; cd "$(dirname "$0")"
node rb2_map.js && node rb4_assets.js && node rb_moves.js
node -e "const WH=require('../../digital/game/engine.js');WH.init(require('../../digital/game/rules.json'));require('fs').writeFileSync('../build/rulebook/cards.json',JSON.stringify({cards:Object.entries(WH.CARDS).map(([k,v])=>({k,side:v.side,name:v.name,n:v.n,win:v.win,when:v.when,text:v.text,hist:v.hist,vp:v.vp})),traits:WH.TRAITS.map(x=>({k:x.k,name:x.name,text:x.text,hist:x.hist}))}))"
node -e "const WH=require('../../digital/game/engine.js');WH.init(require('../../digital/game/rules.json'));require('fs').writeFileSync('../build/rulebook/enh.json',JSON.stringify({fogRange:WH.FOG_RANGE}))"
python3 -c "from PIL import Image;import glob
for f in glob.glob('../build/rulebook/img/*.png'):
    im = Image.open(f).convert('RGB')
    if f.endswith('ui_setup.png'): im = im.crop((560, 80, 2320, 1180))   # 只留“规则与对手”卷宗的上半
    im.save(f[:-4] + '.jpg', quality=86)"
python3 make_rulebook.py && node print_rulebook.js
